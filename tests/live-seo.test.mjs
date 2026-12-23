import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  getStationUrlsFromSitemap,
  getRouteUrlsFromSitemap,
  inspectHtmlSeo,
  inspectRobots,
  inspectSitemap,
  inspectStationDirectoryPage,
  inspectRouteSeoPage,
  inspectStationSeoPage,
} from "../scripts/verify-live-seo.mjs";

const root = "https://istgahyab.ir/";
const alternates = ["fa", "ar", "en", "tr"]
  .map((locale) => `<link rel="alternate" hreflang="${locale}" href="https://istgahyab.ir/?lang=${locale}">`)
  .join("");

test("live SEO audit accepts complete public metadata", () => {
  const html = `
    <meta name="robots" content="index,follow">
    <link rel="canonical" href="https://istgahyab.ir/">
    ${alternates}
    <link rel="alternate" hreflang="x-default" href="https://istgahyab.ir/">
    <script type="application/ld+json">{"@type":"WebSite"}</script>
    <script type="application/ld+json">{"@type":"WebApplication"}</script>
  `;
  const robots = "User-agent: *\nAllow: /\nSitemap: https://istgahyab.ir/sitemap.xml\n";
  const sitemapAlternates = ["fa", "ar", "en", "tr", "x-default"]
    .map((locale) => {
      const href = locale === "x-default" ? root : `https://istgahyab.ir/?lang=${locale}`;
      return `<xhtml:link rel="alternate" hreflang="${locale}" href="${href}"/>`;
    })
    .join("");
  const sitemap = `<urlset xmlns:xhtml="http://www.w3.org/1999/xhtml">${[root, ...["fa", "ar", "en", "tr"].map((locale) => `https://istgahyab.ir/?lang=${locale}`)]
    .map((url) => `<url><loc>${url}</loc></url>`).join("")}</urlset>`;

  assert.deepEqual(inspectHtmlSeo(html, root), []);
  assert.deepEqual(inspectRobots(robots, root), []);
  assert.deepEqual(inspectSitemap(sitemap.replace("</urlset>", `${sitemapAlternates}</urlset>`), root), []);
});

test("live SEO audit reports crawl-blocking metadata", () => {
  assert.match(inspectHtmlSeo('<meta name="robots" content="noindex">', root).join("\n"), /index/);
  assert.match(inspectRobots("User-agent: *\nDisallow: /\n", root).join("\n"), /مسدود/);
  assert.match(inspectSitemap("<urlset></urlset>", root).join("\n"), /شامل/);
});

test("bundled sitemap keeps all language alternates for deployment", () => {
  const sitemap = readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8");
  assert.deepEqual(inspectSitemap(sitemap, root), []);
});

test("live SEO audit recognizes a crawlable station landing page", () => {
  const stationUrl = "https://istgahyab.ir/stations/tehran/tajrish/";
  const page = `
    <meta name="robots" content="index,follow">
    <link rel="canonical" href="${stationUrl}">
    <h1>ایستگاه مترو تجریش</h1>
    <script type="application/ld+json">{"@type":"TrainStation"}</script>
  `;

  assert.deepEqual(inspectStationSeoPage(page, stationUrl), []);
  assert.match(inspectStationSeoPage("<h1>تجریش</h1>", stationUrl).join("\n"), /TrainStation یا BusStation/);
});

test("live SEO audit samples only station URLs, never city index pages", () => {
  const sitemap = `<urlset>
    <url><loc>https://istgahyab.ir/stations/</loc></url>
    <url><loc>https://istgahyab.ir/stations/tehran/</loc></url>
    <url><loc>https://istgahyab.ir/stations/tehran/tajrish/</loc></url>
    <url><loc>https://istgahyab.ir/stations/tehran-bus/azadi/</loc></url>
  </urlset>`;

  assert.deepEqual(getStationUrlsFromSitemap(sitemap, root), [
    "https://istgahyab.ir/stations/tehran/tajrish/",
    "https://istgahyab.ir/stations/tehran-bus/azadi/",
  ]);
});

test("live SEO audit recognizes the station directory hub", () => {
  const directoryUrl = "https://istgahyab.ir/stations/";
  const page = `
    <meta name="robots" content="index,follow">
    <link rel="canonical" href="${directoryUrl}">
    <h1>فهرست ایستگاه‌های مترو و BRT ایران</h1>
    <a href="/stations/tehran/">تهران و کرج</a>
    <script type="application/ld+json">{"@type":"CollectionPage"}</script>
  `;

  assert.deepEqual(inspectStationDirectoryPage(page, directoryUrl), []);
  assert.match(inspectStationDirectoryPage("<h1>فهرست</h1>", directoryUrl).join("\n"), /هاب ایستگاه‌ها/);
});

test("live SEO audit recognizes a crawlable route landing page", () => {
  const routeUrl = "https://istgahyab.ir/routes/tehran/golshahr-to-ferdowsi/";
  const page = `
    <meta name="robots" content="index,follow">
    <link rel="canonical" href="${routeUrl}">
    <h1>مسیریابی مترو از گلشهر به فردوسی</h1>
    <script type="application/ld+json">{"@type":"WebPage","mainEntity":{"@type":"ItemList"}}</script>
  `;
  const sitemap = `<urlset><url><loc>https://istgahyab.ir/routes/</loc></url><url><loc>${routeUrl}</loc></url></urlset>`;

  assert.deepEqual(inspectRouteSeoPage(page, routeUrl), []);
  assert.deepEqual(getRouteUrlsFromSitemap(sitemap, root), [routeUrl]);
  assert.match(inspectRouteSeoPage("<h1>مسیر</h1>", routeUrl).join("\n"), /WebPage و ItemList/);
});
