import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const APP_ORIGIN = "https://istgahyab.ir";
const OUTPUT_DIRECTORY = new URL("../stations/", import.meta.url);
const OUTPUT_MANIFEST = new URL("../stations/.istgahyab-station-seo-manifest.json", import.meta.url);
const SITEMAP_FILE = new URL("../sitemap.xml", import.meta.url);
const CITY_DIRECTORY = new URL("../data/cities/", import.meta.url);

export const CITY_META = {
  tehran: { name: "تهران و کرج", type: "metro" },
  esfahan: { name: "اصفهان", type: "metro" },
  mashhad: { name: "مشهد", type: "metro" },
  shiraz: { name: "شیراز", type: "metro" },
  tabriz: { name: "تبریز", type: "metro" },
  tehran_bus: { name: "تهران", type: "brt" },
};

const FACILITIES = [
  ["elevator", "آسانسور"],
  ["wc", "سرویس بهداشتی"],
  ["atm", "خودپرداز"],
  ["bicycleParking", "پارکینگ دوچرخه"],
  ["waterCooler", "آب‌سردکن"],
  ["prayerRoom", "نمازخانه"],
  ["freeWifi", "وای‌فای"],
  ["cleanFood", "بوفه"],
  ["metroPolice", "پلیس مترو"],
];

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

function getStationName(station) {
  return station?.translations?.fa || station?.name || "ایستگاه مترو";
}

function isValidCoordinate(value, min, max) {
  if (value === null || value === undefined || value === "") return false;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max;
}

function getStationCoordinates(station) {
  if (!isValidCoordinate(station?.latitude, -90, 90) || !isValidCoordinate(station?.longitude, -180, 180)) return null;
  return { latitude: Number(station.latitude), longitude: Number(station.longitude) };
}

export function createStationSlug(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "station";
}

function getCitySlug(cityId) {
  return cityId.replaceAll("_", "-");
}

function stationPageSlug(station) {
  const slug = createStationSlug(station.name);
  if (!/^\d+$/.test(slug)) return slug;
  const letters = { "ا":"a","آ":"a","ب":"b","پ":"p","ت":"t","ث":"s","ج":"j","چ":"ch","ح":"h","خ":"kh","د":"d","ذ":"z","ر":"r","ز":"z","ژ":"zh","س":"s","ش":"sh","ص":"s","ض":"z","ط":"t","ظ":"z","ع":"a","غ":"gh","ف":"f","ق":"gh","ک":"k","گ":"g","ل":"l","م":"m","ن":"n","و":"v","ه":"h","ی":"y","ئ":"y"," ":"-" };
  return String(station.translations?.fa || station.name).split("").map((char) => letters[char] ?? "").join("").replace(/-+/g, "-").replace(/^-|-$/g, "") || `station-${slug}`;
}

function getStationPath(cityId, station) {
  return `/stations/${getCitySlug(cityId)}/${stationPageSlug(station)}/`;
}

function getRouteOriginPath(cityId, station) {
  return `/routes/${getCitySlug(cityId)}/${createStationSlug(station.name)}/`;
}

function getRouteCityPath(cityId) {
  return `/routes/${getCitySlug(cityId)}/`;
}

function getStationUrl(cityId, station) {
  return new URL(getStationPath(cityId, station), APP_ORIGIN).toString();
}

function getStationDirectoryPath() {
  return "/stations/";
}

function getStationDirectoryUrl() {
  return new URL(getStationDirectoryPath(), APP_ORIGIN).toString();
}

function getCityIndexPath(cityId) {
  return `/stations/${getCitySlug(cityId)}/`;
}

function getCityIndexUrl(cityId) {
  return new URL(getCityIndexPath(cityId), APP_ORIGIN).toString();
}

function getStationType(city) {
  return city.type === "brt" ? "ایستگاه BRT" : "ایستگاه مترو";
}

function getLineLabels(station, city) {
  return (station.lines || []).map((line) => city.type === "brt" ? `خط BRT ${line}` : `خط مترو ${line}`);
}

function getFacilityLabels(station) {
  return FACILITIES.filter(([key]) => station[key]).map(([, label]) => label);
}

