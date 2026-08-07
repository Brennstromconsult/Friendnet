// Instant like/unlike toggle, same fetch()-driven pattern as search.js's
// "Add friend" button. Duplicates the small name-joining logic from
// partials/like-widget.ejs on purpose, for the same reason thread.js
// duplicates message-row markup: re-rendering after a fetch response
// without a full page reload.
(function () {
  var widgets = document.querySelectorAll(".like-widget");
  if (!widgets.length) return;

  function formatSummary(names, count) {
    if (!count) return "";
    var shown = names.slice(0, 3);
    var rest = count - shown.length;
    var joined =
      shown.length <= 1 ? shown.join("") : shown.slice(0, -1).join(", ") + " and " + shown[shown.length - 1];
    if (rest > 0) joined += " and " + rest + (rest === 1 ? " other" : " others");
    // "likes" only for a single third-person liker; "You"/plural take "like".
    return joined + (count === 1 && names[0] !== "You" ? " likes this." : " like this.");
  }

  function render(widget, btn, data) {
    btn.textContent = data.likedByMe ? "Unlike" : "Like";
    btn.dataset.liked = data.likedByMe ? "1" : "0";
    var text = formatSummary(data.names, data.count);
    var summaryEl = widget.querySelector(".like-summary");
    if (text) {
      if (!summaryEl) {
        summaryEl = document.createElement("span");
        summaryEl.className = "like-summary muted";
        widget.appendChild(summaryEl);
      }
      summaryEl.textContent = text;
    } else if (summaryEl) {
      summaryEl.parentNode.removeChild(summaryEl);
    }
  }

  widgets.forEach(function (widget) {
    var btn = widget.querySelector(".like-btn");
    var postId = widget.dataset.postid;
    var csrfToken = widget.dataset.csrf;

    btn.addEventListener("click", function () {
      btn.disabled = true;
      var liked = btn.dataset.liked === "1";
      var body = new URLSearchParams();
      body.set("_csrf", csrfToken);
      fetch("/wall/" + (liked ? "unlike" : "like") + "/" + postId, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      })
        .then(function (res) {
          if (!res.ok) throw new Error("like request failed");
          return res.json();
        })
        .then(function (data) {
          render(widget, btn, data);
        })
        .catch(function () {})
        .finally(function () {
          btn.disabled = false;
        });
    });
  });
})();
