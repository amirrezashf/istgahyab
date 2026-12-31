const CACHE_NAME = "istgahyab-v173-4b6e837bd025";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./robots.txt",
  "./style.css?v=redesign-5",
  "./redesign.css?v=redesign-56",
  "./components.css?v=3.0.0-r12",
  "./app-runtime.js?v=3.0.0-r1&h=f57852b0ca184936",
  "./app-storage.js?v=2.6.1-r1&h=688f217a2280d657",
  "./app-state.js?v=2.6.1-r1&h=b2b9b18b87a07fb3",
  "./app-data.js?v=2.6.1-r1&h=9c28ccee4f40349c",
  "./app-search.js?v=2.6.1-r1&h=0fc872a66b46d1d4",
  "./app-routing.js?v=2.6.1-r1&h=1c6736e869bcb952",
  "./app-navigation.js?v=2.6.1-r1&h=3f747b205703e7d5",
  "./app-seo.js?v=3.0.0-r2&h=2496bf8f9d4ac06e",
  "./app-directory-renderer.js?v=2.6.1-r1&h=266dd3dc4b9509f7",
  "./app-station-renderer.js?v=2.6.1-r1&h=4d926c05ab491cc9",
  "./app-route-renderer.js?v=3.0.0-r2&h=bcb851cd4629522b",
  "./app-ui-controller.js?v=3.0.0-r1&h=994c606a44c3cc13",
  "./offline-data.js?v=2.5.1-r1&h=a923cf5a34cad6b9",
  "./route-timing.js?v=3.0.0-r2&h=7f37adc8c8a7a9ea",
  "./route-seo.css",
  "./app.js?v=3.0.0-r9&h=db9f8bf1e9f43fd2",
  "./i18n.js?v=3.0.0-r5&h=903bddd2736126b4",
  "./haptics.js?v=2.4.1&h=b39fd731277e1714",
  "./manifest.webmanifest",
  "./data/data-manifest.js?v=3.0.0-r1&h=8ceb529703dd0680",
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
const MAX_DYNAMIC_ENTRIES = 40;
const MAX_DYNAMIC_BYTES = 8 * 1024 * 1024;

async function trimDynamicCache(cache) {
  const pinned = new Set(APP_ASSETS.map((asset) => new URL(asset, self.location).href));
  const dynamic = (await cache.keys()).filter((request) => !pinned.has(request.url));
  let bytes = 0;
  for (let index = dynamic.length - 1; index >= 0; index -= 1) {
    const request = dynamic[index];
    const response = await cache.match(request);
    const reported = Number(response?.headers.get("content-length"));
    const size = Number.isFinite(reported) && reported > 0 ? reported : (await response?.arrayBuffer())?.byteLength || 0;
    bytes += size;
    if (dynamic.length - index > MAX_DYNAMIC_ENTRIES || bytes > MAX_DYNAMIC_BYTES) await cache.delete(request);
  }
}
self.addEventListener("install", (event) => {
  event.waitUntil(
    // Keep the current worker in control until the user closes the app. This
    // avoids interrupting an active session with a forced reload on release.
    caches.open(CACHE_NAME).then(async (cache) => {
      // Do not activate an offline shell that is missing a boot script or stylesheet.
      const results = await Promise.allSettled(APP_ASSETS.map((asset) => cache.add(asset)));
      const missingCoreAsset = results.some((result, index) =>
        result.status === "rejected" &&
        (APP_ASSETS[index] === "./index.html" || /\.(?:js|css)(?:\?|$)/.test(APP_ASSETS[index]))
      );
      if (missingCoreAsset) throw new Error("App shell unavailable");
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => /^istgahyab-v\d+(?:-[0-9a-f]{12})?$/.test(key) && key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-lazy-assets" || !Array.isArray(event.data.assets)) return;
  const assets = event.data.assets
    .map((asset) => new URL(asset, self.location))
    .filter((url) => url.origin === self.location.origin && /^\/data\/(cities|schedules)\//.test(url.pathname));
  if (!assets.length) return;
  event.waitUntil(caches.open(CACHE_NAME).then(async (cache) => {
    await Promise.all(assets.map((asset) => cache.add(asset)));
    await trimDynamicCache(cache);
  }));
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
    await trimDynamicCache(cache);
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
