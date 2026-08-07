import { Router } from "express";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { publishFriendship } from "../services/feed";
import { getRelationship, pairWhere } from "../services/friends";
import { notify } from "../services/notify";

const router = Router();

router.use(requireAuth);

// ?msg= values are mapped through this whitelist — never echoed raw.
const MESSAGES: Record<string, string> = {
  sent: "Friend request sent.",
  accepted: "Friend request accepted.",
  declined: "Friend request declined.",
  canceled: "Friend request canceled.",
  removed: "Friend removed.",
  blocked: "User blocked. They now see you as if you don't exist.",
  unblocked: "User unblocked.",
  already: "There's already a pending request between you.",
  friends: "You're already friends.",
};

router.get(
  "/friends",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const [incoming, outgoing, friendRows, blocked] = await Promise.all([
      prisma.friendship.findMany({
        where: { addresseeId: me, status: "pending" },
        include: { requester: { include: { profile: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.friendship.findMany({
        where: { requesterId: me, status: "pending" },
        include: { addressee: { include: { profile: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.friendship.findMany({
        where: { status: "accepted", OR: [{ requesterId: me }, { addresseeId: me }] },
        include: {
          requester: { include: { profile: true } },
          addressee: { include: { profile: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.friendship.findMany({
        where: { requesterId: me, status: "blocked" },
        include: { addressee: { include: { profile: true } } },
        orderBy: { createdAt: "desc" },
      }),
    ]);
    const friends = friendRows.map((r) => ({
      friendshipId: r.id,
      user: r.requesterId === me ? r.addressee : r.requester,
    }));
    res.render("friends", {
      incoming,
      outgoing,
      friends,
      blocked,
      message: MESSAGES[String(req.query.msg ?? "")] ?? null,
    });
  })
);

/**
 * Send a friend request. Reached from a profile button (:username param) or
 * the add-by-username form on /friends (body.username). Unknown usernames and
 * blocks in either direction both get the same generic 404.
 */
const sendRequest = ah(async (req, res) => {
  const me = req.currentUser!;
  const username = String(req.params.username ?? req.body.username ?? "")
    .trim()
    .toLowerCase();
  const target = await prisma.user.findUnique({ where: { username } });
  if (!target || target.id === me.id) return res.status(404).render("notfound", {});

  const rel = await getRelationship(me.id, target.id);
  switch (rel.status) {
    case "blocked":
      return res.status(404).render("notfound", {});
    case "friends":
      return res.redirect("/friends?msg=friends");
    case "pending_out":
      return res.redirect("/friends?msg=already");
    case "pending_in": {
      // They already asked — adding them back accepts the request.
      await prisma.friendship.update({
        where: { id: rel.row!.id },
        data: { status: "accepted" },
      });
      await notify(target.id, "friend_accept", {
        fromUserId: me.id,
        fromUsername: me.username,
        fromDisplayName: me.displayName,
      });
      await publishFriendship(me.id, target.id);
      return res.redirect("/friends?msg=accepted");
    }
    case "none": {
      // Clear any leftover declined row (either direction) so the pair has
      // exactly one live row, then create the pending request.
      await prisma.$transaction([
        prisma.friendship.deleteMany({ where: { ...pairWhere(me.id, target.id), status: "declined" } }),
        prisma.friendship.create({
          data: { requesterId: me.id, addresseeId: target.id, status: "pending" },
        }),
      ]);
      await notify(target.id, "friend_request", {
        fromUserId: me.id,
        fromUsername: me.username,
        fromDisplayName: me.displayName,
      });
      // From a profile button, land back on that profile (it now shows
      // "request sent"); from the /friends form, back to /friends.
      return req.params.username
        ? res.redirect(`/profile/${encodeURIComponent(username)}`)
        : res.redirect("/friends?msg=sent");
    }
  }
});

router.post("/friends/request/:username", sendRequest);
router.post("/friends/request", sendRequest);

router.post(
  "/friends/accept/:id",
  ah(async (req, res) => {
    const me = req.currentUser!;
    const id = Number(req.params.id);
    const row = Number.isInteger(id) ? await prisma.friendship.findUnique({ where: { id } }) : null;
    if (!row || row.addresseeId !== me.id || row.status !== "pending") {
      return res.status(404).render("notfound", {});
    }
    await prisma.friendship.update({ where: { id }, data: { status: "accepted" } });
    await notify(row.requesterId, "friend_accept", {
      fromUserId: me.id,
      fromUsername: me.username,
      fromDisplayName: me.displayName,
    });
    await publishFriendship(me.id, row.requesterId);
    res.redirect("/friends?msg=accepted");
  })
);

router.post(
  "/friends/decline/:id",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const id = Number(req.params.id);
    const row = Number.isInteger(id) ? await prisma.friendship.findUnique({ where: { id } }) : null;
    if (!row || row.addresseeId !== me || row.status !== "pending") {
      return res.status(404).render("notfound", {});
    }
    // Kept as "declined" (not deleted): the requester sees nothing and may
    // request again later — no notification is sent.
    await prisma.friendship.update({ where: { id }, data: { status: "declined" } });
    res.redirect("/friends?msg=declined");
  })
);

// Cancel a request I sent that hasn't been answered yet.
router.post(
  "/friends/cancel/:id",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const id = Number(req.params.id);
    const row = Number.isInteger(id) ? await prisma.friendship.findUnique({ where: { id } }) : null;
    if (!row || row.requesterId !== me || row.status !== "pending") {
      return res.status(404).render("notfound", {});
    }
    await prisma.friendship.delete({ where: { id } });
    res.redirect("/friends?msg=canceled");
  })
);

router.post(
  "/friends/remove/:id",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const id = Number(req.params.id);
    const row = Number.isInteger(id) ? await prisma.friendship.findUnique({ where: { id } }) : null;
    if (!row || row.status !== "accepted" || (row.requesterId !== me && row.addresseeId !== me)) {
      return res.status(404).render("notfound", {});
    }
    await prisma.friendship.delete({ where: { id } });
    res.redirect("/friends?msg=removed");
  })
);

router.post(
  "/friends/block/:username",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const username = String(req.params.username ?? "").toLowerCase();
    const target = await prisma.user.findUnique({ where: { username } });
    if (!target || target.id === me) return res.status(404).render("notfound", {});
    await prisma.$transaction([
      // Drop friendship/pending rows both ways; a block THEY hold stays theirs.
      prisma.friendship.deleteMany({
        where: { ...pairWhere(me, target.id), status: { not: "blocked" } },
      }),
      prisma.friendship.upsert({
        where: { requesterId_addresseeId: { requesterId: me, addresseeId: target.id } },
        create: { requesterId: me, addresseeId: target.id, status: "blocked" },
        update: { status: "blocked" },
      }),
    ]);
    res.redirect("/friends?msg=blocked");
  })
);

router.post(
  "/friends/unblock/:id",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const id = Number(req.params.id);
    const row = Number.isInteger(id) ? await prisma.friendship.findUnique({ where: { id } }) : null;
    if (!row || row.requesterId !== me || row.status !== "blocked") {
      return res.status(404).render("notfound", {});
    }
    await prisma.friendship.delete({ where: { id } });
    res.redirect("/friends?msg=unblocked");
  })
);

export default router;
