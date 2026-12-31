const I18N = window.ISTGAHYAB_I18N;
const HAPTICS = window.ISTGAHYAB_HAPTICS;
const OFFLINE_DATA = window.ISTGAHYAB_OFFLINE_DATA;
const DATA_MANIFEST = window.METRO_PLUS_DATA_MANIFEST;
const APP_RUNTIME = window.ISTGAHYAB_APP_RUNTIME;
const APP_STORAGE = window.ISTGAHYAB_APP_STORAGE;
const APP_STATE = window.ISTGAHYAB_APP_STATE;
const APP_DATA = window.ISTGAHYAB_APP_DATA;
const APP_SEARCH = window.ISTGAHYAB_APP_SEARCH;
const APP_ROUTING = window.ISTGAHYAB_APP_ROUTING;
const APP_NAVIGATION = window.ISTGAHYAB_APP_NAVIGATION;
const APP_SEO = window.ISTGAHYAB_APP_SEO;
const APP_DIRECTORY_RENDERER = window.ISTGAHYAB_APP_DIRECTORY_RENDERER;
const APP_STATION_RENDERER = window.ISTGAHYAB_APP_STATION_RENDERER;
const APP_ROUTE_RENDERER = window.ISTGAHYAB_APP_ROUTE_RENDERER;
const APP_UI_CONTROLLER = window.ISTGAHYAB_APP_UI_CONTROLLER;
if (!I18N || !HAPTICS || !OFFLINE_DATA) throw new Error("Missing Istgahyab runtime utilities");
if (!DATA_MANIFEST?.cities) throw new Error("Missing Istgahyab data manifest");
if (!APP_RUNTIME) throw new Error("Missing Istgahyab application runtime");
if (!APP_STORAGE || !APP_STATE || !APP_DATA || !APP_SEARCH || !APP_ROUTING || !APP_NAVIGATION || !APP_SEO || !APP_DIRECTORY_RENDERER || !APP_STATION_RENDERER || !APP_ROUTE_RENDERER || !APP_UI_CONTROLLER) throw new Error("Missing Istgahyab application core utilities");
const {
  tehranLineConfig, CITY_STORAGE_KEY, CITY_CONFIG, CITY_COORDINATE_BOUNDS, scheduleTypeLabels, facilityLabels,
  APP_NAME, APP_DOMAIN, APP_VERSION, ROUTE_STOP_BUFFER_MINUTES, ROUTE_TRANSFER_BUFFER_MINUTES, RELEASE_NOTES_READY,
  APP_PAGES, SMART_ROUTING_ENABLED, SUPPORT_URL, LOADER_MIN_DURATION, THEME_STORAGE_KEY, RECENTS_STORAGE_KEY,
  ROUTE_HISTORY_STORAGE_KEY, ROUTE_ACCURACY_STORAGE_KEY, ROUTE_PREFERENCE_STORAGE_KEY, FAVORITE_STATIONS_STORAGE_KEY,
  HOME_STATION_STORAGE_KEY, WORK_STATION_STORAGE_KEY, RELEASE_STORAGE_KEY, SMART_ROUTE_AREA_OPTIONS,
  safeStorageGet, safeStorageSet, safeStorageRemove,
} = APP_RUNTIME;
const { scopedKey, cityScopedKey, readJson, writeJson } = APP_STORAGE;
let lineConfig = tehranLineConfig;
const lazyDataLoads = new Map();
const lazyDataFailures = new Set();
const cityOfflineSyncs = new Map();
let pendingStartupCityId = null;
let citySelectionId = 0;
let roadModeSelectionId = 0;

function getDirectoryRendererContext() {
  return {
    state,
    I18N,
    CITY_CONFIG,
    lineConfig,
    fmt,
    escapeHtml,
    getTransportLabel,
    stationPassesFacilityFilters,
    getUniqueLineStations,
    rankStations,
    isMobileViewport,
    getLineColor,
    countUniqueLineStations,
    toFaDigits,
    busCatalogCopy: getBusCatalogCopy(),
  };
}

function localizeAppTree(root) {
  I18N.localizeTree(root, { preserveSourceNames: state.preservedRoadStopNames });
}

function getStationRendererContext() {
  return {
    state,
    lineConfig,
    fmt,
    I18N,
    escapeHtml,
    getLineColor,
    renderLineBadges,
    getLocalizedStationName,
    getStationAddress,
    getLocalizedSourceText,
    toFaDigits,
  };
}

function getRouteRendererContext() {
  return {
    state,
    I18N,
    fmt,
    escapeHtml,
    stationFa,
    toFaDigits,
    getTransportLabel,
    buildRouteSummaryText,
    getLocalizedRouteDuration,
    getRouteTimeConfidence,
    getRouteWaitEstimate,
    getRouteLastTrainNotice,
    getRouteAccuracyRating,
    decimalToTime,
    formatMinutes,
    isInstalledApp,
    appDomain: APP_DOMAIN,
  };
}

function getStartupCityId() {
  const hash = window.location.hash.replace(/^#/, "");
  const hashQueryIndex = hash.indexOf("?");
  const hashParams = hashQueryIndex === -1 ? new URLSearchParams() : new URLSearchParams(hash.slice(hashQueryIndex + 1));
  const candidates = [hashParams.get("city"), STARTUP_PARAMS.get("city")];
  return candidates.find((cityId) => cityId && CITY_CONFIG[cityId]) || null;
}

const STARTUP_PARAMS = new URLSearchParams(location.search);
const STARTUP_CITY_ID = getStartupCityId();
const STARTUP_LOCALE = I18N?.SUPPORTED_LOCALES?.[STARTUP_PARAMS.get("lang")] ? STARTUP_PARAMS.get("lang") : null;

const storedCityId = safeStorageGet(CITY_STORAGE_KEY);
const storedRoutePreference = safeStorageGet(ROUTE_PREFERENCE_STORAGE_KEY);
const storedTheme = safeStorageGet(THEME_STORAGE_KEY);

const state = APP_STATE.createInitialAppState({
  cityId: STARTUP_CITY_ID || (CITY_CONFIG[storedCityId] ? storedCityId : null),
  routePreference: storedRoutePreference,
  preferredTheme: storedTheme,
  hapticsEnabled: HAPTICS.isEnabled(),
  online: navigator.onLine,
});
state.roadMode = STARTUP_PARAMS.get("mode") === "bus" || /bus%3A/i.test(location.hash) ? "bus" : "brt";
state.regularBusLoadError = false;
state.lineSearchQuery = "";
const stationDataOverrides = APP_STATE.STATION_DATA_OVERRIDES;

const dom = {
  viewRoot: document.getElementById("viewRoot"),
  backButton: document.getElementById("backButton"),
  themeButton: document.getElementById("themeButton"),
  themeMenu: document.getElementById("themeMenu"),
  activeCityLabel: document.getElementById("activeCityLabel"),
  installButton: document.getElementById("installButton"),
  pickerSheet: document.getElementById("pickerSheet"),
  routeChoiceModal: document.getElementById("routeChoiceModal"),
  routeChoiceList: document.getElementById("routeChoiceList"),
  sheetTitle: document.getElementById("sheetTitle"),
  sheetSearchInput: document.getElementById("sheetSearchInput"),
  sheetSearchLabel: document.getElementById("sheetSearchLabel"),
  sheetSavedStations: document.getElementById("sheetSavedStations"),
  sheetFilterGroup: document.getElementById("sheetFilterGroup"),
  sheetLineFiltersLabel: document.getElementById("sheetLineFiltersLabel"),
  sheetLineFilters: document.getElementById("sheetLineFilters"),
  sheetList: document.getElementById("sheetList"),
  sheetResultsStatus: document.getElementById("sheetResultsStatus"),
  appStatus: document.getElementById("appStatus"),
  offlinePill: document.getElementById("offlinePill"),
  navItems: [...document.querySelectorAll(".nav-item, .header-nav-item")],
  bottomNav: document.querySelector(".bottom-nav"),
  stationQuickModal: document.getElementById("stationQuickModal"),
  stationQuickPanel: document.getElementById("stationQuickPanel"),
  installGuideModal: document.getElementById("installGuideModal"),
  installGuideContent: document.getElementById("installGuideContent"),
  releaseNotesModal: document.getElementById("releaseNotesModal"),
  headerRouteSummary: document.getElementById("headerRouteSummary"),
  journeyNutbar: document.getElementById("journeyNutbar"),
};

const DIALOG_EXIT_DURATION = 460;

function getDialogs() {
  return APP_UI_CONTROLLER.getDialogs(dom);
}

function getActiveDialog() {
  return APP_UI_CONTROLLER.getActiveDialog(dom);
}

function closeActiveDialog(dialog) {
  if (dialog === dom.pickerSheet) closeSheet();
  else if (dialog === dom.routeChoiceModal) closeRouteChoice();
  else if (dialog === dom.stationQuickModal) closeRouteStationInfo();
  else if (dialog === dom.installGuideModal) closeInstallGuide();
  else if (dialog === dom.releaseNotesModal) dismissReleaseNotes();
}

function trapDialogFocus(event) {
  APP_UI_CONTROLLER.trapDialogFocus({ event, dom, documentObject: document, closeActiveDialog });
}

function announceAppStatus(message) {
  if (!dom.appStatus || !message) return;
  dom.appStatus.textContent = "";
  window.requestAnimationFrame(() => {
    dom.appStatus.textContent = message;
  });
}

function syncDialogScrollLock() {
  APP_UI_CONTROLLER.syncDialogScrollLock({ dom, documentObject: document });
}

function setDialogVisibility(dialog, isOpen) {
  APP_UI_CONTROLLER.setDialogVisibility({
    dialog,
    isOpen,
    dom,
    documentObject: document,
    windowObject: window,
    exitDuration: DIALOG_EXIT_DURATION,
  });
}

let fmt = new Intl.NumberFormat("fa-IR");

init();

async function init() {
  configureRuntimeFeatures();
  const savedLocale = I18N.readStoredLocale();
  const storedLocale = STARTUP_LOCALE || savedLocale;
  // Language is intentionally required before city onboarding, including for legacy city storage.
  state.locale = storedLocale;
  if (state.locale) {
    applyAppLocale(state.locale, { persist: true, rerender: false });
  } else {
    // Keep Persian as the temporary bootstrap language without treating it as a user choice.
    I18N.setLocale("fa", { persist: false });
    fmt = new Intl.NumberFormat(I18N.getLocaleMeta("fa").tag);
  }
  applyTheme(state.preferredTheme);
  attachEvents();
  renderBootLoading();

  try {
    if (!state.locale) {
      renderLanguagePicker();
    } else if (state.cityId && CITY_CONFIG[state.cityId]) {
      let cityReady = false;
      try {
        await ensureCityData(state.cityId);
        if (state.cityId === "tehran_bus" && state.roadMode === "bus") {
          try { await ensureRegularBusData(); }
          catch (error) {
            console.warn("Regular bus data load failed", error);
            state.regularBusLoadError = true;
            state.roadMode = "brt";
          }
        }
        cityReady = activateCity(state.cityId, { persist: false });
        if (!cityReady) throw new Error(`City data is unavailable: ${state.cityId}`);
      } catch (error) {
        console.warn("City data load failed", error);
        pendingStartupCityId = state.cityId;
        renderCityPicker({ loadError: true });
      }
      if (cityReady) {
        document.body.classList.remove("city-picker-open", "language-picker-open");
        restoreRouteFromHash();
        queueReleaseNotes();
        requestRender();
      }
    } else {
      renderCityPicker();
    }

    registerServiceWorker();
  } catch (error) {
    console.error(error);
    dom.viewRoot.innerHTML = `
      <section class="card">
        <h2 class="section-title">بارگذاری داده‌ها انجام نشد</h2>
        <p class="hero-text">برای استفاده از ${APP_NAME} لازم است فایل‌های داده یک‌بار کامل بارگذاری شوند.</p>
      </section>
    `;
  }
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;

  navigator.serviceWorker.register(`./sw.js?v=${APP_VERSION}`, { updateViaCache: "none" })
    .catch((error) => console.warn("Service worker registration failed", error));
}

function getCityData(cityId) {
  return window.METRO_PLUS_CITY_DATA?.[cityId] || null;
}

function shouldUseSri() {
  return /^https?:$/.test(location.protocol);
}

function rememberLazyAsset(source) {
  if (!navigator.serviceWorker || location.protocol === "file:") return;
  navigator.serviceWorker.ready
    .then((registration) => registration.active?.postMessage({ type: "cache-lazy-assets", assets: [source] }))
    .catch(() => {});
}

function loadTrustedDataScript(key, entry, { retryFailed = false } = {}) {
  if (!entry?.src || !entry?.integrity) return Promise.reject(new Error(`Missing lazy data entry: ${key}`));
  if (retryFailed) lazyDataFailures.delete(key);
  if (lazyDataFailures.has(key)) return Promise.reject(new Error(`Previous lazy data load failed: ${key}`));
  if (lazyDataLoads.has(key)) return lazyDataLoads.get(key);

  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = entry.src;
    script.async = true;
    if (shouldUseSri()) {
      script.integrity = entry.integrity;
      script.crossOrigin = "anonymous";
    }
    const timeout = window.setTimeout(() => finish(new Error(`Timed out loading lazy data: ${key}`)), 20_000);
    function finish(error) {
      window.clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      if (error) {
        script.remove();
        reject(error);
      } else {
        rememberLazyAsset(entry.src);
        resolve();
      }
    }
    script.onload = () => finish();
    script.onerror = () => finish(new Error(`Unable to load lazy data: ${key}`));
    document.head.appendChild(script);
  }).catch((error) => {
    lazyDataFailures.add(key);
    lazyDataLoads.delete(key);
    throw error;
  });
  lazyDataLoads.set(key, promise);
  return promise;
}

async function ensureCityData(cityId, { retryFailedLoad = false } = {}) {
  if (!CITY_CONFIG[cityId]) return null;
  if (getCityData(cityId)) {
    void syncCityOfflineDetails(cityId, getCityData(cityId));
    return getCityData(cityId);
  }
  await loadTrustedDataScript(`city:${cityId}`, DATA_MANIFEST.cities[cityId], { retryFailed: retryFailedLoad });
  const cityData = getCityData(cityId);
  if (!cityData) throw new Error(`City data was not registered: ${cityId}`);
  void syncCityOfflineDetails(cityId, cityData);
  return cityData;
}

async function ensureRegularBusData({ retryFailedLoad = false } = {}) {
  if (window.METRO_PLUS_REGULAR_BUS_DATA) return window.METRO_PLUS_REGULAR_BUS_DATA;
  if (!navigator.onLine && "caches" in window && DATA_MANIFEST.regularBus?.src) {
    const requestUrl = new URL(DATA_MANIFEST.regularBus.src, location.href);
    if (!await caches.match(requestUrl)) throw new Error("Regular bus data is not cached for offline use");
  }
  await loadTrustedDataScript("regular-bus", DATA_MANIFEST.regularBus, { retryFailed: retryFailedLoad });
  if (!window.METRO_PLUS_REGULAR_BUS_DATA) throw new Error("Regular bus data was not registered");
  return window.METRO_PLUS_REGULAR_BUS_DATA;
}

function getRoadCityData(cityData, cityId) {
  const regular = window.METRO_PLUS_REGULAR_BUS_DATA;
  if (!cityData || !regular || cityId !== "tehran_bus" || state.roadMode !== "bus") return cityData;
  const stations = { ...cityData.stations };
  for (const [id, station] of Object.entries(regular.stations)) {
    const existing = stations[id];
    stations[id] = existing ? { ...existing,
      lines: [...new Set([...existing.lines, ...station.lines])],
      directedEdges: [...existing.directedEdges, ...station.directedEdges],
    } : station;
  }
  const sharedBusIds = Object.keys(regular.stations).filter((id) => id.startsWith("brt:"));
  return { ...cityData, stations, roadLines: { ...cityData.roadLines, ...regular.roadLines },
    legacyStationIds: { ...cityData.legacyStationIds,
      ...Object.fromEntries(sharedBusIds.map((id) => [`bus:${id.slice(4)}`, id])) } };
}

/** Stores only bounded map coordinates and nearby places, never the station graph. */
async function syncCityOfflineDetails(cityId, cityData) {
  if (!cityData || !OFFLINE_DATA.isSupported()) return;
  const version = DATA_MANIFEST.cities[cityId]?.integrity;
  if (!version) return;
  const key = `${cityId}:${version}`;
  if (cityOfflineSyncs.has(key)) return cityOfflineSyncs.get(key);
  const sync = syncCityOfflineRecords(cityId, cityData, version).catch(() => {
    cityOfflineSyncs.delete(key);
  });
  cityOfflineSyncs.set(key, sync);
  return sync;
}

async function syncCityOfflineRecords(cityId, cityData, version) {
  const [storedMapData, storedNearbyPlaces] = await Promise.all([
    OFFLINE_DATA.read("map-data", cityId, version),
    OFFLINE_DATA.read("nearby-places", cityId, version),
  ]);
  if (storedMapData) cityData.mapCoords = storedMapData;
  else if (cityData.mapCoords && Object.keys(cityData.mapCoords).length) {
    void OFFLINE_DATA.write("map-data", cityId, version, cityData.mapCoords);
  }
  if (storedNearbyPlaces) cityData.places = storedNearbyPlaces;
  else if (Array.isArray(cityData.places) && cityData.places.length) {
    void OFFLINE_DATA.write("nearby-places", cityId, version, cityData.places);
  }
}

async function ensureTehranSchedule(line) {
  const lineNumber = Number(line);
  if (!Number.isInteger(lineNumber) || lineNumber < 1 || lineNumber > 7 || state.cityId !== "tehran") return null;
  if (state.data?.schedules?.[lineNumber]) return state.data.schedules[lineNumber];
  const entry = DATA_MANIFEST.schedules?.[lineNumber];
  const scope = `tehran-line-${lineNumber}`;
  const cachedSchedule = await OFFLINE_DATA.read("timetables", scope, entry?.integrity);
  if (cachedSchedule) {
    window.METRO_PLUS_SCHEDULE_DATA = window.METRO_PLUS_SCHEDULE_DATA || {};
    window.METRO_PLUS_SCHEDULE_DATA[lineNumber] = cachedSchedule;
  } else {
    await loadTrustedDataScript(`schedule:${lineNumber}`, entry);
  }
  const schedule = window.METRO_PLUS_SCHEDULE_DATA?.[lineNumber] || null;
  if (schedule && state.cityId === "tehran" && state.data) state.data.schedules[lineNumber] = schedule;
  if (schedule && !cachedSchedule) void OFFLINE_DATA.write("timetables", scope, entry.integrity, schedule);
  return schedule;
}

function preloadSchedules(lines, routeReference = null) {
  if (state.cityId !== "tehran") return;
  const uniqueLines = [...new Set((lines || []).map(Number).filter((line) => line >= 1 && line <= 7))];
  const pendingLines = uniqueLines.filter((line) => !state.data?.schedules?.[line]);
  if (!pendingLines.length) {
    if (routeReference && refreshRouteTimetable(routeReference)) requestRender();
    return;
  }
  Promise.allSettled(pendingLines.map(ensureTehranSchedule)).then(() => {
    if (!state.data || (routeReference && state.routeResult !== routeReference)) return;
    if (routeReference) refreshRouteTimetable(routeReference);
    requestRender();
  });
}

/** Replaces the graph-only estimate once every line on the selected route has a timetable. */
function refreshRouteTimetable(routeReference) {
  if (!state.routeResult || (routeReference && state.routeResult !== routeReference)) return false;
  state.routeResult = applyTimetableTiming(state.routeResult);
  if (state.routeAlternative) state.routeAlternative = applyTimetableTiming(state.routeAlternative);
  return Boolean(state.routeResult.timetable);
}

function configureRuntimeFeatures() {
  installGlobalErrorBoundary();
  if (!/^https?:$/.test(location.protocol)) return;
  if (document.querySelector('link[rel="manifest"]')) return;
  const manifest = document.createElement("link");
  manifest.rel = "manifest";
  manifest.href = "./manifest.webmanifest";
  document.head.appendChild(manifest);
}

/** Reports unexpected runtime failures without discarding the commuter's route state. */
function installGlobalErrorBoundary() {
  const report = (error) => {
    console.error("Istgahyab runtime error", error);
    if (state.runtimeErrorReported || !document.body) return;
    state.runtimeErrorReported = true;
    const notice = document.createElement("div");
    notice.className = "runtime-error-notice";
    notice.setAttribute("role", "alert");
    notice.setAttribute("aria-live", "assertive");
    notice.textContent = I18N.t("error.recoverable");
    document.body.appendChild(notice);
    window.setTimeout(() => notice.remove(), 7000);
  };
  window.addEventListener("error", (event) => report(event.error || new Error(event.message)));
  window.addEventListener("unhandledrejection", (event) => report(event.reason));
}

function activateCity(cityId, { persist = true, preserveRoute = false } = {}) {
  const cityData = getRoadCityData(getCityData(cityId), cityId);
  if (!cityData || !CITY_CONFIG[cityId]) return false;
  const routeSnapshot = preserveRoute ? { from: state.routeFrom, to: state.routeTo, requested: state.routeRequested } : null;
  state.cityId = cityId;
  document.documentElement.dataset.transport = CITY_CONFIG[cityId].transport || "metro";
  if (persist) safeStorageSet(CITY_STORAGE_KEY, cityId);
  lineConfig = cityId === "tehran" ? createLocalizedTehranLineConfig()
    : cityId === "tehran_bus" ? createBrtLineConfig(cityData) : createLineConfig(cityData.stations);
  state.data = buildDataModel(cityData.stations, cityData.places || [], cityData.mapCoords || {}, cityData.schedules || {}, cityData);
  state.preservedRoadStopNames = cityId === "tehran_bus"
    ? new Set(state.data.stationsList.map((station) => station.names.fa).filter(Boolean)) : null;
  state.routeFrom = null; state.routeTo = null; state.routeRequested = false; state.routeResult = null; state.routeAlternative = null; state.routeFeedback = null;
  state.stationFacilityFilter = null;
  state.nearbyRequestId += 1;
  state.nearbyStatus = "idle";
  state.nearbyStations = [];
  stopDestinationAlert();
  state.selectedLine = null; state.linesPreselected = false; state.detailStation = null;
  state.lineSearchQuery = "";
  state.mapZoom = 1;
  state.recentStations = normalizeStoredStationKeys(readCityScopedJson(RECENTS_STORAGE_KEY, cityId, []));
  state.routeHistory = readCityScopedJson(ROUTE_HISTORY_STORAGE_KEY, cityId, [])
    .filter((item) => item && typeof item === "object" && !Array.isArray(item))
    .map((item) => ({ ...item, from: resolveStationKey(item?.from), to: resolveStationKey(item?.to) }))
    .filter((item) => item.from && item.to && item.from !== item.to)
    .slice(0, 3);
  state.favoriteStations = normalizeStoredStationKeys(readCityScopedJson(FAVORITE_STATIONS_STORAGE_KEY, cityId, []));
  state.homeStation = resolveStationKey(readCityScopedValue(HOME_STATION_STORAGE_KEY, cityId));
  state.workStation = resolveStationKey(readCityScopedValue(WORK_STATION_STORAGE_KEY, cityId));
  state.smartRouteResult = null;
  if (routeSnapshot?.from && routeSnapshot?.to && setRouteStation("from", routeSnapshot.from) && setRouteStation("to", routeSnapshot.to)) {
    state.routeRequested = Boolean(routeSnapshot.requested);
    if (state.routeRequested) calculateRoute();
  }
  return true;
}

function readCityScopedJson(baseKey, cityId, fallback) {
  const primaryKey = cityScopedKey(baseKey, cityId);
  if (safeStorageGet(primaryKey) !== null) return readJson(safeStorageGet, primaryKey, fallback);

  const legacyKey = scopedKey(baseKey, cityId);
  if (safeStorageGet(legacyKey) === null) return fallback;
  const legacyValue = readJson(safeStorageGet, legacyKey, fallback);
  writeJson(safeStorageSet, primaryKey, legacyValue);
  return legacyValue;
}

