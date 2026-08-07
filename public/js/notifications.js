// Live header badges (Phase 6, split 2026-07-20): the bell ("alerts") badge
// bumps on notification:new for any non-message type, and the inbox badge
// bumps separately on message:new — the server excludes "message" rows from
// the bell count precisely so the two stay independent, not double-counting
// a single new message. Each badge type has two DOM elements (desktop
// top-bar + mobile tab-bar); CSS decides which is visible per breakpoint, so
// both get updated together. The socket is shared with any other page
// script (thread.js) via window.fnSocket — one connection per tab.
(function () {
  if (typeof io === "undefined") return;
  var alertsBadges = document.querySelectorAll(".alerts-badge");
  var inboxBadges = document.querySelectorAll(".inbox-badge");
  if (!alertsBadges.length && !inboxBadges.length) return;

  var socket = (window.fnSocket = window.fnSocket || io());

  function bump(badges) {
    badges.forEach(function (badge) {
      badge.textContent = String(Number(badge.textContent || "0") + 1);
      badge.style.display = "";
    });
  }

  socket.on("notification:new", function (n) {
    if (n && n.type === "message") return; // counted by message:new / the inbox badge instead
    bump(alertsBadges);
  });

  socket.on("message:new", function (m) {
    // Already looking at this exact conversation — thread.js's background
    // fetch marks it read immediately, so don't flash the badge for it.
    var thread = document.getElementById("thread");
    if (thread && m && Number(thread.getAttribute("data-partner-id")) === Number(m.fromUserId)) return;
    bump(inboxBadges);
  });
})();
