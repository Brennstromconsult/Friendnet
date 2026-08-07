// Live "new activity" banner on the home feed (mirrors notifications.js: a
// bare server push, no client-side rendering of post content — keeps the
// EJS templates as the only place that turns feed data into HTML).
(function () {
  var banner = document.getElementById("feed-newbanner");
  if (!banner || typeof io === "undefined") return;

  var socket = (window.fnSocket = window.fnSocket || io());

  socket.on("feed:new", function () {
    banner.style.display = "";
  });
})();
