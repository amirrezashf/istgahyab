import { mkdir, readFile, writeFile } from "node:fs/promises";
import { normalizeMashhadStations, verifySourceSnapshot } from "./source-data-integrity.mjs";

const sourceDataDirectory = "source-data";
const outputFile = `${sourceDataDirectory}/cities.bundle.js`;

function parseWindowBundle(source, globalName) {
  const marker = `window.${globalName} =`;
  const start = source.indexOf(marker);
  if (start === -1) throw new Error(`Missing ${globalName} source bundle.`);
  return JSON.parse(source.slice(start + marker.length).trim().replace(/;\s*$/, ""));
}

const [citiesSource, mashhadSource, provenanceSource] = await Promise.all([
  readFile(outputFile, "utf8"),
  readFile(`${sourceDataDirectory}/mashhad-stations.json`, "utf8"),
  readFile("data/mashhad-data-provenance.json", "utf8"),
]);
const cities = parseWindowBundle(citiesSource, "METRO_PLUS_CITIES");
const mashhadStations = verifySourceSnapshot(mashhadSource, JSON.parse(provenanceSource), "mashhad");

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
