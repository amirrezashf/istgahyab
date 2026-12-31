/* Builds the immutable-in-practice transit data model without depending on the UI. */
(function registerIstgahyabAppData(global) {
  "use strict";

  function normalizeStationLookupKey(value, i18n = global.ISTGAHYAB_I18N) {
    const normalized = i18n?.normalizeSearchText?.(String(value || "")) || String(value || "").trim();
    return normalized.toLocaleLowerCase("en-US");
  }

  function sanitizeStationIdentifier(value) {
    if (value == null) return "";
    return String(value)
      .normalize("NFKC")
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
  }

  function safeDecodeURIComponent(value) {
    try {
      return decodeURIComponent(value);
    } catch {
      return String(value || "");
    }
  }

  function resolveStationKey(value, data, { i18n = global.ISTGAHYAB_I18N } = {}) {
    if (!data || value === null || value === undefined) return null;
    const candidates = new Set();
    let candidate = sanitizeStationIdentifier(value);
    for (let index = 0; candidate && index < 3; index += 1) {
      candidates.add(candidate);
      candidates.add(candidate.replaceAll("+", " "));
      const decoded = safeDecodeURIComponent(candidate);
      if (decoded === candidate) break;
      candidate = decoded.trim();
    }

    for (const item of candidates) {
      const legacyTarget = data.legacyStationIds?.[item];
      if (legacyTarget && data.stationMap?.[legacyTarget]) return legacyTarget;
      if (data.stationMap?.[item]) return item;
      const resolved = data.stationLookup?.get(normalizeStationLookupKey(item, i18n));
      if (resolved && data.stationMap?.[resolved]) return resolved;
    }
    return null;
  }

  function findPathOnLine(start, end, lineNumber, stationMap) {
    if (!stationMap?.[start] || !stationMap?.[end]) return [];
    const queue = [[start]];
    const visited = new Set([start]);
    while (queue.length) {
      const path = queue.shift();
      const current = path[path.length - 1];
      if (current === end) return path;
      const station = stationMap[current];
      (station.relations || []).forEach((neighbor) => {
        const nextStation = stationMap[neighbor];
        if (!nextStation || visited.has(neighbor)) return;
        if (!nextStation.lines.includes(lineNumber) || !station.lines.includes(lineNumber)) return;
        visited.add(neighbor);
        queue.push([...path, neighbor]);
      });
    }
    return [];
  }

  function orderLineStations(lineNumber, config, stationMap, { i18n, locale = "fa" } = {}) {
    const mainPath = findPathOnLine(config.endpoints[0], config.endpoints[1], lineNumber, stationMap);
    const branchPath = config.branchEndpoint
      ? findPathOnLine(config.branchPoint, config.branchEndpoint, lineNumber, stationMap)
      : [];
    const orderedNames = new Set([...mainPath, ...branchPath]);
    const localeTag = i18n?.getLocaleMeta?.(locale)?.tag || locale;
    const disconnectedStations = Object.values(stationMap)
      .filter((station) => station.lines.includes(lineNumber) && !orderedNames.has(station.name))
      .sort((left, right) => left.fa.localeCompare(right.fa, localeTag));
    return {
      main: [...mainPath.map((name) => stationMap[name]).filter(Boolean), ...disconnectedStations],
      branch: branchPath.map((name) => stationMap[name]).filter(Boolean),
    };
  }

  function getUniqueLineStations(lineData) {
    const seen = new Set();
    return [...(lineData?.main || []), ...(lineData?.branch || [])].filter((station) => {
      if (!station || seen.has(station.name)) return false;
      seen.add(station.name);
      return true;
    });
  }

  function countUniqueLineStations(lineData) {
    return getUniqueLineStations(lineData).length;
  }

  function createDataModel({
    stationsData,
    placesData = [],
    mapCoords = {},
    schedules = {},
    lineConfig = {},
    stationOverrides = {},
    roadLines = null,
    legacyStationIds = null,
    locale = "fa",
    i18n = global.ISTGAHYAB_I18N,
    getCoordinates = (lat, lon) => ({ lat, lon }),
    getLocalizedSourceText = (value) => value || "",
    getFacilityLabel = (key) => key,
    facilityLabels = {},
    normalizeLookupKey = (value) => normalizeStationLookupKey(value, i18n),
  }) {
    const stationMap = {};
    const stationLookup = new Map();
    const sourceStations = stationsData && typeof stationsData === "object" ? stationsData : {};
    const stationsList = Object.values(sourceStations).map((station) => {
      const overrides = stationOverrides[station.name] || {};
      const coordinates = getCoordinates(
        overrides.latitude ?? station.latitude,
        overrides.longitude ?? station.longitude
      );
      const names = {
        fa: station.translations?.fa || station.name,
        en: station.translations?.en || (roadLines && station.translations?.fa ? "" : station.name),
        ar: station.translations?.ar,
        tr: station.translations?.tr,
      };
      const normalized = {
        name: station.name,
        names,
        fa: i18n.resolveLocalizedName(names, station.name, locale),
        address: getLocalizedSourceText(station.address),
        lines: Array.isArray(station.lines) ? station.lines : [],
        latitude: coordinates ? Number(coordinates.lat) : null,
        longitude: coordinates ? Number(coordinates.lon) : null,
        relations: overrides.relations || station.relations || [],
        directedEdges: station.directedEdges || [],
        legacyOnly: Boolean(station.legacyOnly),
        colors: station.colors || [],
        raw: station,
      };
      normalized.searchIndex = i18n.buildSearchIndex([
        normalized.fa,
        ...Object.values(names),
        ...(station.searchAliases || []),
        ...(overrides.searchAliases || []),
        normalized.name,
        normalized.address,
      ]);
      normalized.facilities = Object.entries(facilityLabels).map(([key]) => ({
        key,
        label: getFacilityLabel(key),
        available: Boolean(station[key]),
      }));
      stationMap[normalized.name] = normalized;
      [
        normalized.name,
        ...Object.values(names),
        ...(station.searchAliases || []),
        ...(overrides.searchAliases || []),
      ].filter(Boolean).forEach((value) => stationLookup.set(normalizeLookupKey(value), normalized.name));
      return normalized;
    });

    if (roadLines) {
      const neighbors = new Map(Object.keys(stationMap).map((id) => [id, new Set()]));
      for (const station of Object.values(stationMap)) for (const edge of station.directedEdges) {
        neighbors.get(station.name)?.add(edge.to);
        neighbors.get(edge.to)?.add(station.name);
      }
      for (const station of Object.values(stationMap)) station.connectionCount = neighbors.get(station.name)?.size || 0;
    }
    const localeTag = i18n.getLocaleMeta(locale)?.tag || locale;
    const visibleStations = stationsList.filter((station) => !station.legacyOnly);
    visibleStations.sort((left, right) => left.fa.localeCompare(right.fa, localeTag));
    const lines = roadLines ? Object.fromEntries(Object.entries(roadLines).map(([number, line]) => [number, {
      main: line.directions.forward.map((id) => stationMap[id]),
      branch: line.directions.reverse.map((id) => stationMap[id]),
      directions: line.directions,
      category: line.category,
      service: line.service,
    }])) : Object.fromEntries(Object.entries(lineConfig).map(([lineNumber, config]) => {
      const line = Number(lineNumber);
      return [line, orderLineStations(line, config, stationMap, { i18n, locale })];
    }));
    return {
      stationMap,
      stationLookup,
      stationsList: visibleStations,
      roadLines,
      legacyStationIds,
      // Source availability flags are snapshots, not a live-service feed. Keep
      // every published station selectable and let the route graph decide reachability.
      activeStationsList: visibleStations,
      lines,
      interchangeStations: visibleStations.filter((station) => station.lines.length > 1),
      places: Array.isArray(placesData) ? placesData : [],
      mapCoords,
      schedules,
    };
  }

  const api = Object.freeze({
    createDataModel,
    findPathOnLine,
    orderLineStations,
    getUniqueLineStations,
    countUniqueLineStations,
    resolveStationKey,
    sanitizeStationIdentifier,
    normalizeStationLookupKey,
  });
  global.ISTGAHYAB_APP_DATA = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
