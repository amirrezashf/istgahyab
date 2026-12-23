/* Pure graph-routing utilities. UI state and timetable loading stay in app.js. */
(function registerIstgahyabAppRouting(global) {
  "use strict";

  function getRouteTravelMinutes({ cityId, line, stopBufferMinutes = 0 }) {
    if (cityId === "tehran_bus") return 2.6 + stopBufferMinutes;
    if (cityId === "tehran" && line === 5) return 2.15 + stopBufferMinutes;
    if (cityId === "tehran" && line === 4) return 1.9 + stopBufferMinutes;
    return 1.75 + stopBufferMinutes;
  }

  function getConservativeRouteMinutes(routeCost) {
    const baseCost = Number.isFinite(routeCost) ? routeCost : 0;
    return Math.max(1, Math.ceil(baseCost));
  }

  function findShortestRoute({ from, to, stationMap, cityId, stopBufferMinutes = 0, transferBufferMinutes = 0, transferWeight = 4.5 }) {
    if (!stationMap?.[from] || !stationMap?.[to]) return null;
    const queue = [{ station: from, line: null, cost: 0, path: [from], lines: [] }];
    const visited = new Map();
    while (queue.length) {
      queue.sort((left, right) => left.cost - right.cost);
      const current = queue.shift();
      const key = `${current.station}|${current.line ?? "none"}`;
      if (visited.has(key) && visited.get(key) <= current.cost) continue;
      visited.set(key, current.cost);
      if (current.station === to) return current;
      const currentStation = stationMap[current.station];
      (currentStation.relations || []).forEach((neighborName) => {
        const neighbor = stationMap[neighborName];
        if (!neighbor) return;
        const possibleLines = currentStation.lines.filter((line) => neighbor.lines.includes(line));
        possibleLines.forEach((line) => {
          const transferPenalty = current.line && current.line !== line ? transferWeight + transferBufferMinutes : 0;
          queue.push({
            station: neighborName,
            line,
            cost: current.cost + getRouteTravelMinutes({ cityId, line, stopBufferMinutes }) + transferPenalty,
            path: [...current.path, neighborName],
            lines: [...current.lines, line],
          });
        });
      });
    }
    return null;
  }

  function getDirectionForSegment({ line, startName, endName, lineConfig, lines = {} }) {
    const config = lineConfig[line];
    const lineData = lines[line];
    if (!config || !lineData) return "";
    const collections = [
      { list: lineData.main.map((station) => station.name), labels: config.endpointsFa },
      config.branchEndpoint ? { list: lineData.branch.map((station) => station.name), labels: [config.branchPointFa, config.branchEndpointFa] } : null,
    ].filter(Boolean);
    for (const item of collections) {
      const startIndex = item.list.indexOf(startName);
      const endIndex = item.list.indexOf(endName);
      if (startIndex !== -1 && endIndex !== -1) return startIndex <= endIndex ? item.labels[1] : item.labels[0];
    }
    return config.endpointsFa?.[1] || "";
  }

  function createSegment({ line, stations, lineConfig, lines, getLineColor }) {
    const config = lineConfig[line] || {};
    return {
      line,
      lineName: config.name || String(line),
      color: getLineColor(line),
      direction: getDirectionForSegment({ line, startName: stations[0]?.name, endName: stations.at(-1)?.name, lineConfig, lines }),
      stations,
    };
  }

  function buildRouteSegments({ path, lines: routeLines, stationMap, lineConfig, lineData = {}, getLineColor }) {
    if (!path?.length || !routeLines?.length) return [];
    const segments = [];
    let currentLine = routeLines[0];
    let segmentStations = [stationMap[path[0]]];
    for (let index = 0; index < routeLines.length; index += 1) {
      const line = routeLines[index];
      const nextStation = stationMap[path[index + 1]];
      if (line !== currentLine) {
        segments.push(createSegment({ line: currentLine, stations: segmentStations, lineConfig, lines: lineData, getLineColor }));
        currentLine = line;
        segmentStations = [stationMap[path[index]], nextStation];
      } else {
        segmentStations.push(nextStation);
      }
    }
    segments.push(createSegment({ line: currentLine, stations: segmentStations, lineConfig, lines: lineData, getLineColor }));
    return segments.map((segment, index) => ({
      ...segment,
      transferAt: segment.stations.at(-1)?.fa || "",
      nextLine: segments[index + 1]?.lineName || null,
    }));
  }

  function buildRouteResult({ graphRoute, stationMap, lineConfig, lineData = {}, getLineColor, formatMinutes }) {
    const segments = buildRouteSegments({ path: graphRoute.path, lines: graphRoute.lines, stationMap, lineConfig, lineData, getLineColor });
    const fallbackMinutes = getConservativeRouteMinutes(graphRoute.cost);
    return {
      path: graphRoute.path.map((name) => stationMap[name]),
      segments,
      lineTrail: graphRoute.lines,
      transferCount: Math.max(segments.length - 1, 0),
      totalStops: Math.max(graphRoute.path.length - 1, 0),
      estimatedTime: formatMinutes(fallbackMinutes),
      estimatedMinutes: fallbackMinutes,
      timetable: null,
    };
  }

  function findSmartPath(graph, startKeys, endKeys, requireMixed) {
    const queue = startKeys.map((key) => ({ key, cost: 0, path: [key], edges: [], hasMetroRide: false, hasBusRide: false }));
    const visited = new Map();
    while (queue.length) {
      queue.sort((left, right) => left.cost - right.cost);
      const current = queue.shift();
      const visitKey = `${current.key}|${current.hasMetroRide ? 1 : 0}|${current.hasBusRide ? 1 : 0}`;
      if (visited.get(visitKey) <= current.cost) continue;
      visited.set(visitKey, current.cost);
      if (endKeys.has(current.key) && (!requireMixed || (current.hasMetroRide && current.hasBusRide))) return current;
      (graph.edges.get(current.key) || []).forEach((edge) => queue.push({
        key: edge.to,
        cost: current.cost + edge.cost,
        path: [...current.path, edge.to],
        edges: [...current.edges, edge],
        hasMetroRide: current.hasMetroRide || edge.mode === "metro",
        hasBusRide: current.hasBusRide || edge.mode === "bus",
      }));
    }
    return null;
  }

  function buildSmartTransitGraph({ metroStations, busStations, getLocalizedStationName, stopBufferMinutes = 0 }) {
    const graph = { nodes: new Map(), edges: new Map() };
    const addNode = (mode, station) => {
      const key = `${mode}:${station.name}`;
      graph.nodes.set(key, { key, mode, name: station.name, fa: getLocalizedStationName(station), lines: station.lines || station.line || [] });
      graph.edges.set(key, []);
    };
    const addEdge = (from, to, cost, metadata) => {
      if (graph.nodes.has(from) && graph.nodes.has(to)) graph.edges.get(from).push({ to, cost, ...metadata });
    };
    const sharedLines = (station, neighbor) => (station.lines || station.line || []).filter((line) => (neighbor.lines || neighbor.line || []).includes(line));
    Object.values(metroStations || {}).forEach((station) => addNode("metro", station));
    Object.values(busStations || {}).forEach((station) => addNode("bus", station));
    Object.values(metroStations || {}).forEach((station) => (station.relations || []).forEach((neighborName) => {
      const neighbor = metroStations[neighborName];
      if (!neighbor) return;
      sharedLines(station, neighbor).forEach((line) => addEdge(`metro:${station.name}`, `metro:${neighborName}`, 1.75 + stopBufferMinutes, { mode: "metro", line }));
    }));
    Object.values(busStations || {}).forEach((station) => (station.relations || []).forEach((neighborName) => {
      const neighbor = busStations[neighborName];
      if (!neighbor) return;
      sharedLines(station, neighbor).forEach((line) => addEdge(`bus:${station.name}`, `bus:${neighborName}`, 2.6 + stopBufferMinutes, { mode: "bus", line }));
    }));
    [["Emam Hossein", "Imam Hossein"], ["Darvaze dowlat", "Darvazeh Dolat"], ["Ferdowsi", "Ferdowsi"], ["Chaharah-e Vali asr", "Meydan-e Hazrat Vali Asr"], ["Meydan-e Enghelab", "Meydan-e Enghelab-e Eslami"], ["Tohid", "Towhid"], ["Daneshgah-e Sharif", "Daneshgah-e Sharif"], ["Azadi", "Meydan-e Azadi"], ["Emam Khomeini", "Imam Khomeini"], ["Terminal-e Jonoob", "Payaneh Jonoub(Jonoub Terminal)"]]
      .forEach(([busName, metroName]) => {
        addEdge(`bus:${busName}`, `metro:${metroName}`, 6, { mode: "transfer" });
        addEdge(`metro:${metroName}`, `bus:${busName}`, 6, { mode: "transfer" });
      });
    return graph;
  }

  function buildSmartSegments(nodes, edges) {
    if (!nodes.length || !edges.length) return [];
    const segments = [];
    let current = null;
    edges.forEach((edge, index) => {
      const from = nodes[index];
      const to = nodes[index + 1];
      if (edge.mode === "transfer") {
        if (current) segments.push(current);
        current = null;
        segments.push({ type: "transfer", from, to, fromMode: from.mode, toMode: to.mode, fromLine: segments.at(-1)?.line, toLine: edges[index + 1]?.line, minutes: edge.cost });
        return;
      }
      if (current && current.mode === edge.mode && current.line === edge.line) {
        current.to = to;
        current.stops += 1;
        return;
      }
      if (current) {
        segments.push(current);
        segments.push({ type: "transfer", from, to: from, fromMode: current.mode, toMode: edge.mode, fromLine: current.line, toLine: edge.line, minutes: 3 });
      }
      current = { type: "ride", mode: edge.mode, line: edge.line, from, to, stops: 1 };
    });
    if (current) segments.push(current);
    const rideSegments = segments.filter((segment) => segment.type === "ride");
    Object.defineProperties(segments, {
      totalStops: { value: rideSegments.reduce((sum, segment) => sum + segment.stops, 0) },
      transferCount: { value: segments.filter((segment) => segment.type === "transfer").length },
    });
    return segments;
  }

  function findSmartRoute({ fromAreaId, toAreaId, areaOptions, metroStations, busStations, getLocalizedStationName, formatMinutes, stopBufferMinutes = 0 }) {
    const from = areaOptions.find((area) => area.id === fromAreaId);
    const to = areaOptions.find((area) => area.id === toAreaId);
    if (!from || !to || from.id === to.id) return null;
    const graph = buildSmartTransitGraph({ metroStations, busStations, getLocalizedStationName, stopBufferMinutes });
    const startKeys = [from.metro && `metro:${from.metro}`, from.bus && `bus:${from.bus}`].filter((key) => graph.nodes.has(key));
    const endKeys = new Set([to.metro && `metro:${to.metro}`, to.bus && `bus:${to.bus}`].filter((key) => graph.nodes.has(key)));
    if (!startKeys.length || !endKeys.size) return null;
    const fastest = findSmartPath(graph, startKeys, endKeys, false);
    if (!fastest) return null;
    const mixed = findSmartPath(graph, startKeys, endKeys, true);
    const chosen = mixed && mixed.cost <= fastest.cost + Math.max(6, fastest.cost * 0.18) ? mixed : fastest;
    const nodes = chosen.path.map((key) => graph.nodes.get(key));
    const segments = buildSmartSegments(nodes, chosen.edges);
    return { from, to, estimatedTime: formatMinutes(Math.max(1, Math.round(chosen.cost))), totalStops: segments.totalStops, transferCount: segments.transferCount, segments, isMixedRecommendation: chosen === mixed };
  }

  const api = Object.freeze({
    getRouteTravelMinutes,
    getConservativeRouteMinutes,
    findShortestRoute,
    getDirectionForSegment,
    createSegment,
    buildRouteSegments,
    buildRouteResult,
    findSmartPath,
    buildSmartTransitGraph,
    buildSmartSegments,
    findSmartRoute,
  });
  global.ISTGAHYAB_APP_ROUTING = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
