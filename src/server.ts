import "./env";
import http from "http";
import { createApp } from "./app";
import { initRealtime } from "./realtime";
import { sessionMiddleware } from "./sessionMiddleware";

const PORT = Number(process.env.PORT ?? 3000);
// Local dev binds loopback only; the Docker container sets HOST=0.0.0.0 so
// the reverse proxy on the compose network can reach it.
const HOST = process.env.HOST ?? "127.0.0.1";

const app = createApp();
const server = http.createServer(app);
initRealtime(server, sessionMiddleware());

server.listen(PORT, HOST, () => {
  console.log(`friendnet listening on http://${HOST}:${PORT}`);
});
