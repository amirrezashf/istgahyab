import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CITY_META, createStationSlug } from "./station-seo-pages.mjs";

const APP_ORIGIN = "https://istgahyab.ir";
const OUTPUT_DIRECTORY = new URL("../routes/", import.meta.url);
const OUTPUT_MANIFEST = new URL("../routes/.istgahyab-route-seo-manifest.json", import.meta.url);
const SITEMAP_FILE = new URL("../sitemap.xml", import.meta.url);
const CITY_DIRECTORY = new URL("../data/cities/", import.meta.url);
const STOP_BUFFER_MINUTES = 0.5;
const TRANSFER_BUFFER_MINUTES = 1;
const FASTEST_TRANSFER_WEIGHT = 4.5;
const FEWEST_TRANSFERS_WEIGHT = 24;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeJson(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c").replaceAll(">", "\\u003e").replaceAll("&", "\\u0026");
}

function parseCityBundle(source) {
  const marker = "window.METRO_PLUS_CITY_DATA[";
  const markerIndex = source.indexOf(marker);
  if (markerIndex === -1) throw new Error("City bundle has no city data");
  const equalsIndex = source.indexOf("=", markerIndex);
  return JSON.parse(source.slice(equalsIndex + 1).trim().replace(/;\s*$/, ""));
}

function getCitySlug(cityId) {
  return cityId.replaceAll("_", "-");
}

function getStationName(station) {
  return station?.translations?.fa || station?.name || "ایستگاه";
}

function getStationLines(station) {
  return station?.lines || station?.line || [];
}

function getTransportLabel(city) {
  return city.type === "brt" ? "اتوبوس و BRT" : "مترو";
}

function getStationPath(cityId, station) {
  return `/stations/${getCitySlug(cityId)}/${createStationSlug(station.name)}/`;
}

export function getRouteDirectoryPath() {
  return "/routes/";
}

export function getRouteCityPath(cityId) {
  return `/routes/${getCitySlug(cityId)}/`;
}

export function getRouteOriginPath(cityId, station) {
  return `${getRouteCityPath(cityId)}${createStationSlug(station.name)}/`;
}

export function getRoutePath(cityId, from, to) {
  return `${getRouteCityPath(cityId)}${createStationSlug(from.name)}-to-${createStationSlug(to.name)}/`;
}

function getRouteUrl(cityId, from, to) {
  return new URL(getRoutePath(cityId, from, to), APP_ORIGIN).toString();
}

function getRouteTravelMinutes(cityId, line) {
  if (cityId === "tehran_bus") return 2.6 + STOP_BUFFER_MINUTES;
  if (cityId === "tehran" && line === 5) return 2.15 + STOP_BUFFER_MINUTES;
  if (cityId === "tehran" && line === 4) return 1.9 + STOP_BUFFER_MINUTES;
  return 1.75 + STOP_BUFFER_MINUTES;
}

function getStateKey(stationName, line) {
  return `${stationName}\u0000${line ?? ""}`;
}

function createRouteSegments(path, lines, stations) {
  if (!path.length || !lines.length) return [];
  const segments = [];
  let currentLine = lines[0];
  let segmentStationNames = [path[0]];

  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index] !== currentLine) {
      segments.push({ line: currentLine, stations: segmentStationNames.map((name) => stations[name]).filter(Boolean) });
      currentLine = lines[index];
      segmentStationNames = [path[index], path[index + 1]];
    } else {
      segmentStationNames.push(path[index + 1]);
    }
  }
  segments.push({ line: currentLine, stations: segmentStationNames.map((name) => stations[name]).filter(Boolean) });
  return segments;
}

