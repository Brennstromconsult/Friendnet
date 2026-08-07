import { Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { loadTarget, requireFriendOrSelf } from "../middleware/privacy";
import { getCommentsForPost } from "../services/comments";
import { publishWallPost } from "../services/feed";
import { getRelationship } from "../services/friends";
import { getLikeSummary } from "../services/likes";
import { notify } from "../services/notify";
import { deleteUpload, imageUpload, saveImage, UploadError } from "../services/uploads";

const router = Router();

router.use(requireAuth);

const bodySchema = z.string().trim().max(1000);
const commentBodySchema = z.string().trim().min(1).max(500);

/**
 * Write on a friend's wall (or your own). Friendship is enforced by the
 * loadTarget + requireFriendOrSelf stack — strangers and blocks in either
 * direction get the generic 404, same as messaging. A post needs text or a
 * picture (or both) — only a fully empty post is rejected.
 */
router.post(
  "/wall/:username",
  loadTarget,
  requireFriendOrSelf,
  imageUpload.single("file"),
  ah(async (req, res) => {
    const me = req.currentUser!;
    const target = req.targetUser!;
    // The home-page composer posts to your own wall but wants to land back
    // on the feed, not your profile — a fixed "home" enum, not an arbitrary
    // redirect target, so this can't become an open redirect.
    const back =
      req.body.from === "home" && target.id === me.id
        ? "/home"
        : `/profile/${encodeURIComponent(target.username)}`;

    const parsed = bodySchema.safeParse(req.body.body ?? "");
    if (!parsed.success || (!parsed.data && !req.file)) {
      return res.redirect(`${back}?msg=wallinvalid`);
    }

    let imagePath: string | undefined;
    if (req.file) {
      try {
        imagePath = await saveImage(req.file.buffer, "wallpost");
      } catch (err) {
        if (err instanceof UploadError) return res.redirect(`${back}?msg=wallimage`);
        throw err;
      }
    }

    const newPost = await prisma.wallPost.create({
      data: { wallOwnerId: target.id, authorId: me.id, body: parsed.data, imagePath },
    });
    await publishWallPost(target.id, me.id);

    // Writing on your own wall shouldn't notify you. Like messages, at most
    // one unread wall_post notification per author — a burst of posts
    // shouldn't flood the home-page notification list.
    if (target.id !== me.id) {
      const existing = await prisma.notification.findFirst({
        where: {
          userId: target.id,
          type: "wall_post",
          readAt: null,
          payload: { path: ["fromUserId"], equals: me.id },
        },
      });
      if (!existing) {
        await notify(target.id, "wall_post", {
          fromUserId: me.id,
          fromUsername: me.username,
          fromDisplayName: me.displayName,
          wallPostId: newPost.id,
          wallOwnerUsername: target.username,
        });
      }
    }

    res.redirect(back);
  })
);

/** Delete a wall post — allowed for the wall owner and the author, 404 for everyone else. */
router.post(
  "/wall/delete/:id",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const id = Number(req.params.id);
    const post = Number.isInteger(id)
      ? await prisma.wallPost.findUnique({ where: { id }, include: { wallOwner: true } })
      : null;
    if (!post || (post.wallOwnerId !== me && post.authorId !== me)) {
      return res.status(404).render("notfound", {});
    }
    await prisma.$transaction([
      prisma.like.deleteMany({ where: { wallPostId: post.id } }),
      prisma.comment.deleteMany({ where: { wallPostId: post.id } }),
      prisma.wallPost.delete({ where: { id: post.id } }),
    ]);
    await deleteUpload(post.imagePath);
    res.redirect(`/profile/${encodeURIComponent(post.wallOwner.username)}`);
  })
);

/**
 * Like/unlike a wall post — fetch()-only JSON endpoints (not the
 * redirect-based style above). Anonymous requests never reach these
 * handlers (the router-level requireAuth above redirects first). Audience
 * is identical to who can already view/post to that wall (friends of the
 * wall owner, or the wall owner themself).
 */
