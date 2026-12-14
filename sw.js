// Network dulu supaya versi baru langsung terpakai, cache dipakai saat sinyal hilang.
const CACHE = 'pentol-barokah-v3';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'logic.js', 'db.js', 'config.js', 'vendor/qrcode.mjs', 'vendor/jsQR.js', 'vendor/PlusJakartaSans.ttf',
  'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    const salin = r.clone(); caches.open(CACHE).then(c => c.put(e.request, salin)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
