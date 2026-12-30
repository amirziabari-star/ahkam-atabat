/* Offline shell first; source images are cached independently in the background. */
const CACHE_NAME = 'ahkam-atabat-images-v2-20261230';
const APP_ROOT = new URL('./', self.registration.scope).href;
const STATUS_URL = new URL('./__offline_status__.json', self.registration.scope).href;
const IMAGE_PAGES = [15,16,17,18,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,41,42,43,44,45,46,47,48,49,50,53,54,55,56,57,58,59,60,61,62,63,64,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88];
const SHELL = [
  APP_ROOT,
  new URL('./manifest.webmanifest', self.registration.scope).href,
  new URL('./icons/icon-192.png', self.registration.scope).href,
  new URL('./icons/icon-512.png', self.registration.scope).href
];
const IMAGE_URLS = IMAGE_PAGES.map(page => new URL('./page-images/' + page + '.jpg', self.registration.scope).href);
let imageCacheTask = null;

async function getCache() { return caches.open(CACHE_NAME); }
async function saveStatus(status) {
  const cache = await getCache();
  await cache.put(STATUS_URL, new Response(JSON.stringify(status), {
    headers: {'Content-Type':'application/json'}
  }));
}
async function readStatus() {
  const cache = await getCache();
  const response = await cache.match(STATUS_URL);
  if (response) {
    try { return await response.json(); } catch (_) {}
  }
  const count = await countCachedImages();
  return {phase: count === IMAGE_URLS.length ? 'complete' : 'pending', cached: count, total: IMAGE_URLS.length, failed: 0};
}
async function countCachedImages() {
  const cache = await getCache();
  let count = 0;
  for (const url of IMAGE_URLS) if (await cache.match(url)) count++;
  return count;
}
async function broadcastStatus(status) {
  await saveStatus(status);
  const windows = await self.clients.matchAll({type:'window', includeUncontrolled:true});
  for (const client of windows) client.postMessage({type:'OFFLINE_STATUS', status});
}
async function cacheOneImage(cache, url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(new Request(url, {cache:'reload'}));
      if (!response.ok) throw new Error('HTTP ' + response.status);
      await cache.put(url, response);
      return true;
    } catch (error) {
      if (attempt === 2) return false;
      await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }
  return false;
}
async function cacheImages() {
  if (imageCacheTask) return imageCacheTask;
  imageCacheTask = (async () => {
    const cache = await getCache();
    const initial = await countCachedImages();
    let cached = initial;
    let failed = 0;
    await broadcastStatus({phase:'images-downloading', cached, total:IMAGE_URLS.length, failed});
    for (let i = 0; i < IMAGE_URLS.length; i += 6) {
      const batch = IMAGE_URLS.slice(i, i + 6);
      const results = await Promise.all(batch.map(async url => {
        if (await cache.match(url)) return null;
        return cacheOneImage(cache, url);
      }));
      for (const ok of results) { if (ok === true) cached++; else if (ok === false) failed++; }
      await broadcastStatus({phase:'images-downloading', cached, total:IMAGE_URLS.length, failed});
    }
    const actual = await countCachedImages();
    const status = actual === IMAGE_URLS.length
      ? {phase:'complete', cached:actual, total:IMAGE_URLS.length, failed:0}
      : {phase:'partial', cached:actual, total:IMAGE_URLS.length, failed:IMAGE_URLS.length-actual};
    await broadcastStatus(status);
    return status;
  })().finally(() => { imageCacheTask = null; });
  return imageCacheTask;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await getCache();
    const appResponse = await fetch(new Request(APP_ROOT, {cache:'reload'}));
    if (!appResponse.ok) throw new Error('Main application download failed: HTTP ' + appResponse.status);
    const appText = await appResponse.clone().text();
    if (appText.length < 350000 || !appText.includes('id="app-data"') ||
        !appText.includes('"records"') || !appText.includes('./page-images/')) {
      throw new Error('Main application is incomplete or is not the approved image-split build');
    }
    await cache.put(APP_ROOT, appResponse);
    await cache.addAll(SHELL.slice(1));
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

self.addEventListener('message', event => {
  const type = event.data?.type;
  if (type === 'START_IMAGE_CACHE' || type === 'RETRY_IMAGE_CACHE') {
    event.waitUntil(cacheImages().then(status => {
      if (event.source) event.source.postMessage({type:'OFFLINE_STATUS', status});
    }).catch(async error => {
      const status = {phase:'partial', cached:await countCachedImages(), total:IMAGE_URLS.length, failed:IMAGE_URLS.length, error:String(error)};
      await broadcastStatus(status);
    }));
  } else if (type === 'GET_STATUS') {
    event.waitUntil(readStatus().then(status => {
      if (event.source) event.source.postMessage({type:'OFFLINE_STATUS', status});
    }));
  }
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await getCache();
    const cached = await cache.match(request, {ignoreSearch:true});
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const app = await cache.match(APP_ROOT);
      if (app) return app;
    }
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') await cache.put(request, response.clone());
      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        const app = await cache.match(APP_ROOT);
        if (app) return app;
      }
      if (url.pathname.includes('/page-images/')) {
        return new Response('', {status:503, statusText:'Source page image is not cached'});
      }
      throw error;
    }
  })());
});
