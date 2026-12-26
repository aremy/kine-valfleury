'use strict';

const CACHE = 'kine-valfleury-v3';

/* Scripts (versioned URLs) and the hero image are cached on first use instead */
const PRECACHE = [
  '/',
  '/en/',
  '/assets/fonts/material-symbols-subset.woff2',
  '/img/caducee-masseurkine.webp',
  '/img/caducee-transparent.png',
  '/img/waitingroom.webp',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;

  /* Only handle same-origin requests */
  if (new URL(request.url).origin !== self.location.origin) return;

  if (request.destination === 'document') {
    /* Network-first for HTML: always fresh when online, cached fallback offline */
    e.respondWith(
      fetch(request)
        .then(res => {
          /* Never cache error pages */
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(request, clone));
          }
          return res;
        })
        .catch(() => caches.match(request).then(r => r || caches.match('/')))
    );
  } else {
    /* Cache-first for all other assets */
    e.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(res => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(request, clone));
          }
          return res;
        });
      })
    );
  }
});
