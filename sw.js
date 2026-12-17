// Version bei jeder Änderung an index.html erhöhen → Nutzer sehen „Neue Version – neu laden“.
const VERSION = 'v16';
const CACHE = 'gefuehlsrad-' + VERSION;
const CORE = ['./', './index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('gefuehlsrad-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // Beta-Version unter /beta/ hat ihren eigenen Service Worker
  if (u.origin === location.origin && u.pathname.startsWith(new URL('./beta/', self.registration.scope).pathname)) return;
  // Seite: aus dem Cache (sofort, offline), ohne Query-Parameter wie ?debug
  if (r.mode === 'navigate') {
    e.respondWith(caches.match('./', {cacheName: CACHE}).then(h => h || fetch(r)));
    return;
  }
  // Schrift (Google Fonts): beim ersten Laden online speichern, danach offline verfügbar
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('gr-fonts').then(c => c.match(r).then(h => h || fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }))));
    return;
  }
  if (u.origin === location.origin) {
    e.respondWith(caches.match(r, {ignoreSearch: true}).then(h => h || fetch(r)));
  }
});
