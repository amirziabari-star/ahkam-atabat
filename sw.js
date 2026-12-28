const CACHE_NAME = 'ahkam-atabat-pwa-v10-explicit-precache';
const BASE = self.registration.scope;
const APP_URL = new URL('./', BASE).href;
const INDEX_URL = new URL('index.html', BASE).href;
const OPTIONAL_FILES = [
  'manifest.webmanifest','icon-192.png','icon-512.png',
  'page-images.js','page-images-1.js','page-images-2.js',
  'page-images-3.js','page-images-4.js'
].map(path => new URL(path, BASE).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const results = await Promise.allSettled([
      fetch(APP_URL, {cache:'reload'}),
      fetch(INDEX_URL, {cache:'reload'})
    ]);
    let savedApp = false;
    if (results[0].status === 'fulfilled' && results[0].value.ok) {
      await cache.put(APP_URL, results[0].value.clone());
      savedApp = true;
    }
    if (results[1].status === 'fulfilled' && results[1].value.ok) {
      await cache.put(INDEX_URL, results[1].value.clone());
      savedApp = true;
    }
    if (!savedApp) throw new Error('Could not precache app entry: ' + JSON.stringify(results.map(x => x.status === 'fulfilled' ? x.value.status : String(x.reason))));
    await Promise.all(OPTIONAL_FILES.map(async url => {
      try {
        const response = await fetch(url, {cache:'reload'});
        if (response.ok) await cache.put(url, response);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('ahkam-atabat-pwa-') && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (request.mode === 'navigate') {
      const app = await cache.match(APP_URL) || await cache.match(INDEX_URL);
      if (app) return app;
    }
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        const fallback = await cache.match(APP_URL) || await cache.match(INDEX_URL);
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
