import test from "node:test";
import assert from "node:assert/strict";
import {
  createStationSlug,
  renderStationDirectory,
  renderCityStationIndex,
  renderStationSeoPage,
} from "../scripts/station-seo-pages.mjs";

const city = { id: "tehran", name: "تهران و کرج", type: "metro" };
const tajrish = {
  name: "Tajrish",
  translations: { fa: "تجریش" },
  lines: [1],
  colors: ["#e0001f"],
  latitude: 35.804501,
  longitude: 51.433643,
  address: "میدان قدس، خیابان شریعتی",
  relations: ["Gheytariyeh"],
  elevator: true,
  wc: true,
};
const gheytariyeh = { name: "Gheytariyeh", translations: { fa: "قیطریه" }, lines: [1], relations: ["Tajrish"] };

test("station SEO pages expose an indexable canonical page with real station content", () => {
  const html = renderStationSeoPage({
    city,
    station: tajrish,
    stations: { Tajrish: tajrish, Gheytariyeh: gheytariyeh },
  });

  assert.match(html, /<title>ایستگاه مترو تجریش/);
  assert.match(html, /<link rel="canonical" href="https:\/\/istgahyab\.ir\/stations\/tehran\/tajrish\/"/);
  assert.match(html, /"@type":"TrainStation"/);
  assert.match(html, /"@type":"WebPage"/);
  assert.match(html, /"mainEntity":\{"@id":"https:\/\/istgahyab\.ir\/stations\/tehran\/tajrish\/#station"\}/);
  assert.match(html, /<meta name="googlebot" content="index,follow,max-image-preview:large">/);
  assert.match(html, /<link rel="sitemap" type="application\/xml" href="https:\/\/istgahyab\.ir\/sitemap\.xml">/);
  assert.match(html, /35\.804501/);
  assert.match(html, /قیطریه/);
  assert.match(html, /\?city=tehran&amp;page=station&amp;station=Tajrish/);
  assert.doesNotMatch(html, /مختصات ایستگاه از/);
});

test("station SEO pages credit OSM for sourced Shiraz and Tabriz coordinates", () => {
  for (const id of ["shiraz", "tabriz"]) {
    const html = renderStationSeoPage({ city: { id, name: id, type: "metro" }, station: tajrish, stations: { Tajrish: tajrish } });
    assert.match(html, /مختصات ایستگاه از <a href="https:\/\/www\.openstreetmap\.org\/copyright"/);
  }
});

test("station SEO pages escape data and omit invalid geographic markup", () => {
  const html = renderStationSeoPage({
    city,
    station: { ...tajrish, name: "Unsafe <station>", translations: { fa: "آزمایشی <unsafe>" }, latitude: null, longitude: null },
    stations: {},
  });

  assert.doesNotMatch(html, /<unsafe>/);
  assert.doesNotMatch(html, /GeoCoordinates/);
  assert.match(html, /آزمایشی &lt;unsafe&gt;/);
});

test("city station indexes link to every generated station page", () => {
  const html = renderCityStationIndex({ city, stations: { Tajrish: tajrish, Gheytariyeh: gheytariyeh } });

  assert.match(html, /ایستگاه‌های مترو تهران و کرج/);
  assert.match(html, /\/stations\/tehran\/tajrish\//);
  assert.match(html, /\/stations\/tehran\/gheytariyeh\//);
  assert.match(html, /"@type":"ItemList"/);
  assert.match(html, /"numberOfItems":2/);
});

test("station directory links crawlable city indexes from a stable hub", () => {
  const html = renderStationDirectory({
    cities: [
      { id: "tehran", name: "تهران و کرج", type: "metro", stationCount: 2 },
      { id: "tehran_bus", name: "تهران", type: "brt", stationCount: 3 },
    ],
  });

  assert.match(html, /<link rel="canonical" href="https:\/\/istgahyab\.ir\/stations\/">/);
  assert.match(html, /"@type":"CollectionPage"/);
  assert.match(html, /\/stations\/tehran\//);
  assert.match(html, /\/stations\/tehran-bus\//);
});

test("BRT station pages use bus-specific structured data", () => {
  const html = renderStationSeoPage({
    city: { id: "tehran_bus", name: "تهران", type: "brt" },
    station: tajrish,
    stations: { Tajrish: tajrish },
  });

  assert.match(html, /"@type":"BusStation"/);
  assert.doesNotMatch(html, /"@type":"TrainStation"/);
  assert.match(html, /\?city=tehran_bus&amp;mode=brt&amp;page=station/);
});

test("station slugs remain stable, lowercase, and URL-safe", () => {
  assert.equal(createStationSlug("Bahar Shiraz (Khanevadeh Hospital)"), "bahar-shiraz-khanevadeh-hospital");
  assert.equal(createStationSlug("Shahed - BagherShahr"), "shahed-baghershahr");
});
