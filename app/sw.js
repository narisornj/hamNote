/* Hampresso Note service worker: cache the app shell so it opens offline.
   Bump VERSION when you ship a change, so phones pick up the new files. */
var VERSION = 'hampresso-v30';
var SHELL = ['./', './index.html', './styles.css', './app.js', './config.js', './theme-init.js', './manifest.webmanifest',
  './icons/icon.svg', './icons/ham-2.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })); }));   // 'reload': never fill the new cache from a stale HTTP-cached copy
});
// the page asks for activation when the user taps "update" (so a reload never surprises them mid-order)
self.addEventListener('message', function (e) { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  var ours = u.origin === location.origin;
  var font = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!ours && !font) return;
  e.respondWith(caches.match(req, { ignoreSearch: false }).then(function (hit) {
    var net = fetch(req).then(function (res) {
      if (res && (res.ok || res.type === 'opaque')) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
