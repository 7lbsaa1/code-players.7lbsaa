/* كود بلاريرز — service worker */
const CACHE = "cp-v1";
const BASE = new URL("./", self.location.href).pathname;
const SHELL = [BASE, BASE + "manifest.webmanifest", BASE + "favicon.svg", BASE + "icons/icon-192.png", BASE + "icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // صفحات: من الشبكة الأول، ولو مفيش نت نرجّع آخر نسخة محفوظة
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(BASE, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(BASE).then((r) => r || caches.match(req))),
    );
    return;
  }

  // ملفات ثابتة: كاش الأول مع تحديث في الخلفية
  if (url.pathname.startsWith(BASE + "assets/") || url.pathname.startsWith(BASE + "icons/") || url.pathname.startsWith("/players/") || url.pathname.startsWith("/img/") || url.pathname === BASE + "favicon.svg") {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
            return res;
          })
          .catch(() => cached);
        return cached || network;
      }),
    );
  }
});
