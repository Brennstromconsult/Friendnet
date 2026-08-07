import { prisma } from "../db";
import { emitToUsers } from "../realtime";
import { CommentItem, getCommentsForPosts } from "./comments";
import { friendIds } from "./friends";
import { getLikeSummaries, LikeSummary } from "./likes";

type PersonRef = { username: string; displayName: string };

export type FeedItem =
  | {
      kind: "wall_post";
      id: string;
      createdAt: Date;
      postId: number;
      wallOwner: PersonRef;
      author: PersonRef;
      body: string;
      imagePath: string | null;
      likes: LikeSummary;
      comments: CommentItem[];
      canDelete: boolean;
    }
  | {
      kind: "friendship";
      id: string;
      createdAt: Date;
      a: PersonRef;
      b: PersonRef;
    };

function personRef(user: { username: string; profile: { displayName: string } | null }): PersonRef {
  return { username: user.username, displayName: user.profile ? user.profile.displayName : user.username };
}

/**
 * Merged, viewer-scoped activity feed: wall posts on a wall the viewer can
 * see (their own, or a friend's — same reach as the requireFriendOrSelf
 * wall gate) plus friendships that formed between the viewer's friends (or
 * the viewer themself). Taking `limit` from each source stream before
 * merging is sufficient — the true top-`limit` merged result can never
 * contain an item ranked beyond `limit` within its own stream.
 */
export async function getFeed(viewerId: number, opts: { before?: Date } = {}, limit = 20) {
  const scopeIds = [...(await friendIds(viewerId)), viewerId];
  const cursor = opts.before ? { createdAt: { lt: opts.before } } : {};

  const [posts, friendships] = await Promise.all([
    prisma.wallPost.findMany({
      where: { wallOwnerId: { in: scopeIds }, ...cursor },
      include: {
        author: { include: { profile: true } },
        wallOwner: { include: { profile: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.friendship.findMany({
      where: {
        status: "accepted",
        OR: [{ requesterId: { in: scopeIds } }, { addresseeId: { in: scopeIds } }],
        ...cursor,
      },
      include: {
        requester: { include: { profile: true } },
        addressee: { include: { profile: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
  ]);

  const [likeSummaries, commentLists] = await Promise.all([
    getLikeSummaries(
      posts.map((p) => p.id),
      viewerId
    ),
    getCommentsForPosts(
      posts.map((p) => p.id),
      viewerId
    ),
  ]);

  const items: FeedItem[] = [
    ...posts.map(
      (p): FeedItem => ({
        kind: "wall_post",
        id: `wp-${p.id}`,
        createdAt: p.createdAt,
        postId: p.id,
        wallOwner: personRef(p.wallOwner),
        author: personRef(p.author),
        body: p.body,
        imagePath: p.imagePath,
        likes: likeSummaries.get(p.id)!,
        comments: commentLists.get(p.id)!,
        canDelete: p.wallOwnerId === viewerId || p.authorId === viewerId,
      })
    ),
    ...friendships.map(
      (f): FeedItem => ({
        kind: "friendship",
        id: `fs-${f.id}`,
        createdAt: f.createdAt,
        a: personRef(f.requester),
        b: personRef(f.addressee),
      })
    ),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);

  const nextCursor = items.length === limit ? items[items.length - 1].createdAt : null;
  return { items, nextCursor };
}

/** Fire-and-forget live nudge to everyone who'd see this post in their feed. */
export async function publishWallPost(wallOwnerId: number, _authorId: number) {
  const recipients = [...(await friendIds(wallOwnerId)), wallOwnerId];
  emitToUsers(recipients, "feed:new", {});
}

/** Fire-and-forget live nudge to everyone who'd see this friendship in their feed. */
export async function publishFriendship(aId: number, bId: number) {
  const [aFriends, bFriends] = await Promise.all([friendIds(aId), friendIds(bId)]);
  emitToUsers([...aFriends, ...bFriends, aId, bId], "feed:new", {});
}
