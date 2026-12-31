import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, writeFile } from "node:fs/promises";
import { downloadPinnedStations } from "./source-data-integrity.mjs";

const execFileAsync = promisify(execFile);
const applicationRepository = "https://github.com/mashhadmetro/mashhad-metro";
const dataRepository = "https://github.com/shahriaarrr/mashhad-metro-data";
const sourceDirectory = new URL("../source-data/", import.meta.url);
const dataDirectory = new URL("../data/", import.meta.url);

async function getRevision() {
  const { stdout } = await execFileAsync("git", ["ls-remote", `${dataRepository}.git`, "refs/heads/main"]);
  const revision = stdout.trim().split(/\s+/)[0];
  if (!/^[0-9a-f]{40}$/.test(revision)) throw new Error("Unable to resolve the upstream Mashhad data revision.");
  return revision;
}

const { revision, sourceBytes, stations, sha256 } = await downloadPinnedStations({
  network: "mashhad", repository: dataRepository, resolveRevision: getRevision,
  fetchResponse: (url) => fetch(url, { headers: { Accept: "application/json" } }),
});
await mkdir(sourceDirectory, { recursive: true });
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
    sha256,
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
  writeFile(new URL("mashhad-stations.json", sourceDirectory), sourceBytes),
  writeFile(new URL("mashhad-data-provenance.json", dataDirectory), `${JSON.stringify(provenance, null, 2)}\n`),
]);

console.log(`Synced ${provenance.stationCount} Mashhad stations from ${revision}.`);
