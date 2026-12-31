import { createHash } from "node:crypto";

export const SOURCE_MAX_BYTES = 16 * 1024 * 1024;
export const SOURCE_REPOSITORY = "mosayeb-a/tehran-bus-data";
export const SOURCE_FILE = "data/stations.json";
export const SOURCE_LICENSE = "ODbL-1.0";

export function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

// JSON.parse accepts duplicate object keys. Reject duplicate station IDs before parsing.
function assertUniqueStationKeys(text) {
  let depth = 0;
  let quoted = false;
  let escape = false;
  let start = 0;
  const keys = new Set();
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (escape) escape = false;
      else if (char === "\\") escape = true;
      else if (char === '"') {
        quoted = false;
        if (depth === 1 && text.slice(i + 1).match(/^\s*:/)) {
          const key = JSON.parse(text.slice(start, i + 1));
          if (keys.has(key)) throw new Error(`Duplicate source stop ID: ${key}`);
          keys.add(key);
        }
      }
    } else if (char === '"') { quoted = true; start = i; }
    else if (char === "{" || char === "[") depth += 1;
    else if (char === "}" || char === "]") depth -= 1;
  }
}

function stopType(number) {
  if (number >= 101 && number <= 110 || number >= 121 && number <= 171
    || number >= 901 && number <= 910) return "brt";
  if (number >= 201 && number <= 451 || number === 701 || number >= 802 && number <= 827) return "bus";
  throw new Error(`Unknown Tehran bus line category: ${number}`);
}

export function validateSource(bytes) {
  if (bytes.length > SOURCE_MAX_BYTES || bytes.length === 0) throw new Error(`Bus snapshot exceeds ${SOURCE_MAX_BYTES} bytes or is empty`);
  const text = bytes.toString("utf8");
  if (Buffer.from(text).compare(bytes) !== 0) throw new Error("Bus snapshot is not UTF-8");
  assertUniqueStationKeys(text);
  const stations = JSON.parse(text);
  if (!stations || typeof stations !== "object" || Array.isArray(stations) || !Object.keys(stations).length) {
    throw new Error("Bus snapshot must be a nonempty station object");
  }
  const routes = new Map();
  const stopPositions = new Map();
  for (const [code, station] of Object.entries(stations)) {
    if (!/^[0-9]+$/.test(code) || !station || typeof station !== "object" || Array.isArray(station)) throw new Error(`Invalid stop ID: ${code}`);
    const lat = Number(station.latitude), lon = Number(station.longitude);
    if (typeof station.name !== "string" || !station.name.trim() || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      throw new Error(`Invalid stop name or Tehran coordinates: ${code}`);
    }
    if (!Array.isArray(station.positions) || !station.positions.length || !Array.isArray(station.relations)) {
      throw new Error(`Invalid stop positions or relations: ${code}`);
    }
    for (const position of station.positions) {
      if (!Number.isSafeInteger(position?.line) || position.line < 1 || typeof position.is_forward !== "boolean"
        || !Number.isSafeInteger(position.position) || position.position < 1) throw new Error(`Invalid line position: ${code}`);
    }
    if (lat < 35.3 || lat > 36.2 || lon < 50.7 || lon > 52.2) throw new Error(`Out-of-range Tehran coordinates: ${code}`);
    const own = new Set();
    for (const position of station.positions) {
      const { line, is_forward: forward, position: order } = position || {};
      if (!Number.isSafeInteger(line) || line < 1 || typeof forward !== "boolean" || !Number.isSafeInteger(order) || order < 1) {
        throw new Error(`Invalid line position: ${code}`);
      }
      const key = `${line}:${forward}`;
      if (own.has(key)) throw new Error(`Duplicate stop on line/direction: ${code}/${key}`);
      own.add(key);
      if (!routes.has(key)) routes.set(key, []);
      routes.get(key).push({ code, name: station.name, lat, lon, order });
    }
    stopPositions.set(code, own);
  }
  for (const [key, stops] of routes) {
    stops.sort((a, b) => a.order - b.order || a.code.localeCompare(b.code));
    if (!stops.length) throw new Error(`Line without stops: ${key}`);
    for (let i = 0; i < stops.length; i += 1) {
      if (i > 0 && stops[i].order <= stops[i - 1].order) throw new Error(`Duplicate line position: ${key}/${stops[i].order}`);
    }
  }
  const relationAnomalies = [];
  const positionGaps = [];
  for (const [key, stops] of routes) {
    if (stops[0].order !== 1) positionGaps.push(`${key}:0>${stops[0].order}`);
    for (let i = 1; i < stops.length; i += 1) {
      if (stops[i].order !== stops[i - 1].order + 1) positionGaps.push(`${key}:${stops[i - 1].order}>${stops[i].order}`);
    }
  }
  for (const [code, station] of Object.entries(stations)) {
    const seen = new Set();
    for (const relation of station.relations) {
      const target = relation?.station;
      const key = `${target}:${relation?.line}:${relation?.is_forward}`;
      if (seen.has(key)) throw new Error(`Duplicate relation: ${code}/${key}`);
      seen.add(key);
      if (typeof target !== "string" || !/^[0-9]+$/.test(target) || !stations[target]
        || !Number.isSafeInteger(relation.line) || typeof relation.is_forward !== "boolean"
        || !stopPositions.get(code).has(`${relation.line}:${relation.is_forward}`)
        || !stopPositions.get(target).has(`${relation.line}:${relation.is_forward}`)) {
        throw new Error(`Invalid relation: ${code}/${key}`);
      }
      const stops = routes.get(`${relation.line}:${relation.is_forward}`);
      const from = stops.findIndex((stop) => stop.code === code);
      const to = stops.findIndex((stop) => stop.code === target);
      if (Math.abs(stops[from].order - stops[to].order) !== 1) relationAnomalies.push(`${code}/${key}`);
    }
  }
  const numbers = [...new Set([...routes.keys()].map((key) => Number(key.split(":")[0])))].sort((a, b) => a - b);
  const lines = numbers.map((number) => {
    const type = stopType(number);
    const service = number >= 901 && number <= 910 ? "night" : "unspecified";
    const category = type === "brt" ? number <= 110 ? "main" : service === "night" ? "night" : "special"
      : number <= 399 ? "regular" : number <= 451 ? "feeder" : number === 701 ? "express" : "special";
    return { number, type, service, category, directions: {
      forward: routes.get(`${number}:true`) || [], reverse: routes.get(`${number}:false`) || [],
    } };
  });
  if (!lines.length || lines.some((line) => !line.directions.forward.length && !line.directions.reverse.length)) {
    throw new Error("Line without stops");
  }
  return { stations, lines, relationAnomalies, positionGaps, excludedStops: [] };
}

