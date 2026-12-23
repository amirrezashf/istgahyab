import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
require("../app-directory-renderer.js");

const renderer = globalThis.ISTGAHYAB_APP_DIRECTORY_RENDERER;
const stations = [
  { name: "Azadi", fa: "آزادی", address: "تهران", lines: [4], relations: [] },
  { name: "Imam Hossein", fa: "امام حسین", address: "تهران", lines: [2, 6], relations: [] },
];
const lineConfig = {
  2: { name: "خط ۲", endpointsFa: ["صادقیه", "فرهنگسرا"] },
  4: { name: "خط ۴", endpointsFa: ["ارم سبز", "کلاهدوز"] },
  6: { name: "خط ۶", endpointsFa: ["کوهسار", "حرم عبدالعظیم"] },
};
const context = {
  state: {
    cityId: "tehran",
    stationFacilityFilter: null,
    openStationLine: 2,
    selectedLine: 2,
    linesPreselected: true,
    data: { stationsList: stations, lines: { 2: { main: [stations[1]], branch: [] }, 4: { main: [stations[0]], branch: [] }, 6: { main: [stations[1]], branch: [] } } },
  },
  I18N: { t: (key, values = {}) => values.transport ? `${values.transport} stations` : key },
  CITY_CONFIG: { tehran: { transport: "metro" } },
  lineConfig,
  fmt: new Intl.NumberFormat("fa-IR"),
  escapeHtml: (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"),
  getTransportLabel: () => "مترو",
  stationPassesFacilityFilters: () => true,
  getUniqueLineStations: (line) => [...line.main, ...line.branch],
  rankStations: (items) => items,
  isMobileViewport: () => true,
  getLineColor: (line) => `#${line}${line}${line}${line}${line}${line}`,
  countUniqueLineStations: (line) => new Set([...line.main, ...line.branch].map((station) => station.name)).size,
  toFaDigits: (value) => String(value),
};

test("renders directory and line pages from an explicit context without mutating state", () => {
  const before = JSON.stringify(context.state);
  const directory = renderer.renderStationsPage(context);
  const lines = renderer.renderLinesPage(context);

  assert.match(directory, /id="stationsSearchInput"/);
  assert.match(directory, /data-line="2"/);
  assert.match(directory, /آزادی/);
  assert.match(lines, /data-action="select-line"/);
  assert.match(lines, /line-station-item/);
  assert.match(renderer.renderLineBadges(context, [2, 6]), /خط ۲/);
  assert.equal(JSON.stringify(context.state), before);
});
