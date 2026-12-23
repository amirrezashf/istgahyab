import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const i18n = require("../i18n.js");
require("../app-data.js");
require("../app-routing.js");

const dataEngine = globalThis.ISTGAHYAB_APP_DATA;
const routingEngine = globalThis.ISTGAHYAB_APP_ROUTING;

async function loadMashhadData() {
  const source = await readFile(new URL("../data/cities/mashhad.bundle.js", import.meta.url), "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: "mashhad.bundle.js" });
  return context.window.METRO_PLUS_CITY_DATA.mashhad;
}

function createMashhadModel(city) {
  return dataEngine.createDataModel({
    stationsData: city.stations,
    placesData: city.places,
    mapCoords: city.mapCoords,
    schedules: city.schedules,
    lineConfig: {},
    stationOverrides: {},
    locale: "fa",
    i18n,
    getCoordinates: (latitude, longitude) => ({ lat: String(latitude), lon: String(longitude) }),
    getLocalizedSourceText: (value) => value || "",
    getFacilityLabel: (key) => key,
    facilityLabels: {},
    normalizeLookupKey: dataEngine.normalizeStationLookupKey,
  });
}

test("Mashhad network bundle retains the current source graph and legacy search alias", async () => {
  const city = await loadMashhadData();
  const model = createMashhadModel(city);

  assert.equal(Object.keys(city.stations).length, 41);
  assert.equal(model.stationMap["Shahid Shooshtari"].fa, "شهید فرج الله شوشتری(طالقانی)");
  assert.equal(dataEngine.resolveStationKey("طالقانی", model, { i18n }), "Shahid Shooshtari");
  assert.equal(dataEngine.resolveStationKey("Taleghani", model, { i18n }), "Shahid Shooshtari");
  assert.deepEqual(Array.from(model.stationMap.Basij.lines), [1, 3]);
  assert.deepEqual(Array.from(model.stationMap.Shohada.lines), [2, 3]);
  assert.ok(model.stationMap["VakilAbad"].relations.includes("Koohestan Park"));
  assert.ok(model.stationMap["Koohestan Park"].relations.includes("VakilAbad"));
});

test("Mashhad routing includes every source-marked station", async () => {
  const city = await loadMashhadData();
  const model = createMashhadModel(city);
  const sourceMarked = ["Shahid Raisi", "Shahid Gharani", "Ferdowsi"];

  assert.deepEqual(model.activeStationsList.filter((station) => sourceMarked.includes(station.name)).map((station) => station.name).sort(), sourceMarked.sort());
  assert.deepEqual(routingEngine.findShortestRoute({
    from: "Shohada",
    to: "Ferdowsi",
    stationMap: model.stationMap,
    cityId: "mashhad",
  }).path, ["Shohada", "Shahid Raisi", "Shahid Gharani", "Ferdowsi"]);
  assert.deepEqual(
    routingEngine.findShortestRoute({
      from: "Imam Reza Terminal",
      to: "Shohada",
      stationMap: model.stationMap,
      cityId: "mashhad",
    }).path,
    ["Imam Reza Terminal", "Basij", "Bab Al-javad", "Shohada"]
  );
});
