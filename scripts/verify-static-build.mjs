import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createStationSlug } from "./station-seo-pages.mjs";

const requiredFiles = [
  "index.html",
  "app.js",
  "style.css",
  "components.css",
  "i18n.js",
  "haptics.js",
  "route-seo.css",
  "sw.js",
  "manifest.webmanifest",
  "NOTICE.md",
  "data/mashhad-data-provenance.json",
  "data/tehran-data-provenance.json",
  "data/tehran-schedule-provenance.json",
  "data/tehran-bus-catalog.json",
  "data/tehran-bus-lines.json",
  "data/tehran-brt-lines.json",
  "data/tehran-bus-catalog-provenance.json",
  "data/tehran-brt-legacy-mapping.json",
  "data/cities/tehran-regular-bus.bundle.js",
];

for (const file of requiredFiles) {
  readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
}

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
if (!/href="\/stations\/"/.test(html)) {
  throw new Error("The application shell must link to the crawlable station directory");
}
for (const locale of ["fa", "ar", "en", "tr"]) {
  const expectedAlternate = `hreflang=\"${locale}\" href=\"https://istgahyab.ir/?lang=${locale}\"`;
  if (!html.includes(expectedAlternate)) throw new Error(`Missing required hreflang alternate: ${locale}`);
}
if (!html.includes('hreflang="x-default" href="https://istgahyab.ir/"')) {
  throw new Error("Missing required x-default alternate");
}
const sitemap = readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8");
const sitemapLocations = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]));
if (!sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"')) {
  throw new Error("Sitemap must declare the xhtml namespace for language alternates");
}
for (const locale of ["fa", "ar", "en", "tr"]) {
  if (!sitemap.includes(`<loc>https://istgahyab.ir/?lang=${locale}</loc>`)) {
    throw new Error(`Sitemap is missing locale URL: ${locale}`);
  }
}
const stationSeoManifest = JSON.parse(readFileSync(new URL("../stations/.istgahyab-station-seo-manifest.json", import.meta.url), "utf8"));
if (!Array.isArray(stationSeoManifest.files) || stationSeoManifest.files.length < 2) {
  throw new Error("Station SEO pages have not been generated");
}
if (!stationSeoManifest.files.includes("index.html")) {
  throw new Error("Station SEO directory hub has not been generated");
}
const stationSeoPaths = new Set(stationSeoManifest.files.map((outputPath) => `/stations/${outputPath.replace(/index\.html$/, "")}`));
for (const outputPath of stationSeoManifest.files) {
  const page = readFileSync(new URL(`../stations/${outputPath}`, import.meta.url), "utf8");
  const path = `/stations/${outputPath.replace(/index\.html$/, "")}`;
  const canonical = `https://istgahyab.ir${path}`;
  if (outputPath.endsWith("/.htaccess")) continue;
  if (page.includes('<meta name="robots" content="noindex,follow">')) continue;
  if (/\/line-\d+\/index\.html$/.test(outputPath)) {
    if (!page.includes(`<link rel="canonical" href="${canonical}">`)) throw new Error(`Invalid line canonical: ${outputPath}`);
    continue;
  }
  if (!page.includes('<meta name="robots" content="index,follow,max-image-preview:large">')) {
    throw new Error(`Station SEO page is not indexable: ${outputPath}`);
  }
  if (!page.includes(`<link rel="canonical" href="${canonical}">`)) {
    throw new Error(`Station SEO canonical is invalid: ${outputPath}`);
  }
  if (!sitemapLocations.has(canonical)) {
    throw new Error(`Station SEO page is missing from sitemap: ${outputPath}`);
  }
  if (!/<h1>[^<]+<\/h1>/.test(page)) throw new Error(`Station SEO page has no primary heading: ${outputPath}`);
  const isDirectoryHub = outputPath === "index.html";
  const isCityIndex = /\/index\.html$/.test(outputPath) && outputPath.split("/").length === 2;
  const requiredSchema = isDirectoryHub || isCityIndex
    ? '"@type":"CollectionPage"'
    : outputPath.startsWith("tehran-bus/")
      ? '"@type":"BusStation"'
      : '"@type":"TrainStation"';
  if (!page.includes(requiredSchema)) throw new Error(`Station SEO structured data is invalid: ${outputPath}`);
  const internalLinks = [...page.matchAll(/href="(\/stations\/[^"?#]+\/)"/g)].map((match) => match[1]);
  for (const link of internalLinks) {
    if (!stationSeoPaths.has(link)) throw new Error(`Station SEO internal link is broken: ${outputPath} -> ${link}`);
  }
}

const routeSeoManifest = JSON.parse(readFileSync(new URL("../routes/.istgahyab-route-seo-manifest.json", import.meta.url), "utf8"));
if (!Array.isArray(routeSeoManifest.files) || routeSeoManifest.files.length < 2) {
  throw new Error("Route SEO pages have not been generated");
}
for (const outputPath of routeSeoManifest.files) {
  const page = readFileSync(new URL(`../routes/${outputPath}`, import.meta.url), "utf8");
  const path = `/routes/${outputPath.replace(/index\.html$/, "")}`;
  const canonical = `https://istgahyab.ir${path}`;
  if (page.includes('<meta name="robots" content="noindex,follow">')) {
    const target = page.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
    if (!target || !sitemapLocations.has(target)) throw new Error(`Invalid reverse route canonical: ${outputPath}`);
    continue;
  }
  if (!page.includes('<meta name="robots" content="index,follow,max-image-preview:large">')) {
    throw new Error(`Route SEO page is not indexable: ${outputPath}`);
  }
  if (!page.includes(`<link rel="canonical" href="${canonical}">`)) {
    throw new Error(`Route SEO canonical is invalid: ${outputPath}`);
  }
  if (!sitemapLocations.has(canonical)) {
    throw new Error(`Route SEO page is missing from sitemap: ${outputPath}`);
  }
  if (!page.includes('<link rel="stylesheet" href="/route-seo.css">')) {
    throw new Error(`Route SEO page does not use the shared stylesheet: ${outputPath}`);
  }
  if (!/<h1>[^<]+<\/h1>/.test(page)) throw new Error(`Route SEO page has no primary heading: ${outputPath}`);
  const isDirectory = outputPath === "index.html" || (/\/index\.html$/.test(outputPath) && !outputPath.includes("-to-"));
  const requiredSchema = isDirectory ? '"@type":"CollectionPage"' : '"@type":"WebPage"';
  if (!page.includes(requiredSchema)) throw new Error(`Route SEO structured data is invalid: ${outputPath}`);
  if (!isDirectory && !page.includes('"@type":"ItemList"')) {
    throw new Error(`Route SEO page has no route station list: ${outputPath}`);
  }
}

function parseCityBundle(source) {
  const marker = "window.METRO_PLUS_CITY_DATA[";
  const markerIndex = source.indexOf(marker);
  const equalsIndex = source.indexOf("=", markerIndex);
  if (markerIndex === -1 || equalsIndex === -1) throw new Error("City bundle has no city data");
  return JSON.parse(source.slice(equalsIndex + 1).trim().replace(/;\s*$/, ""));
}

function routeNeighbors(stations, stationName) {
  const station = stations[stationName];
  if (!station) return [];
  const lines = new Set(station.lines || station.line || []);
  return (station.relations || []).filter((neighborName) => {
    const neighbor = stations[neighborName];
    return neighbor && (neighbor.lines || neighbor.line || []).some((line) => lines.has(line));
  });
}

const generatedRouteFiles = new Set(routeSeoManifest.files.filter((path) => !path.startsWith("tehran-bus/") && path.includes("-to-") && path.endsWith("/index.html")));
const legacyRouteFiles = new Set(routeSeoManifest.files.filter((path) => path.startsWith("tehran-bus/") && path.includes("-to-") && path.endsWith("/index.html")));
let reachableRoutePairs = 0;
for (const entry of readFileSync(new URL("../data/data-manifest.js", import.meta.url), "utf8").matchAll(/"src":"\.\/data\/cities\/([^"?]+)\.bundle\.js/g)) {
  const cityId = entry[1];
  if (cityId === "tehran-regular-bus") continue;
  const citySlug = cityId.replaceAll("_", "-");
  const citySource = readFileSync(new URL(`../data/cities/${cityId}.bundle.js`, import.meta.url), "utf8");
  const stations = parseCityBundle(citySource).stations || {};
  for (const fromName of Object.keys(stations)) {
    const visited = new Set([fromName]);
    const queue = [fromName];
    while (queue.length) {
      const current = queue.shift();
      for (const next of routeNeighbors(stations, current)) {
        if (visited.has(next)) continue;
        visited.add(next);
        queue.push(next);
      }
    }
    for (const toName of visited) {
      if (toName === fromName) continue;
      reachableRoutePairs += 1;
      const expected = `${citySlug}/${createStationSlug(fromName)}-to-${createStationSlug(toName)}/index.html`;
      if (!generatedRouteFiles.has(expected)) {
        throw new Error(`Route SEO page is missing for a reachable pair: ${cityId}/${fromName} -> ${toName}`);
      }
    }
  }
}
if (reachableRoutePairs !== generatedRouteFiles.size) {
  throw new Error(`Route SEO coverage mismatch: expected ${reachableRoutePairs}, generated ${generatedRouteFiles.size}`);
}
const oldCitySource = readFileSync(new URL("../source-data/cities.bundle.js", import.meta.url), "utf8");
const oldCityMarker = "window.METRO_PLUS_CITIES =";
const oldCityIndex = oldCitySource.indexOf(oldCityMarker);
if (oldCityIndex < 0) throw new Error("Missing legacy BRT source bundle");
const oldBrtStations = JSON.parse(oldCitySource.slice(oldCityIndex + oldCityMarker.length).trim().replace(/;\s*$/, "")).tehran_bus.stations;
let oldReachablePairs = 0;
for (const fromName of Object.keys(oldBrtStations)) {
  const visited = new Set([fromName]);
  const queue = [fromName];
  while (queue.length) for (const next of routeNeighbors(oldBrtStations, queue.shift())) {
    if (!visited.has(next)) { visited.add(next); queue.push(next); }
  }
  for (const toName of visited) {
    if (toName === fromName) continue;
    oldReachablePairs += 1;
    const expected = `tehran-bus/${createStationSlug(fromName)}-to-${createStationSlug(toName)}/index.html`;
    if (!legacyRouteFiles.has(expected)) throw new Error(`Missing old BRT route URL: ${fromName} -> ${toName}`);
  }
}
if (oldReachablePairs !== legacyRouteFiles.size) throw new Error("Unexpected legacy BRT route URL count");
const requiredCspDirectives = ["script-src-attr 'none'", "worker-src 'self'", "manifest-src 'self'", "media-src 'self'", "frame-src https://www.openstreetmap.org"];
for (const directive of requiredCspDirectives) {
  if (!html.includes(directive)) throw new Error(`Missing required CSP directive: ${directive}`);
}
if (/<[^>]+\son[a-z]+\s*=/i.test(html)) throw new Error("Inline HTML event handlers are not allowed");
const protectedScripts = ["data/data-manifest.js", "i18n.js", "haptics.js", "app.js"];
const manifestMatch = html.match(/<script id="appScriptManifest" type="application\/json">([\s\S]*?)<\/script>/);
if (!manifestMatch) throw new Error("Missing application script manifest");
const scriptManifest = JSON.parse(manifestMatch[1]);
for (const file of protectedScripts) {
  const entry = scriptManifest.find((item) => item.src.split("?")[0] === `./${file}`);
  if (!entry?.integrity?.startsWith("sha384-")) throw new Error(`Missing SRI metadata for ${file}`);
  const contents = readFileSync(new URL(`../${file}`, import.meta.url));
  const expected = createHash("sha384").update(contents).digest("base64");
  if (entry.integrity.slice("sha384-".length) !== expected) throw new Error(`Invalid SRI digest for ${file}`);
}

