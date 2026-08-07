import { Router } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { getRelationship } from "../services/friends";

const router = Router();

// Keyed per-user; the client also debounces and requires 2+ chars, this just
// caps a scripted scrape of the user list.
const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: false,
  legacyHeaders: false,
  keyGenerator: (req) => (req.currentUser ? `search:${req.currentUser.id}` : (req.ip ?? "anon")),
  handler: (_req, res) => res.status(429).json({ results: [] }),
});

/**
 * Typeahead for adding friends. Returns avatar + name + relationship status
 * only — deliberately no profile URL in the payload, so search can't be used
 * to browse a wall/profile before you're friends (that gate is
 * requireFriendOrSelf, in middleware/privacy.ts).
 */
router.get(
  "/search/users",
  searchLimiter,
  ah(async (req, res) => {
    if (!req.currentUser) return res.status(401).json({ results: [] });
    const me = req.currentUser.id;
    const q = String(req.query.q ?? "").trim().slice(0, 100);
    if (q.length < 2) return res.json({ results: [] });

    const candidates = await prisma.user.findMany({
      where: {
        id: { not: me },
        OR: [
          { username: { contains: q, mode: "insensitive" } },
          { profile: { displayName: { contains: q, mode: "insensitive" } } },
        ],
      },
      include: { profile: true },
      orderBy: { username: "asc" },
      take: 20, // headroom for blocked rows filtered out below
    });

    const relationships = await Promise.all(candidates.map((u) => getRelationship(me, u.id)));

    const results = candidates
      .map((user, i) => ({ user, rel: relationships[i] }))
      .filter(({ rel }) => rel.status !== "blocked")
      .slice(0, 8)
      .map(({ user, rel }) => ({
        username: user.username,
        displayName: user.profile?.displayName ?? user.username,
        avatarPath: user.profile?.avatarPath ?? null,
        status: rel.status,
      }));

    res.json({ results });
  })
);

export default router;
