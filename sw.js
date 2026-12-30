// V меняй при каждом выпуске
const V = 'ras-3', PICS = 'ras-pics-3';
const FILES = ['./', 'index.html', 'style.css', 'engine.js', 'pics.js', 'app.js', 'profile.js', 'manifest.json', 'icons/180.png', 'icons/192.png', 'icons/512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ras-') && n !== V && n !== PICS).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(n => { if (n.ok && u.pathname.includes('/pics/')) { const c = n.clone(); e.waitUntil(caches.open(PICS).then(s => s.put(e.request, c))); } return n; })));
});
