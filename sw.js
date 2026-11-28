/* AIoT pitch preview service worker — v20261128t117
   Scope must be this folder (./), including GitHub Pages /aiot-pitch-v2/. */
var VERSION = "20261128t117";
var CACHE = "aiot-pitch-" + VERSION;

function sameOrigin(url) {
  return url.origin === self.location.origin;
}

function underScope(url) {
  try {
    var scope = new URL(self.registration.scope);
    return url.pathname.indexOf(scope.pathname) === 0;
  } catch (e) {
    return true;
  }
}

function isHTMLRequest(request, url) {
  if (request.mode === "navigate") return true;
  if (request.destination === "document") return true;
  var path = url.pathname;
  if (path.endsWith("/") || path.endsWith("/index.html")) return true;
  return false;
}

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(["./", "./index.html"]).catch(function () {});
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) { return k.indexOf("aiot-pitch-") === 0 && k !== CACHE; })
          .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

function cacheFirst(request) {
  return caches.open(CACHE).then(function (cache) {
    return cache.match(request).then(function (hit) {
      if (hit) return hit;
      return fetch(request).then(function (res) {
        if (res && res.ok) cache.put(request, res.clone());
        return res;
      });
    });
  });
}

function htmlSWR(request) {
  return caches.open(CACHE).then(function (cache) {
    return cache.match(request).then(function (cached) {
      var cachedCopy = cached ? cached.clone() : null;
      var net = fetch(request, { cache: "no-store" }).then(function (res) {
        if (res && res.ok) {
          cache.put(request, res.clone());
          if (cachedCopy) {
            Promise.all([res.clone().text(), cachedCopy.text()]).then(function (pair) {
              if (pair[0] !== pair[1]) {
                self.clients.matchAll({ type: "window" }).then(function (list) {
                  list.forEach(function (c) { c.postMessage({ type: "html-updated" }); });
                });
              }
            }).catch(function () {});
          }
        }
        return res;
      });
      if (cached) {
        net.catch(function () {});
        return cached;
      }
      return net;
    });
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (!sameOrigin(url) || !underScope(url)) return;
  if (url.pathname.indexOf("/sw.js") !== -1) return;

  if (isHTMLRequest(request, url)) {
    event.respondWith(htmlSWR(request));
    return;
  }

  var dest = request.destination;
  if (
    dest === "style" || dest === "script" || dest === "image" ||
    dest === "font" || dest === "video" || dest === "audio" ||
    url.search.indexOf("v=") !== -1 ||
    url.pathname.indexOf("/assets/") !== -1 ||
    url.pathname.indexOf("/css/") !== -1 ||
    url.pathname.indexOf("/js/") !== -1
  ) {
    event.respondWith(cacheFirst(request));
  }
});