function readCityScopedValue(baseKey, cityId) {
  const primaryKey = cityScopedKey(baseKey, cityId);
  const stored = safeStorageGet(primaryKey);
  if (stored !== null) return stored;

  const legacyValue = safeStorageGet(scopedKey(baseKey, cityId));
  if (legacyValue !== null) safeStorageSet(primaryKey, legacyValue);
  return legacyValue;
}

function removeCityScopedValue(baseKey, cityId) {
  safeStorageRemove(cityScopedKey(baseKey, cityId));
  // Remove the predecessor as well, otherwise a cleared item would migrate back.
  safeStorageRemove(scopedKey(baseKey, cityId));
}

function isSmartRoutingAvailable() {
  return SMART_ROUTING_ENABLED && ["tehran", "tehran_bus"].includes(state.cityId);
}

function getSmartRoutingTitle() {
  return state.cityId === "tehran_bus" ? "مسیریابی هوشمند اتوبوس و BRT تهران" : "مسیریابی هوشمند تهران";
}

function queueReleaseNotes() {
  const seen = safeStorageGet(RELEASE_STORAGE_KEY);
  if (!seen) safeStorageSet(RELEASE_STORAGE_KEY, APP_VERSION);
  state.releaseNotesPending = Boolean(seen && RELEASE_NOTES_READY && seen !== APP_VERSION);
}

function showReleaseNotesIfNeeded() {
  if (!state.releaseNotesPending || state.releaseNotesScheduled || !dom.releaseNotesModal) return;
  state.releaseNotesScheduled = true;
  window.setTimeout(() => {
    state.releaseNotesScheduled = false;
    if (!state.releaseNotesPending) return;
    setDialogVisibility(dom.releaseNotesModal, true);
  }, 120);
}

function dismissReleaseNotes() {
  state.releaseNotesPending = false;
  safeStorageSet(RELEASE_STORAGE_KEY, APP_VERSION);
  setDialogVisibility(dom.releaseNotesModal, false);
}

function createLineConfig(stationsData) {
  const stations = Object.values(stationsData);
  const lineNumbers = [...new Set(stations.flatMap((station) => station.lines || []))].sort((a, b) => a - b);
  return Object.fromEntries(lineNumbers.map((line) => {
    const nodes = stations.filter((station) => station.lines?.includes(line));
    const nodeNames = new Set(nodes.map((station) => station.name));
    const endpoints = nodes.filter((station) => station.relations.filter((name) => nodeNames.has(name)).length <= 1);
    const start = state.cityId === "shiraz" && line === 2
      ? endpoints.find((station) => station.translations?.fa === "قهرمانان") || endpoints[0] || nodes[0]
      : endpoints[0] || nodes[0];
    const end = endpoints.find((station) => station !== start) || nodes[nodes.length - 1] || start;
    const color = nodes.find((station) => station.colors?.length)?.colors?.[Math.max(0, (nodes.find((station) => station.colors?.length)?.lines || []).indexOf(line))] || "#f08a24";
    return [line, { color, darkColor: color, name: getLineLabel(line), endpoints: [start?.name, end?.name], endpointsFa: [getLocalizedStationName(start), getLocalizedStationName(end)] }];
  }));
}

function createBrtLineConfig(cityData) {
  return Object.fromEntries(Object.entries(cityData.roadLines || {}).map(([number, line]) => {
    const forward = line.directions.forward || [];
    const reverse = line.directions.reverse || [];
    const first = cityData.stations[forward[0] || reverse.at(-1)];
    const last = cityData.stations[forward.at(-1) || reverse[0]];
    return [number, {
      color: line.type === "bus" ? "#b45309" : "#7c3aed", darkColor: line.type === "bus" ? "#ffbd82" : "#c4b5fd",
      name: line.type === "bus" ? `${getLineLabel(number)} · ${getBusCategoryLabel(line.category)}` : `${getLineLabel(number)} · ${getBrtCategoryLabel(line.category)}`,
      endpoints: [first?.name, last?.name],
      endpointsFa: [getLocalizedStationName(first), getLocalizedStationName(last)],
      type: line.type, category: line.category, service: line.service,
    }];
  }));
}

function getRegularBusLabel() {
  return ({ fa: "اتوبوس عادی", ar: "حافلة عادية", en: "Regular bus", tr: "Normal otobüs" })[state.locale] || "اتوبوس عادی";
}

function getBusCategoryLabel(category) {
  const copy = {
    fa: { regular: "اتوبوس عادی", feeder: "اتوبوس تغذیه‌کننده", express: "اتوبوس سریع", special: "اتوبوس ویژه" },
    ar: { regular: "حافلة عادية", feeder: "حافلة رابط", express: "حافلة سريعة", special: "حافلة خاصة" },
    en: { regular: "Regular bus", feeder: "Feeder bus", express: "Express bus", special: "Special bus" },
    tr: { regular: "Normal otobüs", feeder: "Besleme otobüsü", express: "Ekspres otobüs", special: "Özel otobüs" },
  };
  return (copy[state.locale] || copy.fa)[category] || getRegularBusLabel();
}

function getBrtCategoryLabel(category) {
  const copy = {
    fa: { main: "اصلی BRT", special: "ویژه BRT", night: "شبانه طبق منبع" },
    ar: { main: "BRT رئيسي", special: "BRT خاص", night: "ليلي حسب المصدر" },
    en: { main: "Main BRT", special: "Special BRT", night: "Night per source" },
    tr: { main: "Ana BRT", special: "Özel BRT", night: "Kaynağa göre gece" },
  };
  return (copy[state.locale] || copy.fa)[category] || "BRT";
}

function createLocalizedTehranLineConfig() {
  return Object.fromEntries(Object.entries(tehranLineConfig).map(([line, config]) => [line, { ...config, name: getLineLabel(line), endpointsFa: [getLocalizedStationName({ name: config.endpoints[0], translations: { fa: config.endpointsFa[0], en: config.endpoints[0] } }), getLocalizedStationName({ name: config.endpoints[1], translations: { fa: config.endpointsFa[1], en: config.endpoints[1] } })] }]));
}

function getLineLabel(line) {
  const number = I18N.formatNumber(line, state.locale || I18N.getLocale());
  if (state.locale === "en") return `Line ${number}`;
  if (state.locale === "tr") return `${number}. Hat`;
  if (state.locale === "ar") return `الخط ${number}`;
  return `خط ${number}`;
}

function renderCityPicker({ loadError = false } = {}) {
  document.body.classList.add("city-picker-open");
  dom.viewRoot.classList.remove("is-loading-view", "page-enter");
  dom.viewRoot.innerHTML = `
    <section class="city-picker" aria-labelledby="cityPickerTitle">
      <div class="city-picker-mark"><img src="./assets/images/metrooo.png" alt="لوگوی ایستگاه یاب" /></div>
      <span class="city-picker-kicker">${escapeHtml(I18N.t("app.name"))}</span>
      <h1 id="cityPickerTitle">${escapeHtml(I18N.t("onboarding.cityTitle"))}</h1>
      <p>${escapeHtml(I18N.t("onboarding.cityText"))}</p>
      ${loadError ? `<p class="city-picker-error" role="alert">${escapeHtml(I18N.t("onboarding.cityLoadError"))}</p>` : ""}
      <p id="cityPickerStatus" class="city-picker-status" role="status" aria-live="polite"></p>
      <div class="city-picker-grid">
        ${Object.entries(CITY_CONFIG).map(([id, city]) => `<button class="city-option ${city.transport === "bus" ? "city-option-bus" : ""}" type="button" data-action="select-city" data-city="${id}"><span class="city-option-icon"><i class="fa-solid ${city.transport === "bus" ? "fa-bus" : "fa-train-subway"}"></i></span><strong>${escapeHtml(getCityLabel(id))}</strong><i class="fa-solid fa-angle-left directional-arrow"></i></button>`).join("")}
      </div>
    </section>`;
}

function renderLanguagePicker() {
  document.body.classList.add("city-picker-open", "language-picker-open");
  dom.viewRoot.innerHTML = `
    <section class="city-picker language-picker" aria-labelledby="languagePickerTitle">
      <div class="city-picker-mark"><img src="./assets/images/metrooo.png" alt="" /></div>
      <span class="city-picker-kicker">Istgahyab</span>
      <h1 id="languagePickerTitle">${escapeHtml(I18N.t("onboarding.languageTitle"))}</h1>
      <p>${escapeHtml(I18N.t("onboarding.languageText"))}</p>
      <div class="language-picker-grid" role="group" aria-label="${escapeHtml(I18N.t("onboarding.languageTitle"))}">
        ${Object.entries(I18N.SUPPORTED_LOCALES).map(([locale, meta]) => `<button class="language-option" type="button" data-action="select-language" data-locale="${locale}" lang="${meta.tag}" dir="${meta.dir}" data-preserve-language-name="true"><strong>${meta.nativeName}</strong><span>${locale.toUpperCase()}</span></button>`).join("")}
      </div>
    </section>`;
}

function attachEvents() {
  document.addEventListener("click", handleClick);
  document.addEventListener("keydown", trapDialogFocus);
  dom.sheetSearchInput.addEventListener("input", (event) => {
    const safeQuery = I18N.sanitizeSearchInput(event.target.value);
    if (event.target.value !== safeQuery) event.target.value = safeQuery;
    state.sheetQuery = safeQuery;
    renderSheet();
  });
  dom.themeButton.addEventListener("click", toggleThemeMenu);
  document.addEventListener("click", (event) => {
    if (!dom.themeButton.contains(event.target) && !dom.themeMenu.contains(event.target)) closeThemeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dom.themeMenu.hidden) {
      closeThemeMenu({ restoreFocus: true });
      event.preventDefault();
    }
  });
  if (typeof window.matchMedia === "function") {
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemThemeChange = () => {
      if (state.preferredTheme !== "system") return;
      applyTheme("system", { persist: false });
      if (state.data) requestRender();
    };
    if (systemTheme.addEventListener) systemTheme.addEventListener("change", handleSystemThemeChange);
    else systemTheme.addListener?.(handleSystemThemeChange);
  }
  dom.installButton.addEventListener("click", promptInstall);
  dom.backButton.addEventListener("click", () => window.history.back());

  window.addEventListener("hashchange", () => {
    restoreRouteFromHash();
    requestRender({ withLoader: true, force: true });
  });
  window.addEventListener("popstate", () => {
    restoreRouteFromHash();
    requestRender({ withLoader: true, force: true });
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.installPrompt = event;
    syncInstallButton();
  });

  window.addEventListener("appinstalled", () => {
    state.installPrompt = null;
    syncInstallButton();
    requestRender();
  });

  window.addEventListener("online", () => updateNetworkState(true));
  window.addEventListener("offline", () => updateNetworkState(false));
  window.addEventListener("scroll", handleWindowScroll, { passive: true });
  syncSheetViewport();
  window.visualViewport?.addEventListener("resize", syncSheetViewport, { passive: true });
  window.visualViewport?.addEventListener("scroll", syncSheetViewport, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncJourneyAlerts();
  });
}

async function handleClick(event) {
  const target = event.target.closest("[data-action], [data-nav], [data-station], [data-smart-area], [data-line], [data-close-sheet], [data-zoom]");
  if (!target) {
    return;
  }

  if (target.dataset.closeSheet) {
    closeSheet();
    return;
  }

  if (target.dataset.station && !target.dataset.action) {
    if (state.sheetTarget === "map") {
      state.mapStation = target.dataset.station;
      closeSheet();
      requestRender();
      return;
    }
    if (state.sheetTarget === "from" || state.sheetTarget === "to") {
      const selectionTarget = state.sheetTarget;
      if (!setRouteStation(selectionTarget, target.dataset.station)) return;
      if (selectionTarget === "from") clearRouteFeedback();
      invalidateRouteResult();
      closeSheet();
      if (state.currentPage === "route") {
        requestRender();
      } else {
        navigate("route");
      }
      return;
    } else {
      if (state.sheetTarget === "save-home" || state.sheetTarget === "save-work") {
        saveStationShortcut(target.dataset.station, state.sheetTarget.replace("save-", ""), { render: false });
        closeSheet();
        requestRender();
        return;
      }
      openStation(target.dataset.station);
    }
    closeSheet();
    return;
  }

  if (target.dataset.smartArea) {
    if (state.sheetTarget !== "smart-from" && state.sheetTarget !== "smart-to") return;
    const selectionKey = state.sheetTarget === "smart-from" ? "smartRouteFromArea" : "smartRouteToArea";
    const otherKey = state.sheetTarget === "smart-from" ? "smartRouteToArea" : "smartRouteFromArea";
    if (target.dataset.smartArea === state[otherKey]) return;
    state[selectionKey] = target.dataset.smartArea;
    state.smartRouteResult = null;
    state.smartRouteNotice = null;
    closeSheet();
    requestRender({ withLoader: true });
    return;
  }

  if (target.dataset.zoom) {
    if (target.dataset.zoom === "reset") {
      state.mapZoom = 1;
      applyMapZoom();
    } else {
      adjustMapZoom(target.dataset.zoom === "in" ? 0.18 : -0.18);
    }
    return;
  }

  const action = target.dataset.action;

  if (action === "set-road-mode") {
    if (state.cityId !== "tehran_bus" || !["bus", "brt"].includes(target.dataset.mode)) return;
    const requestId = ++roadModeSelectionId;
    const nextMode = target.dataset.mode;
    if (nextMode === "bus") {
      try {
        await ensureRegularBusData({ retryFailedLoad: true });
        if (requestId !== roadModeSelectionId || state.cityId !== "tehran_bus") return;
        state.regularBusLoadError = false;
      } catch (error) {
        if (requestId !== roadModeSelectionId) return;
        console.warn("Regular bus data load failed", error);
        state.regularBusLoadError = true;
        requestRender();
        return;
      }
    }
    state.roadMode = nextMode;
    activateCity("tehran_bus", { persist: false });
    const url = new URL(location.href);
    if (nextMode === "bus") url.searchParams.set("mode", "bus");
    else url.searchParams.delete("mode");
    history.replaceState(null, "", url);
    requestRender();
    return;
  }

  if (action === "open-line" || action === "select-line") {
    const nextLine = Number(target.dataset.line);
    if (nextLine) {
      state.selectedLine = nextLine;
      state.linesPreselected = true;
    }

    if (action === "open-line") {
      if (state.currentPage === "lines") {
        requestRender({ withLoader: true });
      } else {
        navigate("lines");
      }
    } else {
      if (state.cityId === "tehran_bus") state.scrollToTopOnNextRender = true;
      requestRender({ withLoader: true });
    }
    return;
  }

  if (target.dataset.nav) {
    if (target.tagName === "A") {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
    }
    if (target.dataset.nav === "lines") {
      state.selectedLine = null;
      state.linesPreselected = false;
    }
    navigate(target.dataset.nav);
    return;
  }
  switch (action) {
    case "select-city": {
      const cityId = target.dataset.city;
      const requestId = ++citySelectionId;
      target.disabled = true;
      target.setAttribute("aria-busy", "true");
      const status = document.getElementById("cityPickerStatus");
      if (status) status.textContent = I18N.t("common.loading");
      try {
        await ensureCityData(cityId, { retryFailedLoad: true });
        if (cityId === "tehran_bus" && state.roadMode === "bus") await ensureRegularBusData({ retryFailedLoad: true });
        if (requestId !== citySelectionId) return;
        if (!activateCity(cityId)) throw new Error(`City data is unavailable: ${cityId}`);
      } catch (error) {
        if (requestId !== citySelectionId) return;
        console.warn("City data load failed", error);
        renderCityPicker({ loadError: true });
        return;
      } finally {
        if (status?.isConnected && requestId === citySelectionId) status.textContent = "";
        if (target.isConnected) {
          target.disabled = false;
          target.removeAttribute("aria-busy");
        }
      }
      const restoreStartupLocation = pendingStartupCityId === cityId;
      pendingStartupCityId = null;
      document.body.classList.remove("city-picker-open", "language-picker-open");
      queueReleaseNotes();
      if (restoreStartupLocation) {
        restoreRouteFromHash();
        requestRender();
      } else {
        setAppHash("route", { withLoader: false });
      }
      break;
    }
    case "select-language":
      applyAppLocale(target.dataset.locale, { rerender: false });
      if (state.cityId && CITY_CONFIG[state.cityId]) {
        try {
          await ensureCityData(state.cityId);
        } catch (error) {
          console.warn("City data load failed", error);
          renderCityPicker();
          return;
        }
        activateCity(state.cityId, { persist: false, preserveRoute: true });
        document.body.classList.remove("city-picker-open", "language-picker-open");
        restoreRouteFromHash();
        requestRender();
      } else {
        document.body.classList.remove("language-picker-open");
        renderCityPicker();
      }
      break;
    case "set-language":
      applyAppLocale(target.dataset.locale, { rerender: false });
      if (state.cityId) {
        try {
          await ensureCityData(state.cityId);
        } catch (error) {
          console.warn("City data load failed", error);
          return;
        }
        activateCity(state.cityId, { persist: false, preserveRoute: true });
      }
      requestRender();
      break;
    case "change-city":
      citySelectionId += 1;
      roadModeSelectionId += 1;
      state.data = null;
      state.renderToken += 1;
      renderCityPicker();
      break;
    case "pick-from":
      clearRouteFeedback();
      openSheet("from", "انتخاب مبدا");
      break;
    case "pick-to":
      openSheet("to", "انتخاب مقصد");
      break;
    case "filter-sheet-line":
      if (state.sheetTarget === "from" || state.sheetTarget === "to") {
        state.sheetLineFilter = target.dataset.sheetLine || "all";
        renderSheet();
        dom.sheetLineFilters.querySelector(`[data-sheet-line="${state.sheetLineFilter}"]`)?.focus({ preventScroll: true });
      }
      break;
    case "swap-route":
      [state.routeFrom, state.routeTo] = [state.routeTo, state.routeFrom];
      clearRouteFeedback();
      invalidateRouteResult();
      requestRender();
      break;
    case "find-route":
      if (!state.routeFrom || !state.routeTo) {
        return;
      }
      state.routeRequested = true;
      calculateRoute();
      if (openRouteChoice()) break;
      rememberRouteHistory();
      requestRender({ withLoader: true });
      break;
    case "toggle-journey-intermediate": {
      const segment = target.closest(".journey-segment");
      const stations = document.getElementById(target.getAttribute("aria-controls"));
      if (!segment || !stations || !segment.contains(stations)) break;
      const expanded = target.getAttribute("aria-expanded") !== "true";
      stations.hidden = !expanded;
      target.setAttribute("aria-expanded", String(expanded));
      target.querySelector("span").textContent = expanded ? target.dataset.hideLabel : target.dataset.showLabel;
      break;
    }
    case "rate-route-accuracy":
      if (!saveRouteAccuracyRating(target.dataset.rating)) break;
      HAPTICS.triggerHapticFeedback("light");
      showJourneyNutbar(I18N.t("route.accuracySaved"));
      requestRender();
      break;
    case "close-route-choice":
      closeRouteChoice();
      break;
    case "select-route-choice":
      if (target.dataset.routeChoice === "fewest" && state.routeAlternative) {
        state.routeResult = state.routeAlternative;
      }
      state.routeAlternative = null;
      closeRouteChoice();
      rememberRouteHistory();
      ISTGAHYAB_HAPTICS.triggerHapticFeedback("success");
      requestRender({ withLoader: true });
      break;
    case "set-route-preference":
      if (!["fast", "fewest"].includes(target.dataset.routePreference)) break;
      state.routePreference = target.dataset.routePreference;
      safeStorageSet(ROUTE_PREFERENCE_STORAGE_KEY, state.routePreference);
      ISTGAHYAB_HAPTICS.triggerHapticFeedback("light");
      requestRender();
      break;
    case "find-smart-route":
      if (!SMART_ROUTING_ENABLED) {
        state.smartRouteNotice = "این بخش بزودی و مجدد در دسترس قرار میگیرد.";
        requestRender();
        break;
      }
      state.smartRouteResult = findSmartRoute(state.smartRouteFromArea, state.smartRouteToArea);
      state.smartRouteNotice = state.smartRouteResult ? null : "برای این دو محدوده، مسیر ترکیبی قابل اتکا در داده فعلی پیدا نشد.";
      requestRender({ withLoader: true });
      break;
    case "pick-smart-from":
      openSheet("smart-from", "انتخاب محدوده مبدا");
      break;
    case "pick-smart-to":
      openSheet("smart-to", "انتخاب محدوده مقصد");
      break;
    case "use-smart-location":
      setNearestSmartArea(target.dataset.smartTarget);
      break;
    case "use-route-alternative":
      if (state.routeAlternative) {
        state.routeResult = state.routeAlternative;
        state.routeAlternative = null;
        rememberRouteHistory();
        requestRender({ withLoader: true });
      }
      break;
    case "use-route-history":
      applyRouteHistory(Number(target.dataset.historyIndex));
      break;
    case "remove-route-history":
      removeRouteHistory(Number(target.dataset.historyIndex));
      break;
    case "line-map":
      navigate("map");
      break;
    case "line-detail":
      navigate("lines");
      break;
    case "go-route":
      navigate("route");
      break;
    case "reset-route":
      stopDestinationAlert();
      state.routeFrom = null;
      state.routeTo = null;
      invalidateRouteResult();
      clearRouteFeedback();
      if (state.currentPage === "route") requestRender({ withLoader: true });
      else navigate("route");
      break;
    case "set-from-current":
      clearDetailNotice();
      if (!setRouteStation("from", state.detailStation)) return;
      clearRouteFeedback();
      invalidateRouteResult();
      if (state.currentPage === "route") {
        requestRender({ withLoader: true });
      } else {
        navigate("route");
      }
      break;
    case "set-from-station":
      closeRouteStationInfo();
      clearDetailNotice();
      if (!setRouteStation("from", target.dataset.routeStation)) return;
      clearRouteFeedback();
      invalidateRouteResult();
      navigate("route");
      break;
    case "set-to-station":
      closeRouteStationInfo();
      clearDetailNotice();
      if (!setRouteStation("to", target.dataset.routeStation)) return;
      clearRouteFeedback();
      invalidateRouteResult();
      navigate("route");
      break;
    case "set-to-current":
      clearDetailNotice();
      if (!setRouteStation("to", state.detailStation)) return;
      clearRouteFeedback();
      invalidateRouteResult();
      if (state.currentPage === "route") {
        requestRender({ withLoader: true });
      } else {
        navigate("route");
      }
      break;
    case "route-with-current":
      applyCurrentStationToRoute();
      break;
    case "copy-station-name":
      copyCurrentStationName();
      break;
    case "share-route":
      shareCurrentRoute();
      break;
    case "copy-route":
      copyCurrentRoute();
      break;
    case "save-route-image":
      saveCurrentRouteImage();
      break;
    case "use-nearest":
      findNearestStations();
      break;
    case "use-nearest-from":
      setNearestStationAsRouteFrom();
      break;
    case "use-nearest-to":
      setNearestStationAsRouteTo();
      break;
    case "open-route-station-info":
      openRouteStationInfo(target.dataset.routeStationInfo);
      break;
    case "close-quick-station":
      closeRouteStationInfo();
      break;
    case "open-quick-station-detail":
      closeRouteStationInfo();
      openStation(target.dataset.station);
      break;
    case "open-install-guide":
      openInstallGuide();
      break;
    case "close-install-guide":
      closeInstallGuide();
      break;
    case "check-pwa-update":
      requestPwaUpdate();
      break;
    case "dismiss-release-notes":
      dismissReleaseNotes();
      break;
    case "toggle-theme":
      toggleTheme();
      break;
    case "set-theme":
      if (!["light", "dark", "system"].includes(target.dataset.themeChoice)) break;
      applyTheme(target.dataset.themeChoice);
      closeThemeMenu({ restoreFocus: !dom.themeMenu.hidden });
      if (state.data) requestRender();
      else if (state.locale) renderCityPicker();
      else renderLanguagePicker();
      break;
    case "toggle-haptics":
      state.hapticsEnabled = HAPTICS.setEnabled(!state.hapticsEnabled);
      if (state.hapticsEnabled) HAPTICS.triggerHapticFeedback("light", { force: true });
      requestRender();
      break;
    case "toggle-station-line":
      if (!isMobileViewport()) return;
      state.openStationLine = state.openStationLine === Number(target.dataset.line) ? null : Number(target.dataset.line);
      requestRender();
      break;
    case "set-station-facility-filter": {
      const facility = target.dataset.facility;
      if (!["elevator", "wc", "atm", "bicycleParking", "prayerRoom", "cleanFood"].includes(facility)) return;
      state.stationFacilityFilter = state.stationFacilityFilter === facility ? null : facility;
      requestRender();
      break;
    }
    case "mark-boarded":
      if (state.destinationAlertActive) stopDestinationAlert();
      else startDestinationAlert();
      requestRender();
      break;
    case "toggle-favorite-station":
      toggleFavoriteStation(target.dataset.station);
      break;
    case "save-station-shortcut":
      saveStationShortcut(target.dataset.station, target.dataset.shortcut);
      break;
    case "pick-saved-station":
      openSheet(`save-${target.dataset.shortcut}`, target.dataset.shortcut === "home" ? "انتخاب ایستگاه خانه" : "انتخاب ایستگاه محل کار");
      break;
    case "remove-favorite-station":
      removeFavoriteStation(target.dataset.station);
      break;
    case "clear-station-shortcut":
      clearStationShortcut(target.dataset.shortcut);
      break;
    case "set-saved-route-station":
      setSavedRouteStation(target.dataset.station, target.dataset.routeTarget);
      break;
    case "manage-saved-stations":
      openSavedStationManager();
      break;
    case "pick-map-station":
      openSheet("map", "انتخاب ایستگاه روی نقشه");
      break;
    case "install-app":
      promptInstall();
      break;
    case "clear-offline-storage":
      clearOfflineStorage();
      break;
    default:
      break;
  }
}

