/* Lokal service worker — network-first for the app shell.
   A previously registered (stale) SW from an older deploy must never serve an
   incompatible version, so everything is fetched from the network first and the
   cache is only a connectivity fallback. No offline-first serving of the app.
   Cache adı bu revizyonla v4'e alındı; aktivasyonda eski önbellekler atılır. */
const CACHE = 'lokal-v1.2.1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./'])).catch(() => {}));
});

self.addEventListener('activate', (event) => {
  // Drop every old cache so users can never be stuck on a stale build.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Same-origin app shell only; CDN libs & sockets go straight to the network.
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./')))
  );
});
