import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import test from "node:test";

const require = createRequire(import.meta.url);
require("../app-runtime.js");

const runtime = globalThis.ISTGAHYAB_APP_RUNTIME;
const CITY_IDS = ["tehran", "tehran_bus", "mashhad", "esfahan", "shiraz", "tabriz"];
const FACILITY_KEYS = [
  "wc", "coffeeShop", "groceryStore", "fastFood", "atm", "bicycleParking", "waterCooler", "prayerRoom",
  "freeWifi", "elevator", "cleanFood", "metroPolice", "blindPath", "fireSuppressionSystem", "fireExtinguisher",
  "creditTicketSales", "waitingChair", "camera", "trashCan", "smoking", "petsAllowed",
];

function loadCity(cityId) {
  const sandbox = {};
  const source = readFileSync(new URL(`../data/cities/${cityId}.bundle.js`, import.meta.url), "utf8");
  new Function("window", source)(sandbox);
  return sandbox.METRO_PLUS_CITY_DATA?.[cityId];
}

function findPath(stations, start, end, line) {
  const queue = [[start]];
  const visited = new Set([start]);
  while (queue.length) {
    const path = queue.shift();
    const current = path.at(-1);
    if (current === end) return path;
    for (const neighbor of stations[current]?.relations || []) {
      if (visited.has(neighbor) || !stations[neighbor]?.lines?.includes(line)) continue;
      visited.add(neighbor);
      queue.push([...path, neighbor]);
    }
  }
  return [];
}

test("keeps every generated city bundle structurally valid", () => {
  for (const cityId of CITY_IDS) {
    const city = loadCity(cityId);
    assert.ok(city, `${cityId} bundle is missing`);
    const stations = city.stations || {};
    const stationIds = new Set(Object.keys(stations));
    assert.ok(stationIds.size > 0, `${cityId} has no stations`);

    for (const [stationId, station] of Object.entries(stations)) {
      assert.equal(station.name, stationId, `${cityId}:${stationId} has a mismatched stable name`);
      assert.ok(Array.isArray(station.lines) && (station.lines.length > 0 || cityId === "tehran_bus" && station.legacyOnly), `${cityId}:${stationId} has no line`);
      assert.equal(new Set(station.lines).size, station.lines.length, `${cityId}:${stationId} has duplicate lines`);
      assert.ok(station.translations?.fa || station.name, `${cityId}:${stationId} has no display name`);
      for (const relation of station.relations || []) {
        assert.ok(stationIds.has(relation), `${cityId}:${stationId} points to a missing station ${relation}`);
        assert.notEqual(relation, stationId, `${cityId}:${stationId} points to itself`);
      }
      for (const edge of station.directedEdges || []) {
        assert.ok(stationIds.has(edge.to), `${cityId}:${stationId} has a missing directed target`);
        assert.ok(station.lines.includes(edge.line), `${cityId}:${stationId} has an unknown directed line`);
        assert.ok(edge.nextOrder > edge.order, `${cityId}:${stationId} has invalid stop order`);
      }
      for (const key of FACILITY_KEYS) {
        if (key in station) assert.ok(typeof station[key] === "boolean" || station[key] === null, `${cityId}:${stationId}:${key} is not boolean/null`);
      }
      if (station.latitude !== null || station.longitude !== null) {
        assert.equal(typeof station.latitude, "number", `${cityId}:${stationId} latitude is not numeric`);
        assert.equal(typeof station.longitude, "number", `${cityId}:${stationId} longitude is not numeric`);
      }
    }

    for (const stationId of Object.keys(city.mapCoords || {})) {
      assert.ok(stationIds.has(stationId), `${cityId} map coordinate has no station: ${stationId}`);
    }
    for (const place of city.places || []) {
      assert.equal(typeof place.name, "string", `${cityId} place has no name`);
      assert.ok(Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude)), `${cityId}:${place.name} has invalid coordinates`);
    }
  }
});

test("keeps each declared city line connected through its station relations", () => {
  for (const cityId of CITY_IDS) {
    const city = loadCity(cityId);
    const stations = city.stations || {};
    if (cityId === "tehran_bus") {
      for (const [line, data] of Object.entries(city.roadLines)) for (const [direction, ids] of Object.entries(data.directions)) {
        ids.slice(0, -1).forEach((id, index) => assert.ok(stations[id].directedEdges.some((edge) =>
          edge.to === ids[index + 1] && edge.line === Number(line) && edge.direction === direction),
        `${cityId} line ${line} ${direction} has a missing ordered edge`));
      }
      continue;
    }
    const lines = [...new Set(Object.values(stations).flatMap((station) => station.lines || []))];
    for (const line of lines) {
      const lineStations = Object.keys(stations).filter((stationId) => stations[stationId].lines.includes(line));
      if (lineStations.length < 2) continue;
      assert.ok(findPath(stations, lineStations[0], lineStations.at(-1), line).length, `${cityId} line ${line} is disconnected`);
    }
  }
});

test("Shiraz includes both operating lines and the Imam Hossein transfer", () => {
  const stations = loadCity("shiraz").stations;
  const line1 = Object.keys(stations).filter((id) => stations[id].lines.includes(1));
  const line2 = Object.keys(stations).filter((id) => stations[id].lines.includes(2));
  assert.equal(line1.length, 20);
  assert.equal(line2.length, 7);
  assert.equal(stations["شیراز-12"].translations.fa, "امام حسین");
  assert.deepEqual(stations["شیراز-12"].lines, [1, 2]);
  assert.deepEqual(findPath(stations, "شیراز-21", "شیراز-12", 2), [
    "شیراز-21", "شیراز-22", "شیراز-23", "شیراز-24", "شیراز-25", "شیراز-26", "شیراز-12",
  ]);
  assert.ok(stations["شیراز-12"].relations.includes("شیراز-26"));
  assert.ok(!Object.values(stations).some((station) => station.serviceHours), "Unverified per-station hours must not be published");
});