function sharedHead({ title, description, canonical, schema }) {
  return `<!doctype html>
<html lang="fa" dir="rtl">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="robots" content="index,follow,max-image-preview:large">
    <meta name="googlebot" content="index,follow,max-image-preview:large">
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="theme-color" content="#d97018">
    <link rel="canonical" href="${escapeHtml(canonical)}">
    <link rel="sitemap" type="application/xml" href="${APP_ORIGIN}/sitemap.xml">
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
    <style>
      :root{color-scheme:light;--navy:#123451;--ink:#17324d;--muted:#5b7186;--accent:#d97018;--surface:#fff;--page:#f7f4ef;--line:#e9e2d8;--soft:#fff5e8}*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink);font-family:Dana,IRANSansX,Arial,sans-serif;line-height:1.85}.wrap{width:min(760px,calc(100% - 32px));margin:auto}.top{padding:20px 0;border-bottom:1px solid var(--line);background:#fff}.brand{display:flex;align-items:center;gap:10px;color:var(--navy);font-weight:800;text-decoration:none}.brand img{width:38px;height:38px;border-radius:12px}.crumbs{padding:22px 0 10px;color:var(--muted);font-size:.9rem}.crumbs a{color:inherit;text-decoration:none}.card{background:var(--surface);padding:clamp(24px,5vw,42px);margin:18px 0 36px;border-radius:20px;box-shadow:0 14px 36px rgba(18,52,81,.07)}.eyebrow{display:inline-block;color:var(--accent);font-weight:800;font-size:.9rem;margin-bottom:8px}h1{font-size:clamp(1.55rem,5vw,2.25rem);line-height:1.35;margin:0 0 12px;color:var(--navy)}h2{font-size:1.08rem;margin:30px 0 10px;color:var(--navy)}p{margin:0 0 12px}.summary{color:var(--muted)}.chips{display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:0;list-style:none}.chips li{padding:5px 11px;background:var(--soft);border-radius:999px;color:#7c4318;font-size:.9rem}.related{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}.related a{display:block;padding:11px 12px;border:1px solid var(--line);border-radius:12px;color:var(--navy);text-decoration:none;font-weight:700}.cta{display:inline-flex;align-items:center;justify-content:center;margin-top:30px;padding:13px 18px;background:var(--accent);border-radius:12px;color:#fff;text-decoration:none;font-weight:800}.address{padding:14px;background:#f7fafc;border-radius:12px;color:var(--muted)}footer{padding:24px 0 36px;color:var(--muted);font-size:.82rem;text-align:center}@media (prefers-color-scheme:dark){:root{--page:#0d1f31;--surface:#122b42;--ink:#edf6ff;--navy:#fff;--muted:#bfd0df;--line:#2d4960;--soft:#1e3a53}.top{background:#102840}.chips li{color:#ffd3a8;background:#402d1c}.address{background:#1a354e}.related a{color:#edf6ff}}
    </style>
  </head>`;
}

