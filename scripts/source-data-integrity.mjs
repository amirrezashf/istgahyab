import { createHash } from "node:crypto";

const bounds = {
  tehran: { latitude: [35.4, 36.2], longitude: [50.7, 52.2], lines: 7, minimum: 100 },
  mashhad: { latitude: [35.4, 36.6], longitude: [58.6, 60.4], lines: 3, minimum: 40 },
};

export function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

export function validateStations(stations, network) {
  const rules = bounds[network];
  if (!rules || !stations || typeof stations !== "object" || Array.isArray(stations)) {
    throw new Error(`Invalid ${network} station collection.`);
  }
  const names = Object.keys(stations);
  if (names.length < rules.minimum) throw new Error(`Unexpected ${network} station count: ${names.length}.`);
  for (const name of names) {
    const station = stations[name];
    const validText = (value) => typeof value === "string" && value.trim().length > 0 && value.length <= 500 && !/[\u0000-\u001f\u007f]/.test(value);
    if (!validText(name) || !station || typeof station !== "object" || !validText(station.name)
      || (network === "tehran" && station.name !== name)
      || !validText(station.translations?.fa) || (station.address != null && !validText(station.address))
      || !Array.isArray(station.lines) || station.lines.length === 0
      || station.lines.some((line) => !Number.isInteger(line) || line < 1 || line > rules.lines)
      || new Set(station.lines).size !== station.lines.length
      || !Array.isArray(station.relations)
      || station.relations.some((relation) => !validText(relation) || relation === name || !Object.hasOwn(stations, relation))
      || new Set(station.relations).size !== station.relations.length) {
      throw new Error(`Invalid ${network} station record: ${name}.`);
    }
    for (const field of ["latitude", "longitude"]) {
      const value = station[field];
      const number = Number(value);
      if ((typeof value !== "number" && (typeof value !== "string" || !value.trim()))
        || !Number.isFinite(number) || number < rules[field][0] || number > rules[field][1]) {
        throw new Error(`Invalid ${network} ${field}: ${name}.`);
      }
    }
  }
  if (network === "mashhad" && !stations["Shahid Shooshtari"]?.translations.fa.includes("شوشتری")) {
    throw new Error("Expected the renamed Shahid Shooshtari station in Mashhad data.");
  }
}

export function verifySourceSnapshot(sourceText, provenance, network) {
  if (provenance?.network !== network || !/^[0-9a-f]{40}$/.test(provenance.source?.revision || "")) {
    throw new Error(`Invalid ${network} source revision or provenance.`);
  }
  if (sha256(sourceText) !== provenance.source.sha256) throw new Error(`${network} source SHA-256 mismatch.`);
  const stations = JSON.parse(sourceText);
  validateStations(stations, network);
  if (Object.keys(stations).length !== provenance.stationCount) throw new Error(`${network} station count mismatch.`);
  return stations;
}

// Mashhad keeps upstream IDs while completing the bidirectional route graph.
export function normalizeMashhadStations(stations) {
  const normalized = Object.fromEntries(Object.entries(stations).map(([id, station]) => [id, {
    ...station,
    name: id,
    relations: [...new Set(station.relations.filter((relatedId) => relatedId !== id && stations[relatedId]))],
  }]));
  for (const [id, station] of Object.entries(normalized)) {
    for (const relatedId of station.relations) {
      if (!normalized[relatedId].relations.includes(id)) normalized[relatedId].relations.push(id);
    }
  }
  const renamedStation = normalized["Shahid Shooshtari"];
  renamedStation.searchAliases = [...new Set([
    ...(renamedStation.searchAliases || []), "Taleghani", "طالقانی", "شهید فرج الله شوشتری", "شهید فرج‌الله شوشتری",
  ])];
  return normalized;
}

export async function downloadPinnedStations({ network, repository, resolveRevision, fetchResponse }) {
  const revision = (await resolveRevision()).trim();
  if (!/^[0-9a-f]{40}$/.test(revision)) throw new Error(`Unable to resolve ${network} upstream revision.`);
  const url = `${repository.replace("https://github.com/", "https://raw.githubusercontent.com/")}/${revision}/data/stations.json`;
  const response = await fetchResponse(url);
  if (!response.ok) throw new Error(`Unable to download ${network} data at ${revision}: HTTP ${response.status}.`);
  if (response.url !== url) throw new Error(`${network} download did not remain at pinned revision ${revision}.`);
  const sourceBytes = Buffer.from(await response.arrayBuffer());
  const sourceText = new TextDecoder("utf-8", { fatal: true }).decode(sourceBytes);
  const stations = JSON.parse(sourceText);
  validateStations(stations, network);
  return { revision, sourceBytes, sourceText, stations, sha256: sha256(sourceBytes) };
}
