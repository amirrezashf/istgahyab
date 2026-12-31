import test from "node:test";
import assert from "node:assert/strict";
import { findStaticRoute, getRoutePath, renderRouteSeoPage } from "../scripts/route-seo-pages.mjs";

const city = { id: "tehran", name: "تهران و کرج", type: "metro" };
const stations = {
  Golshahr: { name: "Golshahr", translations: { fa: "گلشهر" }, lines: [5], relations: ["Sadeghiyeh"] },
  Sadeghiyeh: { name: "Sadeghiyeh", translations: { fa: "صادقیه" }, lines: [2, 5], relations: ["Golshahr", "Ferdowsi"] },
  Ferdowsi: { name: "Ferdowsi", translations: { fa: "فردوسی" }, lines: [2], relations: ["Sadeghiyeh"] },
};

test("static route SEO pages calculate a conservative graph route", () => {
  const route = findStaticRoute(stations, "tehran", "Golshahr", "Ferdowsi");

  assert.deepEqual(route.path, ["Golshahr", "Sadeghiyeh", "Ferdowsi"]);
  assert.deepEqual(route.lines, [5, 2]);
  assert.equal(route.totalStops, 2);
  assert.equal(route.transferCount, 1);
  assert.equal(route.estimatedMinutes, 11);
});

test("route pages expose a canonical, route details, both preferences, and an app CTA", () => {
  const fastest = findStaticRoute(stations, "tehran", "Golshahr", "Ferdowsi", 4.5);
  const fewest = findStaticRoute(stations, "tehran", "Golshahr", "Ferdowsi", 24);
  const html = renderRouteSeoPage({ city, stations, from: stations.Golshahr, to: stations.Ferdowsi, fastest, fewest });

  assert.equal(getRoutePath("tehran", stations.Golshahr, stations.Ferdowsi), "/routes/tehran/golshahr-to-ferdowsi/");
  assert.match(html, /مسیریابی مترو از گلشهر به فردوسی/);
  assert.match(html, /<link rel="canonical" href="https:\/\/istgahyab\.ir\/routes\/tehran\/golshahr-to-ferdowsi\/">/);
  assert.match(html, /"@type":"WebPage"/);
  assert.match(html, /سریع‌ترین مسیر پیشنهادی/);
  assert.match(html, /مسیر با کمترین تعویض خط/);
  assert.match(html, /#route\?city=tehran&amp;from=Golshahr&amp;to=Ferdowsi/);
});

test("static route SEO pages do not invent a route for disconnected stations", () => {
  assert.equal(findStaticRoute(stations, "tehran", "Golshahr", "Missing"), null);
});

test("static route SEO pages include source-marked stations", () => {
  const sourceMarkedNetwork = {
    A: { name: "A", translations: { fa: "الف" }, lines: [1], relations: ["B"] },
    B: { name: "B", translations: { fa: "ب" }, lines: [1], relations: ["A", "C"], disabled: true },
    C: { name: "C", translations: { fa: "ج" }, lines: [1], relations: ["B"] },
  };

  assert.deepEqual(findStaticRoute(sourceMarkedNetwork, "mashhad", "A", "C").path, ["A", "B", "C"]);
});

test("BRT public route pages do not present estimated times or train-only instructions", () => {
  const brtCity = { id: "tehran_bus", name: "تهران", type: "brt" };
  const brtStations = {
    A: { name: "A", translations: { fa: "الف" }, lines: [1], relations: ["B"] },
    B: { name: "B", translations: { fa: "ب" }, lines: [1], relations: ["A"] },
  };
  const route = findStaticRoute(brtStations, "tehran_bus", "A", "B");
  const html = renderRouteSeoPage({ city: brtCity, stations: brtStations, from: brtStations.A, to: brtStations.B, fastest: route, fewest: route });
  assert.match(html, /مسیر پیشنهادی بر اساس دادهٔ ثبت‌شده/);
  assert.match(html, /زمان‌بندی و وضعیت زنده در دسترس نیست/);
  assert.doesNotMatch(html, /سریع‌ترین مسیر|زمان تقریبی|انتظار تا حرکت قطار|حدود \d+ دقیقه/);
});