/** Uses the same weighted graph model as the client route planner for stable SEO summaries. */
export function findStaticRoute(stations, cityId, fromName, toName, transferWeight = FASTEST_TRANSFER_WEIGHT) {
  if (!stations?.[fromName] || !stations?.[toName] || fromName === toName) return null;

  const startKey = getStateKey(fromName, null);
  const distances = new Map([[startKey, 0]]);
  const states = new Map([[startKey, { station: fromName, line: null, previousKey: null, cost: 0 }]]);
  const queue = [{ key: startKey, station: fromName, line: null, cost: 0 }];

  while (queue.length) {
    queue.sort((left, right) => left.cost - right.cost);
    const current = queue.shift();
    if (current.cost !== distances.get(current.key)) continue;
    if (current.station === toName) {
      const chain = [];
      let key = current.key;
      while (key) {
        const state = states.get(key);
        if (!state) return null;
        chain.push(state);
        key = state.previousKey;
      }
      chain.reverse();
      const path = chain.map((item) => item.station);
      const lines = chain.slice(1).map((item) => item.line);
      const segments = createRouteSegments(path, lines, stations);
      return {
        path,
        lines,
        segments,
        cost: current.cost,
        totalStops: Math.max(path.length - 1, 0),
        transferCount: Math.max(segments.length - 1, 0),
        estimatedMinutes: Math.max(1, Math.ceil(current.cost)),
      };
    }

    const station = stations[current.station];
    for (const neighborName of station.relations || []) {
      const neighbor = stations[neighborName];
      if (!neighbor) continue;
      const neighborLines = new Set(getStationLines(neighbor));
      for (const line of getStationLines(station).filter((candidate) => neighborLines.has(candidate))) {
        const transferPenalty = current.line && current.line !== line
          ? transferWeight + TRANSFER_BUFFER_MINUTES
          : 0;
        const cost = current.cost + getRouteTravelMinutes(cityId, line) + transferPenalty;
        const key = getStateKey(neighborName, line);
        if (cost >= (distances.get(key) ?? Number.POSITIVE_INFINITY)) continue;
        distances.set(key, cost);
        states.set(key, { station: neighborName, line, previousKey: current.key, cost });
        queue.push({ key, station: neighborName, line, cost });
      }
    }
  }
  return null;
}

function isSameRoute(left, right) {
  return Boolean(left && right && left.path.join("\u0000") === right.path.join("\u0000"));
}

function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes} دقیقه`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining ? `${hours} ساعت و ${remaining} دقیقه` : `${hours} ساعت`;
}

function routeHead({ title, description, canonical, schema }) {
  return `<!doctype html>
<html lang="fa" dir="rtl">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="robots" content="index,follow,max-image-preview:large">
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="theme-color" content="#d97018">
    <link rel="canonical" href="${escapeHtml(canonical)}">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="fa_IR">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:url" content="${escapeHtml(canonical)}">
    <meta property="og:site_name" content="ایستگاه یاب">
    <meta property="og:image" content="${APP_ORIGIN}/assets/images/icons/icon-512.png">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(title)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <title>${escapeHtml(title)}</title>
    <script type="application/ld+json">${escapeJson(schema)}</script>
    <link rel="stylesheet" href="/route-seo.css">
  </head>`;
}

function pageShell({ title, description, canonical, schema, breadcrumbs, content, footer = "اطلاعات مسیر از داده‌های ایستگاه یاب تهیه شده است." }) {
  return `${routeHead({ title, description, canonical, schema })}
  <body>
    <header class="top"><div class="wrap"><a class="brand" href="/"><img src="/assets/images/metrooo.png" alt="لوگوی ایستگاه یاب"><span>ایستگاه یاب</span></a></div></header>
    <main class="wrap">
      <nav class="crumbs" aria-label="مسیر صفحه">${breadcrumbs}</nav>
      ${content}
    </main>
    <footer class="wrap">${escapeHtml(footer)}</footer>
  </body>
