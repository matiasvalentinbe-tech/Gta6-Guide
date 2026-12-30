// Tout s'ouvre depuis le cache. À chaque mise à jour du site, changer le numéro de version C.
const C = 'gta6-guide-v5';
const BASE = ['./', 'data.json', 'lib/leaflet.js', 'lib/leaflet.css', 'lib/leaflet.markercluster.js', 'lib/MarkerCluster.css', 'lib/qrcode.js', 'icon-180.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(BASE.map(u => new Request(u, {cache:'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gta6-guide-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch:true});
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r.ok) e.waitUntil(c.put(e.request, r.clone()));
    return r;
  }));
});
