import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
require("../app-route-renderer.js");

const renderer = globalThis.ISTGAHYAB_APP_ROUTE_RENDERER;
const stationMap = {
  Azadi: { name: "Azadi", fa: "آزادی" },
  Enghelab: { name: "Enghelab", fa: "انقلاب" },
  Ferdowsi: { name: "Ferdowsi", fa: "فردوسی" },
};
const state = {
  routeFrom: "Azadi",
  routeTo: "Ferdowsi",
  routeRequested: true,
  cityId: "tehran",
  routeHistory: [{ from: "Azadi", to: "Ferdowsi" }],
  destinationAlertActive: false,
  routeMediaBusy: false,
  routeResult: {
    path: [stationMap.Azadi, stationMap.Enghelab, stationMap.Ferdowsi],
    transferCount: 0,
    totalStops: 2,
    estimatedMinutes: 9,
    segments: [{
      color: "#ff8800",
      lineName: "خط ۴",
      direction: "کلاهدوز",
      stations: [stationMap.Azadi, stationMap.Enghelab, stationMap.Ferdowsi],
    }],
  },
};
const context = {
  state,
  I18N: {
    t: (key, values = {}) => values.count ? `${values.count} ${key}` : key,
  },
  fmt: new Intl.NumberFormat("fa-IR"),
  escapeHtml: (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"),
  stationFa: (name) => stationMap[name]?.fa || name,
  toFaDigits: (value) => String(value),
  getTransportLabel: () => "مترو",
  buildRouteSummaryText: () => "۲ ایستگاه، بدون تعویض",
  getLocalizedRouteDuration: () => "۹ دقیقه",
  getRouteTimeConfidence: () => ({ level: "medium", label: "متوسط", description: "بر اساس فاصله ایستگاه‌ها تخمین زده شده است." }),
  getRouteWaitEstimate: () => null,
  getRouteLastTrainNotice: () => null,
  getRouteAccuracyRating: () => null,
  decimalToTime: (value) => String(value),
  formatMinutes: (value) => `${value} دقیقه`,
  isInstalledApp: () => false,
  appDomain: "istgahyab.ir",
};

test("renders route planner, journey and share controls without mutating route state", () => {
  const before = JSON.stringify(state);
  const page = renderer.renderRoutePage(context);

  assert.match(page, /route-planner-card/);
  assert.match(page, /data-action="pick-from"/);
  assert.match(page, /data-action="pick-to"/);
  assert.match(page, /data-action="use-nearest-from"/);
  assert.match(page, /data-action="use-nearest-to"/);
  assert.match(page, /data-action="swap-route"/);
  assert.match(page, /data-action="find-route"/);
  assert.match(page, /route-overview/);
  assert.match(page, /route-time-confidence is-medium/);
  assert.match(page, /journey-card/);
  assert.match(page, /journey-station-info/);
  assert.match(page, /route-share-card/);
  assert.match(page, /id="routeShareNut"/);
  assert.equal(JSON.stringify(state), before);
});

test("keeps route submission disabled until both stations are selected and marks location loading", () => {
  for (const [from, to, enabled] of [[null, null, false], ["Azadi", null, false], ["Azadi", "Ferdowsi", true]]) {
    const page = renderer.renderRoutePage({
      ...context,
      state: { ...state, routeFrom: from, routeTo: to, routeRequested: false, routeResult: null, locatingRouteFrom: true },
    });
    assert.match(page, /data-action="use-nearest-from"[^>]*disabled aria-disabled="true"/);
    assert.match(page, /class="route-geo-button is-loading"/);
    assert.equal(/data-action="find-route"[^>]*disabled/.test(page), !enabled);
  }
});

test("renders route history before the route is explicitly requested", () => {
  const pendingState = { ...state, routeRequested: false, routeResult: null };
  const page = renderer.renderRoutePage({ ...context, state: pendingState });

  assert.match(page, /route-history-card/);
  assert.match(page, /data-action="use-route-history"/);
  assert.match(page, /data-action="remove-route-history"/);
});

test("collapses only intermediate stations and keeps the route endpoints visible", () => {
  const page = renderer.renderRouteResult(context);
  assert.match(page, /class="journey-station is-start"[\s\S]*?آزادی/);
  assert.match(page, /id="journey-intermediate-0" hidden>[\s\S]*?انقلاب/);
  assert.match(page, /class="journey-station is-end"[\s\S]*?فردوسی/);
  assert.match(page, /aria-expanded="false" aria-controls="journey-intermediate-0"/);
  assert.match(page, /data-action="open-route-station-info" data-route-station-info="Enghelab"/);
});

test("keeps transfer boarding and alighting points visible on both line segments", () => {
  const transferState = {
    ...state,
    routeResult: {
      ...state.routeResult,
      transferCount: 1,
      segments: [
        { ...state.routeResult.segments[0], stations: [stationMap.Azadi, stationMap.Enghelab], transferAt: "انقلاب" },
        { ...state.routeResult.segments[0], lineName: "خط ۲", stations: [stationMap.Enghelab, stationMap.Ferdowsi] },
      ],
    },
  };
  const page = renderer.renderRouteResult({ ...context, state: transferState });
  assert.match(page, /class="journey-station is-transfer"[\s\S]*?انقلاب/);
  assert.match(page, /class="journey-station is-boarding"[\s\S]*?انقلاب/);
  assert.match(page, /class="journey-station is-end"[\s\S]*?فردوسی/);
  assert.doesNotMatch(page, /journey-intermediate-toggle/);
});