function renderBootLoading() {
  dom.viewRoot.classList.add("is-loading-view");
  dom.viewRoot.innerHTML = `
    <section class="page-loader page-loader-minimal" aria-label="${escapeHtml(I18N.translateSource("در حال آماده‌سازی ایستگاه یاب"))}">
      <span class="page-loader-spinner" aria-hidden="true"></span>
      <span class="page-loader-label">${escapeHtml(I18N.t("common.loading"))}</span>
    </section>
  `;
}

function requestRender({ withLoader = false, force = false } = {}) {
  if (document.body.classList.contains("city-picker-open")) return;
  if (!state.data) {
    renderBootLoading();
    return;
  }

  const token = ++state.renderToken;
  if (withLoader || force) {
    renderPageLoader();
    window.setTimeout(() => {
      if (token !== state.renderToken) {
        return;
      }
      render({ fromLoader: true });
    }, LOADER_MIN_DURATION);
    return;
  }

  render();
}

function restartViewEntryMotion() {
  dom.viewRoot.classList.remove("page-enter");

  // Respect an explicit operating-system motion preference while ensuring every
  // ordinary render (not just loader-driven renders) has a visible entry state.
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    return;
  }

  void dom.viewRoot.offsetWidth;
  dom.viewRoot.classList.add("page-enter");
}

function renderPageLoader() {
  dom.viewRoot.classList.add("is-loading-view");
  dom.viewRoot.innerHTML = `
    <section class="page-loader page-loader-minimal" aria-label="${escapeHtml(I18N.translateSource("در حال بارگذاری صفحه"))}">
      <span class="page-loader-spinner" aria-hidden="true"></span>
      <span class="page-loader-label">${escapeHtml(I18N.t("common.loading"))}</span>
    </section>
  `;
}

