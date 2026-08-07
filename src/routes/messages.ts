import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { loadTarget, requireFriendOrSelf } from "../middleware/privacy";
import { emitToUser } from "../realtime";
import { notify, unreadMessageCount, unreadNotificationCount } from "../services/notify";
import { imageUpload, saveImage, UploadError } from "../services/uploads";

const router = Router();

router.use(requireAuth);

// ?msg= values are mapped through this whitelist — never echoed raw.
const MESSAGES: Record<string, string> = {
  invalid: "Messages must be between 1 and 5000 characters.",
  image: "That file doesn't look like a jpeg/png/webp/gif image.",
};

// A message needs text or a picture (or both) — same rule as wall posts.
const bodySchema = z.string().trim().max(5000);

/** Inbox: one row per conversation partner, newest first, with unread count. */
router.get(
  "/messages",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    // Friends-scale network: loading recent history and grouping in JS is
    // fine here; revisit with a groupBy/raw query if inboxes ever get huge.
    // The cap bounds the query as history grows — a partner whose entire
    // conversation is older than the newest 1000 messages drops off the
    // inbox list, which is acceptable for now.
    const msgs = await prisma.message.findMany({
      where: { OR: [{ senderId: me }, { receiverId: me }] },
      orderBy: { sentAt: "desc" },
      take: 1000,
      include: {
        sender: { include: { profile: true } },
        receiver: { include: { profile: true } },
      },
    });
    type Thread = { user: (typeof msgs)[number]["sender"]; last: (typeof msgs)[number]; unread: number };
    const threads: Thread[] = [];
    const byPartner = new Map<number, Thread>();
    for (const m of msgs) {
      const partner = m.senderId === me ? m.receiver : m.sender;
      let t = byPartner.get(partner.id);
      if (!t) {
        t = { user: partner, last: m, unread: 0 };
        byPartner.set(partner.id, t);
        threads.push(t);
      }
      if (m.receiverId === me && !m.readAt) t.unread++;
    }
    res.render("messages", { threads });
  })
);

/**
 * A conversation with one friend. Opening it is the read receipt: everything
 * they sent me gets readAt, and my unread "message" notification from them is
 * cleared. Friendship is enforced by requireFriendOrSelf (non-friends and
 * blocks get the generic 404).
 */
router.get(
  "/messages/:username",
  loadTarget,
  requireFriendOrSelf,
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const target = req.targetUser!;
    if (target.id === me) return res.redirect("/messages");

    const now = new Date();
    const [, , messages] = await prisma.$transaction([
      prisma.message.updateMany({
        where: { senderId: target.id, receiverId: me, readAt: null },
        data: { readAt: now },
      }),
      prisma.notification.updateMany({
        where: {
          userId: me,
          type: "message",
          readAt: null,
          payload: { path: ["fromUserId"], equals: target.id },
        },
        data: { readAt: now },
      }),
      prisma.message.findMany({
        where: {
          OR: [
            { senderId: me, receiverId: target.id },
            { senderId: target.id, receiverId: me },
          ],
        },
        orderBy: { sentAt: "asc" },
        take: -200, // the most recent 200, oldest first
      }),
    ]);
    res.locals.unreadNotifCount = await unreadNotificationCount(me);
    res.locals.unreadMessageCount = await unreadMessageCount(me);

    res.render("message-thread", {
      target,
      profileHref: encodeURIComponent(target.username),
      displayName: target.profile?.displayName ?? target.username,
      messages,
      message: MESSAGES[String(req.query.msg ?? "")] ?? null,
    });
  })
);

router.post(
  "/messages/:username",
  loadTarget,
  requireFriendOrSelf,
  imageUpload.single("file"),
  ah(async (req, res) => {
    const me = req.currentUser!;
    const target = req.targetUser!;
    if (target.id === me.id) return res.status(404).render("notfound", {});

    const parsed = bodySchema.safeParse(req.body.body ?? "");
    if (!parsed.success || (!parsed.data && !req.file)) {
      return res.redirect(`/messages/${encodeURIComponent(target.username)}?msg=invalid`);
    }

    let imagePath: string | undefined;
    if (req.file) {
      try {
        imagePath = await saveImage(req.file.buffer, "message");
      } catch (err) {
        if (err instanceof UploadError) {
          return res.redirect(`/messages/${encodeURIComponent(target.username)}?msg=image`);
        }
        throw err;
      }
    }

    const msg = await prisma.message.create({
      data: { senderId: me.id, receiverId: target.id, body: parsed.data, imagePath },
    });

    emitToUser(target.id, "message:new", {
      id: msg.id,
      fromUserId: me.id,
      fromUsername: me.username,
      fromDisplayName: me.displayName,
      body: msg.body,
      imagePath: msg.imagePath,
      sentAt: msg.sentAt.toISOString(),
    });

    // At most one unread "message" notification per sender — a burst of
    // messages shouldn't flood the home-page notification list.
    const existing = await prisma.notification.findFirst({
      where: {
        userId: target.id,
        type: "message",
        readAt: null,
        payload: { path: ["fromUserId"], equals: me.id },
      },
    });
    if (!existing) {
      await notify(target.id, "message", {
        fromUserId: me.id,
        fromUsername: me.username,
        fromDisplayName: me.displayName,
      });
    }

    res.redirect(`/messages/${encodeURIComponent(target.username)}`);
  })
);

export default router;
