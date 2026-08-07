import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  p256dh: z.string().min(1),
  auth: z.string().min(1),
});

/**
 * Save a browser's push subscription — fetch()-only JSON endpoint, same
 * style as wall.ts's like/unlike. `endpoint` is the browser-assigned unique
 * key for one subscription (one per device/browser install), so this is a
 * upsert rather than a plain create: re-enabling on the same device after a
 * prior subscribe should update, not collide on the unique constraint.
 */
router.post(
  "/push/subscribe",
  ah(async (req, res) => {
    const parsed = subscribeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "invalid subscription" });
    const { endpoint, p256dh, auth } = parsed.data;
    const me = req.currentUser!;

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { userId: me.id, endpoint, p256dh, auth, userAgent: req.get("user-agent") ?? null },
      update: { userId: me.id, p256dh, auth, userAgent: req.get("user-agent") ?? null },
    });

    res.json({ ok: true });
  })
);

/**
 * Drop a subscription — scoped to the current user (not just the endpoint)
 * so one account can't blind-delete another's row even though endpoints are
 * unguessable random strings from the browser's push service.
 */
router.post(
  "/push/unsubscribe",
  ah(async (req, res) => {
    const endpoint = String(req.body.endpoint ?? "");
    if (!endpoint) return res.status(400).json({ error: "missing endpoint" });
    const me = req.currentUser!;

    await prisma.pushSubscription.deleteMany({ where: { endpoint, userId: me.id } });

    res.json({ ok: true });
  })
);

export default router;
