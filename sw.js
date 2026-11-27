/* MotorLink: cache only the public application shell, never workshop data. */
'use strict';
const CACHE_PREFIX = 'motorlink-';
const CACHE = `${CACHE_PREFIX}shell-v1`;
const SHELL = [
  './', './index.html', './style.css', './app.js', './domain.mjs', './demo.mjs', './i18n.mjs',
  './manifest.webmanifest', './assets/icon-192.png', './assets/icon-512.png', './assets/icon.webp',
  './help.html', './privacy.html', './terms.html', './docs.js', './docs.css'
];
const urls = new Set(SHELL.map(path => new URL(path, self.registration.scope).href));
const indexUrl = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(CACHE_PREFIX) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'MOTORLINK_ACTIVATE_UPDATE') self.skipWaiting();
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  // A strict allowlist prevents a future API or attachment route from entering the cache.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.search ||
      request.headers.has('Authorization') || !urls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic' && !/no-store|private/i.test(response.headers.get('Cache-Control') || '')) {
        try { await cache.put(request, response.clone()); } catch { /* Storage quota must not hide a live response. */ }
      }
      return response;
    } catch {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const shell = await cache.match(indexUrl);
        if (shell) return shell;
      }
      return new Response('MotorLink: connect once to load this resource.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }
  })());
});
