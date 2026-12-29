'use strict';
//keeps a copy of the app on the device, so it works offline.
//The saved copy is shown at once, and refreshed in the background when there's a connection,
//so a new version appears the second time the app is opened
const CACHE = 'weights';  //other apps on the same site share the storage, so only touch this one
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const URLS = FILES.map(file => new URL(file, self.registration.scope).href);

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(URLS.map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

async function refresh(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (response.ok && !response.redirected) await (await caches.open(CACHE)).put(url, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url.replace(/[?#].*/, '').replace(/\/index\.html$/, '/');
  if (!URLS.includes(url)) return;
  const fresh = refresh(url);
  event.waitUntil(fresh.catch(() => { /* offline */ }));
  event.respondWith(caches.open(CACHE).then(cache => cache.match(url)).then(saved => saved || fresh));
});