const lazyDataManifest = readFileSync(new URL("../data/data-manifest.js", import.meta.url), "utf8");
const lazyDataMatch = lazyDataManifest.match(/window\.METRO_PLUS_DATA_MANIFEST = Object\.freeze\(([\s\S]*?)\);/);
if (!lazyDataMatch) throw new Error("Missing lazy data manifest");
const lazyData = JSON.parse(lazyDataMatch[1]);
const busProvenance = JSON.parse(readFileSync(new URL("../data/tehran-bus-catalog-provenance.json", import.meta.url), "utf8"));
const busCatalog = JSON.parse(readFileSync(new URL("../data/tehran-bus-catalog.json", import.meta.url), "utf8"));
if (lazyData.busRevision !== busProvenance.revision || lazyData.busSha256 !== busProvenance.sha256
  || busCatalog.sourceRevision !== busProvenance.revision) throw new Error("Bus manifest/catalog source revision mismatch");
for (const type of ["bus", "brt"]) {
  const subset = JSON.parse(readFileSync(new URL(`../data/tehran-${type}-lines.json`, import.meta.url), "utf8"));
  if (subset.sourceRevision !== busProvenance.revision
    || JSON.stringify(subset.lines) !== JSON.stringify(busCatalog.lines.filter((line) => line.type === type))) {
    throw new Error(`${type} list does not match the reviewed bus catalog`);
  }
}
const brtBundle = parseCityBundle(readFileSync(new URL("../data/cities/tehran_bus.bundle.js", import.meta.url), "utf8"));
const regularBundle = JSON.parse(readFileSync(new URL("../data/cities/tehran-regular-bus.bundle.js", import.meta.url), "utf8")
  .split("window.METRO_PLUS_REGULAR_BUS_DATA = ")[1].trim().replace(/;\s*$/, ""));
