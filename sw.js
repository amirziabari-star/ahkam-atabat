const CACHE_NAME = 'ahkam-atabat-pwa-v11-single-entry';
const BASE = self.registration.scope;
const APP_URL = new URL('./', BASE).href;
const INDEX_URL = new URL('index.html', BASE).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let response;
    try {
      response = await fetch(INDEX_URL, {signal: controller.signal});
    } finally {
      clearTimeout(timeout);
    }
    if (!response || !response.ok) {
      throw new Error('App entry fetch failed: ' + (response ? response.status : 'no response'));
    }
    await cache.put(APP_URL, response.clone());
    await cache.put(INDEX_URL, response.clone());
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
