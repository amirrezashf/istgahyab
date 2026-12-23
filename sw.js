const CACHE_NAME = "istgahyab-v165";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./robots.txt",
  "./style.css?v=redesign-4",
  "./redesign.css?v=redesign-55",
  "./components.css?v=3.0.0-r1",
  "./app-runtime.js?v=3.0.0-r1",
  "./app-storage.js?v=2.6.1-r1",
  "./app-state.js?v=2.6.1-r1",
  "./app-data.js?v=2.6.1-r1",
  "./app-search.js?v=2.6.1-r1",
  "./app-routing.js?v=2.6.1-r1",
  "./app-navigation.js?v=2.6.1-r1",
  "./app-seo.js?v=3.0.0-r2",
  "./app-directory-renderer.js?v=2.6.1-r1",
  "./app-station-renderer.js?v=2.6.1-r1",
  "./app-route-renderer.js?v=3.0.0-r2",
  "./app-ui-controller.js?v=3.0.0-r1",
  "./offline-data.js?v=2.5.1-r1",
  "./route-timing.js?v=3.0.0-r2",
  "./route-seo.css",
  "./app.js?v=3.0.0-r6",
  "./i18n.js?v=3.0.0-r3",
  "./haptics.js?v=2.4.1",
  "./manifest.webmanifest",
  "./data/data-manifest.js?v=3.0.0-r1",
  "./data/mashhad-data-provenance.json",
  "./data/tehran-data-provenance.json",
  "./data/tehran-schedule-provenance.json",
  "./assets/images/metrooo.png",
  "./assets/images/icons/icon-192.png",
  "./assets/images/icons/icon-512.png",
  "./assets/images/icons/apple-touch-icon.png",
  "./assets/images/icons/favicon-16.png",
  "./assets/images/icons/favicon-32.png",
  "./assets/images/icons/favicon-64.png",
  "./assets/fonts/dana/dana-fanum-regular.woff2",
  "./assets/fonts/dana/dana-fanum-medium.woff2",
  "./assets/fonts/dana/dana-fanum-bold.woff2",
  "./assets/fonts/fontawesome/css/all.min.css",
  "./assets/fonts/fontawesome/webfonts/fa-solid-900.woff2",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    // Keep the current worker in control until the user closes the app. This
    // avoids interrupting an active session with a forced reload on release.
    caches.open(CACHE_NAME).then(async (cache) => {
      // Isolate failures so a missing optional response cannot abort installation.
      const results = await Promise.allSettled(APP_ASSETS.map((asset) => cache.add(asset)));
      if (results[1].status === "rejected") throw new Error("App shell unavailable");
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => /^istgahyab-v\d+$/.test(key) && key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-lazy-assets" || !Array.isArray(event.data.assets)) return;
  const assets = event.data.assets
    .map((asset) => new URL(asset, self.location))
    .filter((url) => url.origin === self.location.origin && /^\/data\/(cities|schedules)\//.test(url.pathname));
  if (!assets.length) return;
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => Promise.all(assets.map((asset) => cache.add(asset)))));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(event.request.url);
  if (/\/data\/map\.png$|\/assets\/images\/optimized\/.*-metro-map\.webp$/.test(requestUrl.pathname)) {
    event.respondWith(cacheFirst(event.request));
    return;
  }
  // Only the app's own static assets belong in the offline cache.
  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  // Versioned shell assets are pre-cached during installation. Cache-first keeps
  // startup instant when connectivity is slow or unavailable; navigations still
  // refresh from the network when possible and fall back to the app shell.
  event.respondWith(event.request.mode === "navigate" ? networkFirst(event.request) : cacheFirst(event.request));
});

async function cacheResponse(request, response) {
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request) {
  try {
    return await cacheResponse(request, await fetch(request));
  } catch {
    return (await caches.match(request)) || (request.mode === "navigate" ? caches.match("./index.html") : Response.error());
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    return await cacheResponse(request, await fetch(request));
  } catch {
    return request.mode === "navigate" ? caches.match("./index.html") : Response.error();
  }
}
