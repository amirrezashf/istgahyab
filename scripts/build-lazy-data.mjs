import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const outputDataDirectory = new URL("../data/", import.meta.url);
const cityDirectory = new URL("../data/cities/", import.meta.url);
const scheduleDirectory = new URL("../data/schedules/", import.meta.url);
const sourceDataDirectory = new URL("../other/data-sources/", import.meta.url);
const appVersion = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8")).version;

const cityCoordinateBounds = {
  tehran: { lat: [35.4, 36.2], lon: [50.7, 52.2] },
  tehran_bus: { lat: [35.4, 36.2], lon: [50.7, 52.2] },
  esfahan: { lat: [32.3, 33], lon: [51.2, 52.1] },
  mashhad: { lat: [35.4, 36.6], lon: [58.6, 60.4] },
  shiraz: { lat: [29.2, 30], lon: [52.2, 53.1] },
  tabriz: { lat: [37.7, 38.6], lon: [45.8, 46.9] },
};

// This source pair has identical coordinates despite different addresses. Keep
// the unverified value out of map links until a primary-source coordinate exists.
const withheldCoordinates = { mashhad: new Set(["Fajr"]) };

function parseWindowBundle(source, globalName) {
  const match = source.match(new RegExp(`window\\.${globalName}\\s*=\\s*`));
  if (!match || match.index === undefined) throw new Error(`Missing ${globalName} in source bundle`);
  const serialized = source.slice(match.index + match[0].length).trim().replace(/;\s*$/, "");
  return JSON.parse(serialized);
}

function sri(contents) {
  return `sha384-${createHash("sha384").update(contents).digest("base64")}`;
}

function cityBundle(cityId, cityData) {
  return `/* Generated city network data. Run: node scripts/build-lazy-data.mjs */\nwindow.METRO_PLUS_CITY_DATA = window.METRO_PLUS_CITY_DATA || {};\nwindow.METRO_PLUS_CITY_DATA[${JSON.stringify(cityId)}] = ${JSON.stringify(cityData)};\n`;
}

function scheduleBundle(line, schedule) {
  return `/* Generated Tehran line schedule. Run: node scripts/build-lazy-data.mjs */\nwindow.METRO_PLUS_SCHEDULE_DATA = window.METRO_PLUS_SCHEDULE_DATA || {};\nwindow.METRO_PLUS_SCHEDULE_DATA[${line}] = ${JSON.stringify(schedule)};\n`;
}

function hasCityCoordinates(cityId, station) {
  const bounds = cityCoordinateBounds[cityId];
  const latitude = Number(station.latitude);
  const longitude = Number(station.longitude);
  return Boolean(
    bounds
      && Number.isFinite(latitude)
      && Number.isFinite(longitude)
      && latitude >= bounds.lat[0]
      && latitude <= bounds.lat[1]
      && longitude >= bounds.lon[0]
      && longitude <= bounds.lon[1]
  );
}

function sanitizeCityCoordinates(cityId, cityData) {
  const withheld = withheldCoordinates[cityId] || new Set();
  const stations = Object.fromEntries(Object.entries(cityData.stations || {}).map(([stationId, station]) => {
    // A source flag is only a snapshot and cannot reliably represent live
    // operations. Do not turn it into a route-planning restriction.
    const { disabled: _availabilityFlag, ...stationData } = station;
    if (withheld.has(stationId) || !hasCityCoordinates(cityId, station)) {
      return [stationId, { ...stationData, latitude: null, longitude: null }];
    }
    return [stationId, { ...stationData, latitude: Number(station.latitude), longitude: Number(station.longitude) }];
  }));
  return { ...cityData, stations };
}

function normalizeTehranGraph(stations) {
  const normalized = Object.fromEntries(Object.entries(stations || {}).map(([stationName, station]) => {
    const relations = [...new Set((station.relations || []).filter((relation) => relation !== stationName && stations[relation]))];
    return [stationName, { ...station, relations }];
  }));

  // Metro travel is bidirectional. Preserve upstream data while repairing one-way
  // references so a malformed edge cannot make an entire branch unreachable.
  for (const [stationName, station] of Object.entries(normalized)) {
    for (const relation of station.relations) {
      const target = normalized[relation];
      if (target && !target.relations.includes(stationName)) target.relations.push(stationName);
    }
  }
  return normalized;
}

const [tehranSource, tehranStationsSource, citiesSource, scheduleProvenanceSource] = await Promise.all([
  readFile(new URL("data.bundle.js", sourceDataDirectory), "utf8"),
  readFile(new URL("stations.json", sourceDataDirectory), "utf8"),
  readFile(new URL("cities.bundle.js", sourceDataDirectory), "utf8"),
  readFile(new URL("tehran-schedule-provenance.json", outputDataDirectory), "utf8"),
]);
const tehran = {
  ...parseWindowBundle(tehranSource, "METRO_PLUS_DATA"),
  stations: normalizeTehranGraph(JSON.parse(tehranStationsSource)),
};
const otherCities = parseWindowBundle(citiesSource, "METRO_PLUS_CITIES");
const scheduleProvenance = JSON.parse(scheduleProvenanceSource);
const rawCities = {
  tehran: { ...tehran, schedules: {} },
  ...Object.fromEntries(Object.entries(otherCities).map(([id, city]) => [id, { ...city, schedules: {} }])),
};
const cities = Object.fromEntries(Object.entries(rawCities).map(([cityId, cityData]) => [
  cityId,
  sanitizeCityCoordinates(cityId, cityData),
]));

await Promise.all([mkdir(cityDirectory, { recursive: true }), mkdir(scheduleDirectory, { recursive: true })]);
const manifest = { version: appVersion, cities: {}, schedules: {} };
for (const [cityId, cityData] of Object.entries(cities)) {
  const filename = `${cityId}.bundle.js`;
  const contents = cityBundle(cityId, cityData);
  await writeFile(new URL(filename, cityDirectory), contents);
  manifest.cities[cityId] = {
    src: `./data/cities/${filename}?v=${appVersion}`,
    integrity: sri(contents),
  };
}

for (let line = 1; line <= 7; line += 1) {
  const filename = `train_schedule_${line}.json`;
  const schedule = JSON.parse(await readFile(new URL(filename, sourceDataDirectory), "utf8"));
  const bundleFilename = `tehran-line-${line}.bundle.js`;
  const contents = scheduleBundle(line, schedule);
  await writeFile(new URL(bundleFilename, scheduleDirectory), contents);
  manifest.schedules[line] = {
    src: `./data/schedules/${bundleFilename}?v=${appVersion}`,
    integrity: sri(contents),
    status: scheduleProvenance.lines?.[line]?.status || "unverified",
  };
}

const manifestContents = `/* Generated lazy-data manifest. Run: node scripts/build-lazy-data.mjs */\nwindow.METRO_PLUS_DATA_MANIFEST = Object.freeze(${JSON.stringify(manifest)});\n`;
await writeFile(new URL("data-manifest.js", outputDataDirectory), manifestContents);

console.log(`Created ${Object.keys(manifest.cities).length} city bundles and ${Object.keys(manifest.schedules).length} schedule entries.`);
