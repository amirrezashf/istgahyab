import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";

const require = createRequire(import.meta.url);
const routing = require("../app-routing.js");
const i18n = require("../i18n.js");
const catalog = JSON.parse(readFileSync(new URL("../data/tehran-bus-catalog.json", import.meta.url)));
const context = { window: {} };
runInNewContext(readFileSync(new URL("../data/cities/tehran_bus.bundle.js", import.meta.url), "utf8"), context);
runInNewContext(readFileSync(new URL("../data/cities/tehran-regular-bus.bundle.js", import.meta.url), "utf8"), context);
const brt = context.window.METRO_PLUS_CITY_DATA.tehran_bus;
const regular = context.window.METRO_PLUS_REGULAR_BUS_DATA;
const stations = { ...brt.stations };
for (const [id, station] of Object.entries(regular.stations)) {
  const existing = stations[id];
  stations[id] = existing ? { ...existing, lines: [...new Set([...existing.lines, ...station.lines])],
    directedEdges: [...existing.directedEdges, ...station.directedEdges] } : station;
}

test("all regular lines keep recorded stop order and direction on every edge", () => {
  const sourceLines = catalog.lines.filter((line) => line.type === "bus");
  assert.ok(sourceLines.length > 0);
  assert.equal(Object.keys(regular.roadLines).length, sourceLines.length);
  for (const line of sourceLines) for (const direction of ["forward", "reverse"]) {
    const ids = regular.roadLines[line.number].directions[direction];
    assert.equal(ids.length, line.directions[direction].length);
    line.directions[direction].slice(0, -1).forEach((stop, index) => {
      const next = line.directions[direction][index + 1];
      assert.ok(stations[ids[index]].directedEdges.some((edge) => edge.to === ids[index + 1]
        && edge.line === line.number && edge.type === "bus" && edge.direction === direction
        && edge.order === stop.order && edge.nextOrder === next.order));
    });
  }
});

test("bus categories follow the pinned source line groups without mixing BRT", () => {
  const expected = { regular: 155, feeder: 34, express: 1, special: 20 };
  const actual = Object.fromEntries(Object.keys(expected).map((category) => [category,
    catalog.lines.filter((line) => line.type === "bus" && line.category === category).length]));
  assert.deepEqual(actual, expected);
  for (const line of catalog.lines.filter((item) => item.type === "bus")) {
    const category = line.number <= 399 ? "regular" : line.number <= 451 ? "feeder" : line.number === 701 ? "express" : "special";
    assert.equal(line.category, category);
    assert.equal(regular.roadLines[line.number].category, category);
  }
  assert.ok(catalog.lines.filter((line) => line.type === "brt").every((line) => !["regular", "feeder", "express"].includes(line.category)));
});

test("line numbers use the selected script in all four interfaces", () => {
  assert.equal(i18n.formatNumber(400, "fa"), "۴۰۰");
  assert.equal(i18n.formatNumber(400, "ar"), "٤٠٠");
  assert.equal(i18n.formatNumber(400, "en"), "400");
  assert.equal(i18n.formatNumber(400, "tr"), "400");
});

test("regular bus lines remain searchable in the application", () => {
  const app = readFileSync(new URL("../app-directory-renderer.js", import.meta.url), "utf8");
  assert.match(app, /lineSearchInput/);
  assert.match(app, /data-line-search=/);
});

test("one-way line 202 has no invented return path", () => {
  const ids = regular.roadLines[202].directions.forward;
  assert.equal(regular.roadLines[202].directions.reverse.length, 0);
  const isolated = Object.fromEntries(ids.map((id) => [id, {
    ...stations[id], lines: [202], directedEdges: stations[id].directedEdges.filter((edge) => edge.line === 202),
  }]));
  assert.deepEqual(routing.findDirectedRoadRoute({ from: ids[0], to: ids.at(-1), stationMap: isolated })?.path, Array.from(ids));
  assert.equal(routing.findDirectedRoadRoute({ from: ids.at(-1), to: ids[0], stationMap: isolated }), null);
});

test("line 449 retains both southern terminal stops and directed return", () => {
  const line = regular.roadLines[449];
  assert.deepEqual(Array.from(line.directions.forward), ["bus:7658", "bus:7674"]);
  assert.deepEqual(Array.from(line.directions.reverse), ["bus:7673", "bus:7456"]);
  assert.equal(regular.stations["bus:7673"].latitude, 35.36657403);
  assert.equal(regular.stations["bus:7674"].latitude, 35.3668846);
  assert.deepEqual(routing.findDirectedRoadRoute({ from: "bus:7658", to: "bus:7674", stationMap: stations })?.path,
    ["bus:7658", "bus:7674"]);
  assert.deepEqual(routing.findDirectedRoadRoute({ from: "bus:7673", to: "bus:7456", stationMap: stations })?.path,
    ["bus:7673", "bus:7456"]);
});

test("line 201 uses its recorded return direction", () => {
  const ids = regular.roadLines[201].directions.reverse;
  const isolated = Object.fromEntries(ids.map((id) => [id, {
    ...stations[id], lines: [201], directedEdges: stations[id].directedEdges.filter((edge) => edge.line === 201 && edge.direction === "reverse"),
  }]));
  const route = routing.findDirectedRoadRoute({ from: ids[0], to: ids.at(-1), stationMap: isolated });
  assert.deepEqual(route?.path, Array.from(ids));
  assert.deepEqual([...new Set(route?.directions)], ["reverse"]);
});

test("regular bus and BRT change only at an identical source stop", () => {
  assert.equal(regular.sharedStopCount, 45);
  const actual = routing.findDirectedRoadRoute({ from: "brt:1029", to: "brt:1094", stationMap: stations });
  assert.ok(actual);
  assert.deepEqual([...new Set(actual.edges.map((edge) => edge.type))], ["bus", "brt"]);
  const change = actual.edges.findIndex((edge, index) => index > 0 && edge.type !== actual.edges[index - 1].type);
  assert.ok(change > 0);
  const sharedId = actual.path[change];
  assert.ok(regular.stations[sharedId] && brt.stations[sharedId]);
  assert.equal(regular.stations[sharedId].latitude, brt.stations[sharedId].latitude);
  assert.equal(regular.stations[sharedId].longitude, brt.stations[sharedId].longitude);
  assert.equal(routing.findDirectedRoadRoute({ from: "brt:4207", to: "brt:4209", stationMap: stations }), null);
});

test("metro graph stays independent of regular road edges", () => {
  const metro = { A: { name: "A", lines: [1], relations: ["B"] }, B: { name: "B", lines: [1], relations: ["A"] } };
  assert.deepEqual(routing.findShortestRoute({ from: "B", to: "A", stationMap: metro, cityId: "tehran" })?.path, ["B", "A"]);
  assert.equal(routing.findDirectedRoadRoute({ from: "B", to: "A", stationMap: metro }), null);
});
