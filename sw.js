'use strict';
// Bump this version whenever any precached shell file changes.
const CACHE = 'pixel-passport-shell-v7';
const SHELL = ['index.html', 'style.css', 'pwa.css', 'app.js', 'pwa.js', 'exifr.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const base = new URL('./', self.location.href);
const urls = SHELL.map(path => new URL(path, base).href);
self.addEventListener('install', event => {
 event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  // Fetch only known static assets, without cookies or HTTP credentials.
  await Promise.all(urls.map(async url => {
   const response = await fetch(url, {credentials: 'omit', cache: 'reload'});
   if (!response.ok || response.type === 'opaque') throw new Error('Shell fetch failed');
   await cache.put(url, response);
  }));
 })());
});
self.addEventListener('activate', event => {
 event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('pixel-passport-shell-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
 })());
});
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
 const request = event.request, url = new URL(request.url);
 if (request.method !== 'GET' || url.origin !== base.origin || url.search || request.headers.has('authorization')) return;
 // Navigations receive the fixed shell only; never cache their responses or URLs.
 if (request.mode === 'navigate' && (url.pathname === base.pathname || url.href === urls[0])) {
  event.respondWith((async () => (await caches.open(CACHE)).match(urls[0]) || fetch(request))());
  return;
 }
 if (!urls.includes(url.href)) return;
 event.respondWith((async () => (await caches.open(CACHE)).match(url.href) || fetch(request))());
});
