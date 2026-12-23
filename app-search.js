/* Keeps station search ranking reusable and independent from rendered markup. */
(function registerIstgahyabAppSearch(global) {
  "use strict";

  function getSearchIndex(station, i18n) {
    return station?.searchIndex || i18n.buildSearchIndex([station?.fa, station?.name, station?.address]);
  }

  function matchesStation(station, query, { i18n = global.ISTGAHYAB_I18N } = {}) {
    if (!station || !i18n) return false;
    return i18n.matchesSearch(getSearchIndex(station, i18n), query);
  }

  function rankStations(stations, query, { i18n = global.ISTGAHYAB_I18N } = {}) {
    if (!i18n || !Array.isArray(stations)) return [];
    return i18n.rankSearchResults(stations, query, (station) => getSearchIndex(station, i18n));
  }

  function filterAndRankStations(stations, query, predicate, options = {}) {
    const filtered = Array.isArray(stations) ? stations.filter(predicate || (() => true)) : [];
    return rankStations(filtered, query, options);
  }

  const api = Object.freeze({ getSearchIndex, matchesStation, rankStations, filterAndRankStations });
  global.ISTGAHYAB_APP_SEARCH = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
