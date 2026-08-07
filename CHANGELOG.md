# Changelog

All notable changes to friendnet are documented here. This project follows
[Semantic Versioning](https://semver.org).

## [0.1.0] — Initial public release

First open-source release. A complete, self-hostable social network.

### Added
- Invite-only registration (argon2id password hashing, server-side sessions, CSRF protection, login rate limiting).
- Friends system: requests, friends list, blocking, privacy-aware profile viewing.
- Profiles: display name, status, info fields, avatar/banner/background uploads, profile song, and per-profile colour themes.
- "Auto profile" — one-click random joke persona covering the whole profile.
- Wall posts with text and/or pictures, plus likes and comments.
- Live-updating home newsfeed (friends' posts + new friendships).
- Real-time private messaging (text and pictures) over Socket.IO.
- In-app notifications and optional Web Push (messages + friend requests) via VAPID.
- Responsive mobile layout with a bottom tab bar; installable as a PWA.
- Dockerized deployment with a bundled Caddy reverse proxy (automatic Let's Encrypt TLS).
