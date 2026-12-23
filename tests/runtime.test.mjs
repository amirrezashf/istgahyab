import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const memoryStorage = new Map();
globalThis.localStorage = {
  getItem: (key) => memoryStorage.get(key) ?? null,
  setItem: (key, value) => memoryStorage.set(key, String(value)),
  removeItem: (key) => memoryStorage.delete(key),
};

const i18n = require("../i18n.js");
const haptics = require("../haptics.js");
require("../app-runtime.js");
require("../app-storage.js");
require("../app-state.js");
require("../route-timing.js");
require("../offline-data.js");
const appRuntime = globalThis.ISTGAHYAB_APP_RUNTIME;
const appStorage = globalThis.ISTGAHYAB_APP_STORAGE;
const appState = globalThis.ISTGAHYAB_APP_STATE;
const routeTiming = globalThis.ISTGAHYAB_ROUTE_TIMING;
const offlineData = globalThis.ISTGAHYAB_OFFLINE_DATA;

test("keeps static app configuration behind a single stable runtime boundary", () => {
  assert.equal(Object.isFrozen(appRuntime), true);
  assert.equal(appRuntime.APP_VERSION, "3.0.0");
  assert.equal(appRuntime.CITY_CONFIG.tehran.names.en, "Tehran and Karaj");
  assert.equal(appRuntime.tehranLineConfig[1].endpointsFa[0], "تجریش");
  assert.equal(appRuntime.SMART_ROUTE_AREA_OPTIONS.some((area) => area.id === "tehranpars"), true);
  assert.equal(appRuntime.safeStorageSet("runtime-test", "ok"), true);
  assert.equal(appRuntime.safeStorageGet("runtime-test"), "ok");
  assert.equal(appRuntime.safeStorageRemove("runtime-test"), true);
});

test("keeps mutable session state and safe scoped JSON storage behind dedicated boundaries", () => {
  assert.equal(Object.isFrozen(appStorage), true);
  assert.equal(Object.isFrozen(appState), true);
  assert.equal(appStorage.scopedKey("istgahyab-route-history", "tehran"), "istgahyab-route-history-tehran");
  assert.equal(appStorage.cityScopedKey("istgahyab-route-history", "Tehran"), "istgahyab-route-history:city:tehran");
  assert.equal(appStorage.scopedKey("istgahyab-theme", ""), "istgahyab-theme");
  assert.deepEqual(appStorage.readJson(() => "{malformed", "test", []), []);
  assert.equal(appStorage.writeJson(appRuntime.safeStorageSet, "state-storage-test", { saved: true }), true);
  assert.deepEqual(appStorage.readJson(appRuntime.safeStorageGet, "state-storage-test", {}), { saved: true });

  const state = appState.createInitialAppState({
    cityId: "tehran",
    routePreference: "fewest",
    preferredTheme: "dark",
    hapticsEnabled: true,
    online: false,
  });
  assert.equal(Object.isFrozen(state), false);
  assert.equal(state.cityId, "tehran");
  assert.equal(state.routePreference, "fewest");
  assert.equal(state.preferredTheme, "dark");
  assert.equal(state.hapticsEnabled, true);
  assert.equal(state.online, false);
  assert.deepEqual(state.routeHistory, []);
  assert.deepEqual(appState.STATION_DATA_OVERRIDES.Kouhsar.searchAliases.slice(0, 2), ["شهید آرمان علی وردی", "شهید آرمان علی‌وردی"]);
});

test("keeps IndexedDB offline storage restricted to versioned maps, nearby places, and timetables", () => {
  assert.equal(Object.isFrozen(offlineData), true);
  assert.deepEqual(offlineData.STORE_NAMES, ["map-data", "nearby-places", "timetables"]);
  assert.equal(offlineData.getPolicy("map-data").maxRecords, 6);
  assert.equal(offlineData.getPolicy("nearby-places").maxRecords, 6);
  assert.equal(offlineData.getPolicy("timetables").maxRecords, 7);
  assert.equal(offlineData.getPolicy("timetables").maxBytes, 600_000);
  assert.equal(offlineData.getPolicy("stations"), null);
  assert.equal(offlineData.isSupported(), false);
});

test("calculates one timetable-aware journey across a transfer and the second-line wait", () => {
  const timing = routeTiming.calculateTimetableTiming({
    now: 0.39,
    scheduleType: 0,
    transferBufferMinutes: 1,
    schedules: {
      1: { main: { A: { South0: [0.4] }, B: { South0: [0.42] } } },
      2: { main: { B: { East0: [0.45] }, C: { East0: [0.47] } } },
    },
    segments: [
      { line: 1, stations: [{ name: "A" }, { name: "B" }] },
      { line: 2, stations: [{ name: "B" }, { name: "C" }] },
    ],
  });

  assert.deepEqual(timing.legs.map((leg) => leg.departure), [0.4, 0.45]);
  assert.deepEqual(timing.legs.map((leg) => leg.arrival), [0.42, 0.47]);
  assert.equal(timing.estimatedMinutes, 116);
  assert.equal(timing.firstWaitMinutes, 15);
});

test("uses Tehran time independently of the device timezone and honors supplied holidays", () => {
  const date = new Date("2026-12-23T10:41:00Z");
  const clock = routeTiming.getTehranClock(date);
  assert.equal(clock.dateKey, "2026-12-23");
  assert.equal(Math.round(clock.fraction * 1440), 851);
  assert.equal(clock.scheduleType, 0);
  assert.equal(routeTiming.getTehranClock(date, ["2026-12-23"]).scheduleType, 5);
});

