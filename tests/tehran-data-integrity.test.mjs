import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const PROJECT_ROOT = new URL("../", import.meta.url);

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, PROJECT_ROOT), "utf8"));
}

function readTehranBundle() {
  const sandbox = { window: {} };
  vm.runInNewContext(readFileSync(new URL("data/cities/tehran.bundle.js", PROJECT_ROOT), "utf8"), sandbox);
  return sandbox.window.METRO_PLUS_CITY_DATA.tehran;
}

test("Tehran routing data is traceable, bidirectional, and free of self-references", () => {
  const provenance = readJson("data/tehran-data-provenance.json");
  const data = readTehranBundle();
  const stations = data.stations;

  assert.equal(provenance.source.repository, "https://github.com/mostafa-kheibary/tehran-metro-data");
  assert.equal(provenance.source.license, "ODbL-1.0");
  assert.match(provenance.source.revision, /^[0-9a-f]{40}$/);
  assert.equal(provenance.stationCount, 150);
  assert.equal(Object.keys(stations).length, provenance.stationCount);
  assert.deepEqual([...stations["Shahid Sadr"].relations].sort(), ["Gheytariyeh", "Qolhak"]);
  assert.equal(stations["Shahid Sadr"].latitude, 35.78517256576695);
  assert.equal(stations["Shahid Sadr"].longitude, 51.435841867673915);

  for (const [stationName, station] of Object.entries(stations)) {
    for (const relation of station.relations || []) {
      assert.notEqual(relation, stationName, `${stationName} must not link to itself`);
      assert.ok(stations[relation], `${stationName} references missing station ${relation}`);
      assert.ok(stations[relation].relations.includes(stationName), `${stationName} -> ${relation} must be bidirectional`);
    }
  }
});

test("Tehran schedule data declares its independent verification status", () => {
  const provenance = readJson("data/tehran-schedule-provenance.json");

  assert.equal(provenance.network, "tehran");
  assert.deepEqual(Object.keys(provenance.lines).sort(), ["1", "2", "3", "4", "5", "6", "7"]);
  for (const metadata of Object.values(provenance.lines)) {
    assert.equal(metadata.status, "unverified");
    assert.match(metadata.file, /^other\/data-sources\/train_schedule_[1-7]\.json$/);
  }
});

test("production attribution identifies the Tehran Metro graph source and license", () => {
  const notice = readFileSync(new URL("NOTICE.md", PROJECT_ROOT), "utf8");
  const provenance = readJson("data/tehran-data-provenance.json");

  assert.match(notice, /mostafa-kheibary\/tehran-metro-data/);
  assert.match(notice, /ODbL-1\.0/);
  assert.equal(provenance.source.repository, "https://github.com/mostafa-kheibary/tehran-metro-data");
});
