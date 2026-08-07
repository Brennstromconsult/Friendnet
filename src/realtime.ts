import type { Server as HttpServer } from "http";
import type { RequestHandler } from "express";
import type { Session, SessionData } from "express-session";
import { Server as SocketIOServer } from "socket.io";

let io: SocketIOServer | null = null;

/**
 * Attaches Socket.IO to the HTTP server. The express session middleware runs
 * on the handshake request, so a socket belongs to whoever the session cookie
 * says — no tokens, no client-supplied identity. Unauthenticated sockets are
 * refused. Each socket joins room `user:<id>`; emitToUser targets it.
 */
export function initRealtime(server: HttpServer, session: RequestHandler) {
  io = new SocketIOServer(server);
  io.engine.use(session);
  io.use((socket, next) => {
    const sess = (socket.request as { session?: Session & Partial<SessionData> }).session;
    if (!sess?.userId) return next(new Error("unauthorized"));
    socket.data.userId = sess.userId;
    next();
  });
  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
  });
  return io;
}

/**
 * Fire-and-forget push to one user's open tabs. A no-op when the socket
 * server isn't running (scripts, tests) or the user is offline — the DB row
 * written alongside every emit is what offline users see on next page load.
 */
export function emitToUser(userId: number, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload);
}

/** Same as emitToUser, fanned out to several recipients (duplicates collapsed). */
export function emitToUsers(userIds: number[], event: string, payload: unknown) {
  for (const userId of new Set(userIds)) emitToUser(userId, event, payload);
}
