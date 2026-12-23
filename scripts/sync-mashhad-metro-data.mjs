import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, writeFile } from "node:fs/promises";

const execFileAsync = promisify(execFile);
const applicationRepository = "https://github.com/mashhadmetro/mashhad-metro";
const dataRepository = "https://github.com/shahriaarrr/mashhad-metro-data";
const dataUrl = "https://raw.githubusercontent.com/shahriaarrr/mashhad-metro-data/main/data/stations.json";
const sourceDirectory = new URL("../other/data-sources/", import.meta.url);
const dataDirectory = new URL("../data/", import.meta.url);

function validateStations(stations) {
  if (!stations || typeof stations !== "object" || Array.isArray(stations)) {
    throw new Error("Mashhad Metro source is not a station object.");
  }
  const names = Object.keys(stations);
  if (names.length < 40) throw new Error(`Unexpected Mashhad station count: ${names.length}.`);
  for (const name of names) {
    const station = stations[name];
    // Routing uses the object key as the stable ID. The upstream display-name
    // field can lag behind a rename, so do not reject an otherwise valid graph.
    if (!station || typeof station.name !== "string" || !Array.isArray(station.lines) || !Array.isArray(station.relations)) {
      throw new Error(`Invalid Mashhad station record: ${name}.`);
    }
  }
  const renamedStation = stations["Shahid Shooshtari"];
  if (!renamedStation || !renamedStation.translations?.fa?.includes("شوشتری")) {
    throw new Error("Expected the renamed Shahid Shooshtari station in Mashhad data.");
  }
}

async function getRevision() {
  const { stdout } = await execFileAsync("git", ["ls-remote", `${dataRepository}.git`, "refs/heads/main"]);
  const revision = stdout.trim().split(/\s+/)[0];
  if (!/^[0-9a-f]{40}$/.test(revision)) throw new Error("Unable to resolve the upstream Mashhad data revision.");
  return revision;
}

const response = await fetch(dataUrl, { headers: { Accept: "application/json" } });
if (!response.ok) throw new Error(`Unable to download Mashhad Metro data: HTTP ${response.status}.`);

const sourceText = await response.text();
const stations = JSON.parse(sourceText);
validateStations(stations);

const [revision] = await Promise.all([getRevision(), mkdir(sourceDirectory, { recursive: true })]);
const provenance = {
  schemaVersion: 1,
  network: "mashhad",
  stationCount: Object.keys(stations).length,
  source: {
    applicationRepository,
    dataRepository,
    dataPath: "data/stations.json",
    revision,
    retrievedAt: new Date().toISOString(),
    sha256: createHash("sha256").update(sourceText).digest("hex"),
    license: "ODbL-1.0",
  },
  transformations: {
    graph: "Valid relations are made bidirectional for routing.",
    legacyAliases: "The former Taleghani identifier resolves to Shahid Shooshtari for saved routes and shared links.",
    availability: "Source availability flags are retained only in the source snapshot and are not used as live-service or route-planning restrictions.",
  },
  limitations: [
    "This network snapshot does not establish real-time service status.",
    "Train schedules are not provided by this source and are not inferred.",
  ],
};

await Promise.all([
  // Preserve upstream bytes so the recorded source checksum is reproducible.
  writeFile(new URL("mashhad-stations.json", sourceDirectory), sourceText),
  writeFile(new URL("mashhad-data-provenance.json", dataDirectory), `${JSON.stringify(provenance, null, 2)}\n`),
]);

console.log(`Synced ${provenance.stationCount} Mashhad stations from ${revision}.`);
