import { mkdir, readFile, writeFile } from "node:fs/promises";

const sourceDataDirectory = "other/data-sources";
const outputFile = `${sourceDataDirectory}/cities.bundle.js`;

function parseWindowBundle(source, globalName) {
  const marker = `window.${globalName} =`;
  const start = source.indexOf(marker);
  if (start === -1) throw new Error(`Missing ${globalName} source bundle.`);
  return JSON.parse(source.slice(start + marker.length).trim().replace(/;\s*$/, ""));
}

// The upstream graph uses object keys as relation IDs. Preserve those stable
// IDs even when a displayed station name changes, then complete reverse links.
function normalizeMashhadStations(stations) {
  const normalized = Object.fromEntries(Object.entries(stations).map(([id, station]) => [id, {
    ...station,
    name: id,
    relations: [...new Set((station.relations || []).filter((relatedId) => relatedId !== id && stations[relatedId]))],
  }]));

  Object.entries(normalized).forEach(([id, station]) => {
    station.relations.forEach((relatedId) => {
      if (!normalized[relatedId].relations.includes(id)) normalized[relatedId].relations.push(id);
    });
  });

  const renamedStation = normalized["Shahid Shooshtari"];
  if (renamedStation) {
    renamedStation.searchAliases = [...new Set([
      ...(renamedStation.searchAliases || []),
      "Taleghani",
      "طالقانی",
      "شهید فرج الله شوشتری",
      "شهید فرج‌الله شوشتری",
    ])];
  }

  return normalized;
}

const [citiesSource, mashhadSource] = await Promise.all([
  readFile(outputFile, "utf8"),
  readFile(`${sourceDataDirectory}/mashhad-stations.json`, "utf8"),
]);
const cities = parseWindowBundle(citiesSource, "METRO_PLUS_CITIES");
const mashhadStations = JSON.parse(mashhadSource);

cities.mashhad = {
  ...cities.mashhad,
  source: "mashhadmetro/mashhad-metro; shahriaarrr/mashhad-metro-data",
  stations: normalizeMashhadStations(mashhadStations),
  schedules: {},
};

await mkdir(sourceDataDirectory, { recursive: true });
await writeFile(
  outputFile,
  `/* Generated from public metro datasets. Run: node scripts/build-city-data.mjs */\nwindow.METRO_PLUS_CITIES = ${JSON.stringify(cities)};\n`
);
console.log(`Updated ${outputFile} with ${Object.keys(cities.mashhad.stations).length} Mashhad stations.`);
