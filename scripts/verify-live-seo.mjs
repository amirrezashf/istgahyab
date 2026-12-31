import { pathToFileURL } from "node:url";

const DEFAULT_TIMEOUT_MS = 45_000;
const REQUIRED_LOCALES = ["fa", "ar", "en", "tr", "x-default"];

function normalizeUrl(value, baseUrl) {
  return new URL(value, baseUrl).toString();
}

function getAttribute(tag, attribute) {
  const match = tag.match(new RegExp(`\\b${attribute}\\s*=\\s*["']([^"']+)["']`, "i"));
  return match?.[1] ?? null;
}

export function inspectHtmlSeo(html, rootUrl) {
  const issues = [];
  const root = new URL(rootUrl);
  const expectedRoot = new URL("/", root).toString();
  const canonicalTag = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0];
  const canonical = canonicalTag && getAttribute(canonicalTag, "href");

  if (!canonical || normalizeUrl(canonical, root) !== expectedRoot) {
    issues.push(`canonical باید به ${expectedRoot} اشاره کند.`);
  }

  const robotsTag = html.match(/<meta\b[^>]*\bname=["']robots["'][^>]*>/i)?.[0];
  const robots = robotsTag && getAttribute(robotsTag, "content");
  if (!robots || /\bnoindex\b|\bnofollow\b/i.test(robots)) {
    issues.push("meta robots باید اجازهٔ index و follow بدهد.");
  }

  const alternateTags = [...html.matchAll(/<link\b[^>]*\brel=["']alternate["'][^>]*>/gi)].map((match) => match[0]);
  const alternates = new Map(
    alternateTags
      .map((tag) => [getAttribute(tag, "hreflang"), getAttribute(tag, "href")])
      .filter(([locale, href]) => locale && href)
      .map(([locale, href]) => [locale.toLowerCase(), normalizeUrl(href, root)]),
  );

  for (const locale of REQUIRED_LOCALES) {
    const expected = locale === "x-default"
      ? expectedRoot
      : new URL(`/?lang=${locale}`, root).toString();
    if (alternates.get(locale) !== expected) {
      issues.push(`hreflang=${locale} باید به ${expected} اشاره کند.`);
    }
  }

  if (!/"@type"\s*:\s*"WebSite"/.test(html) || !/"@type"\s*:\s*"WebApplication"/.test(html)) {
    issues.push("دادهٔ ساخت‌یافتهٔ WebSite و WebApplication در صفحه وجود ندارد.");
  }

  return issues;
}

export function inspectRobots(robots, rootUrl) {
  const expectedSitemap = new URL("/sitemap.xml", rootUrl).toString();
  const issues = [];
  const sitemap = robots.match(/^\s*Sitemap:\s*(\S+)\s*$/im)?.[1];
  if (!sitemap || normalizeUrl(sitemap, rootUrl) !== expectedSitemap) {
    issues.push(`robots.txt باید Sitemap: ${expectedSitemap} داشته باشد.`);
  }
  if (/^\s*Disallow:\s*\/\s*$/im.test(robots)) {
    issues.push("robots.txt نباید crawl کل سایت را مسدود کند.");
  }
  return issues;
}

export function inspectSitemap(sitemap, rootUrl) {
  const root = new URL(rootUrl);
  const expectedUrls = [
    new URL("/", root).toString(),
    ...["fa", "ar", "en", "tr"].map((locale) => new URL(`/?lang=${locale}`, root).toString()),
  ];
  const locations = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)]
    .map((match) => normalizeUrl(match[1].replaceAll("&amp;", "&"), root));
  const issues = [];

  if (!/<urlset\b/i.test(sitemap)) issues.push("sitemap.xml یک urlset معتبر ندارد.");
  if (!/xmlns:xhtml=["']http:\/\/www\.w3\.org\/1999\/xhtml["']/i.test(sitemap)) {
    issues.push("sitemap.xml باید namespace مربوط به xhtml را برای زبان‌ها داشته باشد.");
  }
  for (const expectedUrl of expectedUrls) {
    if (!locations.includes(expectedUrl)) issues.push(`sitemap.xml شامل ${expectedUrl} نیست.`);
  }
  for (const locale of REQUIRED_LOCALES) {
    const expected = locale === "x-default"
      ? new URL("/", root).toString()
      : new URL(`/?lang=${locale}`, root).toString();
    const escapedExpected = expected.replaceAll("?", "\\?").replaceAll(".", "\\.");
    const alternatePattern = new RegExp(
      `<xhtml:link\\b(?=[^>]*\\brel=["']alternate["'])(?=[^>]*\\bhreflang=["']${locale}["'])(?=[^>]*\\bhref=["']${escapedExpected}["'])[^>]*>`,
      "i",
    );
    if (!alternatePattern.test(sitemap)) {
      issues.push(`sitemap.xml باید alternate زبان ${locale} را داشته باشد.`);
    }
  }
  return issues;
}

export function getStationUrlsFromSitemap(sitemap, rootUrl) {
  const root = new URL(rootUrl);
  return [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)]
    .map((match) => normalizeUrl(match[1].replaceAll("&amp;", "&"), root))
    .filter((url) => /^\/stations\/[^/]+\/[^/]+\/$/.test(new URL(url).pathname));
}

export function getRouteUrlsFromSitemap(sitemap, rootUrl) {
  const root = new URL(rootUrl);
  return [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)]
    .map((match) => normalizeUrl(match[1].replaceAll("&amp;", "&"), root))
    .filter((url) => /^\/routes\/[^/]+\/[^/]+-to-[^/]+\/$/.test(new URL(url).pathname));
}

function getRouteDirectoryUrl(sitemap, rootUrl) {
  const root = new URL(rootUrl);
  return [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)]
    .map((match) => normalizeUrl(match[1].replaceAll("&amp;", "&"), root))
    .find((url) => new URL(url).pathname === "/routes/") ?? null;
}

