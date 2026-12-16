import { OFFLINE_FILES, OFFLINE_PREFIX, cachedResource } from './catalog/js/offline-files.js';

const scope = self.registration.scope;
const prefix = OFFLINE_PREFIX + new URL(scope).pathname + '-';
const cacheName = prefix + 'v2';
const resources = OFFLINE_FILES.map((path) => new URL(path, scope).href);

let installing;

function savePack() {
  installing ??= (async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(resources.map((url) => new Request(url, { cache: 'reload' })));
    const old = (await caches.keys()).filter((key) => key !== cacheName && key.startsWith(prefix));
    await Promise.all(old.map((key) => caches.delete(key)));
  })().finally(() => { installing = null; });
  return installing;
}

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  if (event.data?.action !== 'save-pack' || !event.ports[0]) return;
  event.waitUntil(savePack().then(
    () => event.ports[0].postMessage({ ready: true }),
    () => event.ports[0].postMessage({ ready: false }),
  ));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const key = cachedResource(event.request.url, scope);
  if (!key) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response.status < 500) return response;
      const cached = await caches.match(key, { cacheName });
      return cached ?? response;
    } catch (error) {
      const cached = await caches.match(key, { cacheName });
      if (cached) return cached;
      throw error;
    }
  })());
});
