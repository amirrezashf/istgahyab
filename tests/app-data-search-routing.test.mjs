import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const i18n = require("../i18n.js");
require("../app-data.js");
require("../app-search.js");
require("../app-routing.js");

const dataEngine = globalThis.ISTGAHYAB_APP_DATA;
const searchEngine = globalThis.ISTGAHYAB_APP_SEARCH;
const routingEngine = globalThis.ISTGAHYAB_APP_ROUTING;

const lineConfig = {
  1: { name: "خط ۱", endpoints: ["A", "C"], endpointsFa: ["الف", "ج"] },
  2: { name: "خط ۲", endpoints: ["C", "D"], endpointsFa: ["ج", "د"] },
};

function createModel() {
  return dataEngine.createDataModel({
    stationsData: {
      A: { name: "A", translations: { fa: "آزادی", en: "Azadi" }, lines: [1], relations: ["B"], latitude: 35.7, longitude: 51.4 },
      B: { name: "B", translations: { fa: "بهار", en: "Bahar" }, lines: [1], relations: ["A", "C"], latitude: 35.71, longitude: 51.41 },
      C: { name: "C", translations: { fa: "تجریش", en: "Tajrish" }, lines: [1, 2], relations: ["B", "D"], latitude: 35.72, longitude: 51.42 },
      D: { name: "D", translations: { fa: "دانشگاه", en: "University" }, lines: [2], relations: ["C"], latitude: 35.73, longitude: 51.43 },
    },
    placesData: [],
    mapCoords: {},
    schedules: {},
    lineConfig,
    stationOverrides: {},
    locale: "fa",
    i18n,
    getCoordinates: (lat, lon) => ({ lat: String(lat), lon: String(lon) }),
    getLocalizedSourceText: (value) => value || "",
    getFacilityLabel: (key) => key,
    facilityLabels: { elevator: "آسانسور" },
    normalizeLookupKey: dataEngine.normalizeStationLookupKey,
  });
}

test("builds an immutable-independent station model with canonical aliases", () => {
  const model = createModel();
  assert.equal(model.stationMap.A.fa, "آزادی");
  assert.equal(dataEngine.resolveStationKey("ازادى", model, { i18n }), "A");
  assert.equal(dataEngine.resolveStationKey("Azadi", model, { i18n }), "A");
  assert.equal(dataEngine.resolveStationKey("%D8%A2%D8%B2%D8%A7%D8%AF%DB%8C", model, { i18n }), "A");
  assert.deepEqual(model.lines[1].main.map((station) => station.name), ["A", "B", "C"]);
});

test("ranks normalized station searches without changing display values", () => {
  const model = createModel();
  const results = searchEngine.rankStations(model.stationsList, "ازادي", { i18n });
  assert.deepEqual(results.map((station) => station.name), ["A"]);
  assert.equal(results[0].fa, "آزادی");
  assert.equal(searchEngine.matchesStation(model.stationMap.A, "ازادى", { i18n }), true);
});

test("finds a lowest-cost route and returns connected transfer segments", () => {
  const model = createModel();
  const graphRoute = routingEngine.findShortestRoute({
    from: "A",
    to: "D",
    stationMap: model.stationMap,
    cityId: "tehran",
    stopBufferMinutes: 0.5,
    transferBufferMinutes: 1,
  });
  assert.deepEqual(graphRoute.path, ["A", "B", "C", "D"]);
  assert.deepEqual(graphRoute.lines, [1, 1, 2]);
  const result = routingEngine.buildRouteResult({
    graphRoute,
    stationMap: model.stationMap,
    lineConfig,
    getLineColor: (line) => `line-${line}`,
    formatMinutes: (minutes) => `${minutes} دقیقه`,
  });
  assert.equal(result.transferCount, 1);
  assert.equal(result.totalStops, 3);
  assert.equal(result.segments.length, 2);
  assert.equal(result.segments[0].stations.at(-1).name, "C");
  assert.equal(result.segments[1].stations[0].name, "C");
  assert.ok(result.estimatedMinutes >= 1);
});

test("keeps source-marked stations selectable and routable", () => {
  const model = dataEngine.createDataModel({
    stationsData: {
      A: { name: "A", translations: { fa: "الف" }, lines: [1], relations: ["B"] },
      B: { name: "B", translations: { fa: "ب" }, lines: [1], relations: ["A", "C"], disabled: true },
      C: { name: "C", translations: { fa: "ج" }, lines: [1], relations: ["B"] },
    },
    lineConfig: { 1: { endpoints: ["A", "C"], endpointsFa: ["الف", "ج"] } },
    i18n,
  });

  assert.equal(model.stationMap.B.disabled, undefined);
  assert.deepEqual(model.activeStationsList.map((station) => station.name), ["A", "B", "C"]);
  assert.deepEqual(routingEngine.findShortestRoute({ from: "A", to: "C", stationMap: model.stationMap, cityId: "mashhad" }).path, ["A", "B", "C"]);
});
