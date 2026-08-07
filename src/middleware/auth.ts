import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db";
import { unreadMessageCount, unreadNotificationCount } from "../services/notify";

export type CurrentUser = {
  id: number;
  username: string;
  isAdmin: boolean;
  displayName: string;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      currentUser?: CurrentUser;
    }
  }
}

/** Attaches req.currentUser (and res.locals.currentUser) if logged in. */
export async function loadUser(req: Request, res: Response, next: NextFunction) {
  res.locals.currentPath = req.path;
  res.locals.currentUser = null;
  res.locals.unreadNotifCount = 0;
  res.locals.unreadMessageCount = 0;
  if (req.session.userId) {
    const user = await prisma.user.findUnique({
      where: { id: req.session.userId },
      include: { profile: true },
    });
    if (user) {
      req.currentUser = {
        id: user.id,
        username: user.username,
        isAdmin: user.isAdmin,
        displayName: user.profile?.displayName ?? user.username,
      };
      res.locals.currentUser = req.currentUser;
      res.locals.unreadNotifCount = await unreadNotificationCount(user.id);
      res.locals.unreadMessageCount = await unreadMessageCount(user.id);
    } else {
      req.session.userId = undefined;
    }
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.currentUser) return res.redirect("/login");
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.currentUser?.isAdmin) return res.status(404).render("notfound", {});
  next();
}
