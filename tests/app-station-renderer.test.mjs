import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
require("../app-station-renderer.js");

const renderer = globalThis.ISTGAHYAB_APP_STATION_RENDERER;
const station = {
  name: "Azadi",
  fa: "آزادی",
  address: "تهران",
  lines: [4, 6],
  relations: ["Meydan-e Enghelab"],
  facilities: [{ key: "elevator", label: "آسانسور", available: true }],
};
const context = {
  state: { favoriteStations: ["Azadi"], detailNotice: { tone: "success", message: "ذخیره شد" } },
  lineConfig: { 4: { name: "خط ۴" }, 6: { name: "خط ۶" } },
  fmt: new Intl.NumberFormat("fa-IR"),
  I18N: { t: (key) => key, plural: (key, count) => `${count} ${key}` },
  escapeHtml: (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"),
  getLineColor: () => "#f90",
  renderLineBadges: (lines) => lines.map((line) => `<span>خط ${line}</span>`).join(""),
  getLocalizedSourceText: (value) => value,
  getFacilityIcon: () => "fa-solid fa-elevator",
  getPlaceIcon: () => "fa-solid fa-location-dot",
  toFaDigits: (value) => String(value),
};

test("renders station detail cards and schedule markup without mutating the supplied model", () => {
  const detail = {
    station,
    nearbyPlaces: [{ name: "کتابخانه", category: "فرهنگی", distanceKm: 0.4 }],
    facilities: station.facilities,
    schedules: [{ lineName: "خط ۴", lineColor: "#f90", destination: "کلاهدوز", nextDeparture: "بعدی ۱۰:۰۰", items: [{ label: "روز عادی", first: "۰۵:۳۰", last: "۲۲:۳۰" }] }],
    maps: { balad: "https://balad.ir/location", neshan: "https://nshn.ir/", google: "https://maps.google.com/", waze: "https://waze.com/" },
    intermodal: "آزادی BRT",
  };
  const before = JSON.stringify({ detail, state: context.state });
  const page = renderer.renderStationDetailPage(context, detail);
  const card = renderer.renderStationCard(context, station);

  assert.match(page, /station-detail-layout/);
  assert.match(page, /نمایش ایستگاه روی بلد/);
  assert.match(page, /detail-actions-grid/);
  assert.match(page, /station-facts/);
  assert.match(page, /schedule-card/);
  assert.match(page, /کتابخانه/);
  assert.match(card, /data-action="set-from-station"/);
  assert.match(card, /data-action="set-to-station"/);
  assert.equal(JSON.stringify({ detail, state: context.state }), before);
});

test("keeps route and save controls ahead of secondary details for a sparse station", () => {
  const sparse = { ...station, name: "Khaghani", fa: "خاقانی", address: "", lines: [4], relations: [], facilities: [] };
  const page = renderer.renderStationDetailPage(context, {
    station: sparse, nearbyPlaces: [], facilities: [], schedules: [], maps: {}, intermodal: null,
  });
  assert.ok(page.indexOf('data-action="set-from-current"') < page.indexOf('class="station-facts"'));
  assert.ok(page.indexOf('data-action="save-station-shortcut"') < page.indexOf('class="station-facts"'));
  assert.doesNotMatch(page, /detail-map-links/);
  assert.match(page, /station.locationMissing/);
  assert.doesNotMatch(page, /detail-address/);
});
