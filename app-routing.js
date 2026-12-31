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

  // Every road edge comes from two consecutive source positions. State includes
  // the boarded line and direction, so switching service is explicit at one code.
  function findDirectedRoadRoute({ from, to, stationMap, stopBufferMinutes = 0, transferBufferMinutes = 0, transferWeight = 4.5 }) {
    if (!stationMap?.[from] || !stationMap?.[to] || stationMap[from].legacyOnly || stationMap[to].legacyOnly) return null;
    const heap = [];
    const push = (value) => {
      heap.push(value);
      for (let index = heap.length - 1; index > 0;) {
        const parent = Math.floor((index - 1) / 2);
        if (heap[parent].cost <= heap[index].cost) break;
        [heap[index], heap[parent]] = [heap[parent], heap[index]];
        index = parent;
      }
    };
    const pop = () => {
      const first = heap[0];
      const tail = heap.pop();
      if (heap.length) {
        heap[0] = tail;
        for (let index = 0;;) {
          const left = index * 2 + 1;
          if (left >= heap.length) break;
          const right = left + 1;
          const child = right < heap.length && heap[right].cost < heap[left].cost ? right : left;
          if (heap[index].cost <= heap[child].cost) break;
          [heap[index], heap[child]] = [heap[child], heap[index]];
          index = child;
        }
      }
      return first;
    };
    const best = new Map();
    const start = { station: from, line: null, direction: null, cost: 0, previous: null, edge: null };
    push(start);
    while (heap.length) {
      const current = pop();
      const key = `${current.station}|${current.line ?? ""}|${current.direction ?? ""}`;
      if (best.get(key) !== undefined && best.get(key) <= current.cost) continue;
      best.set(key, current.cost);
      if (current.station === to) {
        const path = [current.station];
        const lines = [];
        const directions = [];
        const edges = [];
        for (let step = current; step.previous; step = step.previous) {
          path.push(step.previous.station);
          lines.push(step.edge.line);
          directions.push(step.edge.direction);
          edges.push(step.edge);
        }
        return { station: to, line: current.line, cost: current.cost, path: path.reverse(), lines: lines.reverse(), directions: directions.reverse(), edges: edges.reverse() };
      }
      for (const edge of stationMap[current.station].directedEdges || []) {
        if (!stationMap[edge.to] || !stationMap[edge.to].lines.includes(edge.line) || edge.nextOrder <= edge.order) continue;
        if (!stationMap[current.station].lines.includes(edge.line)) continue;
        const changing = current.line !== null && (current.line !== edge.line || current.direction !== edge.direction);
        const cost = current.cost + 2.6 + stopBufferMinutes + (changing ? transferWeight + transferBufferMinutes : 0)
          + ((current.line === null || changing) && edge.service === "night" ? 0.01 : 0);
        const nextKey = `${edge.to}|${edge.line}|${edge.direction}`;
        if (best.get(nextKey) !== undefined && best.get(nextKey) <= cost) continue;
        push({ station: edge.to, line: edge.line, direction: edge.direction, cost, previous: current, edge });
      }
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
      mode: config.type || "metro",
      color: getLineColor(line),
      direction: getDirectionForSegment({ line, startName: stations[0]?.name, endName: stations.at(-1)?.name, lineConfig, lines }),
      stations,
    };
  }

  function buildRouteSegments({ path, lines: routeLines, directions = [], stationMap, lineConfig, lineData = {}, getLineColor }) {
    if (!path?.length || !routeLines?.length) return [];
    const segments = [];
    let currentLine = routeLines[0];
    let segmentStations = [stationMap[path[0]]];
    for (let index = 0; index < routeLines.length; index += 1) {
      const line = routeLines[index];
      const nextStation = stationMap[path[index + 1]];
      if (line !== currentLine || (directions.length && directions[index] !== directions[index - 1] && index > 0)) {
        segments.push(createSegment({ line: currentLine, stations: segmentStations, lineConfig, lines: lineData, getLineColor }));
        if (directions.length) segments.at(-1).direction = directions[index - 1];
        currentLine = line;
        segmentStations = [stationMap[path[index]], nextStation];
      } else {
        segmentStations.push(nextStation);
      }
    }
    segments.push(createSegment({ line: currentLine, stations: segmentStations, lineConfig, lines: lineData, getLineColor }));
    if (directions.length) segments.at(-1).direction = directions.at(-1);
    return segments.map((segment, index) => ({
      ...segment,
      transferAt: segment.stations.at(-1)?.fa || "",
      nextLine: segments[index + 1]?.lineName || null,
    }));
  }

  function buildRouteResult({ graphRoute, stationMap, lineConfig, lineData = {}, getLineColor, formatMinutes }) {
    const segments = buildRouteSegments({ path: graphRoute.path, lines: graphRoute.lines, directions: graphRoute.directions, stationMap, lineConfig, lineData, getLineColor });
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
    Object.values(busStations || {}).forEach((station) => (station.directedEdges || []).forEach((edge) => {
      if (busStations[edge.to]) addEdge(`bus:${station.name}`, `bus:${edge.to}`, 2.6 + stopBufferMinutes,
        { mode: "bus", line: edge.line, direction: edge.direction, order: edge.order });
    }));
    // No metro/BRT interchange is published until a source-backed transfer
    // record identifies the actual boarding platforms.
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
    findDirectedRoadRoute,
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
