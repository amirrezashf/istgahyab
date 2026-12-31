import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
require("../app-navigation.js");
require("../app-seo.js");

const navigation = globalThis.ISTGAHYAB_APP_NAVIGATION;
const seo = globalThis.ISTGAHYAB_APP_SEO;
const pages = new Set(["route", "stations", "lines", "map", "more"]);
const resolveStationKey = (value) => ({ Azadi: "Azadi", "Daneshgah-e Sharif": "Daneshgah-e Sharif" }[value] || null);

test("parses shared route, station and invalid hash locations without mutating application state", () => {
  const sharedRoute = navigation.parseLocation({
    hash: "#route?city=tehran&from=Azadi&to=Daneshgah-e%20Sharif",
    search: "",
    pages,
    resolveStationKey,
  });
  assert.deepEqual(sharedRoute, {
    page: "route",
    detailStation: null,
    detailOrigin: "route",
    scrollToTop: false,
    requestedCity: "tehran",
    routeFrom: "Azadi",
    routeTo: "Daneshgah-e Sharif",
    isNotFound: false,
  });

  const station = navigation.parseLocation({ hash: "#station/Daneshgah-e%20Sharif", search: "", pages, resolveStationKey });
  assert.equal(station.page, "station");
  assert.equal(station.detailStation, "Daneshgah-e Sharif");
  assert.equal(station.scrollToTop, true);
  assert.equal(navigation.parseLocation({ hash: "#unknown", search: "", pages, resolveStationKey }).isNotFound, true);
});

test("keeps public station URLs, locale URLs and JSON-LD deterministic", () => {
  assert.equal(seo.getStationSeoPath("tehran_bus", "Daneshgah-e Sharif"), "/stations/tehran-bus/daneshgah-e-sharif/");
  assert.equal(
    seo.getPublicPageUrl({ page: "station", stationId: "Daneshgah-e Sharif", cityId: "tehran", locale: "fa", domain: "istgahyab.ir" }),
    "https://istgahyab.ir/stations/tehran/daneshgah-e-sharif/"
  );
  assert.equal(
    seo.getPublicPageUrl({ page: "stations", cityId: "tehran", locale: "en", domain: "istgahyab.ir" }),
    "https://istgahyab.ir/?lang=en&city=tehran&page=stations"
  );
  assert.equal(
    seo.getPublicPageUrl({ page: "station", stationId: "Azadi", cityId: "tehran", locale: "en", domain: "istgahyab.ir" }),
    "https://istgahyab.ir/?lang=en&city=tehran&page=station&station=Azadi"
  );

  const pageSeo = seo.createPageSeo({
    currentPage: "station",
    detailStation: "Azadi",
    station: { fa: "آزادی", address: "تهران", latitude: 35.7, longitude: 51.4 },
    cityId: "tehran",
    cityName: "تهران و کرج",
    cityConfig: { transport: "metro" },
    appName: "ایستگاه یاب",
    appDomain: "istgahyab.ir",
    locale: "fa",
    localeTag: "fa-IR",
    appLabel: "ایستگاه یاب",
    getCoordinates: (lat, lon) => ({ lat: String(lat), lon: String(lon) }),
  });
  assert.match(pageSeo.title, /آزادی/);
  assert.equal(pageSeo.publicPageUrl, "https://istgahyab.ir/stations/tehran/azadi/");
  assert.equal(pageSeo.jsonLd["@graph"][0]["@type"], "TrainStation");
});

test("regular bus metadata uses its actual app URL and service, while BRT retains public stop pages", () => {
  const common = {
    currentPage: "station", detailStation: "bus:6091", station: { fa: "ایستگاه نمونه", latitude: 35.7, longitude: 51.4 },
    cityId: "tehran_bus", cityName: "Tehran", cityConfig: { transport: "bus" }, roadMode: "bus",
    appName: "Istgahyab", appDomain: "istgahyab.ir", locale: "en", localeTag: "en", appLabel: "Istgahyab",
  };
  const regular = seo.createPageSeo(common);
  assert.equal(regular.publicPageUrl, "https://istgahyab.ir/?lang=en&city=tehran_bus&mode=bus&page=station&station=bus%3A6091");
  assert.match(regular.title, /regular bus/);
  assert.doesNotMatch(regular.title, /bus and BRT/);
  assert.doesNotMatch(regular.title, /Metro|BRT/);
  assert.equal(regular.jsonLd["@graph"][0]["@type"], "BusStation");
  assert.equal(seo.getPublicPageUrl({ page: "lines", cityId: "tehran_bus", mode: "bus", locale: "en", domain: "istgahyab.ir" }), "https://istgahyab.ir/?lang=en&city=tehran_bus&mode=bus&page=lines");
  const brt = seo.createPageSeo({ ...common, roadMode: "brt", detailStation: "brt:4117" });
  assert.equal(brt.publicPageUrl, "https://istgahyab.ir/?lang=en&city=tehran_bus&page=station&station=brt%3A4117");
  assert.match(brt.title, /BRT/);
  assert.doesNotMatch(brt.title, /BRT BRT/);
  assert.equal(brt.alternateUrls.fa, "https://istgahyab.ir/stations/tehran-bus/brt-4117/");
  assert.equal(brt.alternateUrls.en, brt.publicPageUrl);
  assert.equal(brt.alternateUrls["x-default"], brt.alternateUrls.fa);
  const turkishLines = seo.createPageSeo({ ...common, currentPage: "lines", detailStation: null, station: null, roadMode: "bus", locale: "tr", localeTag: "tr-TR" });
  assert.match(turkishLines.title, /Tahran normal otobüs hatları/);
});
