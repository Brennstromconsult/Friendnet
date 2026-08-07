import { prisma } from "../db";
import { emitToUser } from "../realtime";
import { sendPush } from "./push";

export type NotificationType =
  | "friend_request"
  | "friend_accept"
  | "message"
  | "wall_post"
  | "wall_like"
  | "wall_comment";

/**
 * The one place notifications are created. The DB row is the source of truth
 * (offline users see it as a badge on next page load); the Socket.IO emit is
 * a best-effort live push to whoever has a tab open.
 */
/**
 * Unread-notification count for the bell badge. Excludes type "message" —
 * unread messages get their own dedicated inbox badge (unreadMessageCount
 * below) so a new message isn't double-counted in two places at once.
 * Routes that mark notifications read must re-set res.locals.unreadNotifCount
 * from this after the update, or the badge rendered on that very response is
 * stale (loadUser computed it before the route ran).
 */
export function unreadNotificationCount(userId: number) {
  return prisma.notification.count({ where: { userId, readAt: null, type: { not: "message" } } });
}

/**
 * Unread-message count for the inbox badge. Reads Message.readAt directly
 * (the same field the read-receipt/thread-view logic already maintains)
 * rather than the "message" notification rows, since those are deduped
 * per-sender for the notification list and don't reflect a true unread
 * count. Same re-set-after-marking-read rule as unreadNotificationCount.
 */
export function unreadMessageCount(userId: number) {
  return prisma.message.count({ where: { receiverId: userId, readAt: null } });
}

// Push (OS-level, phone/desktop) only fires for these — the highest-value,
// lowest-noise types. Wall posts/likes/comments stay in-app-only (bell
// badge), Simon's explicit call to avoid notification fatigue in what's
// otherwise a small friend-group feed.
const PUSH_COPY: Partial<
  Record<NotificationType, (fromDisplayName: string, fromUsername: string) => { title: string; body: string; url: string }>
> = {
  message: (name, username) => ({
    title: "New message",
    body: `${name} sent you a message`,
    url: `/messages/${username}`,
  }),
  friend_request: (name) => ({
    title: "Friend request",
    body: `${name} wants to be friends`,
    url: "/friends",
  }),
  friend_accept: (name) => ({
    title: "Friend request accepted",
    body: `${name} accepted your friend request`,
    url: "/friends",
  }),
};

export async function notify(
  userId: number,
  type: NotificationType,
  payload: {
    fromUserId: number;
    fromUsername: string;
    fromDisplayName: string;
    // Wall types carry the target post so the notification can deep-link to
    // it (/profile/<wallOwnerUsername>#post-<wallPostId>) instead of dumping
    // the reader at the top of a wall. Optional: friend/message types omit
    // them, and pre-existing rows won't have them (the view falls back).
    wallPostId?: number;
    wallOwnerUsername?: string;
  }
) {
  const row = await prisma.notification.create({ data: { userId, type, payload } });
  emitToUser(userId, "notification:new", {
    id: row.id,
    type,
    payload,
    createdAt: row.createdAt.toISOString(),
  });

  const copy = PUSH_COPY[type]?.(payload.fromDisplayName, payload.fromUsername);
  if (copy) void sendPush(userId, copy);
}
