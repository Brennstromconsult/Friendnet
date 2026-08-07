import { prisma } from "../db";

export type CommentItem = {
  id: number;
  body: string;
  authorUsername: string;
  authorDisplayName: string;
  createdAt: Date;
  canDelete: boolean;
};

/**
 * Batched comment lists for a page/feed of wall posts — one query instead
 * of one per post, same pattern as getLikeSummaries. Oldest-first (reading
 * order), unlike likes which don't have an inherent order.
 */
export async function getCommentsForPosts(
  postIds: number[],
  viewerId: number
): Promise<Map<number, CommentItem[]>> {
  const map = new Map<number, CommentItem[]>();
  // Every requested post gets an entry, even with zero comments — callers
  // can rely on .get(id) never being undefined instead of each having to
  // remember a fallback.
  for (const id of postIds) map.set(id, []);
  if (!postIds.length) return map;

  const rows = await prisma.comment.findMany({
    where: { wallPostId: { in: postIds } },
    include: {
      user: { include: { profile: true } },
      wallPost: { select: { wallOwnerId: true, authorId: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  for (const row of rows) {
    map.get(row.wallPostId)!.push({
      id: row.id,
      body: row.body,
      authorUsername: row.user.username,
      authorDisplayName: row.user.profile?.displayName ?? row.user.username,
      createdAt: row.createdAt,
      // Same audience as who can delete the post itself, plus the commenter.
      canDelete:
        row.userId === viewerId ||
        row.wallPost.wallOwnerId === viewerId ||
        row.wallPost.authorId === viewerId,
    });
  }

  return map;
}

export async function getCommentsForPost(postId: number, viewerId: number): Promise<CommentItem[]> {
  const map = await getCommentsForPosts([postId], viewerId);
  return map.get(postId)!;
}