if (brtBundle.sourceRevision !== busProvenance.revision || regularBundle.sourceRevision !== busProvenance.revision) {
  throw new Error("Bus route bundles differ from the reviewed snapshot");
}
for (const entry of [...Object.values(lazyData.cities || {}), ...Object.values(lazyData.schedules || {})]) {
  if (!entry?.src || !entry?.integrity?.startsWith("sha384-")) throw new Error("Missing lazy-data SRI metadata");
  const file = entry.src.split("?")[0].replace(/^\.\//, "");
  const contents = readFileSync(new URL(`../${file}`, import.meta.url));
  const expected = createHash("sha384").update(contents).digest("base64");
  if (entry.integrity.slice("sha384-".length) !== expected) throw new Error(`Invalid lazy-data SRI digest for ${file}`);
}
for (const [line, entry] of Object.entries(lazyData.schedules || {})) {
  if (entry.status !== "unverified") throw new Error(`Tehran schedule ${line} is missing its independent verification status`);
}

const serviceWorker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
for (const asset of [
  "./components.css",
  "./data/data-manifest.js",
  "./data/mashhad-data-provenance.json",
  "./data/tehran-data-provenance.json",
  "./data/tehran-schedule-provenance.json",
  "./i18n.js",
  "./haptics.js",
]) {
  if (!serviceWorker.includes(asset)) throw new Error(`Missing offline cache entry: ${asset}`);
}
for (const city of ["tehran", "esfahan", "shiraz"]) {
  if (!existsSync(new URL(`../assets/images/optimized/${city}-metro-map.webp`, import.meta.url))) {
    throw new Error(`Missing on-demand map: ${city}`);
  }
}

const notice = readFileSync(new URL("../NOTICE.md", import.meta.url), "utf8");
if (!notice.includes("mostafa-kheibary/tehran-metro-data") || !notice.includes("ODbL-1.0")) {
  throw new Error("Tehran Metro source attribution is missing from NOTICE.md");
}

const appSource = readFileSync(new URL("../app.js", import.meta.url), "utf8");
// The external map needs its own origin for its scripts and storage. Keep
// its sandbox permissions narrow and restrict frame sources to OSM.
if (!/sandbox="allow-scripts allow-same-origin" referrerpolicy="strict-origin-when-cross-origin"/.test(appSource) ||
    !html.includes("frame-src https://www.openstreetmap.org") ||
    !appSource.includes("https://www.openstreetmap.org/export/embed.html")) {
  throw new Error("The OpenStreetMap frame must use the restricted external origin and sandbox");
}

console.log("Static PWA build verification passed.");
