/* NC Resources — Lightweight Offline-First Crisis Service Worker
 * Strict-CSP safe, zero external dependencies, privacy-preserving.
 */
"use strict";

var SHELL_CACHE = "ncr-shell-v2";
var DATA_CACHE = "ncr-data-v1";
var RUNTIME_CACHE = "ncr-runtime-v1";
var ACTIVE_CACHES = [SHELL_CACHE, DATA_CACHE, RUNTIME_CACHE];

var PRECACHE_URLS = [
  "/",
  "/start",
  "/es",
  "/styles.css?v=13",
  "/favicon.svg?v=2",
  "/manifest.webmanifest"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(function (cache) {
      return Promise.all(
        PRECACHE_URLS.map(function (url) {
          return cache.add(new Request(url, { cache: "reload" })).catch(function () {});
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (ACTIVE_CACHES.indexOf(key) === -1) {
            return caches.delete(key);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isCacheableResponse(res) {
  return res && res.ok && res.type === "basic";
}

function isAnalyticsHost(hostname) {
  return (
    hostname.indexOf("google-analytics.com") !== -1 ||
    hostname.indexOf("googletagmanager.com") !== -1 ||
    hostname.indexOf("analytics.google.com") !== -1
  );
}

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }

  // Never intercept cross-origin requests, Google Analytics/GTM, or the SW script itself.
  if (url.origin !== self.location.origin) return;
  if (isAnalyticsHost(url.hostname)) return;
  if (url.pathname === "/sw.js") return;

  // 1. Immutable content-hashed data shards (/data/*): cache-first.
  if (url.pathname.indexOf("/data/") === 0) {
    event.respondWith(
      caches.open(DATA_CACHE).then(function (cache) {
        return cache.match(req).then(function (cached) {
          if (cached) return cached;
          return fetch(req).then(function (res) {
            if (isCacheableResponse(res)) {
              cache.put(req, res.clone());
            }
            return res;
          });
        });
      })
    );
    return;
  }

  // 2. HTML navigations: network-first with offline cache fallback to visited page or crisis shell.
  var accept = req.headers.get("accept") || "";
  var isNavigation = req.mode === "navigate" || accept.indexOf("text/html") !== -1;
  if (isNavigation) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (isCacheableResponse(res)) {
          var copy = res.clone();
          caches.open(RUNTIME_CACHE).then(function (cache) {
            cache.put(req, copy);
          });
        }
        return res;
      }).catch(function () {
        var isSpanish =
          url.pathname === "/es" ||
          url.pathname.indexOf("/ayuda/") === 0 ||
          url.pathname.indexOf("/ciudad/") === 0;
        var shellFallback = isSpanish ? "/es" : "/";
        return caches.match(req).then(function (exact) {
          if (exact) return exact;
          return caches.match(url.pathname).then(function (byPath) {
            if (byPath) return byPath;
            return caches.match(shellFallback).then(function (shell) {
              return shell || caches.match("/") || caches.match("/start");
            });
          });
        });
      })
    );
    return;
  }

  // 3. Static JS, CSS, JSON, icons, and other same-origin GET assets: stale-while-revalidate.
  event.respondWith(
    caches.open(RUNTIME_CACHE).then(function (cache) {
      return caches.match(req).then(function (cached) {
        var networkFetch = fetch(req).then(function (res) {
          if (isCacheableResponse(res)) {
            cache.put(req, res.clone());
          }
          return res;
        }).catch(function () {
          return cached || caches.match(url.pathname);
        });

        if (cached) {
          event.waitUntil(networkFetch);
          return cached;
        }
        return networkFetch;
      });
    })
  );
});
