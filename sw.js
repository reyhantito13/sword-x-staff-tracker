var CACHE = "sxs-v2-shell-1";
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./css/base.css",
  "./css/opened-areas.css",
  "./css/shared.css",
  "./css/schedule-all.css",
  "./css/accounts-settings.css",
  "./css/progress.css",
  "./css/xp.css",
  "./css/calendar.css",
  "./css/shared-tail.css",
  "./js/i18n.js",
  "./js/common.js",
  "./js/zone-data.js",
  "./js/xp-data.js",
  "./js/primostar-data.js",
  "./js/demo-account.js",
  "./js/storage.js",
  "./js/pages/all.js",
  "./js/pages/progress.js",
  "./js/pages/xp-counter.js",
  "./js/pages/gth.js",
  "./js/pages/food.js",
  "./js/pages/calendar.js",
  "./js/pages/opened-areas.js",
  "./js/pages/gift-code.js",
  "./js/pages/schedule.js",
  "./js/pages/accounts-settings.js",
  "./js/app.js",
  "./js/sync.js",
  "./js/daily-alert.js",
  "./js/intro.js",
];

self.addEventListener("install", function (ev) {
  ev.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) {
            return k !== CACHE;
          })
          .map(function (k) {
            return caches.delete(k);
          }),
      );
    }),
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (ev) {
  var req = ev.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.indexOf("/api/") === 0) return;

  if (req.mode === "navigate") {
    ev.respondWith(
      fetch(req)
        .then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) {
            c.put("./index.html", copy);
          });
          return res;
        })
        .catch(function () {
          return caches.match("./index.html");
        }),
    );
    return;
  }

  ev.respondWith(
    caches.match(req).then(function (cached) {
      var net = fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) {
              c.put(req, copy);
            });
          }
          return res;
        })
        .catch(function () {
          return cached;
        });
      return cached || net;
    }),
  );
});
