// Offline cache for the app itself. Clips are not here: they live in IndexedDB after import.
const V = 'fia-v9';
const FILES = ['./', 'index.html', 'app.js?v=8', 'app.css?v=8', 'manifest.webmanifest', 'content/lex.json', 'content/read.json', 'content/e07.json', 'content/e08.json', 'content/e09.json', 'content/e10.json', 'content/e11.json', 'content/e12.json', 'content/e13.json', 'content/e14.json', 'content/e15.json', 'content/e16.json', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // network first (so updates arrive), cache as fallback when offline
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
