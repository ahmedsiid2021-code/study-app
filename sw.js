const CACHE = 'mz-v5';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then(r => {
        const c = r.clone();
        caches.open(CACHE).then(ca => ca.put(req, c)).catch(() => {});
        return r;
      })
      .catch(() => caches.match(req).then(m => m || caches.match('./index.html')))
  );
});
