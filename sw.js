const CACHE = 'mz-v16';
const PRECACHE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-512-maskable.png', './book.json', './exam.json'];
const ALIAS = { 'book-200.json': 'book.json', 'exam-200.json': 'exam.json' };
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
async function pageFromNetwork(req) {
  try {
    const r = await fetch(req);
    if (!r.ok) return r;
    const t = await r.text();
    const p = t.replace("fetch('./book-200.json'", "fetch('./book.json'")
                 .replace("fetch('./exam-200.json'", "fetch('./exam.json'");
    const out = new Response(p, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    try { const c = await caches.open(CACHE); await c.put('./index.html', out.clone()); } catch (err) {}
    return out;
  } catch (err) {
    const m = await caches.match('./index.html');
    return m || new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  const file = u.pathname.split('/').pop();
  if (req.mode === 'navigate' || file === 'index.html') { e.respondWith(pageFromNetwork(req)); return; }
  const real = ALIAS[file];
  const url = real ? new URL(u.pathname.replace(file, real), u).href : u.origin + u.pathname;
  const key = new Request(url);
  e.respondWith((async () => {
    try {
      const r = await fetch(url, { cache: 'no-cache' });
      if (r && r.ok) { const c = await caches.open(CACHE); await c.put(key, r.clone()); }
      return r;
    } catch (err) {
      const m = await caches.match(key);
      return m || new Response('', { status: 504 });
    }
  })());
});