function restoreRouteFromHash() {
  const hash = window.location.hash.replace(/^#/, "");
  const route = APP_NAVIGATION.parseLocation({
    hash,
    search: window.location.search,
    pages: APP_PAGES,
    resolveStationKey,
  });
  const sharedCity = route.requestedCity;
  if (hash && sharedCity && sharedCity !== state.cityId && CITY_CONFIG[sharedCity]) {
    if (getCityData(sharedCity)) {
      activateCity(sharedCity);
    } else {
      renderBootLoading();
      ensureCityData(sharedCity)
        .then(() => {
          if (!activateCity(sharedCity)) return;
          restoreRouteFromHash();
          requestRender({ withLoader: true, force: true });
        })
        .catch((error) => console.warn("Shared city data load failed", error));
      return;
    }
  }
  if (route.isNotFound) {
    state.currentPage = "not-found";
    state.detailOrigin = "not-found";
    state.detailStation = null;
    state.detailNotice = null;
    return;
  }

  state.currentPage = route.page;
  state.detailOrigin = route.page === "station" && hash ? state.detailOrigin || route.detailOrigin : route.detailOrigin;
  state.detailStation = route.detailStation;
  state.scrollToTopOnNextRender = route.scrollToTop;
  if (hash) state.detailNotice = null;
  if (!hash && state.currentPage === "station" && !state.data?.stationMap[state.detailStation]) {
    state.currentPage = "not-found";
    state.detailOrigin = "not-found";
    state.detailStation = null;
    return;
  }
  if (route.page === "route" && (route.routeFrom || route.routeTo)) {
    state.routeFrom = route.routeFrom || null;
    state.routeTo = route.routeTo || null;
    invalidateRouteResult();
  }
}

function navigate(page) {
  if (state.data && page !== state.currentPage) {
    renderPageLoader();
  }
  setAppHash(page);
}

function setAppHash(value, { withLoader = true } = {}) {
  const hash = value ? `#${value}` : "";
  if (/^https?:$/.test(location.protocol)) {
    const url = new URL(location.href);
    url.hash = "";
    if (state.cityId) url.searchParams.set("city", state.cityId);
    url.searchParams.delete("page");
    url.searchParams.delete("station");
    if (value.startsWith("station/")) {
      url.searchParams.set("page", "station");
      url.searchParams.set("station", decodeURIComponent(value.slice("station/".length)));
    } else if (value) {
      url.searchParams.set("page", value);
    }
    window.history.pushState(null, "", `${url.pathname}${url.search}`);
    restoreRouteFromHash();
    requestRender({ withLoader, force: withLoader });
    return;
  }

  const url = new URL(location.href);
  if (state.cityId) url.searchParams.set("city", state.cityId);
  if (state.cityId === "tehran_bus" && state.roadMode === "bus") url.searchParams.set("mode", "bus");
  else url.searchParams.delete("mode");
  const nextLocation = `${url.pathname}${url.search}${hash}`;
  if (`${location.pathname}${location.search}${location.hash}` !== nextLocation) {
    window.history.pushState(null, "", nextLocation);
  }
  restoreRouteFromHash();
  requestRender({ withLoader, force: withLoader });
}

function openStation(stationName) {
  const stationKey = resolveStationKey(stationName);
  if (!stationKey) return;
  rememberStation(stationKey);
  state.detailOrigin = state.currentPage === "station" ? state.detailOrigin || "stations" : state.currentPage;
  state.detailNotice = null;
  state.scrollToTopOnNextRender = true;
  if (state.data) {
    renderPageLoader();
  }
  setAppHash(`station/${encodeURIComponent(stationKey)}`);
}

function openSheet(target, title) {
  state.sheetTarget = target;
  state.sheetQuery = "";
  state.sheetLineFilter = "all";
  dom.sheetTitle.textContent = I18N.translateSource(title);
  dom.sheetSearchInput.value = "";
  dom.sheetSearchInput.placeholder = target === "smart-from" || target === "smart-to"
    ? I18N.t("sheet.areaSearch")
    : I18N.t("search.stationPlaceholder");
  dom.sheetSearchLabel.textContent = target === "smart-from" || target === "smart-to"
    ? I18N.t("sheet.areaSearch") : I18N.t("search.station");
  dom.pickerSheet.dataset.returnFocusAction = target === "from" ? "pick-from" : target === "to" ? "pick-to" : "";
  setDialogVisibility(dom.pickerSheet, true);
  syncSheetViewport();
  renderSheet();
  dom.sheetLineFilters.scrollLeft = 0;
  dom.sheetSearchInput.focus({ preventScroll: true });
}

function closeSheet() {
  state.sheetTarget = null;
  state.sheetLineFilter = "all";
  setDialogVisibility(dom.pickerSheet, false);
}

function closeRouteChoice() {
  setDialogVisibility(dom.routeChoiceModal, false);
}

function routeChoiceMeta(route) {
  const stops = route.totalStops ?? Math.max((route.path?.length || 1) - 1, 0);
  return I18N.t("route.choiceMeta", {
    stops: I18N.plural("plural.station", stops),
    transfers: I18N.t("route.transferCount", { count: fmt.format(route.transferCount || 0) }),
  });
}

function openRouteChoice() {
  if (!shouldOfferRouteChoice() || !dom.routeChoiceModal || !dom.routeChoiceList) return false;
  const choices = [
    { id: "fast", route: state.routeResult, icon: "fa-bolt", title: I18N.t("route.fastest"), description: I18N.t("route.fastestHelp") },
    { id: "fewest", route: state.routeAlternative, icon: "fa-shuffle", title: I18N.t("route.fewestTransfers"), description: I18N.t(state.routeAlternative.isEquivalent ? "route.fewestTransfersSame" : "route.fewestTransfersHelp") },
  ];
  dom.routeChoiceList.innerHTML = choices.map(({ id, route, icon, title, description }) => `
    <button class="route-choice-option ${id === state.routePreference ? "is-recommended" : ""}" type="button" data-action="select-route-choice" data-route-choice="${id}" aria-label="${escapeHtml(title)}${id === state.routePreference ? ` - ${I18N.t("route.defaultChoice")}` : ""}">
      <span class="route-choice-icon"><i class="fa-solid ${icon}"></i></span>
      <span class="route-choice-copy"><strong>${escapeHtml(title)}${id === state.routePreference ? `<b>${escapeHtml(I18N.t("route.defaultChoice"))}</b>` : ""}</strong><small>${escapeHtml(routeChoiceMeta(route))}</small><em>${escapeHtml(description)}</em></span>
      <span class="route-choice-duration">${escapeHtml(getLocalizedRouteDuration(route))}</span>
    </button>
  `).join("");
  setDialogVisibility(dom.routeChoiceModal, true);
  ISTGAHYAB_HAPTICS.triggerHapticFeedback("light");
  return true;
}

function shouldOfferRouteChoice() {
  return Boolean(
    state.routeResult
    && state.routeAlternative
    && !state.routeAlternative.isEquivalent
    && state.routeResult.transferCount > 0
    && state.routeResult.totalStops >= 8
  );
}

function syncSheetViewport() {
  APP_UI_CONTROLLER.syncSheetViewport({ documentObject: document, windowObject: window });
}

function openRouteStationInfo(stationName) {
  const station = state.data?.stationMap[stationName];
  if (!station) return;
  const mapsUrl = getGoogleMapsUrl(station.latitude, station.longitude);
  const wazeUrl = getWazeUrl(station.latitude, station.longitude);
  const neshanUrl = getNeshanUrl(station.latitude, station.longitude);
  const baladUrl = getBaladUrl(station.latitude, station.longitude);
  const intermodal = getTehranIntermodalConnection(station);
  const primaryLine = lineConfig[station.lines[0]];
  const stationKind = station.lines.length > 1 ? "ایستگاه تعویض خط" : primaryLine?.name || "ایستگاه مترو";
  const quickMapActions = mapsUrl
    ? `<a class="small-button" href="${escapeHtml(baladUrl)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-map-pin"></i> بلد</a><a class="small-button" href="${escapeHtml(neshanUrl)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-location-dot"></i> نشان</a><a class="small-button" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-map-location-dot"></i> گوگل مپس</a><a class="small-button" href="${escapeHtml(wazeUrl)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-location-arrow"></i> Waze</a>`
    : "";
  dom.stationQuickPanel.innerHTML = `
    <button class="station-quick-close" type="button" data-action="close-quick-station" aria-label="${escapeHtml(I18N.t("common.close"))}"><i class="fa-solid fa-xmark"></i></button>
    <div class="station-quick-accent" style="--station-line-color:${primaryLine ? getLineColor(primaryLine) : "var(--accent)"}"></div>
    <div class="badge-row">${renderLineBadges(station.lines)}</div>
    <h2 id="stationQuickTitle">${escapeHtml(station.fa)}</h2>
    ${getStationAddress(station) ? `<p>${escapeHtml(getStationAddress(station))}</p>` : ""}
    <div class="station-quick-meta"><span><i class="fa-solid fa-shuffle"></i>${escapeHtml(stationKind)}</span><span><i class="fa-solid fa-arrows-left-right-to-line"></i>${fmt.format(station.connectionCount ?? station.relations.length)} اتصال ثبت‌شده</span></div>
    <div class="station-quick-actions">${quickMapActions}<button class="small-button station-quick-detail-action" type="button" data-action="open-quick-station-detail" data-station="${escapeHtml(station.name)}"><i class="fa-solid fa-arrow-up-right-from-square"></i> جزئیات ایستگاه</button></div>`;
  localizeAppTree(dom.stationQuickPanel);
  setDialogVisibility(dom.stationQuickModal, true);
}

function closeRouteStationInfo() {
  setDialogVisibility(dom.stationQuickModal, false);
}

function openInstallGuide() {
  state.installUpdateMessage = "";
  renderInstallGuideContent();
  setDialogVisibility(dom.installGuideModal, true);
  window.requestAnimationFrame(() => dom.installGuideModal.querySelector("[data-action='close-install-guide']")?.focus());
}

function closeInstallGuide() {
  setDialogVisibility(dom.installGuideModal, false);
}

function isIOSDevice() {
  const userAgent = navigator.userAgent || "";
  return /iPad|iPhone|iPod/i.test(userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function getInstallGuideCopy() {
  const platform = isIOSDevice() ? "ios" : "android";
  const prefix = `install.${platform}`;
  return {
    platform,
    icon: platform === "ios" ? "fa-compass" : "fa-mobile-screen-button",
    badge: I18N.t(`${prefix}.badge`),
    title: I18N.t(`${prefix}.title`),
    intro: I18N.t(`${prefix}.intro`, { app: I18N.t("app.name") }),
    steps: [1, 2, 3].map((step) => I18N.t(`${prefix}.step${step}`, { app: I18N.t("app.name") })),
    updateTitle: I18N.t(`${prefix}.updateTitle`),
    updateText: I18N.t(`${prefix}.updateText`, { app: I18N.t("app.name") }),
  };
}

function renderInstallGuideContent() {
  if (!dom.installGuideContent) return;
  const guide = getInstallGuideCopy();
  const updateStatus = state.installUpdateMessage
    ? `<p class="install-update-status" role="status">${escapeHtml(state.installUpdateMessage)}</p>`
    : "";
  dom.installGuideContent.innerHTML = `
    <div class="install-guide-head">
      <span class="install-guide-modal-icon"><i class="fa-solid ${guide.icon}"></i></span>
      <span class="install-guide-platform">${escapeHtml(guide.badge)}</span>
    </div>
    <h2 id="installGuideModalTitle">${escapeHtml(guide.title)}</h2>
    <p class="install-guide-intro">${escapeHtml(guide.intro)}</p>
    <div class="install-guide-steps">
      ${guide.steps.map((step, index) => `<div class="install-guide-step"><strong>${I18N.formatNumber(index + 1, state.locale)}</strong><span>${escapeHtml(step)}</span></div>`).join("")}
    </div>
    <section class="install-update-guide" aria-labelledby="installUpdateGuideTitle">
      <div><i class="fa-solid fa-rotate"></i><h3 id="installUpdateGuideTitle">${escapeHtml(guide.updateTitle)}</h3></div>
      <p>${escapeHtml(guide.updateText)}</p>
      <button class="small-button install-update-action" type="button" data-action="check-pwa-update"><i class="fa-solid fa-arrows-rotate"></i> ${escapeHtml(I18N.t("install.checkUpdate"))}</button>
      ${updateStatus}
    </section>
  `;
}

function syncInstallButton() {
  if (!dom.installButton) return;
  const canOpenGuide = isIOSDevice();
  const shouldShow = Boolean(state.cityId && !isInstalledApp() && (state.installPrompt || canOpenGuide));
  dom.installButton.classList.toggle("is-hidden", !shouldShow);
  dom.installButton.setAttribute("aria-label", I18N.t(canOpenGuide && !state.installPrompt ? "install.openIosGuide" : "install.openNativePrompt"));
}

function renderSheet() {
  if (!state.data) {
    return;
  }

  if (state.sheetTarget === "smart-from" || state.sheetTarget === "smart-to") {
    dom.pickerSheet.classList.add("is-smart-area-picker");
    dom.pickerSheet.classList.remove("has-saved-shortcuts");
    dom.sheetFilterGroup.classList.add("is-hidden");
    dom.sheetSavedStations.classList.add("is-hidden");
    dom.sheetSavedStations.innerHTML = "";
    dom.sheetLineFilters.innerHTML = "";
    renderSmartAreaSheet();
    return;
  }

  dom.pickerSheet.classList.remove("is-smart-area-picker");
  dom.pickerSheet.classList.toggle("is-road-picker", state.cityId === "tehran_bus");
  dom.sheetFilterGroup.classList.remove("is-hidden");
  dom.sheetLineFiltersLabel.textContent = I18N.t("sheet.lineFilters");
  dom.sheetLineFilters.innerHTML = renderSheetLineFilters();
  const results = rankStations(state.data.activeStationsList
    .filter((station) => state.cityId !== "tehran_bus" || state.roadMode === "bus" || station.lines.some((line) => lineConfig[line]?.type === "brt"))
    .filter((station) => state.sheetLineFilter === "all" || station.lines.some((line) => String(line) === state.sheetLineFilter))
    .filter((station) => state.sheetTarget !== "to" || station.name !== state.routeFrom), state.sheetQuery);
  const visibleResults = state.cityId === "tehran_bus" ? results.slice(0, 80) : results;

  const savedShortcuts = renderSheetSavedShortcuts();
  dom.pickerSheet.classList.toggle("has-saved-shortcuts", Boolean(savedShortcuts));
  dom.sheetSavedStations.innerHTML = savedShortcuts;
  dom.sheetSavedStations.classList.toggle("is-hidden", !savedShortcuts);
  const stationResults = visibleResults.length
    ? visibleResults
        .map(
          (station) => `
            <div role="listitem">
              <button class="sheet-item" type="button" data-station="${escapeHtml(station.name)}" style="--station-line-color:${getLineColor(station.lines[0])}">
                <strong ${state.cityId === "tehran_bus" ? 'lang="fa" dir="rtl" data-preserve-language-name' : ""}>${escapeHtml(station.fa)}</strong>
                <span class="sheet-item-line">${station.lines.length > 1 ? `<i class="fa-solid fa-arrow-right-arrow-left sheet-item-interchange-icon" aria-hidden="true"></i>` : `<span class="line-dot"></span>`}${escapeHtml(state.cityId === "tehran_bus" ? station.lines.map((line) => `${lineConfig[line]?.type === "brt" ? "BRT " : ""}${I18N.formatNumber(line, state.locale)}`).join(" · ") : renderLineBadgesInline(station.lines))}${state.cityId === "tehran_bus" ? ` · #${escapeHtml(station.name.split(":").at(-1))}` : ""}</span>
              </button>
            </div>
          `
        )
        .join("")
    : `<div role="listitem" class="empty-state">${escapeHtml(I18N.t("search.noStation"))}</div>`;
  dom.sheetList.innerHTML = stationResults;
  dom.sheetList.scrollTop = 0;
  dom.sheetResultsStatus.textContent = results.length
    ? I18N.t(visibleResults.length < results.length ? "sheet.showingFirstResults" : "a11y.searchResults", { count: I18N.formatNumber(results.length, state.locale), shown: I18N.formatNumber(visibleResults.length, state.locale) })
    : I18N.t("a11y.searchNoResults");
  localizeAppTree(dom.sheetLineFilters);
  localizeAppTree(dom.sheetSavedStations);
  localizeAppTree(dom.sheetList);
}

function renderSheetSavedShortcuts() {
  if (state.sheetTarget !== "from" && state.sheetTarget !== "to") return "";
  const target = state.sheetTarget;
  const shortcuts = [
    { labelKey: "home", station: state.homeStation, icon: "fa-house" },
    { labelKey: "work", station: state.workStation, icon: "fa-briefcase" },
    ...state.favoriteStations.slice(0, 3).map((station) => ({ labelKey: "favorite", station, icon: "fa-star" })),
  ].filter((item) => state.cityId !== "tehran_bus" || (item.station && state.data?.stationMap[item.station]));

  if (!shortcuts.length && state.cityId === "tehran_bus") return "";

  return `
    <section class="sheet-saved-stations" aria-label="${escapeHtml(I18N.t("more.savedStations"))}">
      <div class="sheet-saved-stations-head"><span><i class="fa-solid fa-bookmark" aria-hidden="true"></i> ${escapeHtml(I18N.t("more.savedStations"))}</span><button class="sheet-saved-station sheet-saved-station-manage" type="button" data-action="manage-saved-stations" aria-label="${escapeHtml(I18N.t("sheet.manageSaved"))}"><i class="fa-solid fa-sliders" aria-hidden="true"></i><strong>${escapeHtml(I18N.t("sheet.manageSaved"))}</strong></button></div>
      <div class="sheet-saved-stations-list">
        ${shortcuts.map((item) => {
          const hasStation = Boolean(item.station && state.data?.stationMap[item.station]);
          const matchesOrigin = hasStation && target === "to" && item.station === state.routeFrom;
          const enabled = hasStation && !matchesOrigin;
          const stationLabel = hasStation ? stationFa(item.station) : I18N.t("more.notSet");
          const reason = matchesOrigin ? `<em class="sheet-saved-unavailable">${escapeHtml(I18N.t("sheet.sameAsOrigin"))}</em>` : "";
          return `<button class="sheet-saved-station" type="button" data-action="set-saved-route-station" data-route-target="${target}" ${enabled ? `data-station="${escapeHtml(item.station)}"` : "disabled aria-disabled=\"true\""}><i class="fa-solid ${item.icon}" aria-hidden="true"></i><span><small>${escapeHtml(I18N.t(`more.${item.labelKey}`))}</small><strong>${escapeHtml(stationLabel)}</strong>${reason}</span></button>`;
        }).join("")}
      </div>
    </section>
  `;
}

function renderSheetLineFilters() {
  const lines = Object.entries(lineConfig)
    .map(([line, config]) => ({ line: String(line), config }))
    .filter(({ line, config }) => (state.cityId !== "tehran_bus" || config.type === state.roadMode)
      && state.data.lines[line]?.main?.length);
  const allButton = `<button class="sheet-line-filter-button ${state.sheetLineFilter === "all" ? "is-active" : ""}" type="button" data-action="filter-sheet-line" data-sheet-line="all" aria-pressed="${state.sheetLineFilter === "all"}">${escapeHtml(I18N.t("common.all"))}</button>`;
  const lineButtons = lines.map(({ line, config }) => `
    <button class="sheet-line-filter-button ${state.sheetLineFilter === line ? "is-active" : ""}" type="button" data-action="filter-sheet-line" data-sheet-line="${line}" aria-pressed="${state.sheetLineFilter === line}" style="--sheet-line-color:${getLineColor(Number(line))}">
      <span></span>${escapeHtml(config.name)}
    </button>
  `).join("");
  return allButton + lineButtons;
}

function renderSmartAreaSheet() {
  const otherArea = state.sheetTarget === "smart-from" ? state.smartRouteToArea : state.smartRouteFromArea;
  const normalizedQuery = normalizeFa(state.sheetQuery);
  const areas = SMART_ROUTE_AREA_OPTIONS.filter((area) => area.id !== otherArea && (!normalizedQuery || normalizeFa(area.label).includes(normalizedQuery)));
  dom.sheetList.innerHTML = areas.length
    ? areas.map((area) => `<div role="listitem"><button class="sheet-item smart-area-sheet-item" type="button" data-smart-area="${area.id}"><strong>${escapeHtml(area.label)}</strong><small>${area.bus && area.metro ? "دسترسی مترو و BRT" : area.bus ? "دسترسی BRT" : "دسترسی مترو"}</small></button></div>`).join("")
    : `<div role="listitem" class="empty-state">محدوده‌ای با این نام پیدا نشد.</div>`;
  dom.sheetList.scrollTop = 0;
  dom.sheetResultsStatus.textContent = areas.length
    ? I18N.t("a11y.searchResults", { count: I18N.formatNumber(areas.length, state.locale) })
    : I18N.t("a11y.searchNoResults");
  localizeAppTree(dom.sheetList);
}

function render(options = {}) {
  if (!state.data) {
    renderBootLoading();
    return;
  }

  dom.viewRoot.classList.remove("is-loading-view");

  updateHeader();
  syncModeNavigation();
  dom.offlinePill.classList.toggle("is-hidden", state.online);
  dom.navItems.forEach((item) => {
    const activePage = state.currentPage === "station" ? state.detailOrigin || "stations" : state.currentPage;
    const isActive = item.dataset.nav === (activePage || "home");
    item.classList.toggle("is-active", isActive);
    item.setAttribute("aria-current", isActive ? "page" : "false");
  });
  switch (state.currentPage) {
    case "route":
      dom.viewRoot.innerHTML = renderRoutePage();
      break;
    case "smart-route":
      dom.viewRoot.innerHTML = renderSmartRoutePage();
      break;
    case "stations":
      dom.viewRoot.innerHTML = renderStationsPage();
      bindStationsSearch();
      break;
    case "lines":
      dom.viewRoot.innerHTML = renderLinesPage();
      bindLinesSearch();
      break;
    case "map":
      dom.viewRoot.innerHTML = renderMapPage();
      applyMapZoom();
      break;
    case "more":
      dom.viewRoot.innerHTML = renderMorePage();
      break;
    case "station":
      dom.viewRoot.innerHTML = renderStationDetailPage();
      break;
    case "not-found":
      dom.viewRoot.innerHTML = renderUnknownHashPage();
      break;
    default:
      dom.viewRoot.innerHTML = renderHomePage();
      break;
  }
  localizeAppTree(dom.viewRoot);
  syncHeaderRouteSummary();

  if (state.scrollToTopOnNextRender) {
    state.scrollToTopOnNextRender = false;
    window.requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "auto" }));
  }

  if (options.animate !== false) {
    restartViewEntryMotion();
  }
  showReleaseNotesIfNeeded();
}

function syncHeaderRouteSummary() {
  const hasRoute = state.currentPage === "route" && Boolean(state.routeResult?.path?.length);
  dom.headerRouteSummary.classList.toggle("is-hidden", !hasRoute);
  dom.headerRouteSummary.classList.remove("is-visible");
  dom.headerRouteSummary.innerHTML = hasRoute
    ? `<span class="header-route-stop header-route-origin"><span class="header-route-stop-label">${escapeHtml(I18N.t("common.origin"))}</span><strong title="${escapeHtml(stationFa(state.routeFrom))}">${escapeHtml(stationFa(state.routeFrom))}</strong></span><span class="header-route-direction" aria-hidden="true"><i class="fa-solid fa-arrow-left-long directional-arrow"></i></span><span class="header-route-stop header-route-destination"><span class="header-route-stop-label">${escapeHtml(I18N.t("common.destination"))}</span><strong title="${escapeHtml(stationFa(state.routeTo))}">${escapeHtml(stationFa(state.routeTo))}</strong></span>`
    : "";
}

function updateHeader() {
  const cityName = getCityLabel(state.cityId);
  const serviceName = getTransportLabel();
  const subtitles = {
    home: `مسیریاب روزانه ${serviceName} ${cityName}`,
    route: "کوتاه‌ترین مسیر بین دو ایستگاه",
    stations: "جستجو و مرور همه ایستگاه‌ها",
    lines: "نمای کامل خطوط و ایستگاه‌ها",
    map: CITY_CONFIG[state.cityId]?.transport === "bus" ? "نمایش نقشه اتوبوس و BRT تهران" : `نمایش نقشه متروی ${cityName}`,
    "smart-route": "پیشنهاد ترکیبی مترو و BRT برای محدوده‌های تهران",
    more: "تنظیمات، نصب و اطلاعات برنامه",
    station: "جزئیات ایستگاه",
  };

  dom.activeCityLabel.innerHTML = state.cityId === "tehran_bus"
    ? `<span class="header-city-name">${escapeHtml(I18N.t("header.tehran"))}</span><span class="header-city-mode">${escapeHtml(serviceName)}</span>`
    : escapeHtml(cityName);
  syncHeaderAccessibleLabels();
  dom.backButton.classList.toggle("is-hidden", !["station", "map"].includes(state.currentPage));
  syncInstallButton();
  updatePageSeo();
}

function syncModeNavigation() {
  const isRoad = state.cityId === "tehran_bus";
  const label = isRoad
    ? I18N.t(state.roadMode === "bus" ? "nav.busLines" : "nav.brtLines")
    : I18N.t("nav.lines");
  for (const item of dom.navItems.filter((node) => ["lines", "stations"].includes(node.dataset.nav))) {
    const text = item.querySelector("[data-i18n]");
    if (text) text.textContent = item.dataset.nav === "lines" ? label : I18N.t(isRoad ? "nav.busStops" : "nav.stations");
    const icon = item.querySelector("i");
    icon?.classList.toggle("fa-bus", isRoad);
    icon?.classList.toggle(item.dataset.nav === "lines" ? "fa-grip-lines" : "fa-train-subway", !isRoad);
    icon?.classList.toggle("fa-list", !isRoad && item.classList.contains("header-nav-item") && item.dataset.nav === "stations");
    if (item.classList.contains("header-nav-item") && item.dataset.nav === "stations") icon?.classList.remove("fa-train-subway");
  }
}

function syncHeaderAccessibleLabels() {
  document.querySelector(".brand-block")?.setAttribute("aria-label", `${I18N.t("app.name")} · ${I18N.t("nav.route")}`);
  dom.activeCityLabel.setAttribute("aria-label", `${getCityLabel(state.cityId)} · ${getTransportLabel()} · ${I18N.t("more.changeCity")}`);
}

function getCityLabel(cityId) {
  const city = CITY_CONFIG[cityId];
  if (!city) return "";
  const names = city.names || { fa: city.name, en: city.shortName || city.name };
  return I18N.resolveLocalizedName(names, city.shortName || city.name, state.locale || I18N.getLocale());
}

function getLocalizedStationName(station) {
  if (!station) return I18N.t("common.unknown");
  return I18N.resolveLocalizedName(station.translations || station.names, station.name, state.locale || I18N.getLocale());
}

function getLocalizedSourceText(value) {
  if (!value || state.locale === "fa") return value || "";
  const translated = I18N.translateSource(value);
  return translated === value ? "" : translated;
}

function getStationAddress(station) {
  return getLocalizedSourceText(station?.address);
}

function getFacilityLabel(key) {
  return I18N.t(`facility.${key}`) || facilityLabels[key] || I18N.t("common.unknown");
}

function getLocalizedRouteDuration(route = state.routeResult) {
  if (Number.isFinite(route?.estimatedMinutes)) return I18N.formatDuration(route.estimatedMinutes);
  return getLocalizedSourceText(route?.estimatedTime) || I18N.t("common.unknown");
}

/** Describes the evidence behind the displayed route duration without implying live tracking. */
function getRouteTimeConfidence(route = state.routeResult) {
  if (!route?.path?.length || !Number.isFinite(route.estimatedMinutes)) return null;
  if (state.cityId === "tehran_bus") {
    const descriptions = {
      fa: "زمان از تعداد توقف‌ها تخمین زده شده است؛ جدول حرکت و وضعیت زنده در دسترس نیست.",
      ar: "الوقت تقديري بحسب عدد المحطات؛ لا تتوفر جداول أو حالة مباشرة.",
      en: "Time is estimated from stop count; timetables and live status are unavailable.",
      tr: "Süre durak sayısından tahmin edilir; tarife ve canlı durum yoktur.",
    };
    return { level: "limited", label: I18N.t("route.timeConfidence.limited"), description: descriptions[state.locale] || descriptions.fa };
  }
  const hasCompleteTimetable = Array.isArray(route.timetable?.legs) && route.timetable.legs.length === route.segments?.length;
  const isComplexRoute = Number(route.transferCount) > 0 || Number(route.totalStops) > 8;
  const level = hasCompleteTimetable ? "high" : isComplexRoute ? "limited" : "medium";
  return {
    level,
    label: I18N.t(`route.timeConfidence.${level}`),
    description: I18N.t(`route.timeConfidence.${level}Help`),
  };
}

function getTransportLabel() {
  return CITY_CONFIG[state.cityId]?.transport === "bus" ? (state.roadMode === "bus" ? getRegularBusLabel() : "BRT") : I18N.t("common.metro");
}

function updatePageSeo() {
  const pageSeo = APP_SEO.createPageSeo({
    currentPage: state.currentPage,
    detailStation: state.detailStation,
    station: state.currentPage === "station" ? state.data?.stationMap[state.detailStation] : null,
    cityId: state.cityId,
    cityName: getCityLabel(state.cityId) || "Tehran",
    cityConfig: CITY_CONFIG[state.cityId],
    roadMode: state.roadMode,
    appName: APP_NAME,
    appDomain: APP_DOMAIN,
    locale: state.locale || I18N.getLocale(),
    localeTag: I18N.getLocaleMeta(state.locale || I18N.getLocale()).tag,
    appLabel: I18N.t("app.name"),
    getCoordinates: getValidCoordinates,
  });
  APP_SEO.applyPageSeo(document, pageSeo);
}

function getStationSeoPath(cityId, stationId) {
  return APP_SEO.getStationSeoPath(cityId, stationId);
}

function getPublicPageUrl(page = "route", stationId = state.detailStation) {
  return APP_SEO.getPublicPageUrl({
    page,
    stationId,
    cityId: state.cityId,
    mode: state.roadMode,
    locale: state.locale || I18N.getLocale(),
    domain: APP_DOMAIN,
  });
}

function setMetaContent(selector, content) {
  APP_SEO.setMetaContent(document, selector, content);
}

function setLinkHref(selector, href) {
  APP_SEO.setLinkHref(document, selector, href);
}

function renderHomePage() {
  const isRoadNetwork = CITY_CONFIG[state.cityId]?.transport === "bus";
  const lineNavigationLabel = isRoadNetwork
    ? I18N.t(state.roadMode === "bus" ? "nav.busLines" : "nav.brtLines")
    : I18N.t("nav.lines");
  const stationNavigationLabel = isRoadNetwork ? I18N.t("nav.busStops") : I18N.t("nav.stations");
  const statLabels = ({
    fa: ["ایستگاه", "خط ثبت‌شده", "ایستگاه تعویض", "مکان نزدیک"],
    ar: ["محطة", "خطوط مسجلة", "محطات تبديل", "أماكن قريبة"],
    en: ["Stations", "Recorded lines", "Transfer stations", "Nearby places"],
    tr: ["İstasyonlar", "Kayıtlı hatlar", "Aktarma istasyonları", "Yakındaki yerler"],
  })[state.locale] || ["ایستگاه", "خط ثبت‌شده", "ایستگاه تعویض", "مکان نزدیک"];
  if (isRoadNetwork) {
    statLabels[0] = stationNavigationLabel;
    statLabels[2] = ({ fa: "ایستگاه تعویض", ar: "مواقف تبديل", en: "Transfer stops", tr: "Aktarma durakları" })[state.locale] || "ایستگاه تعویض";
  }
  const stats = [
    [statLabels[0], fmt.format(state.data.stationsList.length)],
    [statLabels[1], fmt.format(Object.keys(lineConfig).length)],
    [statLabels[2], fmt.format(state.data.interchangeStations.length)],
    [statLabels[3], fmt.format(state.data.places.length)],
  ];

  return `
    ${renderHomeHero()}
    ${renderHomeShortcuts()}

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">دسترسی سریع</h2>
      </div>
      <div class="quick-grid">
        <button class="quick-card" type="button" data-nav="stations">
          <span class="quick-card-icon"><i class="fa-solid ${isRoadNetwork ? "fa-bus" : "fa-train-subway"}"></i></span>
          <strong>${escapeHtml(stationNavigationLabel)}</strong>
          <div class="muted-text">جستجوی سریع</div>
        </button>
        <button class="quick-card" type="button" data-nav="lines">
          <span class="quick-card-icon"><i class="fa-solid fa-grip-lines"></i></span>
          <strong>${escapeHtml(lineNavigationLabel)}</strong>
          <div class="muted-text">نمای کامل خطوط</div>
        </button>
        <button class="quick-card" type="button" data-action="use-nearest" ${state.nearbyStatus === "loading" ? "disabled aria-disabled=\"true\"" : ""}>
          <span class="quick-card-icon"><i class="fa-solid fa-location-crosshairs"></i></span>
          <strong>ایستگاه نزدیک من</strong>
          <div class="muted-text">بر اساس موقعیت</div>
        </button>
        <button class="quick-card" type="button" data-nav="more">
          <span class="quick-card-icon"><i class="fa-solid fa-sliders"></i></span>
          <strong>تنظیمات</strong>
          <div class="muted-text">پوسته و نصب</div>
        </button>
      </div>
    </section>
    ${renderNearbyStations()}

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">مرور خطوط</h2>
      </div>
      <div class="line-chip-row">
        ${Object.entries(lineConfig)
          .map(([line, config]) => {
            const stationsCount = countUniqueLineStations(state.data.lines[line]);
            return `
              <button class="line-chip" type="button" data-action="open-line" data-line="${line}" style="--line-color:${getLineColor(line)}">
                <span class="line-chip-top">
                  <span class="line-name">${config.name}</span>
                  <span class="line-chip-count">${fmt.format(stationsCount)} ایستگاه</span>
                </span>
                <span class="line-endpoint">${config.endpointsFa[0]} تا ${config.endpointsFa[1]}</span>
              </button>
            `;
          })
          .join("")}
      </div>
    </section>

    <section class="card">
      <div class="section-header">
        <h2 class="section-title">نمای کلی</h2>
      </div>
      <div class="stats-row">
        ${stats
          .map(
            ([label, value]) => `
              <div class="stat-box">
                <div class="stat-value">${value}</div>
                <div class="muted-text">${label}</div>
              </div>
            `
          )
          .join("")}
      </div>
    </section>

  `;
}

function renderHomeHero() {
  const city = getCityLabel(state.cityId);
  const transport = getTransportLabel();
  const isBus = CITY_CONFIG[state.cityId]?.transport === "bus";
  return `
    <section class="hero-card home-hero ${isBus ? "home-hero-bus" : ""}">
      <div class="home-hero-track" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
      <div class="hero-badge"><i class="fa-solid ${isBus ? "fa-bus" : "fa-train-subway"}" aria-hidden="true"></i>${escapeHtml(I18N.t("home.heroEyebrow", { transport, city }))}</div>
      <h1 class="hero-title">${escapeHtml(I18N.t("home.heroTitle", { city }))}</h1>
      <p class="hero-text">${escapeHtml(I18N.t("home.heroText"))}</p>
      <div class="action-row">
        <button class="primary-button" type="button" data-action="go-route">
          <i class="fa-solid fa-route"></i>
          ${escapeHtml(I18N.t("home.routeAction"))}
        </button>
        <button class="secondary-button" type="button" data-action="line-map">
          <i class="fa-solid fa-map"></i>
          ${escapeHtml(I18N.t("home.mapAction"))}
        </button>
      </div>
    </section>
  `;
}

function renderHomeShortcuts() {
  const saved = new Map();
  const add = (name, label) => {
    if (!name || !state.data.stationMap[name]) return;
    if (!saved.has(name)) saved.set(name, { station: state.data.stationMap[name], labels: [] });
    saved.get(name).labels.push(label);
  };
  add(state.homeStation, I18N.t("home.shortcutHome"));
  add(state.workStation, I18N.t("home.shortcutWork"));
  state.favoriteStations.forEach((name) => add(name, I18N.t("home.shortcutFavorite")));
  state.recentStations.forEach((name) => add(name, I18N.t("home.shortcutRecent")));
  return `<section class="card home-shortcuts" aria-label="${escapeHtml(I18N.t("home.shortcuts"))}">
    <div class="section-header"><div><h2 class="section-title">${escapeHtml(I18N.t("home.shortcuts"))}</h2><p class="section-caption">${escapeHtml(I18N.t("home.shortcutsHelp"))}</p></div></div>
    ${saved.size ? `<div class="home-shortcut-list">${Array.from(saved.values()).slice(0, 8).map(({ station, labels }) => `<div class="home-shortcut-item">
      <div class="home-shortcut-copy"><small>${escapeHtml(labels.join(" · "))}</small><strong>${escapeHtml(getLocalizedStationName(station))}</strong></div>
      <div class="home-shortcut-actions"><button class="small-button" type="button" data-station="${escapeHtml(station.name)}" aria-label="${escapeHtml(I18N.t("home.detailsFor", { station: getLocalizedStationName(station) }))}">${escapeHtml(I18N.t("home.details"))}</button><button class="small-button station-action-soft" type="button" data-action="set-from-station" data-route-station="${escapeHtml(station.name)}" aria-label="${escapeHtml(I18N.t("home.fromStation", { station: getLocalizedStationName(station) }))}">${escapeHtml(I18N.t("home.from"))}</button></div>
    </div>`).join("")}</div>` : `<div class="home-shortcut-empty"><p class="section-caption">${escapeHtml(I18N.t("home.shortcutEmpty"))}</p><button class="small-button" type="button" data-nav="stations">${escapeHtml(I18N.t("home.browseStations"))}</button></div>`}
  </section>`;
}

function renderNearbyStations() {
  if (state.nearbyStatus === "idle") return "";
  const message = state.nearbyStatus === "loading" ? I18N.t("nearby.loading")
    : state.nearbyStatus === "unavailable" ? I18N.t("nearby.unavailable")
    : state.nearbyStatus === "denied" ? I18N.t("nearby.denied")
    : state.nearbyStatus === "timeout" ? I18N.t("nearby.timeout")
    : state.nearbyStatus === "error" ? I18N.t("nearby.error")
    : state.nearbyStations.length ? "" : I18N.t("nearby.empty");
  return `<section class="card home-nearby" id="homeNearby" aria-label="${escapeHtml(I18N.t("nearby.title"))}">
    <div class="section-header"><h2 class="section-title">${escapeHtml(I18N.t("nearby.title"))}</h2></div>
    <div role="status" aria-live="polite">${message ? `<p class="section-caption">${escapeHtml(message)}</p>` : `<p class="section-caption">${escapeHtml(I18N.t("nearby.distanceHelp"))} ${escapeHtml(I18N.t("nearby.coverageHelp"))}</p>`}</div>
    ${state.nearbyStatus === "ready" && state.nearbyStations.length ? `<div class="home-nearby-list">${state.nearbyStations.map(({ name, distance }) => {
      const station = state.data.stationMap[name];
      if (!station) return "";
      return `<article class="home-nearby-item"><div class="home-nearby-copy"><strong>${escapeHtml(getLocalizedStationName(station))}</strong><div class="home-nearby-lines">${renderLineBadges(station.lines)}</div><small>${escapeHtml(I18N.t("nearby.distance", { distance: fmt.format(Number(distance.toFixed(1))) }))}</small></div><div class="home-nearby-actions"><button class="small-button" type="button" data-station="${escapeHtml(name)}" aria-label="${escapeHtml(I18N.t("home.detailsFor", { station: getLocalizedStationName(station) }))}">${escapeHtml(I18N.t("home.details"))}</button><button class="small-button station-action-soft" type="button" data-action="set-from-station" data-route-station="${escapeHtml(name)}" aria-label="${escapeHtml(I18N.t("home.fromStation", { station: getLocalizedStationName(station) }))}">${escapeHtml(I18N.t("home.from"))}</button><button class="small-button station-action-soft" type="button" data-action="set-to-station" data-route-station="${escapeHtml(name)}" aria-label="${escapeHtml(I18N.t("home.toStation", { station: getLocalizedStationName(station) }))}">${escapeHtml(I18N.t("home.to"))}</button></div></article>`;
    }).join("")}</div>` : ""}
    ${["shiraz", "tabriz"].includes(state.cityId) && state.nearbyStatus === "ready" && state.nearbyStations.length ? `<p class="section-caption home-nearby-attribution">${escapeHtml(I18N.t("location.osmAttribution"))} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> (ODbL)</p>` : ""}
    ${["error", "denied", "unavailable", "timeout"].includes(state.nearbyStatus) ? `<button class="small-button" type="button" data-action="use-nearest">${escapeHtml(I18N.t("nearby.retry"))}</button>` : ""}
  </section>`;
}

function renderUnknownHashPage() {
  return renderHomeHero();
}

function renderRoutePage() {
  return APP_ROUTE_RENDERER.renderRoutePage(getRouteRendererContext());
}

function renderSavedStationsManager() {
  const savedFavorites = state.favoriteStations.filter((stationName) => state.data?.stationMap[stationName]);
  const more = (key, values = {}) => I18N.t(`more.${key}`, values);
  const renderShortcut = (shortcut, icon, label, stationName) => `
    <article class="saved-station-manager-row">
      <span class="saved-station-manager-icon"><i class="fa-solid ${icon}"></i></span>
      <div><strong>${escapeHtml(label)}</strong><small>${stationName ? escapeHtml(stationFa(stationName)) : escapeHtml(more("notSet"))}</small></div>
      <div class="saved-station-manager-actions">
        <button class="small-button" type="button" data-action="pick-saved-station" data-shortcut="${shortcut}">${escapeHtml(stationName ? I18N.t("common.change") : I18N.t("common.select"))}</button>
        ${stationName ? `<button class="icon-button" type="button" data-action="clear-station-shortcut" data-shortcut="${shortcut}" aria-label="${escapeHtml(more("remove", { name: label }))}"><i class="fa-solid fa-xmark"></i></button>` : ""}
      </div>
    </article>
  `;

  return `
    <section class="card more-card more-section saved-stations-manager-card">
      <div class="detail-section-head">
        <div class="more-section-title"><span class="more-section-icon"><i class="fa-solid fa-bookmark"></i></span><div>
          <h2 class="section-title">${escapeHtml(more("savedStations"))}</h2>
          <p class="section-caption">${escapeHtml(more("savedStationsHelp"))}</p>
        </div></div>
      </div>
      <div class="saved-station-manager-list">
        ${renderShortcut("home", "fa-house", more("home"), state.homeStation)}
        ${renderShortcut("work", "fa-briefcase", more("work"), state.workStation)}
        ${savedFavorites.length
          ? savedFavorites.map((stationName) => `
            <article class="saved-station-manager-row is-favorite">
              <span class="saved-station-manager-icon"><i class="fa-solid fa-star"></i></span>
              <div><strong>${escapeHtml(stationFa(stationName))}</strong><small>${escapeHtml(more("favorite"))}</small></div>
              <button class="icon-button" type="button" data-action="remove-favorite-station" data-station="${escapeHtml(stationName)}" aria-label="${escapeHtml(more("remove", { name: stationFa(stationName) }))}"><i class="fa-solid fa-xmark"></i></button>
            </article>
          `).join("")
          : `<p class="saved-station-manager-empty">${escapeHtml(more("noFavorites"))}</p>`}
      </div>
    </section>
  `;
}

function renderSmartRoutePage() {
  if (!SMART_ROUTING_ENABLED) {
    return `<section class="card smart-route-unavailable"><span class="hybrid-beta-badge"><i class="fa-solid fa-pause"></i> موقتاً غیرفعال</span><h1 class="section-title">مسیریابی هوشمند</h1><p class="section-caption">این بخش بزودی و مجدد در دسترس قرار میگیرد.</p></section>`;
  }
  if (!isSmartRoutingAvailable()) {
    return `<section class="card smart-route-unavailable"><span class="hybrid-beta-badge">بتا</span><h1 class="section-title">مسیریابی هوشمند تهران</h1><p class="section-caption">این قابلیت آزمایشی فعلاً برای شبکه «تهران و کرج» و «اتوبوس و BRT تهران» در دسترس است. از بخش «بیشتر» یکی از این دو حالت را انتخاب کنید.</p></section>`;
  }
  const result = state.smartRouteResult;
  const segments = result?.segments || [];
  const fromArea = getSmartArea(state.smartRouteFromArea);
  const toArea = getSmartArea(state.smartRouteToArea);
  const noticeMarkup = state.smartRouteNotice ? `<p class="smart-route-notice"><i class="fa-solid fa-circle-info"></i>${escapeHtml(state.smartRouteNotice)}</p>` : "";
  const resultMarkup = result
    ? segments.length
      ? `<div class="hybrid-route-result smart-route-result"><div class="smart-route-overview"><div><span class="smart-route-kicker"><i class="fa-solid fa-wand-magic-sparkles"></i> مسیر پیشنهادی</span><strong>${escapeHtml(result.from.label)} تا ${escapeHtml(result.to.label)}</strong></div><div class="smart-route-metrics"><span><i class="fa-solid fa-clock"></i><b>${escapeHtml(result.estimatedTime)}</b><small>زمان تقریبی</small></span><span><i class="fa-solid fa-train-subway"></i><b>${toFaDigits(result.totalStops)}</b><small>ایستگاه</small></span><span><i class="fa-solid fa-arrow-right-arrow-left"></i><b>${toFaDigits(result.transferCount)}</b><small>تعویض</small></span></div></div>${result.isMixedRecommendation ? `<p class="smart-route-mixed-note"><i class="fa-solid fa-wand-magic-sparkles"></i> مسیر ترکیبی BRT و مترو انتخاب شد؛ زمان آن با سریع‌ترین گزینه در داده فعلی اختلاف محدودی دارد.</p>` : ""}<ol class="smart-route-steps">${segments.map((segment, index) => {
          if (segment.type === "transfer") {
            const sameMode = segment.fromMode === segment.toMode;
            const fromLine = segment.fromLine ? `${segment.fromMode === "metro" ? "خط مترو" : "خط BRT"} ${toFaDigits(segment.fromLine)}` : (segment.fromMode === "metro" ? "مترو" : "BRT");
            const toLine = segment.toLine ? `${segment.toMode === "metro" ? "خط مترو" : "خط BRT"} ${toFaDigits(segment.toLine)}` : (segment.toMode === "metro" ? "مترو" : "BRT");
            const title = sameMode ? `تغییر خط در ${segment.from.fa}` : `تعویض BRT و مترو در ${segment.from.fa}`;
            const detail = sameMode ? `از ${fromLine} پیاده شوید و سوار ${toLine} شوید.` : `از ${fromLine} پیاده شوید و به ${toLine} «${segment.to.fa}» بروید.`;
            return `<li class="smart-route-step smart-route-transfer"><span class="smart-route-step-number"><i class="fa-solid fa-arrow-right-arrow-left"></i></span><div><strong>${escapeHtml(title)}</strong><small>${escapeHtml(detail)}</small></div><span class="smart-route-walk">حدود ${toFaDigits(segment.minutes)} دقیقه</span></li>`;
          }
          const isMetro = segment.mode === "metro";
          const lineLabel = `${isMetro ? "خط مترو" : "خط BRT"} ${toFaDigits(segment.line)}`;
          return `<li class="smart-route-step smart-route-step-${segment.mode}"><span class="smart-route-step-number">${toFaDigits(index + 1)}</span><div><strong>سوار ${lineLabel} شوید</strong><small>از «${escapeHtml(segment.from.fa)}» به سمت «${escapeHtml(segment.to.fa)}» حرکت کنید.</small></div><span class="smart-route-line-chip"><i class="fa-solid ${isMetro ? "fa-train-subway" : "fa-bus"}"></i>${lineLabel} · ${toFaDigits(segment.stops)} ایستگاه</span></li>`;
        }).join("")}</ol></div>`
      : `<p class="hybrid-route-empty">برای این دو محدوده، اتصال ترکیبی قابل اتکا در داده فعلی پیدا نشد.</p>`
    : "";
  return `
    <section class="card hybrid-route-card smart-route-card" aria-labelledby="smartRouteTitle">
      <div class="hybrid-route-head">
        <span class="hybrid-beta-badge">بتا</span>
        <div><h1 class="section-title" id="smartRouteTitle">${getSmartRoutingTitle()}</h1><p class="section-caption">بهترین ترکیب مترو و BRT را برای محدوده‌های تهران بررسی کنید.</p></div>
      </div>
      <div class="smart-beta-callout"><div><i class="fa-solid fa-flask"></i><strong>این قابلیت در مرحله آزمایشی است.</strong></div><p>پیشنهادها از داده‌های ثبت‌شدهٔ مترو و BRT تهران ساخته می‌شوند و ممکن است با شرایط واقعی مسیر تفاوت داشته باشند.</p><p>زمان حرکت، ازدحام، بسته بودن مسیر، تغییر سرویس و فاصله پیاده‌روی بین دو ایستگاه به‌صورت زنده دریافت نمی‌شود؛ پیش از حرکت، تابلوها و اطلاعیه‌های رسمی را بررسی کنید.</p></div>
      <div class="smart-route-notes"><span><i class="fa-solid fa-city"></i> فقط محدوده‌های تهران</span><span><i class="fa-solid fa-train-subway"></i> ترکیب مترو و BRT</span></div>
      <div class="smart-area-picker-grid">
        ${renderSmartAreaPicker("from", fromArea)}
        <i class="fa-solid fa-arrow-left-long smart-area-direction" aria-hidden="true"></i>
        ${renderSmartAreaPicker("to", toArea)}
      </div>
      <button class="secondary-button hybrid-route-submit" type="button" data-action="find-smart-route"><i class="fa-solid fa-wand-magic-sparkles"></i> پیشنهاد بهترین مسیر</button>
      ${noticeMarkup}
      ${resultMarkup}
    </section>`;
}

function getSmartArea(areaId) {
  return SMART_ROUTE_AREA_OPTIONS.find((area) => area.id === areaId) || SMART_ROUTE_AREA_OPTIONS[0];
}

function renderSmartAreaPicker(target, area) {
  const isFrom = target === "from";
  const label = isFrom ? "محدوده مبدا" : "محدوده مقصد";
  const pickAction = isFrom ? 'data-action="pick-smart-from"' : 'data-action="pick-smart-to"';
  const locating = isFrom ? state.locatingSmartFrom : state.locatingSmartTo;
  return `<div class="smart-area-picker"><div class="smart-area-picker-label">${label}</div><div class="smart-area-picker-actions"><button class="smart-area-picker-main" type="button" ${pickAction}><span class="smart-area-picker-icon"><i class="fa-solid ${isFrom ? "fa-location-dot" : "fa-flag-checkered"}"></i></span><span><strong>${escapeHtml(area.label)}</strong><small>${area.bus && area.metro ? "دسترسی مترو و BRT" : area.bus ? "دسترسی BRT" : "دسترسی مترو"}</small></span><i class="fa-solid fa-angle-left directional-arrow"></i></button><button class="route-geo-button ${locating ? "is-loading" : ""}" type="button" data-action="use-smart-location" data-smart-target="${target}" aria-label="انتخاب نزدیک‌ترین محدوده برای ${label}" ${locating ? "disabled aria-disabled=\"true\"" : ""}><i class="fa-solid fa-location-crosshairs"></i></button></div></div>`;
}

function isInstalledApp() {
  return window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function renderStationsPage() {
  return APP_DIRECTORY_RENDERER.renderStationsPage(getDirectoryRendererContext());
}

function bindStationsSearch() {
  const input = document.getElementById("stationsSearchInput");
  const list = document.getElementById("stationsList");
  if (!input || !list) {
    return;
  }

  input.addEventListener("input", () => {
    const query = I18N.sanitizeSearchInput(input.value);
    if (input.value !== query) input.value = query;
    const stations = rankStations(state.data.stationsList.filter(stationPassesFacilityFilters), query);
    if (state.cityId === "tehran_bus" && state.roadMode === "bus") {
      const visible = query ? stations.filter((station) => station.lines.some((line) => lineConfig[line]?.type === "bus")).slice(0, 80) : [];
      list.innerHTML = visible.length
        ? visible.map((station) => `<button class="station-directory-item" type="button" data-station="${escapeHtml(station.name)}"><span class="station-directory-copy"><strong>${escapeHtml(station.fa)}</strong><small>${escapeHtml(renderLineBadgesInline(station.lines.filter((line) => lineConfig[line]?.type === "bus")))}</small></span></button>`).join("")
        : query ? `<div class="empty-state">${escapeHtml(I18N.t("search.noStation"))}</div>` : "";
      return;
    }
    list.innerHTML = stations.length && (query || state.cityId !== "tehran_bus" || state.roadMode !== "bus")
      ? renderStationDirectory(stations, query)
      : query ? `<div class="empty-state">ایستگاهی پیدا نشد.</div>` : "";
    bindStationLineSearches();
  });

  bindStationLineSearches();
}

function bindStationLineSearches() {
  document.querySelectorAll("[data-line-search]").forEach((input) => {
    input.addEventListener("input", () => {
      const safeQuery = I18N.sanitizeSearchInput(input.value);
      if (input.value !== safeQuery) input.value = safeQuery;
      const group = input.closest(".station-line-group");
      const lineNumber = Number(input.dataset.lineSearch);
      if (!group || !state.data.lines[lineNumber]) {
        return;
      }
      const list = group.querySelector(".station-directory-list");
      const itemsByStation = new Map([...group.querySelectorAll(".station-directory-item")].map((item) => [item.dataset.station, item]));
      const rankedStations = rankStations(getUniqueLineStations(state.data.lines[lineNumber]), safeQuery);
      const matchedNames = new Set(rankedStations.map((station) => station.name));
      itemsByStation.forEach((item, stationName) => {
        item.hidden = !matchedNames.has(stationName);
      });
      rankedStations.forEach((station) => list?.append(itemsByStation.get(station.name)));
    });
  });
}

function bindLinesSearch() {
  const input = document.getElementById("lineSearchInput");
  if (!input) return;
  const options = [...document.querySelectorAll(".line-selector-grid .line-option")];
  const status = document.getElementById("lineSearchStatus");
  const update = () => {
    const query = normalizeFa(input.value);
    let matches = 0;
    for (const option of options) {
      option.hidden = Boolean(query) && !normalizeFa(option.dataset.lineSearch).includes(query);
      if (!option.hidden) matches += 1;
    }
    if (status) status.textContent = I18N.t("a11y.searchResults", { count: I18N.formatNumber(matches, state.locale) });
  };
  input.addEventListener("input", () => {
    state.lineSearchQuery = I18N.sanitizeSearchInput(input.value);
    if (input.value !== state.lineSearchQuery) input.value = state.lineSearchQuery;
    update();
  });
  update();
}

function isMobileViewport() {
  return window.matchMedia?.("(max-width: 700px)").matches ?? window.innerWidth <= 700;
}

function renderStationDirectory(stations, query = "") {
  return APP_DIRECTORY_RENDERER.renderStationDirectory(getDirectoryRendererContext(), stations, query);
}

function renderLinesPage() {
  return APP_DIRECTORY_RENDERER.renderLinesPage(getDirectoryRendererContext());
}

function getBusCatalogCopy() {
  return ({
    fa: { title: "خطوط اتوبوس", brt: "خطوط BRT", help: "ایستگاه‌های رفت و برگشت خطوط تهران را ببینید.", error: "دادهٔ اتوبوس عادی در دسترس نیست. پس از اتصال دوباره تلاش کنید." },
    ar: { title: "خطوط الحافلات", brt: "خطوط BRT", help: "اعرض محطات الذهاب والإياب في طهران.", error: "بيانات الحافلات غير متاحة. أعد المحاولة عند الاتصال." },
    en: { title: "Bus lines", brt: "BRT lines", help: "View stops in both directions for Tehran lines.", error: "Regular bus data is unavailable. Retry when connected." },
    tr: { title: "Otobüs hatları", brt: "BRT hatları", help: "Tahran hatlarının iki yöndeki duraklarını görün.", error: "Otobüs verisi kullanılamıyor. Bağlanınca yeniden deneyin." },
  })[state.locale || I18N.getLocale()] || { title: "خطوط اتوبوس", brt: "فهرست کامل خطوط BRT", help: "ایستگاه‌های رفت و برگشت خطوط BRT تهران را ببینید." };
}

function getBusLinesUrl() {
  return `./?city=tehran_bus&mode=bus&page=lines&lang=${encodeURIComponent(state.locale || I18N.getLocale())}`;
}

function renderMapUnavailable() {
  return `<section class="map-card static-map-card map-unavailable-card">
    <h1 class="section-title">${escapeHtml(I18N.t("nav.map"))}</h1>
    <p class="section-caption">${escapeHtml(I18N.t("home.mapUnavailable"))}</p>
  </section>`;
}

function renderMapPage() {
  const city = CITY_CONFIG[state.cityId];
  const mapTitle = city?.transport === "bus" ? I18N.translateSource("نقشه اتوبوس و BRT تهران") : `${I18N.translateSource("نقشه مترو")} · ${getCityLabel(state.cityId)}`;
  const stationsWithCoords = state.data.stationsList.filter((station) => getValidCoordinates(station.latitude, station.longitude));
  const requestedStation = state.data.stationMap[state.mapStation];
  const selected = getValidCoordinates(requestedStation?.latitude, requestedStation?.longitude) ? requestedStation : stationsWithCoords[0];
  const staticCityMap = city?.hasMap && city.mapSrc
    ? `
      <section class="map-card static-map-card">
        <div class="section-header">
          <div>
            <h1 class="section-title">${escapeHtml(mapTitle)}</h1>
            <div class="meta-text">${escapeHtml(I18N.translateSource("تصویر نقشه برای مشاهده آفلاین"))}</div>
            ${state.cityId === "shiraz" ? `<p class="section-caption">${escapeHtml(I18N.translateSource("این تصویر قدیمی است؛ فهرست خطوط و ایستگاه‌ها وضعیت به‌روزتری دارد."))}</p>` : ""}
          </div>
        </div>
        <div class="map-tools">
          <button class="small-button" type="button" data-zoom="in"><i class="fa-solid fa-plus" aria-hidden="true"></i> ${escapeHtml(I18N.translateSource("بزرگ‌نمایی"))}</button>
          <button class="small-button" type="button" data-zoom="out"><i class="fa-solid fa-minus" aria-hidden="true"></i> ${escapeHtml(I18N.translateSource("کوچک‌نمایی"))}</button>
          <button class="small-button" type="button" data-zoom="reset"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> ${escapeHtml(I18N.translateSource("اندازه اصلی"))}</button>
        </div>
        <div class="map-viewer">
          <div class="map-stage" id="mapStage">${state.cityId === "tehran"
            ? `<img src="./data/map.png" alt="${escapeHtml(mapTitle)}" />`
            : `<img src="${escapeHtml(city.mapSrc)}" alt="${escapeHtml(mapTitle)}" />`}</div>
        </div>
      </section>
    `
    : "";
  // Esfahan and Shiraz currently provide only an offline network map, not street-view data.
  if (["esfahan", "shiraz"].includes(state.cityId)) return staticCityMap || renderMapUnavailable();
  if (!selected) {
    return staticCityMap || renderMapUnavailable();
  }
  if (!state.online) {
    return `${staticCityMap || renderMapUnavailable()}<section class="map-card map-unavailable-card"><span class="map-unavailable-icon"><i class="fa-solid fa-wifi"></i></span><h2 class="section-title">نمای خیابانی ایستگاه‌ها</h2><p class="section-caption">${escapeHtml(I18N.t("home.streetMapOffline"))}</p></section>`;
  }
  const delta = 0.028;
  const bbox = `${selected.longitude - delta},${selected.latitude - delta},${selected.longitude + delta},${selected.latitude + delta}`;
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${selected.latitude}%2C${selected.longitude}`;
  return `
    ${staticCityMap || renderMapUnavailable()}
    <section class="map-card osm-map-card">
      <div class="section-header">
        <div>
          <h2 class="section-title">نمای خیابانی ایستگاه‌ها</h2>
          <div class="meta-text">برای دیدن موقعیت یک ایستگاه، آن را از فهرست انتخاب کنید.</div>
        </div>
      </div>
      <div class="map-tools"><button class="small-button" type="button" data-action="pick-map-station"><i class="fa-solid fa-location-dot"></i> انتخاب ایستگاه</button><span class="mini-badge">${escapeHtml(selected.fa)}</span></div>
      <div class="osm-map-viewer"><iframe title="${escapeHtml(I18N.translateSource("نمای خیابانی ایستگاه‌ها"))}: ${escapeHtml(getLocalizedStationName(selected))}" src="${escapeHtml(osmUrl)}" loading="eager" sandbox="allow-scripts allow-same-origin" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
      <p class="section-caption">${escapeHtml(I18N.translateSource("اگر نقشه بارگذاری نشد، موقعیت ایستگاه را در یکی از سرویس‌های زیر باز کنید."))}</p>
      <div class="map-tools">
        ${[
          [getNeshanUrl(selected.latitude, selected.longitude), "نمایش ایستگاه روی نشان"],
          [getBaladUrl(selected.latitude, selected.longitude), "نمایش ایستگاه روی بلد"],
          [getGoogleMapsUrl(selected.latitude, selected.longitude), "نمایش ایستگاه روی گوگل مپس"],
        ].filter(([url]) => url).map(([url, label]) => `<a class="small-button" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(I18N.translateSource(label))}</a>`).join("")}
      </div>
    </section>
  `;
}

function renderMorePage() {
  const city = CITY_CONFIG[state.cityId];
  const more = (key, values = {}) => I18N.t(`more.${key}`, values);
  const roadCopy = state.cityId === "tehran_bus" ? ({
    fa: "خطوط، ایستگاه‌ها و مسیرهای ثبت‌شدهٔ اتوبوس و BRT تهران را مرور کنید. اطلاعات زندهٔ سرویس و جدول حرکت در دسترس نیست.",
    ar: "تصفح خطوط ومواقف ومسارات الحافلات وBRT المسجلة في طهران. بيانات الخدمة المباشرة والجداول الزمنية غير متاحة.",
    en: "Browse recorded Tehran bus and BRT lines, stops and routes. Live service information and timetables are unavailable.",
    tr: "Tahran'daki kayıtlı otobüs ve BRT hatlarını, duraklarını ve rotalarını inceleyin. Canlı sefer ve tarife bilgisi yoktur.",
  })[state.locale] : null;
  return `
    <section class="settings-card more-section more-settings-card">
      <div class="section-header section-header-stack">
        <div class="more-section-title"><span class="more-section-icon"><i class="fa-solid fa-sliders"></i></span><div>
          <h1 class="section-title">${escapeHtml(more("title"))}</h1>
          <p class="section-caption">${escapeHtml(more("subtitle", { app: I18N.t("app.name") }))}</p>
        </div></div>
      </div>
      <div class="settings-row">
        <span class="settings-row-icon"><i class="fa-solid fa-city"></i></span><div class="settings-row-copy">
          <strong>${escapeHtml(more("activeCity"))}</strong>
          <div class="meta-text">${escapeHtml(getCityLabel(state.cityId))}</div>
        </div>
        <button class="small-button" type="button" data-action="change-city">${escapeHtml(more("changeCity"))}</button>
      </div>
      <div class="settings-row">
        <span class="settings-row-icon"><i class="fa-solid fa-bus"></i></span><div class="settings-row-copy"><strong>${escapeHtml(getBusCatalogCopy().title)}</strong><div class="meta-text">${escapeHtml(getBusCatalogCopy().help)}</div></div>
        <a class="small-button" href="${getBusLinesUrl()}">${escapeHtml(I18N.t("common.open"))}</a>
      </div>
      <div class="settings-row">
        <span class="settings-row-icon"><i class="fa-solid fa-house"></i></span><div class="settings-row-copy"><strong>${escapeHtml(more("home"))}</strong><div class="meta-text">${escapeHtml(I18N.t("home.shortcutsHelp"))}</div></div>
        <button class="small-button" type="button" data-nav="home">${escapeHtml(I18N.t("common.open"))}</button>
      </div>
      <div class="settings-row theme-settings-row">
        <span class="settings-row-icon"><i class="fa-solid fa-circle-half-stroke"></i></span><div class="settings-row-copy">
          <strong>${escapeHtml(more("appearance"))}</strong>
          <div class="meta-text">${escapeHtml(I18N.t("theme.help"))}</div>
        </div>
        <div class="theme-setting-options" role="group" aria-label="${escapeHtml(more("appearance"))}">
          ${[["light", more("light")], ["dark", more("dark")], ["system", I18N.t("theme.system")]].map(([choice, label]) => `<button class="small-button ${state.preferredTheme === choice ? "is-active" : ""}" type="button" data-action="set-theme" data-theme-choice="${choice}" aria-pressed="${state.preferredTheme === choice}">${escapeHtml(label)}</button>`).join("")}
        </div>
      </div>
      <div class="settings-row language-settings-row">
        <span class="settings-row-icon"><i class="fa-solid fa-language"></i></span><div class="settings-row-copy">
          <strong>${escapeHtml(I18N.t("settings.language"))}</strong>
          <div class="meta-text">${escapeHtml(I18N.t("settings.languageHelp"))}</div>
        </div>
        <div class="language-setting-options" role="group" aria-label="${escapeHtml(I18N.t("settings.language"))}">
          ${Object.entries(I18N.SUPPORTED_LOCALES).map(([locale, meta]) => `<button class="small-button ${state.locale === locale ? "is-active" : ""}" type="button" data-action="set-language" data-locale="${locale}" lang="${meta.tag}" dir="${meta.dir}" aria-pressed="${state.locale === locale}" data-preserve-language-name="true">${meta.nativeName}</button>`).join("")}
        </div>
      </div>
      <div class="settings-row">
        <span class="settings-row-icon"><i class="fa-solid fa-mobile-screen-button"></i></span><div class="settings-row-copy">
          <strong>${escapeHtml(I18N.t("settings.haptics"))}</strong>
          <div class="meta-text">${escapeHtml(I18N.t("settings.hapticsHelp"))}</div>
        </div>
        <button class="toggle-button small-button" type="button" data-action="toggle-haptics" aria-pressed="${state.hapticsEnabled}">${state.hapticsEnabled ? I18N.t("common.enabled") : I18N.t("common.disabled")}</button>
      </div>
      <div class="settings-row route-preference-row">
        <span class="settings-row-icon"><i class="fa-solid fa-route"></i></span><div class="settings-row-copy">
          <strong>${escapeHtml(I18N.t("settings.routePreference"))}</strong>
          <div class="meta-text">${escapeHtml(I18N.t("settings.routePreferenceHelp"))}</div>
        </div>
        <div class="route-preference-options" role="group" aria-label="${escapeHtml(I18N.t("settings.routePreference"))}">
          <button class="small-button ${state.routePreference === "fast" ? "is-active" : ""}" type="button" data-action="set-route-preference" data-route-preference="fast" aria-pressed="${state.routePreference === "fast"}">${escapeHtml(I18N.t("route.fastest"))}</button>
          <button class="small-button ${state.routePreference === "fewest" ? "is-active" : ""}" type="button" data-action="set-route-preference" data-route-preference="fewest" aria-pressed="${state.routePreference === "fewest"}">${escapeHtml(I18N.t("route.fewestTransfers"))}</button>
        </div>
      </div>
      ${isInstalledApp() ? "" : `<div class="settings-row">
        <span class="settings-row-icon"><i class="fa-solid fa-mobile-screen-button"></i></span><div class="settings-row-copy">
          <strong>${escapeHtml(more("installPhone"))}</strong>
          <div class="meta-text">${escapeHtml(more("installPhoneHelp"))}</div>
        </div>
        <button class="small-button" type="button" data-action="install-app">
          ${escapeHtml(I18N.t(state.installPrompt ? "install.openNativePrompt" : "install.openGuide"))}
        </button>
      </div>`}
      <div class="settings-row">
        <span class="settings-row-icon"><i class="fa-solid fa-map"></i></span><div class="settings-row-copy">
          <strong>${escapeHtml(roadCopy ? `${I18N.t("nav.map")} · ${getTransportLabel()}` : more("metroMap"))}</strong>
          <div class="meta-text">${escapeHtml(more("fullNetwork"))}</div>
        </div>
        <button class="small-button" type="button" data-nav="map">${escapeHtml(I18N.t("common.open"))}</button>
      </div>
      <div class="settings-row offline-storage-row">
        <span class="settings-row-icon"><i class="fa-solid fa-hard-drive"></i></span><div class="settings-row-copy">
          <strong>${escapeHtml(I18N.t("settings.offlineStorage"))}</strong>
          <div class="meta-text">${escapeHtml(state.offlineStorageMessage || more("offlineFiles"))}</div>
        </div>
        <button class="small-button" type="button" data-action="clear-offline-storage">پاکسازی</button>
      </div>
    </section>

    ${renderSavedStationsManager()}

    <section class="card more-card more-section about-card">
      <div class="detail-section-head">
        <div class="more-section-title"><span class="more-section-icon"><i class="fa-solid fa-circle-info"></i></span><div>
          <h2 class="section-title">${escapeHtml(more("about"))}</h2>
          <p class="section-caption">${escapeHtml(more("aboutSubtitle", { app: I18N.t("app.name") }))}</p>
        </div></div>
        <span class="detail-count-badge">${APP_NAME}</span>
      </div>
      <p class="hero-text more-copy">
        ${escapeHtml(roadCopy || more("aboutBody", { app: I18N.t("app.name") }))}
      </p>
      <p class="more-disclaimer"><i class="fa-solid fa-circle-info"></i> ${escapeHtml(more("disclaimer"))}</p>
    </section>

    <section class="card more-card more-section install-guide-card">
      <div class="detail-section-head">
        <div class="more-section-title"><span class="more-section-icon"><i class="fa-solid fa-mobile-screen-button"></i></span><div>
          <h2 class="section-title">${escapeHtml(more("installGuide"))}</h2>
          <p class="section-caption">${escapeHtml(more("installGuideSubtitle"))}</p>
        </div></div>
        <span class="detail-count-badge">${escapeHtml(more("androidIos"))}</span>
      </div>
      <div class="install-guide-steps">
        ${getInstallGuideCopy().steps.map((step, index) => `<div class="install-guide-step"><strong>${I18N.formatNumber(index + 1, state.locale)}</strong><span>${escapeHtml(step)}</span></div>`).join("")}
      </div>
      <button class="small-button install-guide-open-action" type="button" data-action="open-install-guide"><i class="fa-solid fa-circle-info"></i> ${escapeHtml(I18N.t("install.openGuide"))}</button>
    </section>

    ${state.cityId === "tehran" ? `<section class="card more-card more-section maps-links-card">
      <div class="detail-section-head">
        <div class="more-section-title"><span class="more-section-icon"><i class="fa-solid fa-map-location-dot"></i></span><div>
          <h2 class="section-title">${escapeHtml(more("moreMaps"))}</h2>
          <p class="section-caption">${escapeHtml(more("moreMapsSubtitle"))}</p>
        </div></div>
        <span class="detail-count-badge">${escapeHtml(more("threeLinks"))}</span>
      </div>
      <div class="extra-maps-list">
        <a class="extra-map-link" href="https://www.google.com/maps/d/u/0/viewer?mid=1Mzl8gQSK6Nz0G9IKwouXwF_u5Y26WMwj&ll=35.67338692354843%2C51.23993395&z=11" target="_blank" rel="noopener noreferrer">
          <span class="extra-map-link-copy"><strong>${escapeHtml(more("googleMaps"))}</strong><span class="meta-text">${escapeHtml(more("googleMapHelp"))}</span></span>
          <span class="extra-map-link-button">${escapeHtml(I18N.t("common.open"))}<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></span>
        </a>
        <a class="extra-map-link" href="https://neshan.org/maps/metro/tehran#c35.675-51.402-10z-0p" target="_blank" rel="noopener noreferrer">
          <span class="extra-map-link-copy"><strong>${escapeHtml(more("neshan"))}</strong><span class="meta-text">${escapeHtml(more("neshanMapHelp"))}</span></span>
          <span class="extra-map-link-button">${escapeHtml(I18N.t("common.open"))}<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></span>
        </a>
        <a class="extra-map-link" href="https://balad.ir/city-tehran/cat-subway-station#10.82/35.706/51.4874" target="_blank" rel="noopener noreferrer">
          <span class="extra-map-link-copy"><strong>${escapeHtml(more("balad"))}</strong><span class="meta-text">${escapeHtml(more("baladMapHelp"))}</span></span>
          <span class="extra-map-link-button">${escapeHtml(I18N.t("common.open"))}<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></span>
        </a>
      </div>
    </section>` : ""}

    <section class="card more-card more-section faq-card">
      <div class="detail-section-head">
        <div class="more-section-title"><span class="more-section-icon"><i class="fa-solid fa-circle-question"></i></span><div>
          <h2 class="section-title">${escapeHtml(more("faq"))}</h2>
          <p class="section-caption">${escapeHtml(more("faqSubtitle"))}</p>
        </div></div>
        <span class="detail-count-badge">FAQ</span>
      </div>
      <div class="faq-list">
        <article class="faq-item">
          <strong>${escapeHtml(more("faqOfflineQ"))}</strong>
          <div class="meta-text">${escapeHtml(more("faqOfflineA"))}</div>
        </article>
        <article class="faq-item">
          <strong>${escapeHtml(more("faqOriginQ"))}</strong>
          <div class="meta-text">${escapeHtml(more("faqOriginA"))}</div>
        </article>
        <article class="faq-item">
          <strong>${escapeHtml(more("faqShareQ"))}</strong>
          <div class="meta-text">${escapeHtml(more("faqShareA"))}</div>
        </article>
        <article class="faq-item">
          <strong>${escapeHtml(more("faqCityQ"))}</strong>
          <div class="meta-text">${escapeHtml(more("faqCityA"))}</div>
        </article>
        <article class="faq-item">
          <strong>${escapeHtml(more("faqLiveQ"))}</strong>
          <div class="meta-text">${escapeHtml(more("faqLiveA"))}</div>
        </article>
      </div>
    </section>

    <section class="card more-card more-section contact-card">
      <div class="detail-section-head">
        <div class="more-section-title"><span class="more-section-icon"><i class="fa-solid fa-envelope"></i></span><div>
          <h2 class="section-title">${escapeHtml(more("contact"))}</h2>
          <p class="section-caption">${escapeHtml(more("contactSubtitle"))}</p>
        </div></div>
        <span class="detail-count-badge">${escapeHtml(more("contactBadge"))}</span>
      </div>
      <div class="contact-placeholder">
        <span class="contact-placeholder-icon"><i class="fa-solid fa-envelope-open-text"></i></span>
        <div>
          <strong><a href="${SUPPORT_URL}" target="_blank" rel="noopener noreferrer">${escapeHtml(more("contact"))}</a></strong>
          <div class="meta-text">${escapeHtml(more("supportHelp", { app: I18N.t("app.name") }))}</div>
        </div>
      </div>
    </section>

    ${state.cityId === "tehran_bus" ? "" : `<section class="card more-card more-section official-contact-card">
      <div class="detail-section-head">
        <div class="more-section-title"><span class="more-section-icon"><i class="fa-solid fa-phone-volume"></i></span><div>
          <h2 class="section-title">${escapeHtml(more("officialContact"))}</h2>
          <p class="section-caption">${escapeHtml(more("officialContactSubtitle"))}</p>
        </div></div>
      </div>
      <div class="official-contact-list">
        <a href="tel:+982164536453"><i class="fa-solid fa-headset"></i><span><strong>${escapeHtml(more("publicRelations"))}</strong><small>02164536453</small></span></a>
        <a href="tel:+982188740163"><i class="fa-solid fa-phone"></i><span><strong>${escapeHtml(more("recordedPhone"))}</strong><small>02188740163</small></span></a>
        <a href="https://metro.tehran.ir/" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-globe"></i><span><strong>${escapeHtml(more("metroWebsite"))}</strong><small>metro.tehran.ir</small></span></a>
      </div>
    </section>`}

  `;
}

function renderStationDetailPage() {
  const station = state.data.stationMap[safeDecodeURIComponent(state.detailStation || "")];
  if (station) preloadSchedules(station.lines);
  return APP_STATION_RENDERER.renderStationDetailPage(getStationRendererContext(), {
    station,
    nearbyPlaces: station ? getNearbyPlaces(station).slice(0, 6) : [],
    facilities: (station?.facilities || []).filter((item) => item.available),
    schedules: station ? getSchedulesForStation(station) : [],
    maps: station ? {
      google: getGoogleMapsUrl(station.latitude, station.longitude),
      waze: getWazeUrl(station.latitude, station.longitude),
      neshan: getNeshanUrl(station.latitude, station.longitude),
      balad: getBaladUrl(station.latitude, station.longitude),
    } : {},
    intermodal: station && state.cityId !== "tehran_bus" ? getTehranIntermodalConnection(station) : null,
  });
}

function renderStationCard(station) {
  return APP_STATION_RENDERER.renderStationCard(getStationRendererContext(), station);
}

function renderLineStationItem(station, { index, lineNumber }) {
  return APP_DIRECTORY_RENDERER.renderLineStationItem(getDirectoryRendererContext(), station, { index, lineNumber });
}

function renderLineBadges(lines) {
  return APP_DIRECTORY_RENDERER.renderLineBadges(getDirectoryRendererContext(), lines);
}

function renderLineBadgesInline(lines) {
  return APP_DIRECTORY_RENDERER.renderLineBadgesInline(getDirectoryRendererContext(), lines);
}

function renderScheduleCard(group) {
  return APP_STATION_RENDERER.renderScheduleCard(getStationRendererContext(), group);
}

function getStationUseCases(station, nearbyPlaces) {
  const useCases = [];
  const addUseCase = (key, label, icon) => {
    if (!useCases.some((item) => item.key === key)) {
      useCases.push({ key, label, icon });
    }
  };
  const categories = nearbyPlaces.map((place) => normalizeFa(place.category));

  if (station.lines.length > 1) {
    addUseCase("transfer", "تعویض سریع بین خطوط", "fa-solid fa-shuffle");
  }
  if (categories.some((item) => item.includes("بازار") || item.includes("خرید") || item.includes("مرکز"))) {
    addUseCase("shopping", "خرید و مراکز تجاری", "fa-solid fa-store");
  }
  if (categories.some((item) => item.includes("بیمار") || item.includes("درمان"))) {
    addUseCase("health", "دسترسی به مراکز درمانی", "fa-solid fa-hospital");
  }
  if (categories.some((item) => item.includes("دانشگاه") || item.includes("مدرسه"))) {
    addUseCase("study", "دانشگاه و آموزش", "fa-solid fa-graduation-cap");
  }
  if (categories.some((item) => item.includes("فرودگاه") || item.includes("ترمینال"))) {
    addUseCase("travel", "سفر و ترمینال", "fa-solid fa-plane-departure");
  }
  if (categories.some((item) => item.includes("پارک") || item.includes("بوستان") || item.includes("موزه") || item.includes("فرهنگ"))) {
    addUseCase("leisure", "تفریح و گردش", "fa-solid fa-landmark");
  }
  if (station.facilities.some((item) => item.key === "elevator" || item.key === "atm")) {
    addUseCase("daily", "دسترسی روزمره راحت‌تر", "fa-solid fa-circle-check");
  }

  return useCases.slice(0, 4);
}

function buildDataModel(stationsData, placesData, mapCoords, schedules, cityData = {}) {
  return APP_DATA.createDataModel({
    stationsData,
    placesData,
    mapCoords,
    schedules,
    lineConfig,
    stationOverrides: stationDataOverrides,
    roadLines: cityData.roadLines || null,
    legacyStationIds: cityData.legacyStationIds || null,
    locale: state.locale || I18N.getLocale(),
    i18n: I18N,
    getCoordinates: (lat, lon) => getValidCoordinates(lat, lon, state.cityId),
    getLocalizedSourceText,
    getFacilityLabel,
    facilityLabels,
  });
}

function orderLineStations(lineNumber, config, stationMap) {
  return APP_DATA.orderLineStations(lineNumber, config, stationMap, { i18n: I18N, locale: state.locale || I18N.getLocale() });
}

function getUniqueLineStations(lineData) {
  return APP_DATA.getUniqueLineStations(lineData);
}

function countUniqueLineStations(lineData) {
  return APP_DATA.countUniqueLineStations(lineData);
}

function findPathOnLine(start, end, lineNumber, stationMap) {
  return APP_DATA.findPathOnLine(start, end, lineNumber, stationMap);
}

/** Computes the active route only after the commuter explicitly requests it. */
function calculateRoute() {
  if (state.destinationAlertActive && state.destinationAlertStation !== state.routeTo) {
    stopDestinationAlert();
  }
  if (!state.routeFrom || !state.routeTo) {
    state.routeResult = null;
    state.routeAlternative = null;
    return;
  }

  if (state.routeFrom === state.routeTo) {
    const station = state.data.stationMap[state.routeFrom];
    state.routeResult = {
      path: [station],
      segments: [],
      lineTrail: [],
      transferCount: 0,
      totalStops: 0,
      estimatedTime: "۰ دقیقه",
      estimatedMinutes: 0,
    };
    state.routeAlternative = null;
    return;
  }

  const result = findShortestRoute(state.routeFrom, state.routeTo);
  if (!result) {
    state.routeResult = {
      path: [],
      segments: [],
      lineTrail: [],
      transferCount: 0,
      totalStops: 0,
      estimatedTime: "نامشخص",
      estimatedMinutes: null,
    };
    return;
  }

  state.routeResult = buildRouteResult(result);
  // A higher transfer weight keeps the least-transfer alternative meaningful after
  // the per-stop reliability buffer is applied to longer journeys.
  const transferPriority = findShortestRoute(state.routeFrom, state.routeTo, 24);
  if (transferPriority && transferPriority.path.join("|") !== result.path.join("|")) {
    const alternative = buildRouteResult(transferPriority);
    const alternativeTransfers = alternative.transferCount;
    if (alternativeTransfers < state.routeResult.transferCount) {
      state.routeAlternative = alternative;
    } else {
      state.routeAlternative = null;
    }
  } else {
    state.routeAlternative = null;
  }
  if (!state.routeAlternative) {
    state.routeAlternative = { ...state.routeResult, isEquivalent: true };
  }
  // Timetables are independent of path finding and load after the route is usable.
  preloadSchedules(state.routeResult.lineTrail, state.routeResult);
}

function buildRouteResult(graphRoute) {
  const route = APP_ROUTING.buildRouteResult({
    graphRoute,
    stationMap: state.data.stationMap,
    lineConfig,
    lineData: state.data.lines,
    getLineColor,
    formatMinutes,
  });
  if (state.cityId === "tehran_bus") {
    const labels = {
      fa: { forward: "رفت", reverse: "برگشت" }, ar: { forward: "ذهاب", reverse: "إياب" },
      en: { forward: "Outbound", reverse: "Inbound" }, tr: { forward: "Gidiş", reverse: "Dönüş" },
    };
    const copy = labels[state.locale] || labels.fa;
    route.segments = route.segments.map((segment) => ({ ...segment, direction: copy[segment.direction] || segment.direction }));
    if (route.segments.some((segment) => segment.mode === "bus")) {
      route.estimatedMinutes = null;
      route.estimatedTime = "";
    }
  }
  return applyTimetableTiming(route);
}

function applyTimetableTiming(routeResult) {
  const timingEngine = window.ISTGAHYAB_ROUTE_TIMING;
  if (state.cityId !== "tehran" || !timingEngine || !routeResult?.segments?.length) return routeResult;
  const timetable = timingEngine.calculateTimetableTiming({
    segments: routeResult.segments,
    schedules: state.data?.schedules,
    now: getCurrentDayFraction(),
    scheduleType: getCurrentScheduleType(),
    transferBufferMinutes: 1,
    reliabilityBufferMinutes: routeResult.totalStops * ROUTE_STOP_BUFFER_MINUTES,
  });
  if (!timetable) return { ...routeResult, timetable: null };
  return {
    ...routeResult,
    timetable,
    estimatedMinutes: timetable.estimatedMinutes,
    estimatedTime: formatMinutes(timetable.estimatedMinutes),
  };
}

function getRouteTravelMinutes(line) {
  return APP_ROUTING.getRouteTravelMinutes({ cityId: state.cityId, line, stopBufferMinutes: ROUTE_STOP_BUFFER_MINUTES });
}

/** Converts graph cost to a conservative, whole-minute travel estimate. */
function getConservativeRouteMinutes(routeCost) {
  return APP_ROUTING.getConservativeRouteMinutes(routeCost);
}

/**
 * Finds a minimum-cost path while applying a configurable penalty for line changes.
 * @param {string} from Stable origin station ID.
 * @param {string} to Stable destination station ID.
 * @param {number} transferWeight Minutes added for each transfer.
 * @returns {{station:string,line:number|null,cost:number,path:string[],lines:number[]} | null}
 */
function findShortestRoute(from, to, transferWeight = 4.5) {
  if (state.cityId === "tehran_bus") return APP_ROUTING.findDirectedRoadRoute({
    from, to, stationMap: state.data?.stationMap, transferWeight,
    stopBufferMinutes: ROUTE_STOP_BUFFER_MINUTES, transferBufferMinutes: ROUTE_TRANSFER_BUFFER_MINUTES,
  });
  return APP_ROUTING.findShortestRoute({
    from,
    to,
    stationMap: state.data?.stationMap,
    cityId: state.cityId,
    transferWeight,
    stopBufferMinutes: ROUTE_STOP_BUFFER_MINUTES,
    transferBufferMinutes: ROUTE_TRANSFER_BUFFER_MINUTES,
  });
}

function findSmartRoute(fromAreaId, toAreaId) {
  return APP_ROUTING.findSmartRoute({
    fromAreaId,
    toAreaId,
    areaOptions: SMART_ROUTE_AREA_OPTIONS,
    metroStations: getCityData("tehran")?.stations || {},
    busStations: getCityData("tehran_bus")?.stations || {},
    getLocalizedStationName,
    formatMinutes,
    stopBufferMinutes: ROUTE_STOP_BUFFER_MINUTES,
  });
}

function findSmartPath(graph, startKeys, endKeys, requireMixed) {
  return APP_ROUTING.findSmartPath(graph, startKeys, endKeys, requireMixed);
}

function buildSmartTransitGraph() {
  return APP_ROUTING.buildSmartTransitGraph({
    metroStations: getCityData("tehran")?.stations || {},
    busStations: getCityData("tehran_bus")?.stations || {},
    getLocalizedStationName,
    stopBufferMinutes: ROUTE_STOP_BUFFER_MINUTES,
  });
}

function buildSmartSegments(nodes, edges) {
  return APP_ROUTING.buildSmartSegments(nodes, edges);
}

function buildRouteSegments(path, lines) {
  return APP_ROUTING.buildRouteSegments({
    path,
    lines,
    stationMap: state.data?.stationMap || {},
    lineConfig,
    lineData: state.data?.lines || {},
    getLineColor,
  });
}

function createSegment(line, stations) {
  return APP_ROUTING.createSegment({ line, stations, lineConfig, lines: state.data?.lines || {}, getLineColor });
}

function getDirectionForSegment(line, startName, endName) {
  return APP_ROUTING.getDirectionForSegment({ line, startName, endName, lineConfig, lines: state.data?.lines || {} });
}

function getSchedulesForStation(station) {
  const results = [];
  station.lines.forEach((lineNumber) => {
    const scheduleData = state.data.schedules[lineNumber];
    if (!scheduleData) {
      return;
    }

    const groups = [];
    ["1", "2"].forEach((branchKey) => {
      const branchSchedules = scheduleData[branchKey]?.[station.name];
      if (!branchSchedules) {
        return;
      }

      Object.entries(groupScheduleKeys(branchSchedules)).forEach(([destination, values]) => {
        groups.push({
          lineName: lineConfig[lineNumber].name,
          lineColor: getLineColor(lineNumber),
          destination: stationFa(destination) || destination,
          nextDeparture: getNextDeparture(values),
          items: values.map((entry) => ({
            label: scheduleTypeLabels[entry.type] || "برنامه حرکت",
            first: decimalToTime(entry.times[0]),
            last: decimalToTime(entry.times[entry.times.length - 1]),
            samples: entry.times.slice(0, 3).map(decimalToTime),
          })),
        });
      });
    });

    results.push(...groups);
  });

  return results.slice(0, 10);
}

function groupScheduleKeys(scheduleObject) {
  const grouped = {};
  Object.entries(scheduleObject).forEach(([key, times]) => {
    const type = Number(key.slice(-1));
    const destination = key.slice(0, -1);
    if (!grouped[destination]) {
      grouped[destination] = [];
    }
    grouped[destination].push({ type, times });
  });
  return grouped;
}

function getNextDeparture(entries) {
  const now = getCurrentDayFraction();
  const activeType = getCurrentScheduleType();
  const match = entries.find((entry) => entry.type === activeType);
  if (!match) {
    return null;
  }
  const next = match.times
    .filter((item) => Number.isFinite(item) && item >= now)
    .reduce((closest, item) => Math.min(closest, item), Number.POSITIVE_INFINITY);
  return Number.isFinite(next) ? `بعدی ${decimalToTime(next)}` : null;
}

function getRouteWaitEstimate() {
  const firstLine = state.routeResult?.lineTrail?.[0];
  const origin = state.routeFrom;
  if (!firstLine || !origin) return null;

  const timetableWait = state.routeResult?.timetable?.firstWaitMinutes;
  if (Number.isFinite(timetableWait)) {
    return {
      label: I18N.t("route.waiting", { time: formatMinutes(timetableWait) }),
      afterHours: timetableWait > 90,
    };
  }

  const now = getCurrentDayFraction();
  const activeType = getCurrentScheduleType();
  const times = getLineScheduleTimes(firstLine, origin, activeType);
  if (!times.length) return null;
  const future = times.filter((value) => value >= now);
  const next = future.length ? Math.min(...future) : Math.min(...times) + 1;
  const minutes = Math.max(1, Math.ceil((next - now) * 24 * 60));
  return {
    label: I18N.t("route.waiting", { time: formatMinutes(minutes) }),
    afterHours: minutes > 90,
  };
}

function getRouteLastTrainNotice() {
  if (CITY_CONFIG[state.cityId]?.transport === "bus") return null;
  const firstLine = state.routeResult?.lineTrail?.[0];
  const origin = state.routeFrom;
  if (!firstLine || !origin) return null;

  const times = getLineScheduleTimes(firstLine, origin, getCurrentScheduleType());
  if (!times.length) return null;

  const lastDeparture = Math.max(...times);
  if (getCurrentDayFraction() > lastDeparture) return null;
  return I18N.t("route.lastTrain", { time: decimalToTime(lastDeparture) });
}

function getLineScheduleTimes(lineNumber, stationName, scheduleType) {
  const stationSchedules = state.data?.schedules?.[lineNumber];
  if (!stationSchedules) return [];

  return Object.values(stationSchedules)
    .flatMap((branch) => Object.entries(branch?.[stationName] || {}))
    .filter(([key]) => Number(key.slice(-1)) === scheduleType)
    .flatMap(([, values]) => Array.isArray(values) ? values : [])
    .filter((value) => Number.isFinite(value));
}

function getCurrentScheduleType() {
  return window.ISTGAHYAB_ROUTE_TIMING.getTehranClock(new Date(), window.TEHRAN_HOLIDAYS || []).scheduleType;
}

function getCurrentDayFraction() {
  return window.ISTGAHYAB_ROUTE_TIMING.getTehranClock().fraction;
}

function decimalToTime(value) {
  if (!Number.isFinite(value)) return I18N.t("common.unknown");
  let totalMinutes = Math.round(value * 24 * 60);
  totalMinutes %= 24 * 60;
  const locale = state.locale || I18N.getLocale();
  const clockNumber = new Intl.NumberFormat(I18N.getLocaleMeta(locale).tag, { minimumIntegerDigits: 2, useGrouping: false });
  return `${clockNumber.format(Math.floor(totalMinutes / 60))}:${clockNumber.format(totalMinutes % 60)}`;
}

function getNearbyPlaces(station) {
  if (!getValidCoordinates(station.latitude, station.longitude)) return [];
  return state.data.places
    .filter((place) => getValidCoordinates(place.latitude, place.longitude))
    .map((place) => ({
      ...place,
      distanceKm: Number(haversine(station.latitude, station.longitude, place.latitude, place.longitude).toFixed(1)),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .filter((item) => item.distanceKm <= 3.5);
}

function haversine(lat1, lon1, lat2, lon2) {
  const toRad = (value) => (value * Math.PI) / 180;
  const earthRadius = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function clearRouteFeedback() {
  state.routeFeedback = null;
}

/** Clears a stale route whenever its origin or destination changes. */
function invalidateRouteResult() {
  if (state.destinationAlertActive) stopDestinationAlert();
  state.routeRequested = false;
  state.routeResult = null;
  state.routeAlternative = null;
}

function setRouteFeedback(tone, message) {
  state.routeFeedback = { tone, message };
}

function clearDetailNotice() {
  state.detailNotice = null;
}

function setDetailNotice(tone, message) {
  state.detailNotice = { tone, message };
}

function applyCurrentStationToRoute() {
  const stationKey = resolveStationKey(state.detailStation);
  if (!stationKey) {
    return;
  }

  clearDetailNotice();
  if (!state.routeFrom || state.routeFrom === stationKey) {
    setRouteStation("from", stationKey);
    setRouteFeedback("success", `${stationFa(stationKey)} به عنوان مبدا تنظیم شد.`);
  } else if (!state.routeTo || state.routeTo === stationKey) {
    setRouteStation("to", stationKey);
    setRouteFeedback("success", `${stationFa(stationKey)} به عنوان مقصد تنظیم شد.`);
  } else {
    setRouteStation("to", stationKey);
    setRouteFeedback("success", `${stationFa(stationKey)} جایگزین مقصد شد.`);
  }

  invalidateRouteResult();
  navigate("route");
}

async function copyCurrentStationName() {
  if (!state.detailStation) {
    return;
  }

  const name = stationFa(state.detailStation);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(name);
    } else {
      fallbackCopyText(name);
    }
    setDetailNotice("success", "نام ایستگاه کپی شد.");
  } catch (error) {
    try {
      fallbackCopyText(name);
      setDetailNotice("success", "نام ایستگاه کپی شد.");
    } catch (fallbackError) {
      console.error(error);
      console.error(fallbackError);
      setDetailNotice("error", "کپی نام ایستگاه انجام نشد.");
    }
  }

  if (state.currentPage === "station") {
    render();
  }
}

function fallbackCopyText(value) {
  const input = document.createElement("textarea");
  input.value = value;
  input.setAttribute("readonly", "true");
  input.style.position = "absolute";
  input.style.opacity = "0";
  input.style.pointerEvents = "none";
  document.body.appendChild(input);
  input.select();
  document.execCommand("copy");
  document.body.removeChild(input);
}

function getNearestStationsFromCoords(latitude, longitude, limit = 6) {
  return state.data.stationsList
    .filter((station) => getValidCoordinates(station.latitude, station.longitude))
    .map((station) => ({
      station,
      distance: haversine(latitude, longitude, station.latitude, station.longitude),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
}

function stationPassesFacilityFilters(station) {
  return !state.stationFacilityFilter || Boolean(station.raw?.[state.stationFacilityFilter]);
}

function startDestinationAlert() {
  const path = state.routeResult?.path || [];
  const destination = state.data?.stationMap[state.routeTo];
  const estimatedMinutes = Number(state.routeResult?.estimatedMinutes);
  if (!destination || path.length < 2 || !Number.isFinite(estimatedMinutes) || estimatedMinutes <= 0) {
    setRouteFeedback("error", I18N.t("route.alertInvalid"));
    return false;
  }

  stopDestinationAlert({ render: false });
  // Called synchronously from the button gesture so Android can honor it.
  HAPTICS.triggerHapticFeedback("success");
  state.destinationAlertStation = destination.name;
  state.destinationAlertActive = true;
  state.destinationAlertStartedAt = Date.now();
  state.destinationAlertLastIndex = 0;
  scheduleNextJourneyAlert();
  const message = I18N.t("route.alertStarted");
  setRouteFeedback("success", message);
  showJourneyNutbar(message);
  return true;
}

function scheduleNextJourneyAlert() {
  if (!state.destinationAlertActive) return;
  const path = state.routeResult?.path || [];
  const totalStops = Math.max(path.length - 1, 0);
  const estimatedMinutes = Number(state.routeResult?.estimatedMinutes);
  if (!totalStops || !Number.isFinite(estimatedMinutes) || estimatedMinutes <= 0 || !state.destinationAlertStartedAt) return;

  if (state.destinationAlertTimerId !== null) window.clearTimeout(state.destinationAlertTimerId);
  const nextIndex = Math.min(state.destinationAlertLastIndex + 1, totalStops);
  const nextAt = state.destinationAlertStartedAt + ((estimatedMinutes * nextIndex) / totalStops) * 60 * 1000;
  const delay = Math.max(800, nextAt - Date.now());
  state.destinationAlertTimerId = window.setTimeout(() => {
    syncJourneyAlerts();
  }, delay);
}

function syncJourneyAlerts() {
  if (!state.destinationAlertActive || !state.destinationAlertStartedAt) return;
  const path = state.routeResult?.path || [];
  const totalStops = Math.max(path.length - 1, 0);
  const estimatedMinutes = Number(state.routeResult?.estimatedMinutes);
  if (!totalStops || !Number.isFinite(estimatedMinutes) || estimatedMinutes <= 0) return;

  const elapsedMinutes = Math.max(0, (Date.now() - state.destinationAlertStartedAt) / 60000);
  const reachedIndex = Math.min(totalStops, Math.floor((elapsedMinutes / estimatedMinutes) * totalStops));
  if (reachedIndex > state.destinationAlertLastIndex) {
    state.destinationAlertLastIndex = reachedIndex;
    announceJourneyProgress(reachedIndex, path);
  }

  if (state.destinationAlertLastIndex >= totalStops) {
    stopDestinationAlert({ render: false });
    return;
  }
  scheduleNextJourneyAlert();
}

function announceJourneyProgress(index, path) {
  const destination = path[path.length - 1];
  const station = path[index];
  const remaining = Math.max(path.length - index - 1, 0);
  let message;
  if (remaining === 0) message = I18N.t("route.arrived", { destination: destination.fa });
  else if (remaining === 1) message = I18N.t("route.nextDestination", { destination: destination.fa });
  else if (remaining === 2) message = I18N.t("route.twoRemaining", { destination: destination.fa });
  else if (remaining === 3) message = I18N.t("route.threeRemaining", { destination: destination.fa });
  else message = I18N.t("route.remaining", { station: station.fa, count: I18N.formatNumber(remaining, state.locale) });

  emitDestinationAlert(message);
  setRouteFeedback("success", message);
  showJourneyNutbar(message);
}

function emitDestinationAlert() {
  if (document.visibilityState === "visible") HAPTICS.triggerHapticFeedback("routeStep");
}

function showJourneyNutbar(message) {
  if (!dom.journeyNutbar) return;
  if (state.journeyNutTimeoutId !== null) window.clearTimeout(state.journeyNutTimeoutId);
  dom.journeyNutbar.innerHTML = `<i class="fa-solid fa-bell"></i><span>${escapeHtml(message)}</span>`;
  dom.journeyNutbar.classList.remove("is-hidden");
  state.journeyNutTimeoutId = window.setTimeout(() => {
    dom.journeyNutbar?.classList.add("is-hidden");
    state.journeyNutTimeoutId = null;
  }, 6200);
}

function stopDestinationAlert({ render = false } = {}) {
  if (state.destinationAlertWatchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(state.destinationAlertWatchId);
  }
  if (state.destinationAlertTimerId !== null) {
    window.clearTimeout(state.destinationAlertTimerId);
  }
  state.destinationAlertWatchId = null;
  state.destinationAlertTimerId = null;
  state.destinationAlertActive = false;
  state.destinationAlertStation = null;
  state.destinationAlertStartedAt = null;
  state.destinationAlertLastIndex = 0;
  if (render) requestRender();
}

function setNearestStationAsRouteFrom() {
  setNearestStationForRoute("from");
}

function setNearestStationAsRouteTo() {
  setNearestStationForRoute("to");
}

function setNearestStationForRoute(target) {
  const loadingKey = target === "from" ? "locatingRouteFrom" : "locatingRouteTo";
  const label = target === "from" ? "مبدا" : "مقصد";
  if (!navigator.geolocation || state[loadingKey]) {
    if (!navigator.geolocation) {
      setRouteFeedback("error", "دسترسی به موقعیت در این دستگاه فعال نیست.");
      requestRender();
    }
    return;
  }

  state[loadingKey] = true;
  setRouteFeedback("loading", `در حال پیدا کردن نزدیک‌ترین ایستگاه برای ${label}...`);
  requestRender();

  navigator.geolocation.getCurrentPosition(
    (position) => {
      state[loadingKey] = false;
      const nearestCandidates = getNearestStationsFromCoords(
        position.coords.latitude,
        position.coords.longitude,
        target === "to" && state.routeFrom ? 2 : 1
      );
      const nearest = nearestCandidates.find((item) => item.station.name !== state.routeFrom);

      if (!nearest?.station) {
        setRouteFeedback("error", "در موقعیت فعلی، ایستگاهی برای انتخاب پیدا نشد.");
        requestRender();
        return;
      }

      if (!setRouteStation(target, nearest.station.name)) {
        setRouteFeedback("error", "در موقعیت فعلی، ایستگاهی برای انتخاب پیدا نشد.");
        requestRender();
        return;
      }
      invalidateRouteResult();
      setRouteFeedback("success", `${nearest.station.fa} به عنوان ${label} انتخاب شد.`);
      requestRender();
    },
    () => {
      state[loadingKey] = false;
      setRouteFeedback("error", "دسترسی به موقعیت دریافت نشد یا شما آن را فعالسازی نکرده اید.");
      requestRender();
    },
    {
      enableHighAccuracy: false,
      timeout: 12000,
      maximumAge: 180000,
    }
  );
}

function setNearestSmartArea(target) {
  const loadingKey = target === "from" ? "locatingSmartFrom" : "locatingSmartTo";
  const selectionKey = target === "from" ? "smartRouteFromArea" : "smartRouteToArea";
  const otherKey = target === "from" ? "smartRouteToArea" : "smartRouteFromArea";
  const label = target === "from" ? "مبدا" : "مقصد";
  if (!navigator.geolocation || state[loadingKey]) {
    if (!navigator.geolocation) {
      state.smartRouteNotice = "دسترسی به موقعیت در این دستگاه فعال نیست.";
      requestRender();
    }
    return;
  }
  state[loadingKey] = true;
  state.smartRouteNotice = `در حال پیدا کردن نزدیک‌ترین محدوده برای ${label}...`;
  requestRender();
  navigator.geolocation.getCurrentPosition(
    (position) => {
      state[loadingKey] = false;
      const nearest = SMART_ROUTE_AREA_OPTIONS
        .filter((area) => area.id !== state[otherKey])
        .map((area) => ({ area, coords: getSmartAreaCoords(area) }))
        .filter((item) => item.coords)
        .map((item) => ({ ...item, distance: haversine(position.coords.latitude, position.coords.longitude, item.coords.lat, item.coords.lon) }))
        .sort((a, b) => a.distance - b.distance)[0];
      if (!nearest) {
        state.smartRouteNotice = "در موقعیت فعلی، محدوده‌ای برای انتخاب پیدا نشد.";
      } else {
        state[selectionKey] = nearest.area.id;
        state.smartRouteResult = null;
        state.smartRouteNotice = `${nearest.area.label} به عنوان محدوده ${label} انتخاب شد.`;
      }
      requestRender();
    },
    () => {
      state[loadingKey] = false;
      state.smartRouteNotice = "دسترسی به موقعیت دریافت نشد یا شما آن را فعالسازی نکرده اید.";
      requestRender();
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 180000 }
  );
}

function getSmartAreaCoords(area) {
  const metroStations = getCityData("tehran")?.stations || {};
  const busStations = getCityData("tehran_bus")?.stations || {};
  const candidates = [area.metro, area.nearestMetro, area.bus].filter(Boolean);
  for (const name of candidates) {
    const station = metroStations[name] || busStations[name];
    const coords = getValidCoordinates(station?.latitude, station?.longitude);
    if (coords) return coords;
  }
  return null;
}

function findNearestStations() {
  if (state.nearbyStatus === "loading") return;
  const cityId = state.cityId;
  const requestId = ++state.nearbyRequestId;
  if (!state.data.stationsList.some((station) => getValidCoordinates(station.latitude, station.longitude))) {
    state.nearbyStations = [];
    state.nearbyStatus = "ready";
    requestRender();
    return;
  }
  if (!navigator.geolocation) {
    state.nearbyStatus = "unavailable";
    requestRender();
    return;
  }
  state.nearbyStatus = "loading";
  state.nearbyStations = [];
  requestRender();
  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (state.cityId !== cityId || state.nearbyRequestId !== requestId) return;
      if (!Number.isFinite(position.coords.latitude) || !Number.isFinite(position.coords.longitude)) {
        state.nearbyStatus = "error";
        requestRender();
        return;
      }
      state.nearbyStations = getNearestStationsFromCoords(position.coords.latitude, position.coords.longitude, 6)
        .map(({ station, distance }) => ({ name: station.name, distance }));
      state.nearbyStatus = "ready";
      requestRender();
    },
    (error) => {
      if (state.cityId !== cityId || state.nearbyRequestId !== requestId) return;
      state.nearbyStatus = error?.code === 1 ? "denied" : error?.code === 3 ? "timeout" : "error";
      requestRender();
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
  );
}

function handleWindowScroll() {
  const journey = document.querySelector(".journey-card");
  if (journey && dom.headerRouteSummary && state.currentPage === "route") {
    const headerHeight = document.querySelector(".topbar")?.getBoundingClientRect().height || 0;
    dom.headerRouteSummary.classList.toggle("is-visible", journey.getBoundingClientRect().top <= headerHeight + 18);
  }
}

function preventViewportZoom(event) {
  event.preventDefault();
}

function getRouteAccuracyStorageId() {
  if (!state.cityId || !state.routeFrom || !state.routeTo) return null;
  return `${state.cityId}:${state.routeFrom}:${state.routeTo}`;
}

function getRouteAccuracyRating() {
  const storageId = getRouteAccuracyStorageId();
  if (!storageId) return null;
  const ratings = readJson(safeStorageGet, ROUTE_ACCURACY_STORAGE_KEY, {});
  return ["up", "down"].includes(ratings?.[storageId]) ? ratings[storageId] : null;
}

function saveRouteAccuracyRating(rating) {
  const storageId = getRouteAccuracyStorageId();
  if (!storageId || !["up", "down"].includes(rating)) return false;
  const ratings = readJson(safeStorageGet, ROUTE_ACCURACY_STORAGE_KEY, {});
  return writeJson(safeStorageSet, ROUTE_ACCURACY_STORAGE_KEY, { ...ratings, [storageId]: rating });
}

function getLineColor(lineOrConfig) {
  const lineNumber = typeof lineOrConfig === "number" || typeof lineOrConfig === "string"
    ? Number(lineOrConfig)
    : null;
  const config = Number.isFinite(lineNumber) ? lineConfig[lineNumber] : lineOrConfig;
  if (state.cityId === "tehran_bus") {
    return state.resolvedTheme === "dark" ? (config?.darkColor || "#c4b5fd") : (config?.color || "#7c3aed");
  }
  if (!config?.color) {
    return "var(--accent)";
  }
  return sanitizeCssColor(state.resolvedTheme === "dark" ? config.darkColor || config.color : config.color);
}

// Line colors are inserted into CSS custom properties. Keep the sink limited
// to hexadecimal colors so malformed bundled data cannot become CSS injection.
function sanitizeCssColor(value, fallback = "var(--accent)") {
  const color = String(value || "").trim();
  return /^#[0-9a-f]{3,8}$/i.test(color) ? color : fallback;
}

function buildRouteSummaryText(totalStops, transferCount, estimatedTime) {
  const parts = [
    I18N.plural("plural.station", totalStops),
    `${fmt.format(transferCount)} ${I18N.t("route.transfers")}`,
  ];

  if (estimatedTime) {
    parts.push(estimatedTime);
  }

  return parts.join(state.locale === "fa" || state.locale === "ar" ? "، " : ", ");
}

function rememberRouteHistory() {
  if (!state.routeFrom || !state.routeTo || !state.routeResult?.path?.length) {
    return;
  }

  const entry = {
    from: state.routeFrom,
    to: state.routeTo,
    stops: state.routeResult.totalStops ?? Math.max(state.routeResult.path.length - 1, 0),
    transferCount: state.routeResult.transferCount || 0,
    estimatedTime: state.routeResult.estimatedTime || "",
    summary: buildRouteSummaryText(
      state.routeResult.totalStops ?? Math.max(state.routeResult.path.length - 1, 0),
      state.routeResult.transferCount || 0,
      state.routeResult.estimatedTime || ""
    ),
    savedAt: Date.now(),
  };

  state.routeHistory = [
    entry,
    ...state.routeHistory.filter((item) => !(item.from === entry.from && item.to === entry.to)),
  ].slice(0, 3);
  writeJson(safeStorageSet, cityScopedKey(ROUTE_HISTORY_STORAGE_KEY, state.cityId), state.routeHistory);
}

function applyRouteHistory(index) {
  const item = state.routeHistory[index];
  if (!item) {
    return;
  }

  if (!setRouteStation("from", item.from) || !setRouteStation("to", item.to)) return;
  clearRouteFeedback();
  // A recent route is already a deliberate route choice, so restore its result
  // immediately instead of asking the commuter to submit the same route again.
  state.routeRequested = true;
  calculateRoute();
  rememberRouteHistory();
  HAPTICS.triggerHapticFeedback("light");
  requestRender({ withLoader: true });
}

function removeRouteHistory(index) {
  if (!Number.isInteger(index) || !state.routeHistory[index]) return;
  state.routeHistory = state.routeHistory.filter((_, itemIndex) => itemIndex !== index);
  writeJson(safeStorageSet, cityScopedKey(ROUTE_HISTORY_STORAGE_KEY, state.cityId), state.routeHistory);
  requestRender();
}

function toggleFavoriteStation(stationName) {
  if (!stationName || !state.data?.stationMap[stationName]) return;
  const exists = state.favoriteStations.includes(stationName);
  if (!exists && state.favoriteStations.length >= 3) {
    setDetailNotice("error", "حداکثر ۳ ایستگاه را می‌توانید به علاقه‌مندی‌ها اضافه کنید.");
    requestRender();
    return;
  }
  state.favoriteStations = exists
    ? state.favoriteStations.filter((item) => item !== stationName)
    : [stationName, ...state.favoriteStations.filter((item) => item !== stationName)];
  writeJson(safeStorageSet, cityScopedKey(FAVORITE_STATIONS_STORAGE_KEY, state.cityId), state.favoriteStations);
  setDetailNotice("success", exists ? "ایستگاه از علاقه‌مندی‌ها حذف شد." : "ایستگاه به علاقه‌مندی‌ها اضافه شد.");
  requestRender();
}

function removeFavoriteStation(stationName) {
  if (!stationName || !state.favoriteStations.includes(stationName)) return;
  state.favoriteStations = state.favoriteStations.filter((item) => item !== stationName);
  writeJson(safeStorageSet, cityScopedKey(FAVORITE_STATIONS_STORAGE_KEY, state.cityId), state.favoriteStations);
  requestRender();
}

function saveStationShortcut(stationName, shortcut, { render = true } = {}) {
  if (!stationName || !state.data?.stationMap[stationName] || !["home", "work"].includes(shortcut)) return;
  const key = shortcut === "home" ? HOME_STATION_STORAGE_KEY : WORK_STATION_STORAGE_KEY;
  const label = shortcut === "home" ? "خانه" : "محل کار";
  state[shortcut === "home" ? "homeStation" : "workStation"] = stationName;
  safeStorageSet(cityScopedKey(key, state.cityId), stationName);
  setDetailNotice("success", `ایستگاه «${stationFa(stationName)}» برای ${label} ذخیره شد.`);
  if (render) requestRender();
}

function clearStationShortcut(shortcut) {
  if (!["home", "work"].includes(shortcut)) return;
  const key = shortcut === "home" ? HOME_STATION_STORAGE_KEY : WORK_STATION_STORAGE_KEY;
  state[shortcut === "home" ? "homeStation" : "workStation"] = null;
  removeCityScopedValue(key, state.cityId);
  requestRender();
}

function setSavedRouteStation(stationName, target = "from") {
  if (!setRouteStation(target, stationName)) return;
  clearRouteFeedback();
  invalidateRouteResult();
  closeSheet();
  requestRender();
}

function openSavedStationManager() {
  closeSheet();
  navigate("more");
}

function getRouteStopDetails(routeResult = state.routeResult) {
  if (!routeResult?.path?.length) {
    return [];
  }

  const lineTrail = routeResult.lineTrail || [];
  return routeResult.path.map((station, index) => {
    const previousLine = index > 0 ? lineTrail[index - 1] : lineTrail[0] || station.lines[0];
    const nextLine = index < lineTrail.length ? lineTrail[index] : lineTrail[lineTrail.length - 1] || previousLine;
    const isStart = index === 0;
    const isEnd = index === routeResult.path.length - 1;
    const isTransfer = !isStart && !isEnd && previousLine && nextLine && previousLine !== nextLine;
    const remainingStops = Math.max(routeResult.path.length - index - 1, 0);

    return {
      station,
      isStart,
      isEnd,
      isTransfer,
      remainingStops,
      line: previousLine || nextLine || station.lines[0],
      lineColor: getLineColor(previousLine || nextLine || station.lines[0]),
      lineName: lineConfig[previousLine || nextLine || station.lines[0]]?.name || "",
      nextLineName: lineConfig[nextLine]?.name || "",
      note: isStart
        ? "شروع مسیر"
        : isEnd
          ? "مقصد"
          : isTransfer
            ? `تعویض به ${lineConfig[nextLine]?.name || "خط بعدی"}`
            : `${toFaDigits(remainingStops)} ایستگاه تا مقصد`,
    };
  });
}

async function shareCurrentRoute() {
  if (!state.routeResult?.path?.length || state.routeMediaBusy) {
    return;
  }

  const shareUrl = getShareRouteUrl();
  try {
    await copyTextToClipboard(shareUrl);
    setRouteFeedback("success", "لینک مسیر در کلیپ‌بورد کپی شد.");
    showRouteShareNut("لینک مسیر در کلیپ‌بورد کپی شد.");
  } catch (error) {
    console.error(error);
    setRouteFeedback("error", "کپی لینک مسیر انجام نشد.");
    showRouteShareNut("کپی لینک مسیر انجام نشد.", "error");
  }
}

function getShareRouteUrl() {
  if (!state.routeFrom || !state.routeTo) return `https://${APP_DOMAIN}/`;
  const params = new URLSearchParams({ city: state.cityId, from: state.routeFrom, to: state.routeTo });
  return `https://${APP_DOMAIN}/#route?${params.toString()}`;
}

async function saveCurrentRouteImage() {
  await exportCurrentRouteImage("save");
}

async function copyCurrentRoute() {
  if (!state.routeResult?.path?.length) {
    return;
  }

  try {
    await copyTextToClipboard(buildRouteClipboardText());
    setRouteFeedback("success", "جزئیات مسیر کپی شد.");
    showRouteShareNut("جزئیات مسیر در کلیپ‌بورد کپی شد.");
  } catch (error) {
    console.error(error);
    setRouteFeedback("error", "کپی مسیر انجام نشد.");
    showRouteShareNut("کپی مسیر انجام نشد.", "error");
  }
}

function showRouteShareNut(message, tone = "success") {
  const nut = document.getElementById("routeShareNut");
  if (!nut) return;
  if (state.routeShareNutTimer) window.clearTimeout(state.routeShareNutTimer);
  nut.className = `route-share-nut route-share-nut-${tone}`;
  nut.innerHTML = `<i class="fa-solid ${tone === "error" ? "fa-triangle-exclamation" : "fa-circle-check"}"></i><span>${escapeHtml(message)}</span>`;
  state.routeShareNutTimer = window.setTimeout(() => {
    nut.classList.add("is-hidden");
    state.routeShareNutTimer = null;
  }, tone === "success" ? 10000 : 5000);
}

function buildRouteClipboardText() {
  if (!state.routeResult?.path?.length) {
    return "";
  }

  const totalStops = state.routeResult.totalStops ?? Math.max(state.routeResult.path.length - 1, 0);
  const routeStops = [];
  const segments = state.routeResult.segments || [];

  segments.forEach((segment, segmentIndex) => {
    const visibleStations = segmentIndex === 0 ? segment.stations : segment.stations.slice(1);
    visibleStations.forEach((station, stationIndex) => {
      const isTransfer = segmentIndex < segments.length - 1 && stationIndex === visibleStations.length - 1;
      const nextSegment = segments[segmentIndex + 1];
      routeStops.push(
        isTransfer
          ? `${station.fa} (تغییر به ${nextSegment.lineName} به سمت ${nextSegment.direction})`
          : station.fa
      );
    });
  });

  return [
    `${stationFa(state.routeFrom)} -> ${stationFa(state.routeTo)}`,
    `توقف: ${toFaDigits(totalStops)}`,
    `تغییر خط: ${toFaDigits(state.routeResult.transferCount || 0)}`,
    `زمان تقریبی: ${state.routeResult.estimatedTime}`,
    routeStops.join(" -> "),
  ].join("\n");
}

async function copyTextToClipboard(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  fallbackCopyText(value);
}

async function exportCurrentRouteImage(mode) {
  if (!state.routeResult?.path?.length || state.routeMediaBusy) {
    return;
  }

  state.routeMediaBusy = true;
  setRouteFeedback("loading", mode === "share" ? "در حال آماده‌سازی تصویر مسیر..." : "در حال ساخت تصویر مسیر...");
  render();

  try {
    const asset = await createRouteImageAsset();
    if (mode === "share") {
      const file = new File([asset.blob], asset.fileName, { type: "image/png" });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({
          title: `${APP_NAME} • مسیر مترو`,
          text: `${stationFa(state.routeFrom)} تا ${stationFa(state.routeTo)}`,
          files: [file],
        });
        setRouteFeedback("success", "تصویر مسیر برای اشتراک‌گذاری آماده شد.");
      } else {
        downloadBlob(asset.blob, asset.fileName);
        setRouteFeedback("success", "اشتراک‌گذاری مستقیم پشتیبانی نشد؛ تصویر مسیر ذخیره شد.");
      }
    } else {
      downloadBlob(asset.blob, asset.fileName);
      setRouteFeedback("success", "تصویر مسیر ذخیره شد.");
    }
  } catch (error) {
    if (error?.name === "AbortError") {
      setRouteFeedback("success", "اشتراک‌گذاری لغو شد.");
    } else {
      console.error(error);
      setRouteFeedback("error", "ساخت تصویر مسیر انجام نشد.");
    }
  } finally {
    state.routeMediaBusy = false;
    render();
  }
}

async function createRouteImageAsset() {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  const blob = await buildRouteShareCanvasBlob();
  return {
    blob,
    fileName: `istgahyab-route-${Date.now()}.png`,
  };
}

async function buildRouteShareCanvasBlob() {
  await document.fonts?.load?.("700 24px Dana");
  const width = 1200;
  const height = 680;
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  context.scale(scale, scale);
  context.direction = "rtl";
  context.textAlign = "right";
  context.textBaseline = "middle";

  const dark = state.resolvedTheme === "dark";
  const theme = dark
    ? { bg: "#16110c", card: "#221912", surface: "#2a1f17", line: "#4e3928", text: "#fff8ef", muted: "#ddcbb7", accent: "#ffad3d", success: "#57ce81" }
    : { bg: "#fff4e4", card: "#fffdf9", surface: "#fff8ef", line: "#edd6b6", text: "#2b1c10", muted: "#846449", accent: "#ef8c28", success: "#168f4a" };
  const totalStops = state.routeResult.totalStops ?? Math.max(state.routeResult.path.length - 1, 0);
  const transferStops = getRouteStopDetails().filter((item) => item.isTransfer);
  const timelineItems = [
    { label: stationFa(state.routeFrom), note: "شروع مسیر", color: theme.success },
    ...transferStops.map((item) => ({ label: item.station.fa, note: item.note, color: item.lineColor || theme.accent })),
    { label: stationFa(state.routeTo), note: "مقصد", color: theme.accent },
  ].slice(0, 4);

  const roundRect = (x, y, w, h, radius) => {
    const r = Math.min(radius, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  };
  const text = (value, x, y, size, color, weight = 500) => {
    context.fillStyle = color;
    context.font = `${weight} ${size}px "Dana", sans-serif`;
    context.fillText(value, x, y);
  };
  const truncate = (value, max = 30) => value.length > max ? `${value.slice(0, max - 1)}…` : value;

  context.fillStyle = theme.bg;
  context.fillRect(0, 0, width, height);
  roundRect(48, 48, width - 96, height - 96, 24);
  context.fillStyle = theme.card;
  context.fill();
  context.strokeStyle = theme.line;
  context.lineWidth = 2;
  context.stroke();

  roundRect(1032, 82, 72, 72, 20);
  context.fillStyle = theme.accent;
  context.fill();
  text("ای", 1068, 120, 31, "#fff", 700);
  text(APP_NAME, 1002, 103, 27, theme.text, 700);
  text(APP_DOMAIN, 1002, 133, 16, theme.muted, 500);

  text("مسیر مترو", 104, 102, 17, theme.muted, 500);
  text(truncate(stationFa(state.routeFrom), 25), 104, 144, 27, theme.text, 700);
  text("←", 560, 144, 21, theme.accent, 700);
  context.textAlign = "left";
  text(truncate(stationFa(state.routeTo), 25), 1100, 144, 27, theme.text, 700);
  context.textAlign = "right";
  context.strokeStyle = theme.line;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(96, 184);
  context.lineTo(1104, 184);
  context.stroke();

  const metrics = [["توقف", toFaDigits(totalStops)], ["تغییر خط", toFaDigits(state.routeResult.transferCount || 0)], ["زمان تقریبی", state.routeResult.estimatedTime]];
  metrics.forEach(([label, value], index) => {
    const x = 96 + index * 340;
    roundRect(x, 212, 316, 76, 14);
    context.fillStyle = theme.surface;
    context.fill();
    context.strokeStyle = theme.line;
    context.stroke();
    context.textAlign = "right";
    text(label, x + 290, 237, 16, theme.muted, 500);
    text(value, x + 290, 267, 23, theme.text, 700);
  });

  text("مسیر حرکت", 1104, 336, 18, theme.text, 700);
  const railX = 1060;
  const startY = 382;
  const rowHeight = 62;
  if (timelineItems.length > 1) {
    context.strokeStyle = theme.line;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(railX, startY);
    context.lineTo(railX, startY + (timelineItems.length - 1) * rowHeight);
    context.stroke();
  }
  timelineItems.forEach((item, index) => {
    const y = startY + index * rowHeight;
    context.fillStyle = item.color;
    context.beginPath();
    context.arc(railX, y, 8, 0, Math.PI * 2);
    context.fill();
    roundRect(96, y - 21, 920, 42, 11);
    context.fillStyle = theme.surface;
    context.fill();
    context.strokeStyle = theme.line;
    context.stroke();
    text(truncate(item.label, 42), 984, y - 5, 18, theme.text, 700);
    text(item.note, 984, y + 13, 13, theme.muted, 500);
  });

  context.textAlign = "center";
  text(`${APP_NAME}  •  ${APP_DOMAIN}`, width / 2, 628, 14, theme.muted, 500);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("png export failed")), "image/png");
  });
}

function buildRouteShareSvg() {
  const theme = state.resolvedTheme === "dark"
    ? {
        bgTop: "#1c120b",
        bgBottom: "#110b07",
        card: "#24180f",
        surface: "#2d1e14",
        surfaceSoft: "#392618",
        line: "#5a3d24",
        text: "#fff3e4",
        muted: "#e6c9a5",
        accent: "#ffbf52",
        accentStrong: "#ff9632",
        accentSoft: "#4a311c",
      }
    : {
        bgTop: "#fff7eb",
        bgBottom: "#ffe9c9",
        card: "#fffdf9",
        surface: "#fff7ec",
        surfaceSoft: "#fff1de",
        line: "#edcfaa",
        text: "#2e1a09",
        muted: "#875c36",
        accent: "#f8b133",
        accentStrong: "#f08a24",
        accentSoft: "#ffe2b4",
      };

  const stops = getRouteStopDetails();
  const totalStops = state.routeResult.totalStops ?? Math.max(state.routeResult.path.length - 1, 0);
  const summaryText = buildRouteSummaryText(totalStops, state.routeResult.transferCount, state.routeResult.estimatedTime);
  const width = 1080;
  const padding = 72;
  const rowHeight = 88;
  const cardWidth = width - padding * 2;
  const timelineStartY = 352;
  const cardHeight = Math.max(760, timelineStartY + stops.length * rowHeight + 92);
  const height = padding * 2 + cardHeight;
  const railX = 168;
  let currentY = timelineStartY;

  const summaryBoxes = [
    ["ایستگاه", toFaDigits(totalStops)],
    ["تعویض خط", toFaDigits(state.routeResult.transferCount)],
    ["زمان", state.routeResult.estimatedTime],
  ];

  const summaryMarkup = summaryBoxes
    .map((item, index) => {
      const boxWidth = 256;
      const gap = 20;
      const x = padding + 52 + index * (boxWidth + gap);
      return `
        <g>
          <rect x="${x}" y="232" width="${boxWidth}" height="96" rx="24" fill="${theme.surface}" stroke="${theme.line}" />
          <text x="${x + 28}" y="268" fill="${theme.muted}" font-size="28" font-family="Dana, sans-serif">${escapeXml(item[0])}</text>
          <text x="${x + 28}" y="304" fill="${theme.text}" font-size="38" font-weight="700" font-family="Dana, sans-serif">${escapeXml(item[1])}</text>
        </g>
      `;
    })
    .join("");

  const stopMarkup = stops
    .map((item) => {
      const dotColor = item.isStart
        ? "#16a34a"
        : item.isEnd
          ? theme.accentStrong
          : item.isTransfer
            ? theme.accent
            : item.lineColor;
      const remainingLabel = item.isEnd ? "به مقصد رسیده‌اید" : item.note;
      const bubbleWidth = Math.max(170, 96 + remainingLabel.length * 12);
      const bubbleX = padding + cardWidth - bubbleWidth - 52;
      const row = `
        <g>
          <circle cx="${railX}" cy="${currentY}" r="12" fill="${dotColor}" stroke="${theme.card}" stroke-width="8" />
          <rect x="${railX + 34}" y="${currentY - 34}" width="500" height="68" rx="24" fill="${theme.surface}" stroke="${theme.line}" />
          <text x="${railX + 64}" y="${currentY - 2}" fill="${theme.text}" font-size="30" font-weight="700" font-family="Dana, sans-serif">${escapeXml(item.station.fa)}</text>
          <text x="${railX + 64}" y="${currentY + 26}" fill="${theme.muted}" font-size="24" font-family="Dana, sans-serif">${escapeXml(item.lineName)}</text>
          <rect x="${bubbleX}" y="${currentY - 26}" width="${bubbleWidth}" height="52" rx="20" fill="${theme.accentSoft}" stroke="${theme.line}" />
          <text x="${bubbleX + 26}" y="${currentY + 8}" fill="${item.isEnd ? theme.accentStrong : theme.text}" font-size="22" font-weight="700" font-family="Dana, sans-serif">${escapeXml(remainingLabel)}</text>
        </g>
      `;
      currentY += rowHeight;
      return row;
    })
    .join("");

  const lineMarkup = stops.length > 1
    ? `<line x1="${railX}" y1="${timelineStartY}" x2="${railX}" y2="${timelineStartY + (stops.length - 1) * rowHeight}" stroke="${theme.line}" stroke-width="6" stroke-linecap="round" />`
    : "";

  return {
    width,
    height,
    svg: `
      <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${theme.bgTop}" />
            <stop offset="100%" stop-color="${theme.bgBottom}" />
          </linearGradient>
          <linearGradient id="hero" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${theme.accent}" />
            <stop offset="100%" stop-color="${theme.accentStrong}" />
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)" />
        <rect x="${padding}" y="${padding}" width="${cardWidth}" height="${cardHeight}" rx="46" fill="${theme.card}" stroke="${theme.line}" />
        <rect x="${padding + 42}" y="${padding + 40}" width="92" height="92" rx="32" fill="url(#hero)" />
        <text x="${padding + 74}" y="${padding + 97}" text-anchor="middle" fill="#ffffff" font-size="46" font-weight="700" font-family="Dana, sans-serif">ای</text>
        <text x="${padding + 164}" y="${padding + 86}" fill="${theme.text}" font-size="42" font-weight="700" font-family="Dana, sans-serif">${escapeXml(APP_NAME)}</text>
        <text x="${padding + 164}" y="${padding + 126}" fill="${theme.muted}" font-size="26" font-family="Dana, sans-serif">${escapeXml(APP_DOMAIN)}</text>
        <text x="${padding + 52}" y="${padding + 182}" fill="${theme.text}" font-size="34" font-weight="700" font-family="Dana, sans-serif">${escapeXml(stationFa(state.routeFrom))}</text>
        <text x="${padding + 446}" y="${padding + 182}" fill="${theme.accentStrong}" font-size="34" font-weight="700" font-family="Dana, sans-serif">←</text>
        <text x="${padding + 510}" y="${padding + 182}" fill="${theme.text}" font-size="34" font-weight="700" font-family="Dana, sans-serif">${escapeXml(stationFa(state.routeTo))}</text>
        <text x="${padding + 52}" y="${padding + 220}" fill="${theme.muted}" font-size="28" font-family="Dana, sans-serif">${escapeXml(summaryText)}</text>
        ${summaryMarkup}
        ${lineMarkup}
        ${stopMarkup}
      </svg>
    `.trim(),
  };
}

async function svgToPngBlob(svgMarkup, width, height) {
  const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  const objectUrl = URL.createObjectURL(svgBlob);

  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    const scale = window.devicePixelRatio > 1 ? 1.5 : 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    context.scale(scale, scale);
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error("png export failed"));
        }
      }, "image/png");
    });

    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 200);
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function applyTheme(theme, { persist = true } = {}) {
  state.preferredTheme = ["light", "dark", "system"].includes(theme) ? theme : "light";
  state.resolvedTheme = state.preferredTheme === "system" && typeof window.matchMedia === "function"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : state.preferredTheme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = state.resolvedTheme;
  if (persist) safeStorageSet(THEME_STORAGE_KEY, state.preferredTheme);
  dom.themeButton.innerHTML = state.preferredTheme === "system" ? '<i class="fa-solid fa-circle-half-stroke" aria-hidden="true"></i>'
    : state.resolvedTheme === "dark" ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>' : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
  dom.themeButton.setAttribute("aria-label", `${I18N.t("theme.change")}: ${state.preferredTheme === "system" ? I18N.t("theme.system") : I18N.t(`more.${state.preferredTheme}`)}`);
  dom.themeButton.removeAttribute("aria-pressed");
  renderThemeMenu();
}