function lineMap(lines) { return new Map(lines.map((line) => [line.number, line])); }
function positions(station) { return (station.positions || []).map((p) => `${p.line}:${p.is_forward}:${p.position}`).sort(); }
function relations(station) { return (station.relations || []).map((r) => `${r.station}:${r.line}:${r.is_forward}`).sort(); }
function edges(lines) {
  return new Set(lines.flatMap((line) => ["forward", "reverse"].flatMap((direction) => line.directions[direction].slice(0, -1)
    .map((stop, i) => `${line.number}:${direction}:${stop.code}>${line.directions[direction][i + 1].code}`))));
}
function changed(before, after) { return JSON.stringify(before) !== JSON.stringify(after); }
function difference(a, b) { return [...a].filter((value) => !b.has(value)).sort(); }

export function compareSnapshots(previous, next, legacyMapping = {}) {
  const oldCodes = new Set(Object.keys(previous.stations)), newCodes = new Set(Object.keys(next.stations));
  const oldLines = lineMap(previous.lines), newLines = lineMap(next.lines);
  const addedLines = difference(new Set(newLines.keys()), new Set(oldLines.keys()));
  const removedLines = difference(new Set(oldLines.keys()), new Set(newLines.keys()));
  const addedStops = difference(newCodes, oldCodes), removedStops = difference(oldCodes, newCodes);
  const names = [], coordinates = [], positionsChanged = [], relationsChanged = [];
  for (const code of oldCodes) {
    if (!newCodes.has(code)) continue;
    const a = previous.stations[code], b = next.stations[code];
    if (a.name !== b.name) names.push({ code, before: a.name, after: b.name });
    if (Number(a.latitude) !== Number(b.latitude) || Number(a.longitude) !== Number(b.longitude)) coordinates.push({ code,
      before: [Number(a.latitude), Number(a.longitude)], after: [Number(b.latitude), Number(b.longitude)] });
    if (changed(positions(a), positions(b))) positionsChanged.push({ code, before: positions(a), after: positions(b) });
    if (changed(relations(a), relations(b))) relationsChanged.push({ code, before: relations(a), after: relations(b) });
  }
  const directions = [], order = [], categories = [];
  for (const [number, oldLine] of oldLines) {
    const line = newLines.get(number);
    if (!line) continue;
    if (oldLine.type !== line.type || oldLine.category !== line.category || oldLine.service !== line.service) {
      categories.push({ number, before: [oldLine.type, oldLine.category, oldLine.service], after: [line.type, line.category, line.service] });
    }
    for (const direction of ["forward", "reverse"]) {
      const a = oldLine.directions[direction].map((stop) => stop.code), b = line.directions[direction].map((stop) => stop.code);
      if (Boolean(a.length) !== Boolean(b.length)) directions.push({ number, direction, before: a.length, after: b.length });
      if (changed(a, b)) order.push({ number, direction, before: a, after: b });
    }
  }
  const oldEdges = edges(previous.lines), newEdges = edges(next.lines);
  const removedEdges = difference(oldEdges, newEdges), addedEdges = difference(newEdges, oldEdges);
  const brtCodes = new Set(next.lines.filter((line) => line.type === "brt")
    .flatMap((line) => [...line.directions.forward, ...line.directions.reverse].map((stop) => stop.code)));
  const brokenLegacyTargets = Object.entries(legacyMapping).filter(([, code]) => code !== null && !brtCodes.has(String(code)))
    .map(([id, code]) => ({ id, code }));
  const newRelationAnomalies = difference(new Set(next.relationAnomalies), new Set(previous.relationAnomalies));
  const newPositionGaps = difference(new Set(next.positionGaps), new Set(previous.positionGaps));
  const blockers = [];
  if (newRelationAnomalies.length) blockers.push("New nonconsecutive source relations");
  if (newPositionGaps.length) blockers.push("New missing stop positions");
  if (brokenLegacyTargets.length) blockers.push("Legacy URL targets removed");
  const review = [];
  if (addedLines.length || addedStops.length || addedEdges.length) review.push("New lines, stops or directed edges need route review");
  if (removedLines.length || removedStops.length) review.push("Removed line or stop IDs affect saved links and station URLs");
  if (removedEdges.length || directions.length || order.length) review.push("Directed route or stop order changed");
  if (coordinates.length) review.push("Stop coordinates changed");
  if (names.length) review.push("Stop names changed");
  if (categories.length) review.push("Bus/BRT classification changed");
  if (relationsChanged.length) review.push("Source relations changed");
  return { previous: { lines: previous.lines.length, stops: oldCodes.size, edges: oldEdges.size },
    next: { lines: next.lines.length, stops: newCodes.size, edges: newEdges.size },
    addedLines, removedLines, addedStops, removedStops, names, coordinates, positionsChanged, relationsChanged,
    directions, order, categories, addedEdges, removedEdges, brokenLegacyTargets, newRelationAnomalies,
    newPositionGaps, blockers, review };
}

