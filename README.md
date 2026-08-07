# friendnet

**An invite-only, self-hosted social network for you and your friends — styled after 2008-era Facebook.**

Fuck six degrees of separation, let's do one.

friendnet is a small, private social network you run on your own server. No ads,
no algorithm, no data brokers, no third-party requests — just profiles, walls,
photos, and real-time messaging for a group of people who actually know each
other. Registration is invite-only, so nobody joins unless someone lets them in.

It's deliberately built in the spirit of *old* Facebook: profile customization,
a friends list, wall posts, and a bit of personality — not an engagement machine.

---

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/login.jpg" alt="Invite-only login screen" width="260"><br>
      <sub><b>Invite-only login</b> — no open sign-up; you're in only if a member invites you.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/profile-theme.jpg" alt="A fully themed profile" width="260"><br>
      <sub><b>Per-profile theming</b> — custom colours, banner, avatar and info boxes.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/profile-wall.jpg" alt="Profile with friends list and wall" width="260"><br>
      <sub><b>Profiles &amp; walls</b> — friends list, wall posts with text and pictures, likes and comments.</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/messages.jpg" alt="Real-time direct messages" width="260"><br>
      <sub><b>Real-time messaging</b> — 1:1 threads with text and images over WebSockets.</sub>
    </td>
  </tr>
</table>

---

## Features

- **Invite-only registration** — no open sign-up; accounts exist only via invite codes an admin (or member) generates.
- **Profiles & theming** — display name, status, info fields, avatar/banner/background images, a profile song, and per-profile colour themes (that 2008 look).
- **🎲 Auto profile** — one button rolls a random, ridiculous joke persona for your whole profile.
- **Friends & privacy** — friend requests, a friends list, blocking, and privacy-aware profile viewing.
- **Wall posts** — text and/or pictures, with **likes** and **comments**.
- **Newsfeed** — a merged, live-updating home feed of friends' posts and new friendships.
- **Private messaging** — real-time 1:1 threads (text and pictures) over WebSockets.
- **Notifications** — in-app alerts plus optional **Web Push** (OS-level notifications for messages and friend requests).
- **Mobile-friendly** — responsive layout with a bottom tab bar on phones; installable as a PWA.

## Tech stack

Express 4 · TypeScript · EJS (server-side rendering) · Prisma · PostgreSQL 17 ·
Socket.IO · argon2id password hashing · sharp (image processing) · web-push.

Security baked in: server-side sessions, CSRF protection, per-user and per-IP
rate limiting, a strict same-origin Content-Security-Policy, and secure cookies.

---

## Quick start (Docker)

You need a server with **Docker + Docker Compose**, and a **domain name** whose
DNS A record points at that server. The bundled [Caddy](https://caddyserver.com)
automatically obtains and renews a free Let's Encrypt TLS certificate — you don't
manage certs yourself.

```bash
# 1. Get the code
git clone https://github.com/brennstromconsult/friendnet.git
cd friendnet

# 2. Configure
cp .env.example .env
#    Edit .env — set at minimum:
#      DOMAIN, ACME_EMAIL, BASE_URL
#      SESSION_SECRET   (openssl rand -hex 32)
#      DB_PASSWORD      (openssl rand -base64 24)  — also put it in DATABASE_URL
#    Optionally generate VAPID keys for Web Push:  npx web-push generate-vapid-keys

# 3. Launch (builds the app, starts Postgres + app + Caddy)
docker compose up -d --build

# 4. Create the admin account + your first invite code
docker compose exec app node dist/scripts/seed.js
```

That last command prints an **admin username + password once** (save it, then
change it after first login) and an **invite link** of the form
`https://your-domain/register?code=…`. Open it to create your account, then use
the admin invites page to mint codes for your friends.

Registration is **only** reachable with a valid `?code=…` — visiting `/register`
without one returns a 404 by design.

> **First boot:** Caddy needs your domain's DNS to already resolve to the server
> so it can complete the ACME challenge. If TLS doesn't come up immediately,
> give DNS a few minutes and check `docker compose logs caddy`.

### Updating

```bash
git pull
docker compose up -d --build   # database migrations run automatically on start
```

### Backups

Two things hold all state: the Postgres database and the uploads volume.

```bash
# Database
docker compose exec db pg_dump -U friendnet friendnet > friendnet-$(date +%F).sql
# Uploaded images/songs live in the `fn_uploads` Docker volume — back that up too.
```

---

## Bring your own reverse proxy

If you already run nginx / Traefik / Caddy in front of your server, you don't
need the bundled Caddy:

1. Remove the `caddy` service (and the `caddy_data` / `caddy_config` volumes) from `docker-compose.yml`.
2. Publish the app to loopback by adding a port mapping to the `app` service, e.g. `ports: ["127.0.0.1:8082:3000"]`.
3. Point your proxy at `127.0.0.1:8082` and terminate TLS there.

**Important:** the app sets a `Secure` session cookie and trusts
`X-Forwarded-*` in production, so it **must** be served over HTTPS with your
proxy forwarding the `X-Forwarded-Proto: https` header. Served over plain HTTP,
logins will silently fail (the browser drops the secure cookie).

---

## Local development

No Docker or system Postgres needed — `npm run dev` boots an embedded Postgres
(real PG binaries kept in `./.pgdata`, gitignored) and starts the app.

```bash
npm install
npm run dev            # embedded Postgres on :5433, schema synced, app on :3000
npm run seed           # first run: creates admin + prints an invite link
```

App: <http://127.0.0.1:3000> — again, registration only via `/register?code=…`.

---

## Configuration reference

All configuration is environment variables (see [`.env.example`](.env.example)):

| Variable | Purpose |
|---|---|
| `DOMAIN` | Public domain Caddy serves + gets a certificate for |
| `ACME_EMAIL` | Email for Let's Encrypt expiry notices |
| `BASE_URL` | Absolute base for generated links (e.g. invite URLs) — match `DOMAIN` |
| `SESSION_SECRET` | Signs session cookies — generate a fresh random value |
| `DB_PASSWORD` / `DATABASE_URL` | Postgres credentials (same password in both) |
| `ADMIN_USERNAME` / `ADMIN_EMAIL` | Identity for the seeded admin account |
| `VAPID_*` | Optional Web Push keys — leave blank to disable push |

---

## License

[MIT](LICENSE) © Simon Brennström
