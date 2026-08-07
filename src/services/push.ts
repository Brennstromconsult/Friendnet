import webpush from "web-push";
import { prisma } from "../db";

// Web Push is optional — only enabled when a full VAPID keypair + subject are
// configured (see .env.example). Generate with `npx web-push generate-vapid-keys`.
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT ?? "mailto:admin@example.com",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

export type PushPayload = { title: string; body: string; url: string };

/**
 * Fire-and-forget OS-level push to every device a user has subscribed on
 * (phone + laptop, etc.). Best-effort like emitToUser — errors here must
 * never break the notification flow that triggered it. A 404/410 response is
 * the Push API's standard "this subscription is dead" signal (browser
 * reinstalled, permission revoked, endpoint expired) — that row is deleted
 * so we stop wasting sends on it.
 */
export async function sendPush(userId: number, payload: PushPayload) {
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return;

  const subs = await prisma.pushSubscription.findMany({ where: { userId } });
  const body = JSON.stringify(payload);

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          body
        );
      } catch (err) {
        const statusCode = (err as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
        } else {
          console.error("push send failed", sub.id, err);
        }
      }
    })
  );
}