test("uses no timetable result when a route segment has no active service", () => {
  const timing = routeTiming.calculateTimetableTiming({
    now: 0.8,
    scheduleType: 0,
    schedules: { 1: { main: { A: { South0: [0.4] }, B: { South0: [0.42] } } } },
    segments: [{ line: 1, stations: [{ name: "A" }, { name: "B" }] }],
  });

  assert.equal(timing, null);
});

test("adds the per-stop reliability buffer only after the final scheduled arrival", () => {
  const timing = routeTiming.calculateTimetableTiming({
    now: 0.39,
    scheduleType: 0,
    reliabilityBufferMinutes: 0.5,
    schedules: { 1: { main: { A: { South0: [0.4] }, B: { South0: [0.42] } } } },
    segments: [{ line: 1, stations: [{ name: "A" }, { name: "B" }] }],
  });

  assert.equal(timing.scheduledArrival, 0.42);
  assert.equal(timing.estimatedMinutes, 44);
  assert.ok(timing.arrival > timing.scheduledArrival);
});

test("normalizes Persian and Arabic station search input without changing display data", () => {
  assert.equal(i18n.normalizeSearchText("ازادی"), i18n.normalizeSearchText("آزادی"));
  assert.equal(i18n.normalizeSearchText("كاشاني"), i18n.normalizeSearchText("کاشانی"));
  assert.equal(i18n.normalizeSearchText("ازادى"), i18n.normalizeSearchText("آزادی"));
  assert.equal(i18n.normalizeSearchText("مـی\u200cدان   آزادی"), "میدان ازادی");
  assert.equal(i18n.normalizeSearchText("مُتْرو"), "مترو");
  assert.equal(i18n.normalizeSearchText("۱۲٣"), "123");
  assert.equal(i18n.normalizeSearchText(null), "");
});

test("normalizes Latin and Turkish casing and supports partial cached matching", () => {
  assert.equal(i18n.normalizeSearchText("İSTANBUL"), "istanbul");
  assert.equal(i18n.normalizeSearchText("IĞDIR"), "igdir");
  const index = i18n.buildSearchIndex(["آزادی", "Azadi", "میدان آزادی"]);
  assert.equal(i18n.matchesSearch(index, "ازادی"), true);
  assert.equal(i18n.matchesSearch(index, "ZAD"), true);
  assert.equal(i18n.matchesSearch(index, ""), true);
  assert.equal(i18n.matchesSearch(index, "نامرتبط"), false);
});

test("ranks exact, prefix, token and partial station matches without mutating display data", () => {
  const stations = [
    { id: "address", searchIndex: i18n.buildSearchIndex(["میدان آزادی، ابتدای خیابان"]), display: "نتیجه آدرس" },
    { id: "prefix", searchIndex: i18n.buildSearchIndex(["آزادی"]), display: "آزادی" },
    { id: "contains", searchIndex: i18n.buildSearchIndex(["میدان آزادی"]), display: "میدان آزادی" },
    { id: "alias", searchIndex: i18n.buildSearchIndex(["شهید آرمان علی وردی"]), display: "کوهسار" },
  ];
  assert.deepEqual(i18n.rankSearchResults(stations, "ازا").map((station) => station.id), ["prefix", "contains", "address"]);
  assert.deepEqual(i18n.rankSearchResults(stations, "ارمان علی").map((station) => station.id), ["alias"]);
  assert.equal(i18n.rankSearchResults(stations, "ازادی")[0].display, "آزادی");
  assert.deepEqual(i18n.rankSearchResults(stations, "").map((station) => station.id), ["address", "prefix", "contains", "alias"]);
});

test("sanitizes live search input without mutating station data semantics", () => {
  assert.equal(i18n.sanitizeSearchInput("  <آزادی>\u0000  "), "آزادی");
  assert.equal(i18n.sanitizeSearchInput("كاشاني\n\t"), "كاشاني");
  assert.equal(i18n.sanitizeSearchInput("x".repeat(121)).length, 120);
});

test("uses locale fallbacks, interpolation and plural rules", () => {
  assert.equal(i18n.resolveLocalizedName({ fa: "آزادی", en: "Azadi" }, "Azadi", "en"), "Azadi");
  assert.equal(i18n.resolveLocalizedName({ fa: "آزادی" }, "Azadi", "tr"), "آزادی");
  assert.equal(i18n.t("route.arrived", { destination: "Azadi" }, "en"), "You have arrived at “Azadi”.");
  assert.equal(i18n.plural("plural.station", 2, {}, "en"), "2 stations");
  assert.equal(i18n.plural("plural.station", 2, {}, "ar"), "محطتان");
});

test("haptic feedback handles supported, unsupported, disabled and repeated calls safely", () => {
  const calls = [];
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { vibrate: (pattern) => { calls.push(pattern); return true; } } });
  haptics.setEnabled(true);
  const success = haptics.triggerHapticFeedback("success", { force: true });
  assert.deepEqual(success, { requested: true, method: "vibrate", pattern: [28, 35, 48] });
  assert.deepEqual(calls.at(-1), [28, 35, 48]);
  assert.equal(haptics.triggerHapticFeedback("success").requested, false);
  haptics.setEnabled(false);
  assert.equal(haptics.triggerHapticFeedback("routeStep", { force: true }).reason, "disabled");
  haptics.setEnabled(true);
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {} });
  assert.equal(haptics.triggerHapticFeedback("warning", { force: true }).reason, "unsupported");
});