router.post(
  "/wall/like/:id",
  ah(async (req, res) => {
    const me = req.currentUser!;
    const id = Number(req.params.id);
    const post = Number.isInteger(id)
      ? await prisma.wallPost.findUnique({ where: { id }, include: { wallOwner: true } })
      : null;
    if (!post) return res.status(404).json({ error: "not found" });

    const rel = await getRelationship(me.id, post.wallOwnerId);
    if (rel.status !== "self" && rel.status !== "friends") {
      return res.status(404).json({ error: "not found" });
    }

    let created = true;
    try {
      await prisma.like.create({ data: { wallPostId: post.id, userId: me.id } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        created = false; // already liked — idempotent
      } else {
        throw err;
      }
    }

    // At most one unread wall_like notification per liker, same anti-flood
    // pattern as wall_post/message. A like is about the content, so the
    // author is notified — not necessarily the wall owner.
    if (created && post.authorId !== me.id) {
      const existing = await prisma.notification.findFirst({
        where: {
          userId: post.authorId,
          type: "wall_like",
          readAt: null,
          payload: { path: ["fromUserId"], equals: me.id },
        },
      });
      if (!existing) {
        await notify(post.authorId, "wall_like", {
          fromUserId: me.id,
          fromUsername: me.username,
          fromDisplayName: me.displayName,
          wallPostId: post.id,
          wallOwnerUsername: post.wallOwner.username,
        });
      }
    }

    res.json(await getLikeSummary(post.id, me.id));
  })
);

router.post(
  "/wall/unlike/:id",
  ah(async (req, res) => {
    const me = req.currentUser!;
    const id = Number(req.params.id);
    const post = Number.isInteger(id)
      ? await prisma.wallPost.findUnique({ where: { id }, include: { wallOwner: true } })
      : null;
    if (!post) return res.status(404).json({ error: "not found" });

    const rel = await getRelationship(me.id, post.wallOwnerId);
    if (rel.status !== "self" && rel.status !== "friends") {
      return res.status(404).json({ error: "not found" });
    }

    await prisma.like.deleteMany({ where: { wallPostId: post.id, userId: me.id } });
    res.json(await getLikeSummary(post.id, me.id));
  })
);

/**
 * Add a comment — same fetch()-only JSON style and audience gate as
 * like/unlike above. Unlike a wall post, an empty comment is rejected
 * outright rather than requiring text-or-picture.
 */
router.post(
  "/wall/comment/:id",
  ah(async (req, res) => {
    const me = req.currentUser!;
    const id = Number(req.params.id);
    const post = Number.isInteger(id)
      ? await prisma.wallPost.findUnique({ where: { id }, include: { wallOwner: true } })
      : null;
    if (!post) return res.status(404).json({ error: "not found" });

    const rel = await getRelationship(me.id, post.wallOwnerId);
    if (rel.status !== "self" && rel.status !== "friends") {
      return res.status(404).json({ error: "not found" });
    }

    const parsed = commentBodySchema.safeParse(req.body.body ?? "");
    if (!parsed.success) return res.status(400).json({ error: "invalid comment" });

    await prisma.comment.create({ data: { wallPostId: post.id, userId: me.id, body: parsed.data } });

    // Same anti-flood pattern as wall_like: at most one unread wall_comment
    // notification per commenter. The post author is notified, not
    // necessarily the wall owner — same reasoning as likes.
    if (post.authorId !== me.id) {
      const existing = await prisma.notification.findFirst({
        where: {
          userId: post.authorId,
          type: "wall_comment",
          readAt: null,
          payload: { path: ["fromUserId"], equals: me.id },
        },
      });
      if (!existing) {
        await notify(post.authorId, "wall_comment", {
          fromUserId: me.id,
          fromUsername: me.username,
          fromDisplayName: me.displayName,
          wallPostId: post.id,
          wallOwnerUsername: post.wallOwner.username,
        });
      }
    }

    res.json({ comments: await getCommentsForPost(post.id, me.id) });
  })
);

/** Delete a comment — allowed for the comment author, wall owner, and post author. */
router.post(
  "/wall/comment/delete/:id",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const id = Number(req.params.id);
    const comment = Number.isInteger(id)
      ? await prisma.comment.findUnique({ where: { id }, include: { wallPost: true } })
      : null;
    if (
      !comment ||
      (comment.userId !== me && comment.wallPost.wallOwnerId !== me && comment.wallPost.authorId !== me)
    ) {
      return res.status(404).json({ error: "not found" });
    }
    await prisma.comment.delete({ where: { id: comment.id } });
    res.json({ comments: await getCommentsForPost(comment.wallPostId, me) });
  })
);

export default router;
