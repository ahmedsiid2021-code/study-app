const CACHE = 'mz-v12';
const ALIAS = { 'book-200.json': 'book.json', 'exam-200.json': 'exam.json' };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    const cs = await self.clients.matchAll({ type: 'window' });
    for (const c of cs) { try { await c.navigate(c.url); } catch (err) {} }
  })());
});
async function patchedPage(req) {
  try {
    const r = await fetch(req);
    if (!r.ok) return r;
    const t = await r.text();
    const p = t.replace("fetch('./book-200.json'", "fetch('./book.json'")
                 .replace("fetch('./exam-200.json'", "fetch('./exam.json'");
    return new Response(p, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  } catch (err) {
    const m = await caches.match(req);
    return m || caches.match('./index.html');
  }
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  const file = u.pathname.split('/').pop();
  if (req.mode === 'navigate' || file === 'index.html') {
    e.respondWith(patchedPage(req));
    return;
  }
  const real = ALIAS[file];
  const target = real ? new URL(u.pathname.replace(file, real) + u.search, u) : null;
  e.respondWith(
    fetch(target ? new Request(target, { cache: 'no-cache' }) : req)
      .then(r => {
        const c = r.clone();
        caches.open(CACHE).then(ca => ca.put(req, c)).catch(() => {});
        return r;
      })
      .catch(() => caches.match(req).then(m => m || caches.match('./index.html')))
  );
});
