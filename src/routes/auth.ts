import { randomBytes } from "crypto";
import { Prisma } from "@prisma/client";
import argon2 from "argon2";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../db";
import { ah } from "../middleware/asyncHandler";
import { logAuthFailure } from "../services/authlog";

const router = Router();

const registerSchema = z.object({
  code: z.string().min(1),
  username: z
    .string()
    .regex(/^[a-z0-9_]{3,20}$/, "Username must be 3–20 chars: lowercase letters, digits, underscore."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("That doesn't look like an email address."),
  displayName: z.string().trim().min(1, "Display name is required.").max(50),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters.")
    .max(128, "Password must be at most 128 characters."),
});

// Hash of a random throwaway value, verified against when the username
// doesn't exist — a login attempt costs the same ~argon2 time either way,
// so response timing can't be used to enumerate usernames.
const dummyHash = argon2.hash(randomBytes(16).toString("hex"), { type: argon2.argon2id });

async function findValidInvite(code: string) {
  const invite = await prisma.invite.findUnique({ where: { code } });
  if (!invite || invite.usedBy !== null || invite.expiresAt < new Date()) return null;
  return invite;
}

// Registration is 404 without a valid invite code — invisible to the uninvited.
router.get(
  "/register",
  ah(async (req, res) => {
    const code = String(req.query.code ?? "");
    const invite = code ? await findValidInvite(code) : null;
    if (!invite) return res.status(404).render("notfound", {});
    res.render("register", { code, errors: [], values: {} });
  })
);

router.post(
  "/register",
  ah(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const code = String(req.body.code ?? "");
      if (!(await findValidInvite(code))) return res.status(404).render("notfound", {});
      return res.status(400).render("register", {
        code,
        errors: parsed.error.issues.map((i) => i.message),
        values: req.body,
      });
    }
    const { code, username, email, displayName, password } = parsed.data;

    const invite = await findValidInvite(code);
    if (!invite) return res.status(404).render("notfound", {});

    const existing = await prisma.user.findFirst({
      where: { OR: [{ username }, { email }] },
    });
    if (existing) {
      return res.status(400).render("register", {
        code,
        errors: ["That username or email is already taken."],
        values: req.body,
      });
    }

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    let user;
    try {
      user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            username,
            email,
            passwordHash,
            profile: { create: { displayName } },
          },
        });
        // Atomic claim: only succeeds if the invite is still unused. If a
        // concurrent registration got there first, count is 0 and the
        // transaction (including the user row) rolls back.
        const claimed = await tx.invite.updateMany({
          where: { id: invite.id, usedBy: null },
          data: { usedBy: created.id },
        });
        if (claimed.count === 0) throw new Error("invite-already-used");
        return created;
      });
    } catch (err) {
      if (err instanceof Error && err.message === "invite-already-used") {
        return res.status(404).render("notfound", {});
      }
      // Unique-constraint race: someone claimed the username/email between
      // our availability check and the insert.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        return res.status(400).render("register", {
          code,
          errors: ["That username or email is already taken."],
          values: req.body,
        });
      }
      throw err;
    }

    req.session.regenerate((err) => {
      if (err) return res.redirect("/login");
      req.session.userId = user.id;
      res.redirect("/home");
    });
  })
);

// 5 attempts / 15 min per IP, plus 5 / 15 min per username
const loginIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: false,
  legacyHeaders: false,
  message: "Too many login attempts. Try again in 15 minutes.",
});
const loginUserLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: false,
  legacyHeaders: false,
  keyGenerator: (req) => `user:${String(req.body?.username ?? "").toLowerCase()}`,
  message: "Too many login attempts for this account. Try again in 15 minutes.",
});

router.get("/login", (req, res) => {
  if (req.session.userId) return res.redirect("/home");
  res.render("login", { error: null });
});

router.post(
  "/login",
  loginIpLimiter,
  loginUserLimiter,
  ah(async (req, res) => {
    const username = String(req.body.username ?? "").toLowerCase();
    const password = String(req.body.password ?? "");

    const user = await prisma.user.findUnique({ where: { username } });
    const ok = (await argon2.verify(user?.passwordHash ?? (await dummyHash), password)) && !!user;
    if (!ok) {
      await logAuthFailure(req.ip, username);
      return res.status(401).render("login", { error: "Wrong username or password." });
    }

    req.session.regenerate((err) => {
      if (err) return res.status(500).render("login", { error: "Session error, try again." });
      req.session.userId = user.id;
      prisma.user
        .update({ where: { id: user.id }, data: { lastSeenAt: new Date() } })
        .catch(() => {});
      res.redirect("/home");
    });
  })
);

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
});

export default router;