function renderThemeMenu() {
  const choices = [["light", I18N.t("more.light")], ["dark", I18N.t("more.dark")], ["system", I18N.t("theme.system")]];
  dom.themeMenu.setAttribute("role", "dialog");
  dom.themeMenu.setAttribute("aria-label", I18N.t("more.appearance"));
  dom.themeMenu.innerHTML = choices.map(([choice, label]) => `<button class="small-button ${state.preferredTheme === choice ? "is-active" : ""}" type="button" data-action="set-theme" data-theme-choice="${choice}" aria-pressed="${state.preferredTheme === choice}">${escapeHtml(label)}</button>`).join("");
}

function toggleThemeMenu() {
  if (!dom.themeMenu.hidden) {
    closeThemeMenu();
    return;
  }
  dom.themeMenu.hidden = false;
  dom.themeButton.setAttribute("aria-expanded", "true");
  dom.themeMenu.querySelector('[aria-pressed="true"]')?.focus();
}

function closeThemeMenu({ restoreFocus = false } = {}) {
  if (dom.themeMenu.hidden) return;
  dom.themeMenu.hidden = true;
  dom.themeButton.setAttribute("aria-expanded", "false");
  if (restoreFocus) dom.themeButton.focus();
}

function applyAppLocale(locale, { persist = true, rerender = true } = {}) {
  state.locale = I18N.setLocale(locale, { persist });
  fmt = new Intl.NumberFormat(I18N.getLocaleMeta(state.locale).tag);
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = I18N.t(element.dataset.i18n);
  });
  localizeAppTree(document.body);
  syncHeaderAccessibleLabels();
  applyTheme(state.preferredTheme, { persist: false });
  const metaTitle = I18N.t("meta.title");
  const metaDescription = I18N.t("meta.description");
  document.title = metaTitle;
  setMetaContent('meta[name="description"]', metaDescription);
  setMetaContent('meta[property="og:locale"]', I18N.getLocaleMeta(state.locale).ogLocale);
  setMetaContent('meta[property="og:title"]', metaTitle);
  setMetaContent('meta[property="og:description"]', metaDescription);
  setMetaContent('meta[name="twitter:title"]', metaTitle);
  setMetaContent('meta[name="twitter:description"]', metaDescription);
  if (!dom.installGuideModal?.classList.contains("is-hidden")) renderInstallGuideContent();
  if (rerender && state.data) requestRender({ force: true });
}

