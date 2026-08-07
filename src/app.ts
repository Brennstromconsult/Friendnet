import express from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import path from "path";
import { ah } from "./middleware/asyncHandler";
import { loadUser } from "./middleware/auth";
import { csrf } from "./middleware/csrf";
import adminRoutes from "./routes/admin";
import authRoutes from "./routes/auth";
import friendsRoutes from "./routes/friends";
import homeRoutes from "./routes/home";
import messagesRoutes from "./routes/messages";
import notificationsRoutes from "./routes/notifications";
import profileRoutes from "./routes/profile";
import profileEditRoutes from "./routes/profileEdit";
import pushRoutes from "./routes/push";
import searchRoutes from "./routes/search";
import wallRoutes from "./routes/wall";
import { sessionMiddleware } from "./sessionMiddleware";

export function createApp() {
  const app = express();

  app.set("view engine", "ejs");
  app.set("views", path.join(process.cwd(), "src", "views"));
  app.disable("x-powered-by");
  if (process.env.NODE_ENV === "production") app.set("trust proxy", 1); // behind an HTTPS-terminating reverse proxy (e.g. the bundled Caddy)

  // Baseline security headers set by the app itself, so protection doesn't
  // depend solely on the reverse proxy's config. CSP notes: all scripts are
  // same-origin files (no inline handlers anywhere); 'unsafe-inline' styles
  // are required by the profile theme <style> block and body style attribute;
  // data: images are the tile patterns in patterns.css.
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
        "img-src 'self' data:; media-src 'self'; connect-src 'self' ws: wss:; " +
        "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"
    );
    next();
  });

  app.use(express.static(path.join(process.cwd(), "public")));
  // Re-encoded images / verified mp3s under random names; content types come
  // from the extension we assigned, and nosniff keeps browsers honest.
  app.use(
    "/uploads",
    express.static(path.join(process.cwd(), "uploads"), {
      maxAge: "365d",
      immutable: true,
      setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
    })
  );
  app.use(express.urlencoded({ extended: false }));

  // Before the session middleware: uptime pings must not create session rows
  app.get("/healthz", (_req, res) => {
    res.type("text").send("ok");
  });

  // Shared with the Socket.IO handshake — see sessionMiddleware.ts
  app.use(sessionMiddleware());

  // loadUser first: csrf renders the error view, which needs currentUser
  app.use(ah(loadUser));
  app.use(csrf);

  // Per-user cap on ALL authenticated writes (messages, wall, friend
  // requests, profile saves…): far above human speed, low enough that a
  // scripted spam loop dies quickly. Anonymous POSTs are skipped — login has
  // its own stricter limiters and register is invite-gated.
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      limit: 30,
      standardHeaders: false,
      legacyHeaders: false,
      skip: (req) => req.method !== "POST" || !req.currentUser,
      keyGenerator: (req) => `user:${req.currentUser!.id}`,
      handler: (_req, res) =>
        res.status(429).render("error", {
          title: "Slow down",
          message: "Too many actions in a short time. Wait a minute and try again.",
        }),
    })
  );

  app.use(homeRoutes);
  app.use(authRoutes);
  app.use(profileEditRoutes); // before profileRoutes: /profile/edit must not match /profile/:username
  app.use(profileRoutes);
  app.use(friendsRoutes);
  app.use(searchRoutes);
  app.use(messagesRoutes);
  app.use(wallRoutes);
  app.use(notificationsRoutes);
  app.use(pushRoutes);
  app.use(adminRoutes);

  app.use((_req, res) => res.status(404).render("notfound", {}));

  app.use((err: Error, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).render("error", {
        title: "Upload failed",
        message:
          err.code === "LIMIT_FILE_SIZE"
            ? "That file is too large (images: 20 MB max, songs: 8 MB max)."
            : "The upload couldn't be processed. Go back and try again.",
      });
    }
    next(err);
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).render("error", {
      title: "Something broke",
      message: "An unexpected error occurred. It has been logged.",
    });
  });

  return app;
}
