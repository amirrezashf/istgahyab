import { mkdir, readFile, writeFile } from "node:fs/promises";
import vm from "node:vm";

const outputDirectory = new URL("../other/coordinate-quality/", import.meta.url);
const cityCoordinateBounds = {
  tehran: { lat: [35.4, 36.2], lon: [50.7, 52.2] },
  tehran_bus: { lat: [35.4, 36.2], lon: [50.7, 52.2] },
  esfahan: { lat: [32.3, 33], lon: [51.2, 52.1] },
  mashhad: { lat: [35.4, 36.6], lon: [58.6, 60.4] },
  shiraz: { lat: [29.2, 30], lon: [52.2, 53.1] },
  tabriz: { lat: [37.7, 38.6], lon: [45.8, 46.9] },
};

function executeBundle(source, context) {
  vm.runInContext(source, context, { timeout: 1_000 });
}

function hasValidCoordinates(cityId, station) {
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

const context = { window: {} };
vm.createContext(context);
executeBundle(await readFile(new URL("../data/data-manifest.js", import.meta.url), "utf8"), context);
const manifest = context.window.METRO_PLUS_DATA_MANIFEST;
const report = { generatedAt: new Date().toISOString(), cities: {}, totals: { stations: 0, verified: 0, unavailable: 0, invalid: 0, duplicateGroups: 0 } };

for (const [cityId, entry] of Object.entries(manifest.cities || {})) {
  const file = entry.src.split("?")[0].replace(/^\.\//, "");
  executeBundle(await readFile(new URL(`../${file}`, import.meta.url), "utf8"), context);
  const stations = Object.values(context.window.METRO_PLUS_CITY_DATA?.[cityId]?.stations || {});
  const verified = stations.filter((station) => hasValidCoordinates(cityId, station));
  const unavailable = stations.filter((station) => station.latitude === null && station.longitude === null);
  const invalid = stations.filter((station) => !hasValidCoordinates(cityId, station) && !unavailable.includes(station));
  const coordinateGroups = new Map();
  for (const station of verified) {
    const key = `${Number(station.latitude).toFixed(6)},${Number(station.longitude).toFixed(6)}`;
    coordinateGroups.set(key, [...(coordinateGroups.get(key) || []), station.name]);
  }
  const duplicateGroups = [...coordinateGroups.values()].filter((group) => group.length > 1);
  report.cities[cityId] = {
    stations: stations.length,
    verified: verified.length,
    unavailable: unavailable.map((station) => station.name),
    invalid: invalid.map((station) => station.name),
    duplicateGroups,
  };
  report.totals.stations += stations.length;
  report.totals.verified += verified.length;
  report.totals.unavailable += unavailable.length;
  report.totals.invalid += invalid.length;
  report.totals.duplicateGroups += duplicateGroups.length;
}

await mkdir(outputDirectory, { recursive: true });
await writeFile(new URL("latest.json", outputDirectory), `${JSON.stringify(report, null, 2)}\n`);
if (report.totals.invalid || report.totals.duplicateGroups) {
  throw new Error(`Coordinate quality check failed: ${report.totals.invalid} invalid values and ${report.totals.duplicateGroups} duplicate groups.`);
}
console.log(`Coordinate quality passed: ${report.totals.verified}/${report.totals.stations} verified, ${report.totals.unavailable} unavailable.`);
