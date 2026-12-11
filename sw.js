const C = "mafia-referee-v5";
const files = [
  "./",
  "./index.html",
  "./game.js",
  "./manifest.json",
  "./icon.png",
  "./icon512.png",
  "./mafia-art.jpg",
  "./citizen-art.jpg",
  "./doctor-art.jpg",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(C)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                k === "mafia-v1" || (k.startsWith("mafia-referee-") && k !== C),
            )
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    new URL(e.request.url).origin === location.origin
  )
    e.respondWith(
      caches
        .open(C)
        .then((c) => c.match(e.request).then((r) => r || fetch(e.request))),
    );
});
