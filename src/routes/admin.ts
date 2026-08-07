import { randomBytes } from "crypto";
import { Router } from "express";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { requireAdmin, requireAuth } from "../middleware/auth";

const router = Router();

router.use(requireAuth, requireAdmin);

router.get(
  "/admin/invites",
  ah(async (req, res) => {
  const invites = await prisma.invite.findMany({
    orderBy: { createdAt: "desc" },
    include: { creator: { select: { username: true } } },
  });
  const usedByIds = invites.map((i) => i.usedBy).filter((v): v is number => v !== null);
  const usedByUsers = await prisma.user.findMany({
    where: { id: { in: usedByIds } },
    select: { id: true, username: true },
  });
  const usedByMap = new Map(usedByUsers.map((u) => [u.id, u.username]));
  res.render("invites", { invites, usedByMap, baseUrl: process.env.BASE_URL ?? "" });
  })
);

router.post(
  "/admin/invites",
  ah(async (req, res) => {
    const code = randomBytes(9).toString("base64url");
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    await prisma.invite.create({
      data: { code, createdBy: req.currentUser!.id, expiresAt },
    });
    res.redirect("/admin/invites");
  })
);

export default router;