async function promptInstall() {
  if (!state.installPrompt) {
    openInstallGuide();
    return;
  }
  const installPrompt = state.installPrompt;
  state.installPrompt = null;
  syncInstallButton();
  try {
    await installPrompt.prompt();
    await installPrompt.userChoice;
  } catch {
    openInstallGuide();
  }
}

async function requestPwaUpdate() {
  if (!state.online) {
    state.installUpdateMessage = I18N.t("install.updateOffline");
    renderInstallGuideContent();
    return;
  }
  if (!("serviceWorker" in navigator) || location.protocol === "file:") {
    state.installUpdateMessage = I18N.t("install.updateUnavailable");
    renderInstallGuideContent();
    return;
  }
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) {
      state.installUpdateMessage = I18N.t("install.updateUnavailable");
    } else {
      await registration.update();
      state.installUpdateMessage = I18N.t(registration.waiting ? "install.updateReady" : "install.updateChecked");
    }
  } catch {
    state.installUpdateMessage = I18N.t("install.updateUnavailable");
  }
  renderInstallGuideContent();
}

async function clearOfflineStorage() {
  try {
    const indexedDbCleared = await OFFLINE_DATA.clear();
    if ("caches" in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.filter((name) => name.startsWith("istgahyab-")).map((name) => caches.delete(name)));
    }
    state.offlineStorageMessage = indexedDbCleared || OFFLINE_DATA.isSupported() === false
      ? "حافظه آفلاین پاک شد. برای دریافت دوباره فایل‌ها، یک‌بار آنلاین برنامه را باز کنید."
      : "پاکسازی حافظه آفلاین انجام نشد. دوباره تلاش کنید.";
  } catch (error) {
    console.error(error);
    state.offlineStorageMessage = "پاکسازی حافظه آفلاین انجام نشد. دوباره تلاش کنید.";
  }
  requestRender();
}

