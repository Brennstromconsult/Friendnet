// Dark-mode toggle. The initial theme is applied by a tiny inline script in
// <head> (before first paint, to avoid a flash); this file only wires up the
// floating toggle button and persists the choice. Default is light.
(function () {
  var KEY = "fn-theme";
  var root = document.documentElement;

  function current() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }
  function apply(mode) {
    if (mode === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    try { localStorage.setItem(KEY, mode); } catch (e) { /* private mode */ }
    document.querySelectorAll(".theme-toggle").forEach(function (b) {
      b.setAttribute("aria-pressed", mode === "dark" ? "true" : "false");
      b.setAttribute("title", mode === "dark" ? "Switch to light mode" : "Switch to dark mode");
    });
  }

  apply(current()); // sync button state with whatever the head script decided

  document.querySelectorAll(".theme-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      apply(current() === "dark" ? "light" : "dark");
    });
  });
})();
