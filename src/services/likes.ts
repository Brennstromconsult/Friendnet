import { prisma } from "../db";

export type LikeSummary = { count: number; likedByMe: boolean; names: string[] };

/**
 * Batched like summaries for a page/feed of wall posts — one query instead
 * of one per post. `names` is capped at the 3 most recent likers, with the
 * viewer's own entry (if present) swapped to "You" and moved first, done
 * here so neither the SSR views nor the like/unlike JSON response need to
 * repeat that substitution.
 */
export async function getLikeSummaries(
  postIds: number[],
  viewerId: number
): Promise<Map<number, LikeSummary>> {
  const map = new Map<number, LikeSummary>();
  // Every requested post gets an entry, even with zero likes — callers
  // (views, the like/unlike JSON response) can rely on .get(id) never
  // being undefined instead of each having to remember a fallback.
  for (const id of postIds) map.set(id, { count: 0, likedByMe: false, names: [] });
  if (!postIds.length) return map;

  const rows = await prisma.like.findMany({
    where: { wallPostId: { in: postIds } },
    include: { user: { include: { profile: true } } },
    orderBy: { createdAt: "desc" },
  });

  const grouped = new Map<number, typeof rows>();
  for (const row of rows) {
    const list = grouped.get(row.wallPostId);
    if (list) list.push(row);
    else grouped.set(row.wallPostId, [row]);
  }

  for (const [postId, likes] of grouped) {
    const likedByMe = likes.some((l) => l.userId === viewerId);
    const others = likes
      .filter((l) => l.userId !== viewerId)
      .map((l) => l.user.profile?.displayName ?? l.user.username);
    const names = (likedByMe ? ["You", ...others] : others).slice(0, 3);
    map.set(postId, { count: likes.length, likedByMe, names });
  }

  return map;
}

export async function getLikeSummary(postId: number, viewerId: number): Promise<LikeSummary> {
  const map = await getLikeSummaries([postId], viewerId);
  return map.get(postId)!;
}
