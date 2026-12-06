const CACHE_NAME = 'koin-static-v1';
const STATIC_PATH = /\.(?:js|css|woff2?|svg|png|webp|ico)$/i;
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('koin-static-') && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/health' || url.pathname === '/openapi.json') return;
  if (!STATIC_PATH.test(url.pathname) && url.pathname !== '/manifest.webmanifest') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic' && response.headers.get('Cache-Control') !== 'no-store') {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
