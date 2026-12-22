const prefix = "tectonic:" + self.registration.scope + ":",
  name = prefix + version;
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(name)
      .then((c) =>
        c.addAll(files.map((x) => new Request(x, { cache: "reload" }))),
      ),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
self.onmessage = (e) => {
  if (e.data === "update") self.skipWaiting();
};
self.onfetch = (e) =>
  e.respondWith(
    (async () => {
      const c = await caches.open(name);
      return (
        (await c.match(
          e.request.mode === "navigate" ? "./index.html" : e.request,
          // Only build-time static assets are stored. Match by URL across
          // differences in Origin headers between precache and module loads.
          { ignoreVary: true },
        )) || fetch(e.request)
      );
    })(),
  );
self.addEventListener("message", (e) => {
  if (e.data === "ready")
    e.waitUntil(
      (async () => {
        try {
          const c = await caches.open(name);
          const keys = new Set((await c.keys()).map((r) => r.url));
          e.ports[0].postMessage(
            files.every((x) => keys.has(new URL(x, self.location.href).href)),
          );
        } catch {
          e.ports[0].postMessage(false);
        }
      })(),
    );
});