</html>`;
}

function getBreadcrumbSchema(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: item.url })),
  };
}

function getRouteSchema({ canonical, title, path, city, from, to }) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: title,
        url: canonical,
        isPartOf: { "@type": "WebSite", name: "ایستگاه یاب", url: `${APP_ORIGIN}/` },
        mainEntity: {
          "@type": "ItemList",
          name: `ایستگاه‌های مسیر از ${getStationName(from)} به ${getStationName(to)}`,
          numberOfItems: path.length,
          itemListElement: path.map((station, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: getStationName(station),
          })),
        },
      },
      getBreadcrumbSchema([
        { name: "ایستگاه یاب", url: `${APP_ORIGIN}/` },
        { name: "مسیریابی بین ایستگاه‌ها", url: new URL(getRouteDirectoryPath(), APP_ORIGIN).toString() },
        { name: `مسیرهای ${city.name}`, url: new URL(getRouteCityPath(city.id), APP_ORIGIN).toString() },
        { name: `مسیریابی از ${getStationName(from)} به ${getStationName(to)}`, url: canonical },
      ]),
    ],
  };
}

function renderRouteVariant(route, city, title) {
  return `<section class="route-variant">
    <h2>${escapeHtml(title)}</h2>
    <ul class="route-meta"><li>${route.totalStops} ایستگاه</li><li>${route.transferCount} تعویض خط</li>${city.type === "brt" ? "" : `<li>حدود ${formatMinutes(route.estimatedMinutes)}</li>`}</ul>
    <ol class="route-steps">${route.segments.map((segment) => {
      const names = segment.stations.map(getStationName);
      const lineLabel = city.type === "brt" ? `خط BRT ${segment.line}` : `خط مترو ${segment.line}`;
      return `<li><strong>${escapeHtml(lineLabel)}</strong><span>${escapeHtml(names[0])} تا ${escapeHtml(names.at(-1))}</span><small>${segment.stations.length - 1} ایستگاه: ${escapeHtml(names.join("، "))}</small></li>`;
    }).join("")}</ol>
  </section>`;
}

export function renderRouteSeoPage({ city, stations, from, to, fastest, fewest }) {
  const fromName = getStationName(from);
  const toName = getStationName(to);
  const transport = getTransportLabel(city);
  const canonical = getRouteUrl(city.id, from, to);
  const title = `مسیریابی ${transport} از ${fromName} به ${toName} | ایستگاه یاب`;
  const description = city.type === "brt"
    ? `مسیر ثبت‌شدهٔ ${transport} از ${fromName} به ${toName}: ${fastest.totalStops} ایستگاه و ${fastest.transferCount} تعویض خط. زمان‌بندی و وضعیت زنده در دسترس نیست.`
    : `مسیر ${transport} از ${fromName} به ${toName}: ${fastest.totalStops} ایستگاه، ${fastest.transferCount} تعویض خط و زمان تقریبی ${formatMinutes(fastest.estimatedMinutes)}.`;
  const schema = getRouteSchema({ canonical, title, path: fastest.path.map((name) => stations[name]), city, from, to });
  const appUrl = `/#route?${new URLSearchParams({ city: city.id, from: from.name, to: to.name }).toString()}`;
  const fastestContent = renderRouteVariant(fastest, city, city.type === "brt" ? "مسیر پیشنهادی بر اساس دادهٔ ثبت‌شده" : "سریع‌ترین مسیر پیشنهادی");
  const fewestContent = isSameRoute(fastest, fewest)
    ? `<section class="route-variant"><h2>مسیر با کمترین تعویض خط</h2><p class="summary">${city.type === "brt" ? "این گزینه با مسیر پیشنهادی یکسان است و تعویض اضافه‌ای ندارد." : "این گزینه با سریع‌ترین مسیر یکسان است و تعویض اضافه‌ای ندارد."}</p></section>`
    : renderRouteVariant(fewest, city, "مسیر با کمترین تعویض خط");

  return pageShell({
    title,
    description,
    canonical,
    schema,
    breadcrumbs: `<a href="/">خانه</a> / <a href="${getRouteDirectoryPath()}">مسیریابی بین ایستگاه‌ها</a> / <a href="${getRouteCityPath(city.id)}">مسیرهای ${escapeHtml(city.name)}</a> / ${escapeHtml(fromName)} تا ${escapeHtml(toName)}`,
    content: `<article class="card">
      <span class="eyebrow">${escapeHtml(transport)} ${escapeHtml(city.name)}</span>
      <h1>مسیریابی ${escapeHtml(transport)} از ${escapeHtml(fromName)} به ${escapeHtml(toName)}</h1>
      <p class="summary">${city.type === "brt" ? "این مسیر از ایستگاه‌ها و جهت حرکت ثبت‌شده ساخته شده است. زمان‌بندی، انتظار سرویس و وضعیت زنده در دسترس نیست؛ پیش از حرکت، سرویس فعال را بررسی کنید." : "زمان این صفحه برآورد سفر در مسیر است و انتظار تا حرکت قطار را شامل نمی‌شود. در مسیریاب، در صورت وجود برنامه زمانی، انتظار حرکت و تعویض خط نیز به زمان کل اضافه می‌شود. زمان حرکت زنده در دسترس نیست."}</p>
      ${fastestContent}
      ${fewestContent}
      <div class="related"><a href="${getStationPath(city.id, from)}">جزئیات ایستگاه ${escapeHtml(fromName)}</a><a href="${getStationPath(city.id, to)}">جزئیات ایستگاه ${escapeHtml(toName)}</a></div>
      <a class="cta" href="${escapeHtml(appUrl)}">باز کردن مسیریاب با این مبدا و مقصد</a>
    </article>`,
  });
}

