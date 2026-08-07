import { Router } from "express";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { getFeed } from "../services/feed";
import { listFriends } from "../services/friends";
import { WALL_MESSAGES } from "../services/wallMessages";

const router = Router();

router.get("/", (req, res) => {
  res.redirect(req.session.userId ? "/home" : "/login");
});

router.get(
  "/home",
  requireAuth,
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const before = new Date(String(req.query.before ?? ""));
    const [friends, pendingCount, notifications, feed] = await Promise.all([
      listFriends(me),
      prisma.friendship.count({ where: { addresseeId: me, status: "pending" } }),
      prisma.notification.findMany({
        where: { userId: me, readAt: null },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      getFeed(me, isNaN(before.getTime()) ? {} : { before }),
    ]);
    res.render("home", {
      friends,
      pendingCount,
      notifications,
      feedItems: feed.items,
      feedNextCursor: feed.nextCursor,
      wallMessage: WALL_MESSAGES[String(req.query.msg ?? "")] ?? null,
    });
  })
);

export default router;