function updateNetworkState(online) {
  state.online = online;
  announceAppStatus(I18N.t(online ? "a11y.online" : "a11y.offline"));
  requestRender();
}

function adjustMapZoom(delta) {
  state.mapZoom = Math.max(0.7, Math.min(2.6, Number((state.mapZoom + delta).toFixed(2))));
  applyMapZoom();
}

function applyMapZoom() {
  const stage = document.getElementById("mapStage");
  const viewer = stage?.closest(".map-viewer");
  const image = stage?.querySelector("img");
  if (stage && viewer) {
    const baseWidth = Math.max(1, viewer.clientWidth);
    stage.dataset.baseWidth = String(baseWidth);
    stage.style.transform = "none";
    stage.style.width = `${Math.round(baseWidth * state.mapZoom)}px`;
    stage.style.minWidth = "0";
    stage.style.height = "auto";

    if (image && !image.complete) {
      image.addEventListener("load", () => applyMapZoom(), { once: true });
    }
  }
}

function rememberStation(stationName) {
  state.recentStations = [stationName, ...state.recentStations.filter((item) => item !== stationName)].slice(0, 8);
  writeJson(safeStorageSet, cityScopedKey(RECENTS_STORAGE_KEY, state.cityId), state.recentStations);
}

function matchesStation(station, query) {
  return APP_SEARCH.matchesStation(station, query, { i18n: I18N });
}

