// Sidebar quick search: type-ahead over usernames/display names for adding
// friends. Results show only avatar + name + relationship status -- no link
// to the profile/wall (see /search/users route for why).
(function () {
  var input = document.getElementById("search-input");
  if (!input) return;

  var box = input.closest(".searchbox");
  var results = document.createElement("div");
  results.className = "search-results";
  results.hidden = true;
  box.appendChild(results);

  var csrfToken = input.dataset.csrf;
  var timer = null;
  var requestSeq = 0;

  function clearResults() {
    results.hidden = true;
    results.innerHTML = "";
  }

  function statusLabel(status) {
    if (status === "friends") return "Friends";
    if (status === "pending_out" || status === "pending_in") return "Pending";
    return null;
  }

  function addFriendButton(username) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "search-add-btn";
    btn.textContent = "Add friend";
    // Fires before the input's blur, so the dropdown doesn't close under the click.
    btn.addEventListener("mousedown", function (e) {
      e.preventDefault();
    });
    btn.addEventListener("click", function () {
      btn.disabled = true;
      btn.textContent = "Sending...";
      var body = new URLSearchParams();
      body.set("_csrf", csrfToken);
      fetch("/friends/request/" + encodeURIComponent(username), {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      })
        .then(function (res) {
          if (!res.ok) throw new Error("request failed");
          btn.textContent = "Pending";
        })
        .catch(function () {
          btn.disabled = false;
          btn.textContent = "Add friend";
        });
    });
    return btn;
  }

  function render(list) {
    results.innerHTML = "";
    if (!list.length) {
      var empty = document.createElement("div");
      empty.className = "search-empty";
      empty.textContent = "No matches.";
      results.appendChild(empty);
      results.hidden = false;
      return;
    }
    list.forEach(function (r) {
      var row = document.createElement("div");
      row.className = "search-result-item";

      if (r.avatarPath) {
        var img = document.createElement("img");
        img.className = "search-result-avatar";
        img.src = r.avatarPath;
        img.alt = "";
        row.appendChild(img);
      } else {
        var placeholder = document.createElement("span");
        placeholder.className = "search-result-avatar search-result-avatar-empty";
        row.appendChild(placeholder);
      }

      var name = document.createElement("span");
      name.className = "search-result-name";
      name.textContent = r.displayName;
      row.appendChild(name);

      var label = statusLabel(r.status);
      if (label) {
        var s = document.createElement("span");
        s.className = "search-result-status";
        s.textContent = label;
        row.appendChild(s);
      } else {
        row.appendChild(addFriendButton(r.username));
      }

      results.appendChild(row);
    });
    results.hidden = false;
  }

  function search(q) {
    var reqId = ++requestSeq;
    fetch("/search/users?q=" + encodeURIComponent(q))
      .then(function (res) {
        return res.json();
      })
      .then(function (data) {
        if (reqId !== requestSeq) return; // a newer keystroke already fired
        render(data.results || []);
      })
      .catch(clearResults);
  }

  input.addEventListener("input", function () {
    var q = input.value.trim();
    clearTimeout(timer);
    if (q.length < 2) {
      clearResults();
      return;
    }
    timer = setTimeout(function () {
      search(q);
    }, 200);
  });

  input.addEventListener("blur", function () {
    setTimeout(clearResults, 150); // let an in-flight button mousedown win first
  });
  input.addEventListener("focus", function () {
    if (input.value.trim().length >= 2 && results.childNodes.length) results.hidden = false;
  });
})();
