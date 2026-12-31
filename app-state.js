/* Mutable browser-session state and immutable station compatibility overrides. */
(function registerIstgahyabAppState(root) {
  "use strict";

  const STATION_DATA_OVERRIDES = Object.freeze({
    // Search-only alternatives. Visible labels remain the canonical station names.
    Kouhsar: Object.freeze({
      searchAliases: Object.freeze(["شهید آرمان علی وردی", "شهید آرمان علی‌وردی", "آرمان علی وردی", "Arman Aliverdi", "Shahid Arman Aliverdi"]),
    }),
    "Shahid Bagheri": Object.freeze({
      searchAliases: Object.freeze(["شهیدان باقری", "Shahidan Bagheri"]),
    }),
    "Shahid Sadr": Object.freeze({
      relations: Object.freeze(["Gheytariyeh", "Qolhak"]),
    }),
    // Verified against the OpenStreetMap node for Bahar Shiraz Metro Station.
    "Bahar Shiraz (Khanevadeh Hospital)": Object.freeze({
      latitude: 35.71564,
      longitude: 51.43979,
    }),
  });

  function createInitialAppState({ cityId = null, routePreference = "fast", preferredTheme = "light", hapticsEnabled = false, online = true } = {}) {
    return {
      data: null,
      cityId,
      locale: null,
      currentPage: "home",
      detailOrigin: "home",
      detailStation: null,
      detailNotice: null,
      selectedLine: null,
      linesPreselected: false,
      routeFrom: null,
      routeTo: null,
      routeRequested: false,
      routeResult: null,
      routeAlternative: null,
      scrollToTopOnNextRender: false,
      routePreference: ["fast", "fewest"].includes(routePreference) ? routePreference : "fast",
      routeFeedback: null,
      routeMediaBusy: false,
      routeShareNutTimer: null,
      locatingRouteFrom: false,
      locatingRouteTo: false,
      sheetTarget: null,
      sheetQuery: "",
      sheetLineFilter: "all",
      preferredTheme: ["light", "dark", "system"].includes(preferredTheme) ? preferredTheme : "light",
      resolvedTheme: "light",
      nearbyStatus: "idle",
      nearbyStations: [],
      nearbyRequestId: 0,
      hapticsEnabled: Boolean(hapticsEnabled),
      openStationLine: null,
      mapStation: null,
      stationFacilityFilter: null,
      destinationAlertActive: false,
      destinationAlertStation: null,
      destinationAlertWatchId: null,
      destinationAlertTimerId: null,
      destinationAlertStartedAt: null,
      destinationAlertLastIndex: 0,
      journeyNutTimeoutId: null,
      mapZoom: 1,
      installPrompt: null,
      installUpdateMessage: "",
      online: Boolean(online),
      offlineStorageMessage: "",
      recentStations: [],
      routeHistory: [],
      favoriteStations: [],
      homeStation: null,
      workStation: null,
      smartRouteFromArea: "tehranpars",
      smartRouteToArea: "azadi",
      smartRouteResult: null,
      smartRouteNotice: null,
      locatingSmartFrom: false,
      locatingSmartTo: false,
      renderToken: 0,
      releaseNotesPending: false,
      releaseNotesScheduled: false,
      runtimeErrorReported: false,
    };
  }

  root.ISTGAHYAB_APP_STATE = Object.freeze({ createInitialAppState, STATION_DATA_OVERRIDES });
}(typeof window === "undefined" ? globalThis : window));
