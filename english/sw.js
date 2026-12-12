// Service worker for English, Simply: opens instantly and works offline (bus, metro, no signal).
// Strategy: “stale-while-revalidate” for everything — answer from the cache at once, and fetch a fresh
// copy in the background for next time. So a new deploy shows up on the NEXT visit, as one consistent set.
// On install it reads index.html and pre-caches every script and stylesheet it lists.
const CACHE = 'english-simply-v1';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const res = await fetch('./index.html', { cache: 'no-cache' });
    const html = await res.clone().text();
    await cache.put('./index.html', res);
    const urls = [...html.matchAll(/(?:src|href)="([^"#?]+\.(?:js|css|png|webmanifest))"/g)]
      .map((m) => new URL(m[1], self.registration.scope).href);
    await Promise.all(urls.map((u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? cache.put(u, r) : null)).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // the page itself (any #/route) is always index.html
  const key = req.mode === 'navigate' ? new URL('./index.html', self.registration.scope).href : req;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key, { ignoreSearch: true });
    const fresh = fetch(req, { cache: 'no-cache' }).then((r) => { if (r.ok) cache.put(key, r.clone()); return r; }).catch(() => null);
    if (cached) { event.waitUntil(fresh); return cached; }
    return (await fresh) || new Response('Offline — open the site once with internet to save it on this device.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  })());
});
