// Instant add/delete comments, same fetch()-driven re-render pattern as
// like.js. Comment rows are built via createElement/textContent — never
// innerHTML — same convention thread.js uses for user-supplied text.
(function () {
  var widgets = document.querySelectorAll(".comment-widget");
  if (!widgets.length) return;

  function commentRow(c) {
    var row = document.createElement("div");
    row.className = "comment";
    row.setAttribute("data-commentid", c.id);

    var author = document.createElement("span");
    author.className = "comment-author";
    var link = document.createElement("a");
    link.href = "/profile/" + encodeURIComponent(c.authorUsername);
    link.textContent = c.authorDisplayName;
    author.appendChild(link);
    row.appendChild(author);

    var body = document.createElement("span");
    body.className = "comment-body";
    body.textContent = c.body;
    row.appendChild(body);

    if (c.canDelete) {
      var del = document.createElement("button");
      del.type = "button";
      del.className = "linkbtn comment-delete";
      del.textContent = "delete";
      row.appendChild(del);
    }
    return row;
  }

  function render(widget, comments) {
    var list = widget.querySelector(".comment-list");
    if (!comments.length) {
      if (list) list.parentNode.removeChild(list);
      return;
    }
    if (!list) {
      list = document.createElement("div");
      list.className = "comment-list";
      widget.insertBefore(list, widget.querySelector(".comment-form"));
    }
    list.textContent = "";
    comments.forEach(function (c) {
      list.appendChild(commentRow(c));
    });
  }

  widgets.forEach(function (widget) {
    var postId = widget.dataset.postid;
    var csrfToken = widget.dataset.csrf;
    var form = widget.querySelector(".comment-form");
    var input = form.querySelector(".comment-input");
    var submitBtn = form.querySelector("button[type=submit]");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      var body = new URLSearchParams();
      body.set("_csrf", csrfToken);
      body.set("body", text);
      submitBtn.disabled = true;
      fetch("/wall/comment/" + postId, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      })
        .then(function (res) {
          if (!res.ok) throw new Error("comment request failed");
          return res.json();
        })
        .then(function (data) {
          render(widget, data.comments);
          input.value = "";
        })
        .catch(function () {})
        .finally(function () {
          submitBtn.disabled = false;
        });
    });

    widget.addEventListener("click", function (e) {
      var btn = e.target.closest(".comment-delete");
      if (!btn) return;
      var row = btn.closest(".comment");
      var commentId = row && row.getAttribute("data-commentid");
      if (!commentId) return;
      btn.disabled = true;
      var body = new URLSearchParams();
      body.set("_csrf", csrfToken);
      fetch("/wall/comment/delete/" + commentId, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      })
        .then(function (res) {
          if (!res.ok) throw new Error("delete request failed");
          return res.json();
        })
        .then(function (data) {
          render(widget, data.comments);
        })
        .catch(function () {
          btn.disabled = false;
        });
    });
  });
})();
