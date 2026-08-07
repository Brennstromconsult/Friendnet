import { Router } from "express";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

/**
 * Full notification list, newest first. Viewing the page is the read receipt:
 * everything unread is marked read, but this response still renders those
 * items with a "new" marker (their pre-update state), so the visit that
 * clears the badge also shows what it was for.
 */
router.get(
  "/notifications",
  ah(async (req, res) => {
    const me = req.currentUser!.id;
    const notifications = await prisma.notification.findMany({
      where: { userId: me },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    await prisma.notification.updateMany({
      where: { userId: me, readAt: null },
      data: { readAt: new Date() },
    });
    res.locals.unreadNotifCount = 0;
    res.render("notifications", { notifications });
  })
);

export default router;