export function renderStationSeoPage({ city, station, stations }) {
  const stationName = getStationName(station);
  const stationType = getStationType(city);
  const canonical = getStationUrl(city.id, station);
  const cityIndexUrl = getCityIndexUrl(city.id);
  const lineLabels = getLineLabels(station, city);
  const facilities = getFacilityLabels(station);
  const relatedStations = (station.relations || [])
    .map((stationId) => stations[stationId])
    .filter(Boolean)
    .slice(0, 6);
  const coordinates = getStationCoordinates(station);
  const title = `${stationType} ${stationName} | خطوط، آدرس و مسیریابی | ایستگاه یاب`;
  const description = station.legacyOnly
    ? `شناسهٔ قدیمی ${stationType} ${stationName} در ${city.name}؛ وضعیت نگاشت آن به دادهٔ جدید در برنامه نمایش داده می‌شود.`
    : `اطلاعات ${stationType} ${stationName} در ${city.name}: خطوط عبوری، آدرس، امکانات ثبت‌شده و ورود مستقیم به مسیریاب ایستگاه یاب.`;
  const stationEntityId = `${canonical}#station`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: "fa-IR",
        isPartOf: { "@type": "WebSite", name: "ایستگاه یاب", url: `${APP_ORIGIN}/` },
        mainEntity: { "@id": stationEntityId },
      },
      {
        "@type": city.type === "brt" ? "BusStation" : "TrainStation",
        "@id": stationEntityId,
        name: `${stationType} ${stationName}`,
        url: canonical,
        address: station.address || `${city.name}، ایران`,
        containedInPlace: { "@type": "City", name: city.name },
        ...(coordinates ? { geo: { "@type": "GeoCoordinates", ...coordinates } } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ایستگاه یاب", item: `${APP_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: `ایستگاه‌های ${city.name}`, item: cityIndexUrl },
          { "@type": "ListItem", position: 3, name: `${stationType} ${stationName}`, item: canonical },
        ],
      },
    ],
  };
  const appUrl = `/?city=${encodeURIComponent(city.id)}${city.type === "brt" ? "&mode=brt" : ""}&page=station&station=${encodeURIComponent(station.name)}`;

  return `${sharedHead({ title, description, canonical, schema })}
  <body>
    <header class="top"><div class="wrap"><a class="brand" href="/"><img src="/assets/images/metrooo.png" alt="لوگوی ایستگاه یاب"><span>ایستگاه یاب</span></a></div></header>
    <main class="wrap">
      <nav class="crumbs" aria-label="مسیر صفحه"><a href="/">خانه</a> / <a href="${escapeHtml(getCityIndexPath(city.id))}">ایستگاه‌های ${escapeHtml(city.name)}</a> / ${escapeHtml(stationName)}</nav>
      <article class="card">
        <span class="eyebrow">${escapeHtml(stationType)} در ${escapeHtml(city.name)}</span>
        <h1>${escapeHtml(stationType)} ${escapeHtml(stationName)}</h1>
        <p class="summary">${station.legacyOnly ? "این شناسه از شبکهٔ قدیمی حفظ شده است؛ برای دیدن نگاشت و وضعیت مسیریابی آن وارد برنامه شوید." : "اطلاعات ثبت‌شدهٔ این ایستگاه و خطوط عبوری را ببینید؛ سپس برای انتخاب مبدا یا مقصد وارد مسیریاب شوید."}</p>
        ${station.address ? `<h2>آدرس ایستگاه</h2><p class="address">${escapeHtml(station.address)}</p>` : ""}
        <h2>خطوط عبوری</h2>
        <ul class="chips">${lineLabels.length ? lineLabels.map((line) => `<li>${escapeHtml(line)}</li>`).join("") : "<li>اطلاعات خط در دسترس نیست</li>"}</ul>
        ${facilities.length ? `<h2>امکانات ثبت‌شده</h2><ul class="chips">${facilities.map((facility) => `<li>${escapeHtml(facility)}</li>`).join("")}</ul>` : ""}
        ${relatedStations.length ? `<h2>ایستگاه‌های مرتبط در مسیر</h2><div class="related">${relatedStations.map((item) => `<a href="${escapeHtml(getStationPath(city.id, item))}">${escapeHtml(getStationName(item))}</a>`).join("")}</div>` : ""}
        <a class="cta" href="${escapeHtml(appUrl)}">مشاهدهٔ جزئیات ایستگاه در برنامه</a>${city.type === "brt" ? "" : `<p><a href="${escapeHtml(getRouteOriginPath(city.id, station))}">همهٔ مسیرهای قابل‌نمایش از ایستگاه ${escapeHtml(stationName)}</a></p>`}
      </article>
    </main>
    <footer class="wrap">${city.type === "brt" ? "دادهٔ BRT نسخهٔ ثابت است؛ ساعت فعالیت و وضعیت زنده را نشان نمی‌دهد." : "اطلاعات این صفحه از داده‌های ایستگاه یاب تهیه شده است. برای مشاهدهٔ وضعیت لحظه‌ای، برنامهٔ مسیریاب را باز کنید."}${coordinates && ["shiraz", "tabriz"].includes(city.id) ? ` مختصات ایستگاه از <a href="https://www.openstreetmap.org/copyright" style="color:inherit">OpenStreetMap</a> (ODbL) است.` : ""}</footer>
  </body>
</html>`;
}

export function renderStationDirectory({ cities }) {
  const canonical = getStationDirectoryUrl();
  const title = "فهرست ایستگاه‌های مترو و BRT ایران | ایستگاه یاب";
  const description = "فهرست شهرهای پشتیبانی‌شده در ایستگاه یاب و لینک مستقیم به صفحهٔ مستقل هر ایستگاه مترو و BRT.";
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    url: canonical,
    isPartOf: { "@type": "WebSite", name: "ایستگاه یاب", url: `${APP_ORIGIN}/` },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: cities.map((city, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `${city.type === "brt" ? "ایستگاه‌های BRT" : "ایستگاه‌های مترو"} ${city.name}`,
        url: getCityIndexUrl(city.id),
      })),
    },
  };

  return `${sharedHead({ title, description, canonical, schema })}
  <body>
    <header class="top"><div class="wrap"><a class="brand" href="/"><img src="/assets/images/metrooo.png" alt="لوگوی ایستگاه یاب"><span>ایستگاه یاب</span></a></div></header>
    <main class="wrap">
      <nav class="crumbs" aria-label="مسیر صفحه"><a href="/">خانه</a> / فهرست ایستگاه‌ها</nav>
      <section class="card">
        <span class="eyebrow">دسترسی مستقیم به صفحات ایستگاه‌ها</span>
        <h1>فهرست ایستگاه‌های مترو و BRT ایران</h1>
        <p class="summary">شهر موردنظر را انتخاب کنید تا فهرست کامل ایستگاه‌ها و صفحهٔ مستقل هر ایستگاه را ببینید.</p>
        <div class="related">${cities.map((city) => `<a href="${escapeHtml(getCityIndexPath(city.id))}"><strong>${escapeHtml(city.type === "brt" ? `ایستگاه‌های BRT ${city.name}` : `ایستگاه‌های مترو ${city.name}`)}</strong><br><small>${city.stationCount} ایستگاه ثبت‌شده</small></a>`).join("")}</div>
        <p><a href="/routes/">فهرست صفحات مسیریابی بین ایستگاه‌ها</a></p>
      </section>
    </main>
    <footer class="wrap">فهرست ایستگاه‌های ایستگاه یاب</footer>
  </body>
</html>`;
}

