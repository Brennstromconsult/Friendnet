// Live-appends messages from the partner while their conversation is open
// (Phase 5). Everything is inserted via textContent — never innerHTML.
(function () {
  var thread = document.getElementById("thread");
  if (!thread || typeof io === "undefined") return;

  var partnerId = Number(thread.getAttribute("data-partner-id"));
  var partnerName = thread.getAttribute("data-partner-name");
  var socket = (window.fnSocket = window.fnSocket || io());

  socket.on("message:new", function (m) {
    if (!m || Number(m.fromUserId) !== partnerId) return;

    var empty = document.getElementById("thread-empty");
    if (empty) empty.parentNode.removeChild(empty);

    var wrap = document.createElement("div");
    wrap.className = "msg";
    var author = document.createElement("span");
    author.className = "msg-author";
    author.textContent = partnerName;
    var time = document.createElement("span");
    time.className = "msg-time muted";
    time.textContent = String(m.sentAt || "").slice(0, 16).replace("T", " ");
    wrap.appendChild(author);
    wrap.appendChild(time);
    if (m.body) {
      var body = document.createElement("div");
      body.className = "msg-body";
      body.textContent = m.body;
      wrap.appendChild(body);
    }
    if (m.imagePath) {
      var link = document.createElement("a");
      link.href = m.imagePath;
      link.target = "_blank";
      var img = document.createElement("img");
      img.className = "msg-image";
      img.alt = "";
      img.src = m.imagePath;
      link.appendChild(img);
      wrap.appendChild(link);
    }
    thread.appendChild(wrap);

    // The user is looking at the message — re-fetch the thread in the
    // background so the server marks it read (GET is the read receipt).
    fetch(window.location.pathname, { credentials: "same-origin" });
  });
})();
