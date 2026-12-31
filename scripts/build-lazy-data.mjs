import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { normalizeMashhadStations, verifySourceSnapshot } from "./source-data-integrity.mjs";

const outputDataDirectory = new URL("../data/", import.meta.url);
const cityDirectory = new URL("../data/cities/", import.meta.url);
const scheduleDirectory = new URL("../data/schedules/", import.meta.url);
const sourceDataDirectory = new URL("../source-data/", import.meta.url);
const appVersion = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8")).version;

const cityCoordinateBounds = {
  tehran: { lat: [35.4, 36.2], lon: [50.7, 52.2] },
  tehran_bus: { lat: [35.3, 36.2], lon: [50.7, 52.2] },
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

function addSourcedStationCoordinates(cities, provenance) {
  if (provenance.source !== "OpenStreetMap via Overpass API" || provenance.license !== "ODbL-1.0"
    || provenance.licenseUrl !== "https://www.openstreetmap.org/copyright" || !provenance.snapshot) {
    throw new Error("Missing OpenStreetMap coordinate provenance.");
  }
  const osmNodes = new Set();
  for (const [cityId, entries] of Object.entries(provenance.cities || {})) {
    if (!["shiraz", "tabriz"].includes(cityId) || !cities[cityId]) throw new Error(`Unexpected sourced coordinate city: ${cityId}`);
    for (const [stationId, point] of Object.entries(entries)) {
      const station = cities[cityId].stations[stationId];
      if (!station || station.translations?.fa !== point.stationName || !point.osmName
        || !Number.isSafeInteger(point.osmNode) || osmNodes.has(point.osmNode)) {
        throw new Error(`Invalid OpenStreetMap station mapping: ${cityId}/${stationId}`);
      }
      if (station.latitude !== null || station.longitude !== null || !hasCityCoordinates(cityId, point)) {
        throw new Error(`Invalid or conflicting sourced coordinates: ${cityId}/${stationId}`);
      }
      osmNodes.add(point.osmNode);
      cities[cityId].stations[stationId] = { ...station, latitude: point.latitude, longitude: point.longitude };
    }
  }
  for (const cityId of ["shiraz", "tabriz"]) {
    if (Object.keys(provenance.cities?.[cityId] || {}).length !== Object.keys(cities[cityId].stations).length) {
      throw new Error(`Incomplete OpenStreetMap station mapping: ${cityId}`);
    }
  }
  return cities;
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

function buildTehranBrtCity(legacyCity, catalog, mapping, provenance) {
  if (catalog.sourceRevision !== provenance.revision || mapping.sourceRevision !== provenance.revision) {
    throw new Error("BRT catalog or legacy mapping revision differs from verified source");
  }
  const legacyIds = Object.keys(legacyCity.stations || {});
  if (legacyIds.length !== 52 || legacyIds.some((id) => !Object.hasOwn(mapping.mapping, id))
    || Object.keys(mapping.mapping).length !== legacyIds.length) throw new Error("Incomplete BRT legacy mapping");
  const lines = catalog.lines.filter((line) => line.type === "brt");
  if (!lines.length) {
    throw new Error("Unexpected BRT source line coverage");
  }
  const stations = {};
  const roadLines = {};
  for (const line of lines) {
    roadLines[line.number] = { type: "brt", category: line.category, service: line.service, directions: {} };
    for (const direction of ["forward", "reverse"]) {
      const stops = line.directions[direction];
      roadLines[line.number].directions[direction] = stops.map((stop) => `brt:${stop.code}`);
      stops.forEach((stop, index) => {
        const id = `brt:${stop.code}`;
        if (!stations[id]) stations[id] = {
          name: id, sourceCode: stop.code, translations: { fa: stop.name },
          latitude: stop.lat, longitude: stop.lon, lines: [], relations: [], directedEdges: [],
        };
        const station = stations[id];
        if (station.translations.fa !== stop.name || station.latitude !== stop.lat || station.longitude !== stop.lon) {
          throw new Error(`Conflicting BRT source code: ${stop.code}`);
        }
        if (!station.lines.includes(line.number)) station.lines.push(line.number);
        if (index + 1 < stops.length) {
          const next = stops[index + 1];
          if (next.order <= stop.order) throw new Error(`Non-increasing BRT position: ${line.number}/${direction}`);
          station.directedEdges.push({ to: `brt:${next.code}`, type: "brt", line: line.number, direction, order: stop.order, nextOrder: next.order, service: line.service });
        }
      });
    }
  }
  const legacyStationIds = {};
  for (const id of legacyIds) {
    const code = mapping.mapping[id];
    if (code !== null && !stations[`brt:${code}`]) throw new Error(`Unrecognized legacy BRT target: ${id}`);
    legacyStationIds[id] = code === null ? id : `brt:${code}`;
    // Retain old SEO paths and an informative detail page for unresolved IDs.
    stations[id] = { ...legacyCity.stations[id], lines: [], relations: [], legacyOnly: true, legacyTarget: legacyStationIds[id] };
  }
  return { ...legacyCity, sourceRevision: provenance.revision, stations, roadLines, legacyStationIds };
}

function buildTehranRegularBus(catalog, brtCity, provenance) {
  if (catalog.sourceRevision !== provenance.revision) throw new Error("Regular bus catalog revision differs from verified source");
  const lines = catalog.lines.filter((line) => line.type === "bus");
  if (!lines.length) throw new Error("Regular bus source has no lines");
  const stations = {};
  const roadLines = {};
  const stopId = (stop) => {
    const brt = brtCity.stations[`brt:${stop.code}`];
    // Identical source code and position identify the same boarding stop. No
    // geographic proximity or matching name is used to infer a walking link.
    return brt && brt.translations.fa === stop.name && brt.latitude === stop.lat && brt.longitude === stop.lon
      ? `brt:${stop.code}` : `bus:${stop.code}`;
  };
  for (const line of lines) {
    roadLines[line.number] = { type: "bus", category: line.category, service: line.service, directions: {} };
    for (const direction of ["forward", "reverse"]) {
      const stops = line.directions[direction];
      roadLines[line.number].directions[direction] = stops.map(stopId);
      stops.forEach((stop, index) => {
        const id = stopId(stop);
        if (!stations[id]) stations[id] = {
          name: id, sourceCode: stop.code, translations: { fa: stop.name },
          latitude: stop.lat, longitude: stop.lon, lines: [], relations: [], directedEdges: [],
        };
        const station = stations[id];
        if (station.translations.fa !== stop.name || station.latitude !== stop.lat || station.longitude !== stop.lon) {
          throw new Error(`Conflicting regular bus source code: ${stop.code}`);
        }
        if (!station.lines.includes(line.number)) station.lines.push(line.number);
        if (index + 1 < stops.length) {
          const next = stops[index + 1];
          if (next.order <= stop.order) throw new Error(`Non-increasing regular bus position: ${line.number}/${direction}`);
          station.directedEdges.push({ to: stopId(next), type: "bus", line: line.number, direction,
            order: stop.order, nextOrder: next.order, service: line.service });
        }
      });
    }
  }
  return { sourceRevision: provenance.revision, stations, roadLines,
    sharedStopCount: Object.keys(stations).filter((id) => id.startsWith("brt:")).length };
}

const [tehranSource, tehranStationsSource, citiesSource, scheduleProvenanceSource, tehranProvenanceSource, mashhadStationsSource, mashhadProvenanceSource, osmCoordinateSource, busCatalogSource, busProvenanceSource, busSnapshot, busMappingSource] = await Promise.all([
  readFile(new URL("data.bundle.js", sourceDataDirectory), "utf8"),
  readFile(new URL("stations.json", sourceDataDirectory), "utf8"),
  readFile(new URL("cities.bundle.js", sourceDataDirectory), "utf8"),
  readFile(new URL("tehran-schedule-provenance.json", outputDataDirectory), "utf8"),
  readFile(new URL("tehran-data-provenance.json", outputDataDirectory), "utf8"),
  readFile(new URL("mashhad-stations.json", sourceDataDirectory), "utf8"),
  readFile(new URL("mashhad-data-provenance.json", outputDataDirectory), "utf8"),
  readFile(new URL("osm-station-coordinates.json", outputDataDirectory), "utf8"),
  readFile(new URL("tehran-bus-catalog.json", outputDataDirectory), "utf8"),
  readFile(new URL("tehran-bus-catalog-provenance.json", outputDataDirectory), "utf8"),
  readFile(new URL("tehran-bus-stations.json", sourceDataDirectory)),
  readFile(new URL("tehran-brt-legacy-mapping.json", outputDataDirectory), "utf8"),
]);
const busProvenance = JSON.parse(busProvenanceSource);
if (createHash("sha256").update(busSnapshot).digest("hex") !== busProvenance.sha256) throw new Error("Tehran BRT source checksum changed");
const tehranStations = verifySourceSnapshot(tehranStationsSource, JSON.parse(tehranProvenanceSource), "tehran");
const mashhadStations = verifySourceSnapshot(mashhadStationsSource, JSON.parse(mashhadProvenanceSource), "mashhad");
const tehran = {
  ...parseWindowBundle(tehranSource, "METRO_PLUS_DATA"),
  stations: normalizeTehranGraph(tehranStations),
};
const otherCities = parseWindowBundle(citiesSource, "METRO_PLUS_CITIES");
otherCities.tehran_bus = buildTehranBrtCity(otherCities.tehran_bus, JSON.parse(busCatalogSource), JSON.parse(busMappingSource), busProvenance);
const regularBus = buildTehranRegularBus(JSON.parse(busCatalogSource), otherCities.tehran_bus, busProvenance);
if (JSON.stringify(otherCities.mashhad?.stations) !== JSON.stringify(normalizeMashhadStations(mashhadStations))) {
  throw new Error("Mashhad source snapshot differs from its city source bundle. Run build-city-data.mjs after review.");
}
const scheduleProvenance = JSON.parse(scheduleProvenanceSource);
const rawCities = {
  tehran: { ...tehran, schedules: {} },
  ...Object.fromEntries(Object.entries(otherCities).map(([id, city]) => [id, { ...city, schedules: {} }])),
};
const cities = addSourcedStationCoordinates(Object.fromEntries(Object.entries(rawCities).map(([cityId, cityData]) => [
  cityId,
  sanitizeCityCoordinates(cityId, cityData),
])), JSON.parse(osmCoordinateSource));

await Promise.all([mkdir(cityDirectory, { recursive: true }), mkdir(scheduleDirectory, { recursive: true })]);
const manifest = { version: appVersion, busRevision: busProvenance.revision, busSha256: busProvenance.sha256,
  cities: {}, schedules: {}, regularBus: null };
for (const [cityId, cityData] of Object.entries(cities)) {
  const filename = `${cityId}.bundle.js`;
  const contents = cityBundle(cityId, cityData);
  await writeFile(new URL(filename, cityDirectory), contents);
  manifest.cities[cityId] = {
    src: `./data/cities/${filename}?v=${appVersion}`,
    integrity: sri(contents),
  };
}

const regularBusContents = `/* Generated on-demand regular bus network. Run: node scripts/build-lazy-data.mjs */\nwindow.METRO_PLUS_REGULAR_BUS_DATA = ${JSON.stringify(regularBus)};\n`;
await writeFile(new URL("tehran-regular-bus.bundle.js", cityDirectory), regularBusContents);
manifest.regularBus = { src: `./data/cities/tehran-regular-bus.bundle.js?v=${appVersion}`, integrity: sri(regularBusContents) };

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