export function renderRouteDirectory({ cities }) {
  const canonical = new URL(getRouteDirectoryPath(), APP_ORIGIN).toString();
  const title = "مسیریابی مترو و BRT بین ایستگاه‌ها | ایستگاه یاب";
  const description = "صفحات مستقل مسیریابی بین ایستگاه‌های مترو و BRT شهرهای پشتیبانی‌شده در ایستگاه یاب.";
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    url: canonical,
    isPartOf: { "@type": "WebSite", name: "ایستگاه یاب", url: `${APP_ORIGIN}/` },
  };
  return pageShell({
    title, description, canonical, schema,
    breadcrumbs: `<a href="/">خانه</a> / مسیریابی بین ایستگاه‌ها`,
    content: `<section class="card"><span class="eyebrow">مسیرهای ایستگاه به ایستگاه</span><h1>مسیریابی مترو و BRT بین ایستگاه‌ها</h1><p class="summary">شهر خود را انتخاب کنید تا مسیرهای قابل‌نمایش میان ایستگاه‌های آن را ببینید.</p><div class="related">${cities.map((city) => `<a href="${getRouteCityPath(city.id)}">${escapeHtml(`${getTransportLabel(city)} ${city.name}`)}<small>${city.type === "brt" ? "مسیریابی جهت‌دار در برنامه" : `${city.routeCount.toLocaleString("fa-IR")} مسیر قابل‌نمایش`}</small></a>`).join("")}</div></section>`,
  });
}

export function renderCityRouteDirectory({ city, origins }) {
  const canonical = new URL(getRouteCityPath(city.id), APP_ORIGIN).toString();
  const transport = getTransportLabel(city);
  const title = `مسیریابی ${transport} ${city.name} بین ایستگاه‌ها | ایستگاه یاب`;
  const description = city.type === "brt"
    ? `مسیریابی جهت‌دار ${transport} ${city.name} بر پایهٔ ایستگاه‌ها و مسیرهای ثبت‌شده در برنامه.`
    : `فهرست مسیرهای ${transport} ${city.name} از هر ایستگاه به مقصدهای قابل‌نمایش.`;
  const schema = { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url: canonical };
  return pageShell({
    title, description, canonical, schema,
    breadcrumbs: `<a href="/">خانه</a> / <a href="${getRouteDirectoryPath()}">مسیریابی بین ایستگاه‌ها</a> / مسیرهای ${escapeHtml(city.name)}`,
    content: city.type === "brt"
      ? `<section class="card"><h1>مسیریابی BRT ${escapeHtml(city.name)}</h1><p class="summary">مسیرها با جهت حرکت و کد ایستگاه در برنامه محاسبه می‌شوند.</p><a class="cta" href="/?city=tehran_bus&amp;mode=brt&amp;page=route">باز کردن مسیریاب BRT</a></section>`
      : `<section class="card"><span class="eyebrow">${escapeHtml(transport)} ${escapeHtml(city.name)}</span><h1>مسیرهای ${escapeHtml(transport)} ${escapeHtml(city.name)}</h1><p class="summary">ایستگاه مبدا را انتخاب کنید تا مقصدها و جزئیات مسیر را ببینید.</p><div class="related">${origins.map(({ station, routeCount }) => `<a href="${getRouteOriginPath(city.id, station)}">${escapeHtml(getStationName(station))}<small>${routeCount.toLocaleString("fa-IR")} مقصد قابل‌نمایش</small></a>`).join("")}</div></section>`,
  });
}

