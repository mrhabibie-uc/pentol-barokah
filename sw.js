// Network dulu supaya versi baru langsung terpakai, cache dipakai saat sinyal hilang.
const CACHE = 'pentol-barokah-v4';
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

// Notifikasi dari server (fungsi Supabase "kabar"): rombong mendekati titik favorit atau pesanan berubah.
self.addEventListener('push', e => {
  const d = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(d.judul || 'Pentol Barokah', {
    body: d.isi || '', icon: 'icon-192.png', badge: 'icon-192.png', vibrate: [200, 100, 200], data: { url: d.url || '#/beranda' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.startsWith(self.registration.scope));
    return w ? w.navigate(url).then(x => (x || w).focus()) : clients.openWindow(url);
  }));
});
