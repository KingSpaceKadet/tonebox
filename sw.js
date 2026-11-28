/* Tonebox service worker: keeps the app itself available offline. Music files live in IndexedDB, not here. */
const CACHE = 'tonebox-0.6.0';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const fonts = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (u.origin !== location.origin && !fonts) return; // music, art and APIs go straight to the network
  if (e.request.headers.has('range')) return;
  // App files: network first so updates show up straight away, cache when offline. Fonts: cache first.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: !fonts });
    if (fonts && hit) return hit;
    try { const r = await fetch(e.request, fonts ? {} : { cache: 'no-cache' }); if (r && (r.ok || r.type === 'opaque')) c.put(e.request, r.clone()); return r; }
    catch { return hit || Response.error(); }
  }));
});
