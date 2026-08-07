// Runs synchronously in <head> (blocking, before first paint) to apply the
// saved theme with no light->dark flash. Kept external because the app's CSP is
// script-src 'self' (no inline scripts). The toggle logic lives in theme.js.
try {
  if (localStorage.getItem("fn-theme") === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  }
} catch (e) {
  /* localStorage blocked (private mode) — fall back to light */
}