async function writeLegacyBrtRoutePages(files) {
  const source = await readFile(new URL("../source-data/cities.bundle.js", import.meta.url), "utf8");
  const marker = "window.METRO_PLUS_CITIES =";
  const index = source.indexOf(marker);
  if (index < 0) throw new Error("Missing legacy BRT source bundle");
  const legacyStations = JSON.parse(source.slice(index + marker.length).trim().replace(/;\s*$/, "")).tehran_bus.stations;
  const mapping = JSON.parse(await readFile(new URL("../data/tehran-brt-legacy-mapping.json", import.meta.url), "utf8")).mapping;
  const ids = Object.keys(legacyStations);
  if (ids.length !== 52 || ids.some((id) => !Object.hasOwn(mapping, id))) throw new Error("Incomplete legacy BRT route coverage");
  const canonical = `${APP_ORIGIN}/routes/tehran-bus/`;
  const compatPage = (title, body) => `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,follow"><link rel="canonical" href="${canonical}"><title>${escapeHtml(title)} | ایستگاه یاب</title></head><body><main><h1>${escapeHtml(title)}</h1><p>این نشانی قدیمی حفظ شده است. مسیریاب جدید جهت حرکت و کد ایستگاه را بررسی می‌کند.</p>${body}</main></body></html>`;
  for (const fromId of ids) {
    const from = legacyStations[fromId];
    const destinations = ids.filter((toId) => toId !== fromId && findStaticRoute(legacyStations, "tehran_bus", fromId, toId, FASTEST_TRANSFER_WEIGHT));
    if (!destinations.length) continue;
    const originBody = mapping[fromId] === null
      ? `<p>نگاشت این ایستگاه به دادهٔ جدید قطعی نیست.</p><a href="/?city=tehran_bus&amp;mode=brt&amp;page=station&amp;station=${encodeURIComponent(fromId)}">جزئیات شناسهٔ قدیمی</a>`
      : `<ul>${destinations.map((toId) => `<li><a href="${escapeHtml(getRoutePath("tehran_bus", from, legacyStations[toId]))}">${escapeHtml(getStationName(legacyStations[toId]))}</a></li>`).join("")}</ul>`;
    await writeGeneratedFile(`tehran-bus/${createStationSlug(fromId)}/index.html`, compatPage(`مسیرهای قدیمی از ${getStationName(from)}`, originBody), files);
    for (const toId of destinations) {
      const to = legacyStations[toId];
      const supported = mapping[fromId] !== null && mapping[toId] !== null;
      const appUrl = supported
        ? `/?city=tehran_bus&mode=brt#route?${new URLSearchParams({ city: "tehran_bus", from: fromId, to: toId })}`
        : `/?city=tehran_bus&mode=brt&page=station&station=${encodeURIComponent(mapping[fromId] === null ? fromId : toId)}`;
      const body = `${supported ? "" : "<p>دست‌کم یکی از ایستگاه‌ها نگاشت قطعی ندارد.</p>"}<a href="${escapeHtml(appUrl)}">${supported ? "بررسی این مسیر در مسیریاب جدید" : "مشاهدهٔ جزئیات ایستگاه قدیمی"}</a>`;
      await writeGeneratedFile(`tehran-bus/${createStationSlug(fromId)}-to-${createStationSlug(toId)}/index.html`, compatPage(`مسیر قدیمی ${getStationName(from)} به ${getStationName(to)}`, body), files);
    }
  }
}

