/* Parses public application locations without mutating state or touching the DOM. */
(function registerIstgahyabAppNavigation(global) {
  "use strict";

  function safelyDecode(value) {
    try {
      return decodeURIComponent(String(value || ""));
    } catch {
      return String(value || "");
    }
  }

  function parseLocation({ hash = "", search = "", pages, resolveStationKey }) {
    const cleanHash = String(hash || "").replace(/^#/, "");
    const query = new URLSearchParams(String(search || "").replace(/^\?/, ""));
    const emptyResult = {
      page: "route",
      detailStation: null,
      detailOrigin: "route",
      scrollToTop: false,
      requestedCity: query.get("city"),
      routeFrom: null,
      routeTo: null,
      isNotFound: false,
    };

    if (!cleanHash) {
      const queryPage = query.get("page");
      const queryStation = resolveStationKey?.(query.get("station")) || null;
      if (queryPage === "station" && queryStation) {
        return { ...emptyResult, page: "station", detailStation: queryStation, detailOrigin: "station", scrollToTop: true };
      }
      return { ...emptyResult, page: pages?.has(queryPage) ? queryPage : "route", detailOrigin: pages?.has(queryPage) ? queryPage : "route" };
    }

    if (cleanHash.startsWith("station/")) {
      return {
        ...emptyResult,
        page: "station",
        detailStation: resolveStationKey?.(safelyDecode(cleanHash.slice("station/".length))) || null,
        detailOrigin: "stations",
        scrollToTop: true,
      };
    }

    const [page, queryString = ""] = cleanHash.split("?", 2);
    if (!pages?.has(page)) return { ...emptyResult, page: "not-found", detailOrigin: "not-found", isNotFound: true };
    const params = new URLSearchParams(queryString);
    const from = resolveStationKey?.(params.get("from")) || null;
    const to = resolveStationKey?.(params.get("to")) || null;
    return {
      ...emptyResult,
      page,
      detailOrigin: page,
      requestedCity: params.get("city"),
      routeFrom: page === "route" && from && to && from !== to ? from : null,
      routeTo: page === "route" && from && to && from !== to ? to : null,
    };
  }

  const api = Object.freeze({ parseLocation });
  global.ISTGAHYAB_APP_NAVIGATION = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
