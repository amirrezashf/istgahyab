import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { compareSnapshots, sha256, validateSource } from "../scripts/tehran-bus-data-quality.mjs";

const source = readFileSync(new URL("../source-data/tehran-bus-stations.json", import.meta.url));
const provenance = JSON.parse(readFileSync(new URL("../data/tehran-bus-catalog-provenance.json", import.meta.url)));
const baseline = validateSource(source);
const copy = () => JSON.parse(source);
const parse = (data) => validateSource(Buffer.from(JSON.stringify(data)));

test("pinned snapshot includes its southern line 449 stops", () => {
  assert.equal(sha256(source), provenance.sha256);
  assert.deepEqual(baseline.excludedStops, []);
  assert.equal(baseline.lines.length, 247);
  assert.equal(baseline.relationAnomalies.length, 2);
  assert.deepEqual(baseline.positionGaps, ["821:true:9>11"]);
  const line = baseline.lines.find((item) => item.number === 449);
  assert.deepEqual(line.directions.forward.map((stop) => stop.code), ["7658", "7674"]);
  assert.deepEqual(line.directions.reverse.map((stop) => stop.code), ["7673", "7456"]);
  const same = compareSnapshots(baseline, baseline);
  assert.deepEqual(same.blockers, []);
  assert.deepEqual(same.review, []);
});

test("rejects duplicate IDs, positions, dangling relations and new out-of-range coordinates", () => {
  assert.throws(() => validateSource(Buffer.from('{"1001":{"name":"x"},"1001":{"name":"y"}}')), /Duplicate source stop ID/);
  const invalid = copy();
  invalid["1001"].positions.push({ ...invalid["1001"].positions[0] });
  assert.throws(() => parse(invalid), /Duplicate stop on line\/direction/);
  invalid["1001"].positions.pop();
  invalid["1001"].relations.push({ station: "999999999", line: 106, is_forward: true });
  assert.throws(() => parse(invalid), /Invalid relation/);
  invalid["1001"].relations.pop();
  invalid["1001"].latitude = "20";
  assert.throws(() => parse(invalid), /Out-of-range Tehran coordinates/);
  const unknownLine = { "1001": { name: "نمونه", latitude: "35.7", longitude: "51.4", relations: [],
    positions: [{ line: 111, is_forward: true, position: 1 }] } };
  assert.throws(() => parse(unknownLine), /Unknown Tehran bus line category: 111/);
});

test("reports names, positions, route edges, relations and URL target loss", () => {
  const changed = copy();
  changed["1001"].name = "نام تازه";
  const next = parse(changed);
  const names = compareSnapshots(baseline, next);
  assert.deepEqual(names.names.map((entry) => entry.code), ["1001"]);
  assert.ok(names.review.some((item) => item.includes("names")));

  const removed = copy();
  delete removed["1001"];
  for (const station of Object.values(removed)) station.relations = station.relations.filter((relation) => relation.station !== "1001");
  const diff = compareSnapshots(baseline, parse(removed), { legacy: "1001" });
  assert.ok(diff.removedStops.includes("1001"));
  assert.deepEqual(diff.brokenLegacyTargets, [{ id: "legacy", code: "1001" }]);
  assert.ok(diff.blockers.includes("Legacy URL targets removed"));

  const reversed = copy();
  const a = reversed["1001"].positions.find((p) => p.line === 301 && p.is_forward);
  const b = Object.values(reversed).find((s) => s !== reversed["1001"] && s.positions.some((p) => p.line === 301 && p.is_forward && p.position === 2))
    .positions.find((p) => p.line === 301 && p.is_forward && p.position === 2);
  [a.position, b.position] = [b.position, a.position];
  const routeDiff = compareSnapshots(baseline, parse(reversed));
  assert.ok(routeDiff.order.some((entry) => entry.number === 301 && entry.direction === "forward"));
  assert.ok(routeDiff.removedEdges.length > 0);
  assert.ok(routeDiff.addedEdges.length > 0);

  const gap = copy();
  const shifted = Object.values(gap).find((s) => s.positions.some((p) => p.line === 301 && p.is_forward && p.position === 2))
    .positions.find((p) => p.line === 301 && p.is_forward && p.position === 2);
  shifted.position = 10_000;
  assert.ok(compareSnapshots(baseline, parse(gap)).blockers.includes("New missing stop positions"));
});

test("preparation and explicit acceptance work in an isolated checkout", () => {
  const project = mkdtempSync(join(tmpdir(), "istgahyab-bus-update-"));
  try {
    for (const dir of ["scripts", "source-data", "data", "reports"]) mkdirSync(join(project, dir));
    for (const file of ["scripts/tehran-bus-data-quality.mjs", "scripts/update-tehran-bus-data.mjs",
      "scripts/build-tehran-bus-catalog.mjs", "source-data/tehran-bus-stations.json",
      "data/tehran-bus-catalog-provenance.json", "data/tehran-brt-legacy-mapping.json"]) {
      cpSync(new URL(`../${file}`, import.meta.url), join(project, file));
    }
    const data = copy();
    data["1001"].name = "نام آزمایشی جدید";
    const bytes = Buffer.from(JSON.stringify(data));
    const candidatePath = join(project, "candidate.json");
    writeFileSync(candidatePath, bytes);
    const revision = "a".repeat(40), hash = sha256(bytes);
    const flags = ["--revision", revision, "--sha256", hash, "--license", "ODbL-1.0"];
    const run = (script, operation, extra = []) => spawnSync(process.execPath, [join(project, `scripts/${script}`), operation,
      ...flags, ...extra], { cwd: project, encoding: "utf8" });
    assert.equal(run("update-tehran-bus-data.mjs", "prepare", ["--snapshot", candidatePath]).status, 0);
    assert.notEqual(run("update-tehran-bus-data.mjs", "accept").status, 0);
    assert.equal(sha256(readFileSync(join(project, "source-data/tehran-bus-stations.json"))), provenance.sha256);
    const accepted = run("update-tehran-bus-data.mjs", "accept", ["--review-note", "Reviewed the stop name and preserved its stable code."]);
    assert.equal(accepted.status, 0, accepted.stderr);
    const report = JSON.parse(readFileSync(join(project, `reports/tehran-bus-candidates/${revision}/report.json`)));
    assert.equal(report.reviewDecision, "Reviewed the stop name and preserved its stable code.");
    assert.equal(sha256(readFileSync(join(project, "source-data/tehran-bus-stations.json"))), hash);
    assert.notEqual(run("update-tehran-bus-data.mjs", "prepare", ["--snapshot", candidatePath]).status, 0);
    const build = spawnSync(process.execPath, [join(project, "scripts/build-tehran-bus-catalog.mjs")], { cwd: project, encoding: "utf8" });
    assert.equal(build.status, 0, build.stderr);
    assert.equal(JSON.parse(readFileSync(join(project, "data/tehran-bus-catalog.json"))).sourceRevision, revision);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
