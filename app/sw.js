/* Freediving Brain app service worker.
   App shell: cache-first with background refresh. Images: cache on first view.
   Form posts (FormSubmit) are never cached; the app queues them itself when offline.
   Bump VERSION when you change app files so phones pick up the update. */
var VERSION = 'fb-app-v1';
var SHELL = ['./', './index.html', './app.css', './app.js', './data.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-64.png',
  '../hero-surface.webp', '../c2s-dry.webp', '../c2s-pool.webp', '../c2s-sea.webp',
  '../course-1.webp', '../course-2.webp', '../course-3.webp', '../course-4.webp', '../course-5.webp'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () { /* skip missing */ }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;
  var isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;

  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(req, { ignoreSearch: req.mode === 'navigate' }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(function () {
        return hit || (req.mode === 'navigate' ? cache.match('./index.html') : Response.error());
      });
      return hit || net;
    });
  }));
});
