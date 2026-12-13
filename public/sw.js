const VERSION = 'mix-v2';
const STATIC_CACHE = `${VERSION}-static`;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

// Immutable assets only (icons, manifest)
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.status === 200 && response.type === 'basic') {
    const cache = await caches.open(STATIC_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

// Network first, cache fallback: keeps dev-mode fresh, still fills the
// cache for offline use. Production _next/static URLs are content-hashed,
// so a cached copy is always safe to reuse offline.
async function networkFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/icons') || url.pathname === '/manifest.json') {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (
    url.pathname.startsWith('/_next/static') ||
    url.pathname === '/' ||
    request.mode === 'navigate'
  ) {
    event.respondWith(networkFirst(request));
  }
});