export function markdownReport(report, oldRevision, newRevision, oldHash, newHash) {
  const rows = [
    ["Lines", report.previous.lines, report.next.lines], ["Stop codes", report.previous.stops, report.next.stops],
    ["Directed edges", report.previous.edges, report.next.edges],
  ];
  const sections = ["addedLines", "removedLines", "addedStops", "removedStops", "names", "coordinates",
    "positionsChanged", "relationsChanged", "directions", "order", "categories", "addedEdges", "removedEdges",
    "brokenLegacyTargets", "newRelationAnomalies", "newPositionGaps"];
  return `# Tehran bus snapshot comparison\n\n- Previous revision: \`${oldRevision}\`\n- Previous SHA-256: \`${oldHash}\`\n- Candidate revision: \`${newRevision}\`\n- Candidate SHA-256: \`${newHash}\`\n- Decision: ${report.blockers.length ? "BLOCKED" : report.review.length ? "EXPLICIT REVIEW REQUIRED" : "NO RISK FLAGS"}\n\n`
    + `| Measure | Previous | Candidate |\n| --- | ---: | ---: |\n${rows.map((r) => `| ${r.join(" | ")} |`).join("\n")}\n\n`
    + sections.map((key) => `## ${key} (${report[key].length})\n\n${report[key].length ? report[key].map((item) => `- ${JSON.stringify(item)}`).join("\n") : "None"}\n`).join("\n")
    + `\n## Blockers\n\n${report.blockers.length ? report.blockers.map((x) => `- ${x}`).join("\n") : "None"}\n\n## Review decisions needed\n\n${report.review.length ? report.review.map((x) => `- ${x}`).join("\n") : "None"}\n`;
}
