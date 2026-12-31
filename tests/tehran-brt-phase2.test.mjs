import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { performance } from "node:perf_hooks";
import test from "node:test";

const require = createRequire(import.meta.url);
const dataEngine = require("../app-data.js");
const routing = require("../app-routing.js");
const i18n = require("../i18n.js");
const catalog = JSON.parse(readFileSync(new URL("../data/tehran-bus-catalog.json", import.meta.url)));
const mapping = JSON.parse(readFileSync(new URL("../data/tehran-brt-legacy-mapping.json", import.meta.url)));
const bundle = readFileSync(new URL("../data/cities/tehran_bus.bundle.js", import.meta.url), "utf8");
const city = JSON.parse(bundle.slice(bundle.indexOf(" = ", bundle.indexOf('METRO_PLUS_CITY_DATA["tehran_bus"]')) + 3).trim().replace(/;$/, ""));
const route = (from, to) => routing.findDirectedRoadRoute({ from: `brt:${from}`, to: `brt:${to}`, stationMap: city.stations });

test("imports all source BRT lines, ordered directions, and exact stop codes", () => {
  const lines = catalog.lines.filter((line) => line.type === "brt");
  assert.ok(lines.length > 0);
  assert.equal(lines.filter((line) => line.category === "main").length,
    lines.filter((line) => line.number >= 101 && line.number <= 110).length);
  assert.ok(catalog.lines.every((line) => line.service === (line.category === "night" ? "night" : "unspecified")));
  assert.equal(Object.keys(city.roadLines).length, lines.length);
  for (const line of lines) for (const direction of ["forward", "reverse"]) {
    const expected = line.directions[direction].map((stop) => `brt:${stop.code}`);
    assert.deepEqual(city.roadLines[line.number].directions[direction], expected);
    line.directions[direction].slice(0, -1).forEach((stop, index) => {
      const next = line.directions[direction][index + 1];
      assert.ok(city.stations[`brt:${stop.code}`].directedEdges.some((edge) => edge.to === `brt:${next.code}`
        && edge.line === line.number && edge.direction === direction && edge.order === stop.order && edge.nextOrder === next.order));
    });
  }
  assert.deepEqual(city.roadLines[161].directions.reverse, []);
});

test("does not invent a return journey for one-way line 161", () => {
  const ids = city.roadLines[161].directions.forward;
  const isolated = Object.fromEntries(ids.map((id) => [id, {
    ...city.stations[id], directedEdges: city.stations[id].directedEdges.filter((edge) => edge.line === 161),
  }]));
  assert.deepEqual(routing.findDirectedRoadRoute({ from: ids[0], to: ids.at(-1), stationMap: isolated })?.path, ids);
  assert.equal(routing.findDirectedRoadRoute({ from: ids.at(-1), to: ids[0], stationMap: isolated }), null);
});

test("routes both source directions of 101 and distinct 104 forward path", () => {
  for (const [lineNumber, direction] of [[101, "forward"], [101, "reverse"], [104, "forward"], [104, "reverse"]]) {
    const stops = catalog.lines.find((line) => line.number === lineNumber).directions[direction];
    const actual = route(stops[0].code, stops.at(-1).code);
    assert.deepEqual(actual?.path, stops.map((stop) => `brt:${stop.code}`));
    assert.deepEqual([...new Set(actual.lines)], [lineNumber]);
    assert.deepEqual([...new Set(actual.directions)], [direction]);
  }
});

test("rejects opposite platforms and geographic-only transfers", () => {
  assert.equal(route("4125", "4117"), null);
  assert.equal(route("4207", "4209"), null);
  assert.notEqual(city.stations["brt:4207"].sourceCode, city.stations["brt:4209"].sourceCode);
  assert.equal(city.stations["brt:4207"].latitude, city.stations["brt:4209"].latitude);
  assert.equal(city.stations["brt:4207"].longitude, city.stations["brt:4209"].longitude);
});

test("allows a change of line only at one recorded source code", () => {
  const actual = route("4385", "2873");
  assert.deepEqual(actual?.path, ["brt:4385", "brt:2887", "brt:2873"]);
  assert.deepEqual(actual?.lines, [102, 110]);
  assert.equal(actual?.edges[0].direction, "forward");
  assert.equal(actual?.edges[1].direction, "reverse");
});

test("retains all old IDs without guessing five uncertain identities", () => {
  assert.equal(Object.keys(mapping.mapping).length, 52);
  assert.equal(Object.values(mapping.mapping).filter((code) => code === null).length, 5);
  const model = dataEngine.createDataModel({ stationsData: city.stations, roadLines: city.roadLines,
    legacyStationIds: city.legacyStationIds, i18n, lineConfig: {} });
  assert.equal(dataEngine.resolveStationKey("Chaharrah-e Tehranpars", model), "brt:4117");
  assert.equal(dataEngine.resolveStationKey("%50ayaneh%20afshar", model), "brt:1006");
  assert.equal(dataEngine.resolveStationKey("Forodgah", model), "Forodgah");
  assert.equal(model.stationsList.length,
    new Set(catalog.lines.filter((line) => line.type === "brt")
      .flatMap((line) => [...line.directions.forward, ...line.directions.reverse].map((stop) => stop.code))).size);
  assert.equal(model.stationMap.Forodgah.legacyOnly, true);
});

test("keeps metro's bidirectional route model independent", () => {
  const stations = { A: { name: "A", lines: [1], relations: ["B"] }, B: { name: "B", lines: [1], relations: ["A"] } };
  assert.deepEqual(routing.findShortestRoute({ from: "B", to: "A", stationMap: stations, cityId: "tehran" })?.path, ["B", "A"]);
  assert.equal(routing.findDirectedRoadRoute({ from: "B", to: "A", stationMap: stations }), null);
});

test("benchmarks the full BRT graph without a fixed machine-specific threshold", () => {
  const pairs = [["4117", "2942"], ["2953", "4125"], ["6319", "1499"], ["4385", "2873"], ["4125", "4117"]];
  const started = performance.now();
  for (let index = 0; index < 100; index += 1) for (const [from, to] of pairs) route(from, to);
  const elapsed = performance.now() - started;
  assert.ok(Number.isFinite(elapsed));
  console.log(`BRT benchmark: 500 queries, ${elapsed.toFixed(1)} ms total (${(elapsed / 500).toFixed(2)} ms/query)`);
});

test("keeps BRT line discovery in the application", () => {
  const app = readFileSync(new URL("../app-directory-renderer.js", import.meta.url), "utf8");
  assert.match(app, /data-action="set-road-mode"/);
  assert.match(app, /data-action="select-line"/);
});
