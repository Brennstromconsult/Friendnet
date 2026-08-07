import type { NextFunction, Request, Response } from "express";
import type { Profile, User } from "@prisma/client";
import { prisma } from "../db";
import { getRelationship, Relationship } from "../services/friends";
import { ah } from "./asyncHandler";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      targetUser?: User & { profile: Profile | null };
      relationship?: Relationship;
    }
  }
}

/**
 * The privacy gate for user-to-user pages. Resolves req.params.username,
 * loads the target user + profile, computes the viewer's relationship, and
 * renders a generic 404 for unknown users and for blocks in either direction
 * (a blocked user must never learn they are blocked). Must run after
 * requireAuth. Downstream handlers get req.targetUser / req.relationship.
 */
export const loadTarget = ah(async (req: Request, res: Response, next: NextFunction) => {
  const username = String(req.params.username ?? "").toLowerCase();
  const user = await prisma.user.findUnique({
    where: { username },
    include: { profile: true },
  });
  if (!user || !user.profile) return res.status(404).render("notfound", {});

  const rel = await getRelationship(req.currentUser!.id, user.id);
  if (rel.status === "blocked") return res.status(404).render("notfound", {});

  req.targetUser = user;
  req.relationship = rel;
  next();
});

/**
 * Stacks on loadTarget: 404 unless the viewer is the target or an accepted
 * friend. Walls and messaging (Phases 5–6) sit behind this.
 */
export function requireFriendOrSelf(req: Request, res: Response, next: NextFunction) {
  const status = req.relationship?.status;
  if (status !== "self" && status !== "friends") {
    return res.status(404).render("notfound", {});
  }
  next();
}
