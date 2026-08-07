import { Router } from "express";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { loadTarget } from "../middleware/privacy";
import { CommentItem, getCommentsForPosts } from "../services/comments";
import { listFriends } from "../services/friends";
import { getLikeSummaries, LikeSummary } from "../services/likes";
import { unreadNotificationCount } from "../services/notify";
import {
  allBoxes,
  bodyBackground,
  bodyPatternClass,
  boxHasContent,
  parseFields,
  parseTheme,
  RELATIONSHIP_LABELS,
  themeCss,
} from "../services/profileTheme";
import { WALL_MESSAGES } from "../services/wallMessages";

const router = Router();

router.use(requireAuth);

// loadTarget 404s unknown users and blocks (either direction). Non-friends get
// a limited, unthemed card with an add-friend button; the full themed profile
// is friends/self only.
router.get(
  "/profile/:username",
  loadTarget,
  ah(async (req, res) => {
    const rel = req.relationship!;
    const target = req.targetUser!;
    const profile = target.profile!;
    const full = rel.status === "self" || rel.status === "friends";

    if (!full) {
      return res.render("profile", {
        profileUser: target,
        profile,
        rel,
        full,
        theme: null,
      });
    }

    const theme = parseTheme(profile.theme);
    const fields = parseFields(profile.fields);
    const hidden = new Set(theme.hiddenBoxes);
    const boxes = allBoxes(theme).filter(
      (b) => !hidden.has(b.key) && boxHasContent(b.key, fields, theme)
    );
    const friends = await listFriends(target.id);
    const tab = req.query.tab === "info" ? "info" : "wall";

    let wallPosts: Awaited<ReturnType<typeof loadWall>> = [];
    let likeSummaries = new Map<number, LikeSummary>();
    let commentLists = new Map<number, CommentItem[]>();
    if (tab === "wall") {
      wallPosts = await loadWall(target.id);
      [likeSummaries, commentLists] = await Promise.all([
        getLikeSummaries(
          wallPosts.map((p) => p.id),
          req.currentUser!.id
        ),
        getCommentsForPosts(
          wallPosts.map((p) => p.id),
          req.currentUser!.id
        ),
      ]);
      // Looking at your own wall is the read receipt for wall_post notifications.
      if (rel.status === "self") {
        await prisma.notification.updateMany({
          where: { userId: target.id, type: "wall_post", readAt: null },
          data: { readAt: new Date() },
        });
        res.locals.unreadNotifCount = await unreadNotificationCount(target.id);
      }
    }

    res.render("profile", {
      profileUser: target,
      profile,
      rel,
      full,
      theme,
      fields,
      boxes,
      wallPosts,
      likeSummaries,
      commentLists,
      wallMessage: WALL_MESSAGES[String(req.query.msg ?? "")] ?? null,
      friends: friends.slice(0, 6),
      friendCount: friends.length,
      tab,
      relationshipLabels: RELATIONSHIP_LABELS,
      themeStyle: themeCss(theme),
      bodyStyle: bodyBackground(theme),
      bodyClass: bodyPatternClass(theme),
    });
  })
);

/** Newest-first wall posts with each author's profile (for name + link). */
function loadWall(wallOwnerId: number) {
  return prisma.wallPost.findMany({
    where: { wallOwnerId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { author: { include: { profile: true } } },
  });
}

export default router;
