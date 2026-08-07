// Guards the destructive AUTO PROFILE button (profile-edit page) with a
// confirm() warning. External file because the app's CSP is script-src 'self'
// — no inline handlers. No-ops on every other page.
(function () {
  var form = document.getElementById("auto-profile-form");
  if (!form) return;
  form.addEventListener("submit", function (e) {
    var ok = window.confirm(
      "⚠️ AUTO PROFILE will PERMANENTLY DELETE everything on your profile:\n\n" +
        "• your status and bio\n" +
        "• your favourites, activities, and info\n" +
        "• your theme, colours, and custom boxes\n" +
        "• your profile picture, banner, background, and song\n\n" +
        "Only your name will survive. A random new personality will be assigned " +
        "(you don't get to pick), and this CANNOT be undone.\n\n" +
        "Roll the dice?"
    );
    if (!ok) e.preventDefault();
  });
})();
