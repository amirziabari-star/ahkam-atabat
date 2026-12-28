/* Single-document offline shell for سامانه جامع احکام عتبات. */
const CACHE_NAME = 'ahkam-atabat-singlefile-v2-20261229';
const APP_ROOT = new URL('./', self.registration.scope).href;
const SHELL = [
  APP_ROOT,
  new URL('./manifest.webmanifest', self.registration.scope).href,
  new URL('./icons/icon-192.png', self.registration.scope).href,
  new URL('./icons/icon-512.png', self.registration.scope).href
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // The complete HTML application (all 324 rulings and 66 page images)
    // is served at APP_ROOT and is cached as one document.
    const appResponse = await fetch(new Request(APP_ROOT, {cache: 'reload'}));
    if (!appResponse.ok) throw new Error('Main application download failed');
    const appText = await appResponse.clone().text();
    if (appText.length < 4000000 || !appText.includes('RECORDS') || !appText.includes('PAGE_IMAGES')) {
      throw new Error('Main application is incomplete or is not the approved single-file build');
    }
    await cache.put(APP_ROOT, appResponse);
    await cache.addAll(SHELL.slice(1));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const obsolete = keys.filter(key =>
      key.startsWith('ahkam-atabat-') && key !== CACHE_NAME ||
      /^v(?:8|9|10|11|14)-(?:root-cache|fresh-cache|single-html)$/.test(key)
    );
    await Promise.all(obsolete.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request, {ignoreSearch: true});
    if (cached) return cached;

    if (request.mode === 'navigate') {
      const app = await cache.match(APP_ROOT);
      if (app) return app;
    }

    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        const app = await cache.match(APP_ROOT);
        if (app) return app;
      }
      throw error;
    }
  })());
});
