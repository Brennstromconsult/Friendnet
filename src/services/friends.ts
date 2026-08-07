import { prisma } from "../db";

export type RelationshipStatus =
  | "self"
  | "friends"
  | "pending_out" // viewer sent a request, awaiting the other user
  | "pending_in" // the other user sent a request, awaiting the viewer
  | "blocked" // a block exists in either direction — callers must render a generic 404
  | "none"; // includes "declined": the requester may simply try again

export type Relationship = {
  status: RelationshipStatus;
  /** The friendship row behind friends/pending states (accept/decline forms need its id). */
  row: { id: number; requesterId: number; addresseeId: number; status: string } | null;
};

export function pairWhere(aId: number, bId: number) {
  return {
    OR: [
      { requesterId: aId, addresseeId: bId },
      { requesterId: bId, addresseeId: aId },
    ],
  };
}

/**
 * The single source of truth for "what may these two users do to each other".
 * Mutations keep at most one non-blocked row per pair, but both users may hold
 * a blocked row against each other — any blocked row wins.
 */
export async function getRelationship(viewerId: number, otherId: number): Promise<Relationship> {
  if (viewerId === otherId) return { status: "self", row: null };
  const rows = await prisma.friendship.findMany({ where: pairWhere(viewerId, otherId) });

  const blocked = rows.find((r) => r.status === "blocked");
  if (blocked) return { status: "blocked", row: blocked };

  const accepted = rows.find((r) => r.status === "accepted");
  if (accepted) return { status: "friends", row: accepted };

  const pending = rows.find((r) => r.status === "pending");
  if (pending) {
    return {
      status: pending.requesterId === viewerId ? "pending_out" : "pending_in",
      row: pending,
    };
  }
  return { status: "none", row: null };
}

export async function areFriends(aId: number, bId: number): Promise<boolean> {
  return (await getRelationship(aId, bId)).status === "friends";
}

/** Accepted friend ids of a user — for scoping queries that don't need profiles. */
export async function friendIds(userId: number): Promise<number[]> {
  const rows = await prisma.friendship.findMany({
    where: {
      status: "accepted",
      OR: [{ requesterId: userId }, { addresseeId: userId }],
    },
    select: { requesterId: true, addresseeId: true },
  });
  return rows.map((r) => (r.requesterId === userId ? r.addresseeId : r.requesterId));
}

/** Accepted friends of a user, with profiles, for lists. */
export async function listFriends(userId: number) {
  const rows = await prisma.friendship.findMany({
    where: {
      status: "accepted",
      OR: [{ requesterId: userId }, { addresseeId: userId }],
    },
    include: {
      requester: { include: { profile: true } },
      addressee: { include: { profile: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    friendshipId: r.id,
    user: r.requesterId === userId ? r.addressee : r.requester,
  }));
}
