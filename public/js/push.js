// Web Push opt-in toggle. Two buttons exist in the DOM (desktop header-nav +
// mobile tabbar-more-menu, same pairing convention as the notif badges in
// notifications.js) — both reflect and drive the same one subscription for
// this browser/device, so they're kept in sync together.
(function () {
  var buttons = document.querySelectorAll(".push-toggle");
  if (!buttons.length) return;

  var vapidKey = document.body.getAttribute("data-vapid-key");
  var supported = "serviceWorker" in navigator && "PushManager" in window;

  function setLabel(text) {
    buttons.forEach(function (b) {
      b.textContent = text;
      b.hidden = false;
    });
  }

  if (!supported || !vapidKey) {
    // Most common real-world case: iOS Safari in a regular tab. Push only
    // works there once the site has been added to the Home Screen — a plain
    // "not supported" message would be true but unhelpful.
    setLabel("Add to Home Screen to enable notifications");
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        alert("On iPhone/iPad: tap Share, then \"Add to Home Screen\", then open friendnet from there and try again.");
      });
    });
    return;
  }

  function urlBase64ToUint8Array(base64String) {
    var padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    var base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    var raw = window.atob(base64);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i);
    return out;
  }

  function post(url, params) {
    var body = new URLSearchParams(params);
    body.set("_csrf", buttons[0].getAttribute("data-csrf"));
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  }

  function refreshLabel() {
    navigator.serviceWorker.ready
      .then(function (reg) {
        return reg.pushManager.getSubscription();
      })
      .then(function (sub) {
        setLabel(sub ? "Disable notifications" : "Enable notifications");
      })
      .catch(function () {
        setLabel("Enable notifications");
      });
  }

  navigator.serviceWorker.register("/sw.js").then(refreshLabel).catch(function () {
    setLabel("Enable notifications");
  });

  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      buttons.forEach(function (b) {
        b.disabled = true;
      });

      navigator.serviceWorker.ready
        .then(function (reg) {
          return reg.pushManager.getSubscription().then(function (existing) {
            if (existing) {
              var endpoint = existing.endpoint;
              return existing.unsubscribe().then(function () {
                return post("/push/unsubscribe", { endpoint: endpoint });
              });
            }
            return reg.pushManager
              .subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) })
              .then(function (sub) {
                var json = sub.toJSON();
                return post("/push/subscribe", {
                  endpoint: json.endpoint,
                  p256dh: json.keys.p256dh,
                  auth: json.keys.auth,
                });
              });
          });
        })
        .then(refreshLabel)
        .catch(function (err) {
          console.error("push toggle failed", err);
          refreshLabel();
        })
        .finally(function () {
          buttons.forEach(function (b) {
            b.disabled = false;
          });
        });
    });
  });
})();