export function renderOriginRouteDirectory({ city, from, destinations }) {
  const canonical = new URL(getRouteOriginPath(city.id, from), APP_ORIGIN).toString();
  const fromName = getStationName(from);
  const transport = getTransportLabel(city);
  const title = `مسیریابی ${transport} از ${fromName} | ایستگاه یاب`;
  const description = `فهرست مسیرهای ${transport} از ایستگاه ${fromName} به ایستگاه‌های ${city.name}.`;
  const schema = { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url: canonical };
  return pageShell({
    title, description, canonical, schema,
    breadcrumbs: `<a href="/">خانه</a> / <a href="${getRouteDirectoryPath()}">مسیریابی بین ایستگاه‌ها</a> / <a href="${getRouteCityPath(city.id)}">مسیرهای ${escapeHtml(city.name)}</a> / ${escapeHtml(fromName)}`,
    content: `<section class="card"><span class="eyebrow">${escapeHtml(transport)} ${escapeHtml(city.name)}</span><h1>مسیریابی از ${escapeHtml(fromName)}</h1><p class="summary">مقصد را انتخاب کنید تا مسیر پیشنهادی، خطوط عبوری و زمان تقریبی را ببینید.</p><div class="related">${destinations.map(({ station }) => `<a href="${getRoutePath(city.id, from, station)}">مسیریابی از ${escapeHtml(fromName)} به ${escapeHtml(getStationName(station))}</a>`).join("")}</div></section>`,
  });
}

