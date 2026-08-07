// Minimal service worker: exists only to receive push events and make the
// app installable (PWA install is the only way iOS Safari exposes Web Push
// at all). No offline caching/shell — this app has no need for one.
self.addEventListener("push", function (e) {
  var data = e.data ? e.data.json() : {};
  e.waitUntil(
    self.registration.showNotification(data.title || "friendnet", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      data: { url: data.url || "/home" },
    })
  );
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data.url));
});
