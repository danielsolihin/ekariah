self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {
    tajuk: "eKariah Masjid",
    mesej: "Anda mempunyai makluman baharu daripada pihak masjid.",
    url: "/papan",
  };

  if (event.data) {
    try {
      const json = event.data.json();
      data = {
        tajuk: json.tajuk || json.title || data.tajuk,
        mesej: json.mesej || json.body || data.mesej,
        url: json.url || data.url,
      };
    } catch {
      data.mesej = event.data.text() || data.mesej;
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.tajuk, {
      body: data.mesej,
      icon: "/ikon-masjid.svg",
      badge: "/ikon-masjid.svg",
      data: { url: data.url },
      vibrate: [150, 75, 150],
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const sasaranUrl = event.notification?.data?.url || "/papan";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((senaraiKlien) => {
        for (const klien of senaraiKlien) {
          if ("focus" in klien && klien.url.includes(sasaranUrl)) {
            return klien.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(sasaranUrl);
        }
        return undefined;
      })
  );
});