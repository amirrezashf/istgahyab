import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const provenance = JSON.parse(readFileSync(new URL("../data/osm-station-coordinates.json", import.meta.url), "utf8"));

function readCityBundle(cityId) {
  const source = readFileSync(new URL(`../data/cities/${cityId}.bundle.js`, import.meta.url), "utf8");
  const match = source.match(new RegExp(`window\\.METRO_PLUS_CITY_DATA\\["${cityId}"\\] = (\\{.*\\});`, "s"));
  assert.ok(match, `${cityId} bundle exists`);
  return JSON.parse(match[1]);
}

test("keeps sourced Shiraz and Tabriz points traceable to unique OSM stations", () => {
  assert.equal(provenance.source, "OpenStreetMap via Overpass API");
  assert.equal(provenance.license, "ODbL-1.0");
  assert.equal(provenance.licenseUrl, "https://www.openstreetmap.org/copyright");
  assert.ok(Date.parse(provenance.snapshot));
  const nodeIds = new Set();
  const bounds = { shiraz: { lat: [29.2, 30], lon: [52.2, 53.1] }, tabriz: { lat: [37.7, 38.6], lon: [45.8, 46.9] } };
  for (const cityId of ["shiraz", "tabriz"]) {
    const stations = readCityBundle(cityId).stations;
    const mapping = provenance.cities[cityId];
    assert.deepEqual(Object.keys(mapping).sort(), Object.keys(stations).sort());
    for (const [stationId, point] of Object.entries(mapping)) {
      assert.equal(Number.isSafeInteger(point.osmNode), true);
      assert.equal(nodeIds.has(point.osmNode), false);
      nodeIds.add(point.osmNode);
      assert.ok(point.osmName);
      assert.equal(point.stationName, stations[stationId].translations.fa);
      assert.ok(point.latitude >= bounds[cityId].lat[0] && point.latitude <= bounds[cityId].lat[1]);
      assert.ok(point.longitude >= bounds[cityId].lon[0] && point.longitude <= bounds[cityId].lon[1]);
      assert.equal(stations[stationId].latitude, point.latitude);
      assert.equal(stations[stationId].longitude, point.longitude);
    }
  }
});
