import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const projectRoot = new URL("../", import.meta.url);

function parseWindowBundle(source, globalName) {
  const marker = `window.${globalName} = window.${globalName} || {};`;
  const assignment = `${marker}\nwindow.${globalName}["tehran"] = `;
  const start = source.indexOf(assignment);
  if (start === -1) throw new Error("Missing compiled Tehran city bundle.");
  return JSON.parse(source.slice(start + assignment.length).trim().replace(/;\s*$/, ""));
}

const [provenanceText, scheduleProvenanceText, sourceStationsText, bundleText] = await Promise.all([
  readFile(new URL("data/tehran-data-provenance.json", projectRoot), "utf8"),
  readFile(new URL("data/tehran-schedule-provenance.json", projectRoot), "utf8"),
  readFile(new URL("other/data-sources/stations.json", projectRoot), "utf8"),
  readFile(new URL("data/cities/tehran.bundle.js", projectRoot), "utf8"),
]);

const provenance = JSON.parse(provenanceText);
const scheduleProvenance = JSON.parse(scheduleProvenanceText);
const sourceStations = JSON.parse(sourceStationsText);
const stations = parseWindowBundle(bundleText, "METRO_PLUS_CITY_DATA").stations;
const sourceHash = createHash("sha256").update(sourceStationsText).digest("hex");

if (provenance.source.sha256 !== sourceHash) throw new Error("Tehran source snapshot hash does not match its provenance record.");
if (provenance.stationCount !== Object.keys(sourceStations).length || provenance.stationCount !== Object.keys(stations).length) {
  throw new Error("Tehran station counts do not match the published snapshot.");
}

for (const [name, sourceStation] of Object.entries(sourceStations)) {
  const station = stations[name];
  if (!station) throw new Error(`Compiled network is missing station: ${name}`);
  if (station.latitude !== Number(sourceStation.latitude) || station.longitude !== Number(sourceStation.longitude)) {
    throw new Error(`Compiled coordinates differ from source: ${name}`);
  }
  for (const relation of station.relations || []) {
    if (relation === name) throw new Error(`Self-reference found: ${name}`);
    if (!stations[relation]) throw new Error(`Unknown relation: ${name} -> ${relation}`);
    if (!stations[relation].relations.includes(name)) throw new Error(`One-way relation: ${name} -> ${relation}`);
  }
}

const shahidSadrRelations = [...stations["Shahid Sadr"].relations].sort().join("|");
if (shahidSadrRelations !== "Gheytariyeh|Qolhak") throw new Error("Shahid Sadr does not have the expected bidirectional neighbors.");

for (let line = 1; line <= 7; line += 1) {
  const status = scheduleProvenance.lines?.[line]?.status;
  if (status !== "unverified") throw new Error(`Schedule line ${line} must declare its independent verification status.`);
}

console.log(`Tehran network audit passed: ${provenance.stationCount} stations, source ${provenance.source.revision}.`);
