// Minimal service worker — enables "install to home screen" and offline
// loading of the app shell. API calls always go to the network.
const CACHE = 'calories-tracker-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never cache the API — always hit the network so data stays fresh.
  if (url.pathname.startsWith('/api/')) return;
  if (request.method !== 'GET') return;

  // Network-first for navigations (so new deploys are picked up), falling
  // back to the cached shell when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('/', copy));
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // Cache-first for other static assets.
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
