import connectPgSimple from "connect-pg-simple";
import type { RequestHandler } from "express";
import session from "express-session";
import { pgPool } from "./db";

const PgSession = connectPgSimple(session);

let mw: RequestHandler | null = null;

/**
 * One shared session middleware instance: Express uses it for every request,
 * and Socket.IO runs it on the handshake so sockets authenticate from the
 * same cookie. Built lazily so SESSION_SECRET is read after env.ts loads.
 */
export function sessionMiddleware(): RequestHandler {
  if (!mw) {
    mw = session({
      store: new PgSession({ pool: pgPool, tableName: "session" }),
      secret: process.env.SESSION_SECRET!,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 30 * 24 * 60 * 60 * 1000,
      },
    });
  }
  return mw;
}