export function renderCityStationIndex({ city, stations }) {
  const list = Object.values(stations).sort((left, right) => getStationName(left).localeCompare(getStationName(right), "fa"));
  const canonical = getCityIndexUrl(city.id);
  const stationType = getStationType(city);
  const title = `فهرست ${city.type === "brt" ? "ایستگاه‌های BRT" : "ایستگاه‌های مترو"} ${city.name} | ایستگاه یاب`;
  const description = `فهرست قابل‌جست‌وجوی ${stationType}های ${city.name} همراه با اطلاعات خطوط، آدرس و لینک مستقیم به جزئیات هر ایستگاه.`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    url: canonical,
    isPartOf: { "@type": "WebSite", name: "ایستگاه یاب", url: `${APP_ORIGIN}/` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: list.length,
      itemListElement: list.map((station, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `${stationType} ${getStationName(station)}`,
        url: getStationUrl(city.id, station),
      })),
    },
  };

  return `${sharedHead({ title, description, canonical, schema })}
  <body>
    <header class="top"><div class="wrap"><a class="brand" href="/"><img src="/assets/images/metrooo.png" alt="لوگوی ایستگاه یاب"><span>ایستگاه یاب</span></a></div></header>
    <main class="wrap">
      <nav class="crumbs" aria-label="مسیر صفحه"><a href="/">خانه</a> / ایستگاه‌های ${escapeHtml(city.name)}</nav>
      <section class="card">
        <span class="eyebrow">فهرست ایستگاه‌ها</span>
        <h1>ایستگاه‌های ${escapeHtml(city.name)}</h1>
        <p class="summary">برای دیدن خطوط، آدرس، امکانات ثبت‌شده و ورود به مسیریاب، ایستگاه موردنظر را انتخاب کنید.</p>
        <div class="related">${list.map((station) => `<a href="${escapeHtml(getStationPath(city.id, station))}">${escapeHtml(getStationName(station))}</a>`).join("")}</div>
        <a class="cta" href="/?city=${encodeURIComponent(city.id)}&amp;page=stations">جست‌وجوی ایستگاه در مسیریاب</a>
        <p><a href="${escapeHtml(getRouteCityPath(city.id))}">فهرست مسیرهای ${escapeHtml(city.name)}</a></p>
      </section>
    </main>
    <footer class="wrap">فهرست ایستگاه‌های ایستگاه یاب</footer>
  </body>
</html>`;
}

