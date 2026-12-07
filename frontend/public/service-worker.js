const CACHE_NAME = 'koin-static-v2';
const STATIC_PATH = /^\/(?:assets|icons|fonts)\/[^/]+\.(?:js|css|woff2?|svg|png|webp|ico)$/i;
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
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('Authorization')) return;
  if (!STATIC_PATH.test(url.pathname) && url.pathname !== '/manifest.webmanifest') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    // Vite adds content hashes to compiled assets; the manifest, fonts and icons keep their URLs.
    if (cached && url.pathname.startsWith('/assets/')) return cached;
    let response;
    try {
      response = await fetch(request);
    } catch (error) {
      if (cached) return cached;
      throw error;
    }
    const cacheControl = response.headers.get('Cache-Control') ?? '';
    if (response.ok && response.type === 'basic' && !/\b(?:private|no-store)\b/i.test(cacheControl)) {
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  })());
});
