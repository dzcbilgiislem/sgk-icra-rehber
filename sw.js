const CACHE_NAME = 'icra-rehber-v2026-12-27-6';
const CORE_ASSETS = [
  './',
  './index.html',
  './mevzuat-index.json',
  './updates.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Ağdan başarılı yanıt geldiyse önbelleği güncelle
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => {
        // İnternet yoksa önbellekten getir
        return caches.match(event.request, { ignoreSearch: true }).then((cached) => {
          return cached || caches.match('./index.html');
        });
      })
  );
});
