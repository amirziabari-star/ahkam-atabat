/* Offline-first image-split shell for سامانه جامع احکام عتبات. */
const CACHE_NAME = 'ahkam-atabat-images-v1-20261230';
const APP_ROOT = new URL('./', self.registration.scope).href;
const IMAGE_PAGES = [15,16,17,18,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,41,42,43,44,45,46,47,48,49,50,53,54,55,56,57,58,59,60,61,62,63,64,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88];
const SHELL = [
  APP_ROOT,
  new URL('./manifest.webmanifest', self.registration.scope).href,
  new URL('./icons/icon-192.png', self.registration.scope).href,
  new URL('./icons/icon-512.png', self.registration.scope).href
];
const IMAGE_URLS = IMAGE_PAGES.map(page =>
  new URL('./page-images/' + page + '.jpg', self.registration.scope).href
);

async function fetchAndCache(cache, url) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(new Request(url, {cache: 'reload'}));
      if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + url);
      await cache.put(url, response);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  throw lastError;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const appResponse = await fetch(new Request(APP_ROOT, {cache: 'reload'}));
    if (!appResponse.ok) throw new Error('Main application download failed: HTTP ' + appResponse.status);
    const appText = await appResponse.clone().text();
    if (appText.length < 350000 || !appText.includes('id="app-data"') ||
        !appText.includes('"records"') || !appText.includes('./page-images/')) {
      throw new Error('Main application is incomplete or is not the approved image-split build');
    }
    await cache.put(APP_ROOT, appResponse);
    await cache.addAll(SHELL.slice(1));

    // Cache all 66 source-page images in small batches for complete offline use.
    for (let i = 0; i < IMAGE_URLS.length; i += 8) {
      await Promise.all(IMAGE_URLS.slice(i, i + 8).map(url => fetchAndCache(cache, url)));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const obsolete = keys.filter(key => key.startsWith('ahkam-atabat-') && key !== CACHE_NAME);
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
