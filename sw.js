const version = "d1877014ccacb3";
// Several GitHub Pages games may share the same origin and CacheStorage.
const root = new URL(self.registration.scope);
const prefix = "storm-island:" + root.pathname + ":";
const current = prefix + version;
const files = ["./", "game.webmanifest", "island.png"].map(
  (file) => new URL(file, root).pathname,
);
const indexPath = new URL("index.html", root).pathname;
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current);
      const results = await Promise.all(
        files.map(async (path) => {
          const response = await fetch(path, { cache: "no-store" });
          if (!response.ok || response.redirected) throw Error("Missing asset");
          if (
            path === root.pathname &&
            !(await response.clone().text()).includes(
              'data-pocket="' + version + '"',
            )
          )
            throw Error("Mismatched shell");
          return response;
        }),
      );
      await Promise.all(files.map((path, i) => cache.put(path, results[i])));
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== current) await caches.delete(key);
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const path = url.pathname === indexPath ? root.pathname : url.pathname;
  if (
    event.request.method !== "GET" ||
    url.origin !== location.origin ||
    !files.includes(path)
  )
    return;
  event.respondWith(
    caches
      .match(path, { cacheName: current })
      .then((response) => response || fetch(event.request)),
  );
});
self.addEventListener("message", (event) => {
  if (event.data !== "CHECK_ISLAND") return;
  event.waitUntil(
    (async () => {
      const cached = await caches.match(root.pathname, { cacheName: current });
      event.ports[0]?.postMessage(cached ? version : null);
    })(),
  );
});