function rankStations(stations, query) {
  return APP_SEARCH.rankStations(stations, query, { i18n: I18N });
}

function stationFa(name) {
  const stationKey = resolveStationKey(name);
  return stationKey ? state.data.stationMap[stationKey].fa : name;
}

/**
 * Resolves a URL, storage, or DOM value to the canonical station key for the
 * active city. Route state must never store an encoded URL fragment.
 */
function resolveStationKey(value) {
  return APP_DATA.resolveStationKey(value, state.data, { i18n: I18N });
}

// Route URLs and local storage may contain canonical IDs such as Qa'em. These
// are not free-text search values, so retain apostrophes while still bounding
// input and removing control characters before lookup.
function sanitizeStationIdentifier(value) {
  return APP_DATA.sanitizeStationIdentifier(value);
}

function normalizeStationLookupKey(value) {
  return APP_DATA.normalizeStationLookupKey(value, I18N);
}

function setRouteStation(target, stationValue) {
  if (target !== "from" && target !== "to") return false;
  const stationKey = resolveStationKey(stationValue);
  if (!stationKey || (target === "to" && stationKey === state.routeFrom)) return false;
  state[target === "from" ? "routeFrom" : "routeTo"] = stationKey;
  return true;
}

function normalizeStoredStationKeys(values) {
  if (!Array.isArray(values)) return [];
  return [...new Set(values
    .map((value) => resolveStationKey(value))
    .filter((stationKey) => stationKey))];
}

function normalizeFa(value) {
  return I18N.normalizeSearchText(value);
}

function formatCoords(lat, lon) {
  if (!lat || !lon) {
    return "ثبت نشده";
  }
  return `${toFaDigits(Number(lat).toFixed(4))} ، ${toFaDigits(Number(lon).toFixed(4))}`;
}

function getGoogleMapsUrl(lat, lon) {
  const coords = getValidCoordinates(lat, lon);
  if (!coords) return null;
  return `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lon}`;
}

function getWazeUrl(lat, lon) {
  const coords = getValidCoordinates(lat, lon);
  if (!coords) return null;
  return `https://www.waze.com/ul?ll=${encodeURIComponent(`${coords.lat},${coords.lon}`)}&navigate=yes`;
}

function getNeshanUrl(lat, lon) {
  const coords = getValidCoordinates(lat, lon);
  if (!coords) return null;
  return `https://nshn.ir/?lat=${encodeURIComponent(coords.lat)}&lng=${encodeURIComponent(coords.lon)}`;
}

function getBaladUrl(lat, lon) {
  const coords = getValidCoordinates(lat, lon);
  if (!coords) return null;
  return `https://balad.ir/location?latitude=${encodeURIComponent(coords.lat)}&longitude=${encodeURIComponent(coords.lon)}&zoom=16.5`;
}

function getValidCoordinates(lat, lon, cityId = state.cityId) {
  const latitude = Number(lat);
  const longitude = Number(lon);
  const bounds = CITY_COORDINATE_BOUNDS[cityId];
  // Reject placeholders and coordinates outside the active transit network's city.
  if (!bounds || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < bounds.lat[0] || latitude > bounds.lat[1] || longitude < bounds.lon[0] || longitude > bounds.lon[1]) return null;
  return { lat: latitude.toFixed(6), lon: longitude.toFixed(6) };
}

function getTehranIntermodalConnection(station) {
  if (!station || !["tehran", "tehran_bus"].includes(state.cityId)) return null;
  const counterpartCityId = state.cityId === "tehran" ? "tehran_bus" : "tehran";
  const counterpart = getCityData(counterpartCityId)?.stations;
  if (!counterpart) {
    ensureCityData(counterpartCityId).then(() => requestRender()).catch(() => {});
  }
  if (!counterpart) return null;
  const normalized = normalizeFa(station.fa).replace(/[()]/g, "");
  const match = Object.values(counterpart).find((item) => normalizeFa(item.translations?.fa).replace(/[()]/g, "") === normalized);
  return match?.translations?.fa || null;
}

function formatMinutes(minutes) {
  return I18N.formatDuration(minutes, state.locale || I18N.getLocale());
}

function toFaDigits(value) {
  return I18N.formatNumber(value, state.locale || I18N.getLocale());
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function safeDecodeURIComponent(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return String(value || "");
  }
}
