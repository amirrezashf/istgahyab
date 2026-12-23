import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile } from "node:fs/promises";

const execFileAsync = promisify(execFile);
const repository = "https://github.com/mostafa-kheibary/tehran-metro-data";
const repositoryGitUrl = `${repository}.git`;
const dataUrl = "https://raw.githubusercontent.com/mostafa-kheibary/tehran-metro-data/main/data/stations.json";
const sourceDirectory = new URL("../other/data-sources/", import.meta.url);
const dataDirectory = new URL("../data/", import.meta.url);

function parseWindowBundle(source, globalName) {
  const marker = `window.${globalName}=`;
  const start = source.indexOf(marker);
  if (start === -1) throw new Error(`Missing ${globalName} source bundle.`);
  return JSON.parse(source.slice(start + marker.length).trim().replace(/;\s*$/, ""));
}

function validateStations(stations) {
  if (!stations || typeof stations !== "object" || Array.isArray(stations)) {
    throw new Error("Tehran Metro source is not a station object.");
  }
  const names = Object.keys(stations);
  if (names.length < 100) throw new Error(`Unexpected Tehran station count: ${names.length}.`);
  for (const name of names) {
    const station = stations[name];
    if (!station || station.name !== name || !Array.isArray(station.lines) || !Array.isArray(station.relations)) {
      throw new Error(`Invalid station record: ${name}.`);
    }
  }
}

async function getRevision() {
  const { stdout } = await execFileAsync("git", ["ls-remote", repositoryGitUrl, "refs/heads/main"]);
  const revision = stdout.trim().split(/\s+/)[0];
  if (!/^[0-9a-f]{40}$/.test(revision)) throw new Error("Unable to resolve the upstream main revision.");
  return revision;
}

const response = await fetch(dataUrl, { headers: { Accept: "application/json" } });
if (!response.ok) throw new Error(`Unable to download Tehran Metro data: HTTP ${response.status}.`);

const sourceText = await response.text();
const stations = JSON.parse(sourceText);
validateStations(stations);

const [revision, existingBundleSource] = await Promise.all([
  getRevision(),
  readFile(new URL("data.bundle.js", sourceDirectory), "utf8"),
]);
const existingBundle = parseWindowBundle(existingBundleSource, "METRO_PLUS_DATA");
const snapshot = { ...existingBundle, stations };
const retrievedAt = new Date().toISOString();
const sourceHash = createHash("sha256").update(sourceText).digest("hex");
const provenance = {
  schemaVersion: 1,
  network: "tehran",
  stationCount: Object.keys(stations).length,
  source: {
    repository,
    dataPath: "data/stations.json",
    revision,
    retrievedAt,
    sha256: sourceHash,
    license: "ODbL-1.0",
  },
  transformations: {
    coordinates: "Published source coordinates are preserved as numbers.",
    graph: "Self references and unknown relations are removed; valid relations are made bidirectional for routing.",
  },
  limitations: [
    "This network snapshot does not establish real-time service status.",
    "Train schedules are maintained independently and have separate provenance.",
  ],
};

await Promise.all([
  // Keep the downloaded bytes intact so the recorded source checksum remains
  // independently reproducible from the checked-in snapshot.
  writeFile(new URL("stations.json", sourceDirectory), sourceText),
  writeFile(new URL("data.bundle.js", sourceDirectory), `window.METRO_PLUS_DATA=${JSON.stringify(snapshot)};\n`),
  writeFile(new URL("tehran-data-provenance.json", dataDirectory), `${JSON.stringify(provenance, null, 2)}\n`),
]);

console.log(`Synced ${provenance.stationCount} Tehran stations from ${revision}.`);