async function loadGeneratedManifest() {
  try {
    return JSON.parse(await readFile(OUTPUT_MANIFEST, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return { files: [] };
    throw error;
  }
}

async function removePreviousGeneratedFiles(previous) {
  for (const outputPath of previous.files || []) {
    try {
      await unlink(new URL(outputPath, OUTPUT_DIRECTORY));
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
}

async function removeStaleGeneratedHtml(expectedFiles) {
  const rootPath = fileURLToPath(OUTPUT_DIRECTORY);
  const expected = new Set(expectedFiles);
  let removed = 0;

  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const filePath = join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(filePath);
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
      const outputPath = relative(rootPath, filePath).replaceAll("\\", "/");
      if (expected.has(outputPath)) continue;
      await unlink(filePath);
      removed += 1;
    }
  }

  await visit(rootPath);
  return removed;
}

async function writeGeneratedFile(relativePath, contents, files) {
  const fileUrl = new URL(relativePath, OUTPUT_DIRECTORY);
  await mkdir(dirname(fileURLToPath(fileUrl)), { recursive: true });
  await writeFile(fileUrl, contents);
  files.push(relativePath);
}

function appendRouteSitemapEntries(sitemap, pages) {
  const withoutPreviousRoutes = sitemap.replace(/\n?\s*<url><loc>https:\/\/istgahyab\.ir\/routes\/[\s\S]*?<\/url>/g, "");
  const entries = pages
    .map(({ url, priority }) => `  <url><loc>${escapeHtml(url)}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod><priority>${priority}</priority></url>`)
    .join("\n");
  return withoutPreviousRoutes.replace("</urlset>", `${entries ? `\n${entries}\n` : ""}</urlset>`);
}

export async function buildRouteSeoPages() {
  const previous = await loadGeneratedManifest();
  await removePreviousGeneratedFiles(previous);
  await mkdir(OUTPUT_DIRECTORY, { recursive: true });

  const files = [];
  const sitemapPages = [];
  const cityDirectories = [];
  const cityFiles = (await readdir(CITY_DIRECTORY)).filter((file) => file.endsWith(".bundle.js") && file !== "tehran-regular-bus.bundle.js").sort();

  for (const cityFile of cityFiles) {
    const cityId = cityFile.replace(/\.bundle\.js$/, "");
    const city = { id: cityId, ...(CITY_META[cityId] || { name: cityId, type: "metro" }) };
    const cityData = parseCityBundle(await readFile(new URL(cityFile, CITY_DIRECTORY), "utf8"));
    const stations = cityData.stations || {};
    if (cityId === "tehran_bus") {
      await writeLegacyBrtRoutePages(files);
      const cityFilePath = `${getCitySlug(cityId)}/index.html`;
      await writeGeneratedFile(cityFilePath, renderCityRouteDirectory({ city, origins: [] }), files);
      sitemapPages.push({ url: new URL(getRouteCityPath(cityId), APP_ORIGIN).toString(), priority: "0.8" });
      cityDirectories.push({ ...city, routeCount: 0 });
      continue;
    }
    const stationList = Object.values(stations)
      .sort((left, right) => getStationName(left).localeCompare(getStationName(right), "fa"));
    const origins = [];

    for (const from of stationList) {
      const fastestByDestination = new Map();
      const fewestByDestination = new Map();
      for (const to of stationList) {
        if (from.name === to.name) continue;
        const fastest = findStaticRoute(stations, cityId, from.name, to.name, FASTEST_TRANSFER_WEIGHT);
        if (!fastest) continue;
        fastestByDestination.set(to.name, fastest);
        fewestByDestination.set(to.name, findStaticRoute(stations, cityId, from.name, to.name, FEWEST_TRANSFERS_WEIGHT) || fastest);
      }

      const destinations = stationList
        .filter((station) => fastestByDestination.has(station.name))
        .map((station) => ({ station, fastest: fastestByDestination.get(station.name), fewest: fewestByDestination.get(station.name) }));
      if (!destinations.length) continue;
      origins.push({ station: from, routeCount: destinations.length });
      const originFile = `${getCitySlug(cityId)}/${createStationSlug(from.name)}/index.html`;
      await writeGeneratedFile(originFile, renderOriginRouteDirectory({ city, from, destinations }), files);
      sitemapPages.push({ url: new URL(getRouteOriginPath(cityId, from), APP_ORIGIN).toString(), priority: "0.6" });

      for (const { station: to, fastest, fewest } of destinations) {
        const routeFile = `${getCitySlug(cityId)}/${createStationSlug(from.name)}-to-${createStationSlug(to.name)}/index.html`;
        if (createStationSlug(from.name) > createStationSlug(to.name)) {
          const target = getRouteUrl(cityId, to, from);
          const reverseAppUrl = `/#route?${new URLSearchParams({ city: city.id, from: from.name, to: to.name })}`;
          await writeGeneratedFile(routeFile, `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><link rel="canonical" href="${escapeHtml(target)}"><title>مسیر برگشت</title></head><body><a href="${escapeHtml(reverseAppUrl)}">مشاهده مسیر برگشت در مسیریاب</a> | <a href="${escapeHtml(target)}">مشاهده صفحه مسیر اصلی</a></body></html>`, files);
          continue;
        }
        await writeGeneratedFile(routeFile, renderRouteSeoPage({ city, stations, from, to, fastest, fewest }), files);
        sitemapPages.push({ url: getRouteUrl(cityId, from, to), priority: "0.5" });
      }
    }

    const cityFilePath = `${getCitySlug(cityId)}/index.html`;
    await writeGeneratedFile(cityFilePath, renderCityRouteDirectory({ city, origins }), files);
    sitemapPages.push({ url: new URL(getRouteCityPath(cityId), APP_ORIGIN).toString(), priority: "0.8" });
    cityDirectories.push({ ...city, routeCount: origins.reduce((sum, origin) => sum + origin.routeCount, 0) });
  }

  await writeGeneratedFile("index.html", renderRouteDirectory({ cities: cityDirectories }), files);
  sitemapPages.unshift({ url: new URL(getRouteDirectoryPath(), APP_ORIGIN).toString(), priority: "0.9" });
  const removedStaleFiles = await removeStaleGeneratedHtml(files);
  const sitemap = await readFile(SITEMAP_FILE, "utf8");
  await writeFile(SITEMAP_FILE, appendRouteSitemapEntries(sitemap, sitemapPages));
  await writeFile(OUTPUT_MANIFEST, `${JSON.stringify({ files, count: files.length }, null, 2)}\n`);
  console.log(`Created ${files.length} crawlable route SEO pages; removed ${removedStaleFiles} stale pages.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildRouteSeoPages().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
