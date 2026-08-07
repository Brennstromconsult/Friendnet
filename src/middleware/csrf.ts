import { randomBytes } from "crypto";
import type { NextFunction, Request, Response } from "express";

declare module "express-session" {
  interface SessionData {
    userId?: number;
    csrfToken?: string;
  }
}

export function csrf(req: Request, res: Response, next: NextFunction) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = randomBytes(24).toString("hex");
  }
  res.locals.csrfToken = req.session.csrfToken;

  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    // Multipart forms put the token in the query string: their body isn't
    // parsed until multer runs, which is after this check. Strict equality
    // means a ?_csrf=[] array can never pass.
    const submitted = (req.body ?? {})._csrf ?? req.query._csrf;
    if (submitted !== req.session.csrfToken) {
      return res.status(403).render("error", {
        title: "Invalid request",
        message: "Your session expired or the form was tampered with. Go back and try again.",
      });
    }
  }
  next();
}