function parseCityBundle(source) {
  const marker = "window.METRO_PLUS_CITY_DATA[";
  const markerIndex = source.indexOf(marker);
  if (markerIndex === -1) throw new Error("City bundle has no city data");
  const equalsIndex = source.indexOf("=", markerIndex);
  const serialized = source.slice(equalsIndex + 1).trim().replace(/;\s*$/, "");
  return JSON.parse(serialized);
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
    const fileUrl = new URL(outputPath, OUTPUT_DIRECTORY);
    try {
      await unlink(fileUrl);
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

function renderSitemap(pages) {
  const localeUrls = ["fa", "ar", "en", "tr"];
  const languageAlternates = localeUrls.map((locale) => `<xhtml:link rel="alternate" hreflang="${locale}" href="${APP_ORIGIN}/?lang=${locale}" />`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url><loc>${APP_ORIGIN}/</loc>${languageAlternates}<xhtml:link rel="alternate" hreflang="x-default" href="${APP_ORIGIN}/" /><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod><priority>1.0</priority></url>
  <url><loc>${getStationDirectoryUrl()}</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>
  ${localeUrls.map((locale) => `<url><loc>${APP_ORIGIN}/?lang=${locale}</loc>${languageAlternates}<xhtml:link rel="alternate" hreflang="x-default" href="${APP_ORIGIN}/" /><changefreq>weekly</changefreq><priority>0.9</priority></url>`).join("\n  ")}
  ${pages.map(({ url, priority }) => `<url><loc>${escapeHtml(url)}</loc><changefreq>weekly</changefreq><priority>${priority}</priority></url>`).join("\n  ")}
</urlset>
`;
}

export async function buildStationSeoPages() {
  const previous = await loadGeneratedManifest();
  await removePreviousGeneratedFiles(previous);
  await mkdir(OUTPUT_DIRECTORY, { recursive: true });

  const files = [];
  const sitemapPages = [];
  const cityDirectories = [];
  const slugRegistry = new Set();
  const cityFiles = (await readdir(CITY_DIRECTORY)).filter((file) => file.endsWith(".bundle.js") && file !== "tehran-regular-bus.bundle.js").sort();

  for (const cityFile of cityFiles) {
    const cityId = cityFile.replace(/\.bundle\.js$/, "");
    const city = { id: cityId, ...(CITY_META[cityId] || { name: cityId, type: "metro" }) };
    const cityData = parseCityBundle(await readFile(new URL(cityFile, CITY_DIRECTORY), "utf8"));
    const stations = cityData.stations || {};
    cityDirectories.push({ ...city, stationCount: Object.keys(stations).length });
    const cityKey = getCitySlug(cityId);
    const cityIndexFile = `${cityKey}/index.html`;
    await writeGeneratedFile(cityIndexFile, renderCityStationIndex({ city, stations }), files);
    sitemapPages.push({ url: getCityIndexUrl(cityId), priority: "0.8" });

    for (const station of Object.values(stations)) {
      const slug = stationPageSlug(station);
      const registryKey = `${cityKey}/${slug}`;
      if (slugRegistry.has(registryKey)) throw new Error(`Duplicate station SEO slug: ${registryKey}`);
      slugRegistry.add(registryKey);
      const stationFile = `${cityKey}/${slug}/index.html`;
      await writeGeneratedFile(stationFile, renderStationSeoPage({ city, station, stations }), files);
      const numericId = String(station.name).replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit >= "۰" ? 1776 : 1632)))
        .match(/(?:^|[-_])(\d+)$/)?.[1];
      if (numericId && slug !== numericId) {
        await writeGeneratedFile(`${cityKey}/${numericId}/.htaccess`, `Redirect 301 /stations/${cityKey}/${numericId}/ ${getStationPath(cityId, station)}\n`, files);
        await writeGeneratedFile(`${cityKey}/${numericId}/index.html`, `<!doctype html><html lang="fa"><head><meta name="robots" content="noindex,follow"><link rel="canonical" href="${getStationUrl(cityId, station)}"><title>انتقال ایستگاه</title></head><body><a href="${getStationPath(cityId, station)}">مشاهده ایستگاه</a></body></html>`, files);
      }
      sitemapPages.push({ url: getStationUrl(cityId, station), priority: "0.7" });
    }
    const lineNumbers = [...new Set(Object.values(stations).flatMap((station) => station.lines || []))];
    for (const line of lineNumbers) {
      const members = Object.values(stations).filter((station) => station.lines?.includes(line));
      const canonical = `${APP_ORIGIN}/stations/${cityKey}/line-${line}/`;
      const title = `خط ${line} ${cityId === "tehran_bus" ? "BRT" : "مترو"} ${city.name} | ایستگاه یاب`;
      const schema = { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url: canonical };
      await writeGeneratedFile(`${cityKey}/line-${line}/index.html`, `${sharedHead({ title, description: title, canonical, schema })}<body><main class="wrap"><article class="card"><h1>${escapeHtml(title)}</h1><ul>${members.map((station) => `<li><a href="${getStationPath(cityId, station)}">${escapeHtml(getStationName(station))}</a></li>`).join("")}</ul><a href="/stations/${cityKey}/">همه ایستگاه‌ها</a></article></main></body></html>`, files);
      sitemapPages.push({ url: canonical, priority: "0.7" });
    }
  }

  await writeGeneratedFile("index.html", renderStationDirectory({ cities: cityDirectories }), files);
  const removedStaleFiles = await removeStaleGeneratedHtml(files);
  await writeFile(SITEMAP_FILE, renderSitemap(sitemapPages));
  await writeFile(OUTPUT_MANIFEST, `${JSON.stringify({ files, count: files.length }, null, 2)}\n`);
  console.log(`Created ${files.length} crawlable station SEO pages; removed ${removedStaleFiles} stale pages.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildStationSeoPages().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
