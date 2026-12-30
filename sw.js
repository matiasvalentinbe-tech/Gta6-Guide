// Hors ligne : réseau d'abord pour la page et les données, cache d'abord pour les images de carte.
const C = 'gta6-guide-v4';
const BASE = ['./', 'data.json', 'lib/leaflet.js', 'lib/leaflet.css', 'lib/leaflet.markercluster.js', 'lib/MarkerCluster.css', 'icon-180.png', 'qr.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gta6-guide-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const net = () => fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; });
  e.respondWith(e.request.url.includes('/tiles/')
    ? caches.match(e.request).then(r => r || net())
    : net().catch(() => caches.match(e.request, { ignoreSearch: true })));
});
