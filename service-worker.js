// FinTrack offline app shell. Increment version when publishing updates.
const CACHE = 'fintrack-pwa-v1';
const ASSETS = [
  './index.html', './style.css', './script.js', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png'
];
const urls = ASSETS.map(path => new URL(path, self.registration.scope).href);
const indexURL = urls[0];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(urls.map(url => new Request(url, {cache: 'reload'})))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('fintrack-pwa-') && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) return response;
      } catch (error) { /* Offline: use app shell. */ }
      return (await cache.match(indexURL)) || Response.error();
    })());
    return;
  }
  if (!urls.includes(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(request)) || fetch(request);
  })());
});