function getStationDirectoryUrl(sitemap, rootUrl) {
  const root = new URL(rootUrl);
  return [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)]
    .map((match) => normalizeUrl(match[1].replaceAll("&amp;", "&"), root))
    .find((url) => new URL(url).pathname === "/stations/") ?? null;
}

export function inspectStationDirectoryPage(html, directoryUrl) {
  const issues = [];
  const canonicalTag = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0];
  const canonical = canonicalTag && getAttribute(canonicalTag, "href");
  const robotsTag = html.match(/<meta\b[^>]*\bname=["']robots["'][^>]*>/i)?.[0];
  const robots = robotsTag && getAttribute(robotsTag, "content");

  if (!canonical || normalizeUrl(canonical, directoryUrl) !== directoryUrl) {
    issues.push(`canonical هاب ایستگاه‌ها باید به ${directoryUrl} اشاره کند.`);
  }
  if (!robots || /\bnoindex\b|\bnofollow\b/i.test(robots)) {
    issues.push("هاب ایستگاه‌ها باید اجازهٔ index و follow بدهد.");
  }
  if (!/"@type"\s*:\s*"CollectionPage"/.test(html)) {
    issues.push("هاب ایستگاه‌ها باید دادهٔ ساخت‌یافتهٔ CollectionPage داشته باشد.");
  }
  if (!/<h1>[^<]+<\/h1>/i.test(html)) {
    issues.push("هاب ایستگاه‌ها باید عنوان اصلی قابل‌خزش داشته باشد.");
  }
  if (!/href=["']\/stations\/[^/]+\/["']/.test(html)) {
    issues.push("هاب ایستگاه‌ها باید به دست‌کم یک فهرست شهری پیوند داشته باشد.");
  }
  return issues;
}

export function inspectStationSeoPage(html, stationUrl) {
  const issues = [];
  const canonicalTag = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0];
  const canonical = canonicalTag && getAttribute(canonicalTag, "href");
  const robotsTag = html.match(/<meta\b[^>]*\bname=["']robots["'][^>]*>/i)?.[0];
  const robots = robotsTag && getAttribute(robotsTag, "content");

  if (!canonical || normalizeUrl(canonical, stationUrl) !== stationUrl) {
    issues.push(`canonical صفحهٔ ایستگاه باید به ${stationUrl} اشاره کند.`);
  }
  if (!robots || /\bnoindex\b|\bnofollow\b/i.test(robots)) {
    issues.push("صفحهٔ ایستگاه باید اجازهٔ index و follow بدهد.");
  }
  if (!/"@type"\s*:\s*"(?:TrainStation|BusStation)"/.test(html)) {
    issues.push("دادهٔ ساخت‌یافتهٔ TrainStation یا BusStation در صفحهٔ ایستگاه وجود ندارد.");
  }
  if (!/<h1>[^<]+<\/h1>/i.test(html)) {
    issues.push("صفحهٔ ایستگاه عنوان اصلی قابل‌خزش ندارد.");
  }
  return issues;
}

export function inspectRouteSeoPage(html, routeUrl) {
  const issues = [];
  const canonicalTag = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0];
  const canonical = canonicalTag && getAttribute(canonicalTag, "href");
  const robotsTag = html.match(/<meta\b[^>]*\bname=["']robots["'][^>]*>/i)?.[0];
  const robots = robotsTag && getAttribute(robotsTag, "content");

  if (!canonical || normalizeUrl(canonical, routeUrl) !== routeUrl) {
    issues.push(`canonical صفحهٔ مسیر باید به ${routeUrl} اشاره کند.`);
  }
  if (!robots || /\bnoindex\b|\bnofollow\b/i.test(robots)) {
    issues.push("صفحهٔ مسیر باید اجازهٔ index و follow بدهد.");
  }
  if (!/"@type"\s*:\s*"WebPage"/.test(html) || !/"@type"\s*:\s*"ItemList"/.test(html)) {
    issues.push("صفحهٔ مسیر باید دادهٔ ساخت‌یافتهٔ WebPage و ItemList داشته باشد.");
  }
  if (!/<h1>[^<]+<\/h1>/i.test(html)) {
    issues.push("صفحهٔ مسیر عنوان اصلی قابل‌خزش ندارد.");
  }
  return issues;
}

async function fetchText(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "IstgahyabSeoAudit/1.0" },
    });
    if (!response.ok) throw new Error(`${url} با HTTP ${response.status} پاسخ داد.`);
    return { text: await response.text(), response };
  } catch (error) {
    if (controller.signal.aborted) throw new Error(`${url}: timed out after ${DEFAULT_TIMEOUT_MS} ms`, { cause: error });
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function auditLiveSeo(inputUrl) {
  const target = new URL(inputUrl);
  if (target.protocol !== "https:") throw new Error("نشانی بررسی SEO باید HTTPS باشد.");
  target.pathname = "/";
  target.search = "";
  target.hash = "";

  const rootUrl = target.toString();
  const [page, robots, sitemap] = await Promise.all([
    fetchText(rootUrl),
    fetchText(new URL("/robots.txt", target)),
    fetchText(new URL("/sitemap.xml", target)),
  ]);
  const issues = [
    ...inspectHtmlSeo(page.text, rootUrl),
    ...inspectRobots(robots.text, rootUrl),
    ...inspectSitemap(sitemap.text, rootUrl),
  ];
  const stationUrls = getStationUrlsFromSitemap(sitemap.text, rootUrl);
  const routeUrls = getRouteUrlsFromSitemap(sitemap.text, rootUrl);
  const stationDirectoryUrl = getStationDirectoryUrl(sitemap.text, rootUrl);
  if (!stationDirectoryUrl) {
    issues.push("sitemap.xml باید هاب /stations/ را داشته باشد.");
  } else {
    try {
      const directoryPage = await fetchText(stationDirectoryUrl);
      issues.push(...inspectStationDirectoryPage(directoryPage.text, stationDirectoryUrl));
    } catch (error) {
      issues.push(`نمونه‌برداری از هاب ایستگاه‌ها ناموفق بود: ${error.message}`);
    }
  }
  const sampledStationUrl = stationUrls[0] || null;
  if (!sampledStationUrl) {
    issues.push("sitemap.xml باید دست‌کم یک صفحهٔ ایستگاه قابل‌خزش داشته باشد.");
  } else {
    try {
      const stationPage = await fetchText(sampledStationUrl);
      issues.push(...inspectStationSeoPage(stationPage.text, sampledStationUrl));
    } catch (error) {
      issues.push(`نمونه‌برداری از صفحهٔ ایستگاه ناموفق بود: ${error.message}`);
    }
  }

  const routeDirectoryUrl = getRouteDirectoryUrl(sitemap.text, rootUrl);
  if (!routeDirectoryUrl) {
    issues.push("sitemap.xml باید هاب /routes/ را داشته باشد.");
  }
  const sampledRouteUrl = routeUrls[0] || null;
  if (!sampledRouteUrl) {
    issues.push("sitemap.xml باید دست‌کم یک صفحهٔ مسیر قابل‌خزش داشته باشد.");
  } else {
    try {
      const routePage = await fetchText(sampledRouteUrl);
      issues.push(...inspectRouteSeoPage(routePage.text, sampledRouteUrl));
    } catch (error) {
      issues.push(`نمونه‌برداری از صفحهٔ مسیر ناموفق بود: ${error.message}`);
    }
  }

  return { issues, rootUrl, sampledStationUrl, sampledRouteUrl };
}

async function main() {
  const inputUrl = process.argv[2] || process.env.ISTGAHYAB_LIVE_URL;
  if (!inputUrl) {
    throw new Error("استفاده: npm run audit:seo:live -- https://istgahyab.ir");
  }
  const { issues, rootUrl } = await auditLiveSeo(inputUrl);
  if (issues.length) {
    console.error(`SEO audit failed for ${rootUrl}`);
    for (const issue of issues) console.error(`- ${issue}`);
    process.exitCode = 1;
    return;
  }
  console.log(`SEO audit passed for ${rootUrl}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
