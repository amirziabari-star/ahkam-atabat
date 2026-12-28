const CACHE_NAME = 'ahkam-atabat-pwa-v9-fresh-cache';
const BASE = self.registration.scope;
const APP_URL = new URL('./', BASE).href;
const OPTIONAL_FILES = [
  'manifest.webmanifest','icon-192.png','icon-512.png',
  'page-images.js','page-images-1.js','page-images-2.js',
  'page-images-3.js','page-images-4.js'
].map(path => new URL(path, BASE).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache the exact application entry URL used by navigation.
    await cache.add(new Request(APP_URL, {cache:'reload'}));
    await Promise.all(OPTIONAL_FILES.map(async url => {
      try { await cache.add(new Request(url, {cache:'reload'})); } catch (_) {}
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
      const app = await cache.match(APP_URL);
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
        const fallback = await cache.match(APP_URL);
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
