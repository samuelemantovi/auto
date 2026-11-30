// Cache offline dell'app (i dati restano nel dispositivo, in localStorage)
const CACHE = 'jaecoo7-v11';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Risparmio batteria: l'app si apre subito dalla copia salvata, senza aspettare la rete.
// Il controllo degli aggiornamenti avviene al massimo una volta ogni 6 ore, in background:
// la nuova versione si vede alla riapertura successiva.
const CHECK_EVERY = 6 * 3600 * 1000;
let lastCheck = 0;

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const refresh = () => fetch(req).then(r => { if (r.ok) cache.put(req, r.clone()); return r; });
    if (!hit) return refresh().catch(() => cache.match('./index.html'));
    if (Date.now() - lastCheck > CHECK_EVERY) { lastCheck = Date.now(); e.waitUntil(refresh().catch(() => {})); }
    return hit;
  }));
});
