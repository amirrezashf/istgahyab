import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const runtime = readFileSync(new URL("../app-runtime.js", import.meta.url), "utf8");
const appStateSource = readFileSync(new URL("../app-state.js", import.meta.url), "utf8");
const appDataSource = readFileSync(new URL("../app-data.js", import.meta.url), "utf8");
const appSearchSource = readFileSync(new URL("../app-search.js", import.meta.url), "utf8");
const appRoutingSource = readFileSync(new URL("../app-routing.js", import.meta.url), "utf8");
const appNavigationSource = readFileSync(new URL("../app-navigation.js", import.meta.url), "utf8");
const appSeoSource = readFileSync(new URL("../app-seo.js", import.meta.url), "utf8");
const appDirectoryRendererSource = readFileSync(new URL("../app-directory-renderer.js", import.meta.url), "utf8");
const appStationRendererSource = readFileSync(new URL("../app-station-renderer.js", import.meta.url), "utf8");
const appRouteRendererSource = readFileSync(new URL("../app-route-renderer.js", import.meta.url), "utf8");
const appUiControllerSource = readFileSync(new URL("../app-ui-controller.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
const redesignCss = readFileSync(new URL("../redesign.css", import.meta.url), "utf8");
const componentsCss = readFileSync(new URL("../components.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const i18nSource = readFileSync(new URL("../i18n.js", import.meta.url), "utf8");
const manifest = readFileSync(new URL("../manifest.webmanifest", import.meta.url), "utf8");
const serviceWorker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const lazyDataManifest = readFileSync(new URL("../data/data-manifest.js", import.meta.url), "utf8");
const tehranCityBundle = readFileSync(new URL("../data/cities/tehran.bundle.js", import.meta.url), "utf8");
const brtCityBundle = readFileSync(new URL("../data/cities/tehran_bus.bundle.js", import.meta.url), "utf8");
const coordinateAudit = readFileSync(new URL("../scripts/verify-station-coordinates.mjs", import.meta.url), "utf8");

test("accessibility foundations expose semantic landmarks, bounded live regions, and keyboard focus handling", () => {
  assert.equal(/class="skip-link"[\s\S]*?href="#mainContent"/.test(html), true);
  assert.equal(/<main class="page-frame" id="mainContent" tabindex="-1">/.test(html), true);
  assert.equal(/id="viewRoot" class="view-root"(?![^>]*aria-live)/.test(html), true);
  assert.equal(/id="appStatus" class="sr-only" role="status" aria-live="polite" aria-atomic="true"/.test(html), true);
  assert.equal(/id="sheetResultsStatus" class="sheet-results-status" role="status" aria-live="polite" aria-atomic="true"/.test(html), true);
  assert.equal(/id="sheetSearchInput" type="search"[^>]*aria-describedby="sheetResultsStatus"/.test(html), true);
  assert.equal(/id="sheetLineFilters" role="group" aria-labelledby="sheetLineFiltersLabel"/.test(html), true);
  assert.equal(/id="pickerSheet"[^>]*tabindex="-1"/.test(html), true);
  assert.equal(/const APP_UI_CONTROLLER = window\.ISTGAHYAB_APP_UI_CONTROLLER;/.test(app), true);
  assert.equal(/const dialogFocusOrigins = new WeakMap\(\);/.test(appUiControllerSource), true);
  assert.equal(/function trapDialogFocus\(event\)/.test(app), true);
  assert.equal(/document\.addEventListener\("keydown", trapDialogFocus\);/.test(app), true);
  assert.equal(/item\.setAttribute\("aria-current", isActive \? "page" : "false"\)/.test(app), true);
  assert.equal(/aria-pressed="\$\{state\.sheetLineFilter === "all"\}"/.test(app), true);
  assert.equal(/sheetResultsStatus: document\.getElementById\("sheetResultsStatus"\)/.test(app), true);
  assert.equal(/--component-focus-ring:/.test(componentsCss), true);
  assert.equal(/:focus-visible/.test(componentsCss), true);
  assert.equal(/\.skip-link:focus-visible/.test(componentsCss), true);
});

test("station-line groups render a non-interactive desktop heading", () => {
  assert.equal(/const headTag = mobileView \? "button" : "div";/.test(appDirectoryRendererSource), true);
  assert.equal(/const chevron = mobileView \? `<i class="fa-solid fa-angle-down station-line-group-chevron/.test(appDirectoryRendererSource), true);
  assert.equal(/if \(!isMobileViewport\(\)\) return;/.test(app), true);
});

test("directory and line renderers stay independent from DOM and global application state", () => {
  assert.equal(/const APP_DIRECTORY_RENDERER = window\.ISTGAHYAB_APP_DIRECTORY_RENDERER;/.test(app), true);
  assert.equal(/return APP_DIRECTORY_RENDERER\.renderStationsPage\(getDirectoryRendererContext\(\)\);/.test(app), true);
  assert.equal(/return APP_DIRECTORY_RENDERER\.renderLinesPage\(getDirectoryRendererContext\(\)\);/.test(app), true);
  assert.equal(/global\.ISTGAHYAB_APP_DIRECTORY_RENDERER = api;/.test(appDirectoryRendererSource), true);
  assert.equal(/document\./.test(appDirectoryRendererSource), false);
  assert.equal(/localStorage|sessionStorage/.test(appDirectoryRendererSource), false);
});

test("station-detail renderer stays independent from DOM and application side effects", () => {
  assert.equal(/const APP_STATION_RENDERER = window\.ISTGAHYAB_APP_STATION_RENDERER;/.test(app), true);
  assert.equal(/return APP_STATION_RENDERER\.renderStationDetailPage\(getStationRendererContext\(\), \{/.test(app), true);
  assert.equal(/if \(station\) preloadSchedules\(station\.lines\);/.test(app), true);
  assert.equal(/global\.ISTGAHYAB_APP_STATION_RENDERER = api;/.test(appStationRendererSource), true);
  assert.equal(/document\./.test(appStationRendererSource), false);
  assert.equal(/localStorage|sessionStorage|preloadSchedules/.test(appStationRendererSource), false);
});

test("route renderer stays independent from DOM, storage and route mutations", () => {
  assert.equal(/const APP_ROUTE_RENDERER = window\.ISTGAHYAB_APP_ROUTE_RENDERER;/.test(app), true);
  assert.equal(/return APP_ROUTE_RENDERER\.renderRoutePage\(getRouteRendererContext\(\)\);/.test(app), true);
  assert.equal(/globalThis\.ISTGAHYAB_APP_ROUTE_RENDERER = Object\.freeze/.test(appRouteRendererSource), true);
  assert.equal(/document\./.test(appRouteRendererSource), false);
  assert.equal(/localStorage|sessionStorage|navigator\.|window\./.test(appRouteRendererSource), false);
  assert.equal(/data-action="find-route"/.test(appRouteRendererSource), true);
  assert.equal(/id="routeShareNut"/.test(appRouteRendererSource), true);
});

test("dialog and sheet lifecycle stays behind an injected UI controller boundary", () => {
  assert.equal(/const APP_UI_CONTROLLER = window\.ISTGAHYAB_APP_UI_CONTROLLER;/.test(app), true);
  assert.equal(/return APP_UI_CONTROLLER\.getDialogs\(dom\);/.test(app), true);
  assert.equal(/APP_UI_CONTROLLER\.setDialogVisibility\(\{/.test(app), true);
  assert.equal(/APP_UI_CONTROLLER\.syncSheetViewport\(\{ documentObject: document, windowObject: window \}\);/.test(app), true);
  assert.equal(/global\.ISTGAHYAB_APP_UI_CONTROLLER = api;/.test(appUiControllerSource), true);
  assert.equal(/const dialogTimers = new WeakMap\(\);/.test(appUiControllerSource), true);
  assert.equal(/const dialogFocusOrigins = new WeakMap\(\);/.test(appUiControllerSource), true);
  assert.equal(/state\.|localStorage|sessionStorage|routeResult/.test(appUiControllerSource), false);
});

test("shared component layer is loaded, cached, and defines common surface tokens", () => {
  assert.equal(/components\.css\?v=[^"\s]+/.test(html), true);
  assert.equal(/"\.\/components\.css\?v=[^"]+"/.test(serviceWorker), true);
  assert.equal(/--component-radius:\s*12px/.test(componentsCss), true);
  assert.equal(/--component-motion:\s*320ms/.test(componentsCss), true);
  assert.equal(/--component-motion-slow:\s*440ms/.test(componentsCss), true);
  assert.equal(/\.more-section-icon\s*\{[\s\S]*?color:\s*#16834d !important/.test(componentsCss), true);
  assert.equal(/:root\[data-theme="dark"\] \{[\s\S]*?--component-border:\s*#294c64/.test(componentsCss), true);
});

test("viewport chrome is fixed, dialogs animate, and cached shell assets avoid slow-network startup", () => {
  assert.equal(/html\s*\{[\s\S]*?overscroll-behavior:\s*none/.test(componentsCss), true);
  assert.equal(/body\.has-modal-open\s*\{[\s\S]*?overflow:\s*hidden/.test(componentsCss), true);
  assert.equal(/\.topbar\s*\{[\s\S]*?position:\s*sticky/.test(componentsCss), true);
  assert.equal(/\.topbar\s*\{[\s\S]*?z-index:\s*80/.test(componentsCss), true);
  assert.equal(/body\.has-modal-open \.topbar\s*\{[\s\S]*?pointer-events:\s*none/.test(componentsCss), true);
  assert.equal(/body\.city-picker-open \.topbar\s*\{[\s\S]*?display:\s*grid !important/.test(componentsCss), true);
  assert.equal(/body\.city-picker-open \.active-city-label:empty[\s\S]*?display:\s*none/.test(componentsCss), true);
  assert.equal(/body\.city-picker-open #themeButton\s*\{[\s\S]*?pointer-events:\s*auto/.test(componentsCss), true);
  assert.equal(/\.city-picker-open \.topbar,/.test(css), false);
  assert.equal(/\.view-root\s*\{[\s\S]*?gap:\s*clamp\(20px/.test(componentsCss), true);
  assert.equal(/@media \(max-width: 920px\)[\s\S]*?\.bottom-nav,[\s\S]*?position:\s*fixed !important/.test(componentsCss), true);
  assert.equal(/function setDialogVisibility\(dialog, isOpen\)/.test(app), true);
  assert.equal(/const DIALOG_EXIT_DURATION = 460;/.test(app), true);
  assert.equal(/function restartViewEntryMotion\(\)/.test(app), true);
  assert.equal(/if \(options\.animate !== false\) \{\s*restartViewEntryMotion\(\);/.test(app), true);
  assert.equal(/\.sheet\.is-opening \.sheet-panel/.test(componentsCss), true);
  assert.equal(/\.station-quick-modal, \.install-guide-modal, \.release-notes-modal\)\.is-closing/.test(componentsCss), true);
  assert.equal(/@keyframes component-section-enter/.test(componentsCss), true);
  assert.equal(/\.view-root\.page-enter > \*/.test(componentsCss), true);
  assert.equal(/window\.matchMedia\?\.\("\(prefers-reduced-motion: reduce\)"\)\?\.matches/.test(app), true);
  assert.equal(/event\.request\.mode === "navigate" \? networkFirst\(event\.request\) : cacheFirst\(event\.request\)/.test(serviceWorker), true);
  assert.equal(/NETWORK_FIRST_ASSETS/.test(serviceWorker), false);
});

test("station sheets expose saved-station management and a reachable dismissal handle", () => {
  assert.equal(/class="sheet-dismiss-area"[^>]*data-close-sheet="true"/.test(html), true);
  assert.equal(/data-i18n-aria-label="common\.close"/.test(html), true);
  assert.equal(/data-action="manage-saved-stations"/.test(app), true);
  assert.equal(/function openSavedStationManager\(\)/.test(app), true);
  assert.equal(/\.sheet-dismiss-area\s*\{[\s\S]*?min-height:\s*36px/.test(css), true);
  assert.equal(/\.sheet-saved-station-manage/.test(css), true);
});

test("does not render the deprecated Tehran network-data source card", () => {
  assert.equal(/data-source-card/.test(app), false);
  assert.equal(/mostafa-kheibary\/tehran-metro-data/.test(app), false);
});

test("place tiles protect narrow mobile layouts from long Persian labels", () => {
  assert.equal(/\.place-item\.place-tile\s*\{[^}]*min-width:\s*0/s.test(css), true);
  assert.equal(/\.place-item\.place-tile strong\s*\{[^}]*overflow-wrap:\s*anywhere/s.test(css), true);
  assert.equal(/@media\s*\(max-width:\s*700px\)[\s\S]*?\.places-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/.test(css), true);
});

test("smart routing remains bundled but is removed from both navigation menus", () => {
  assert.equal(/data-nav="smart-route"/.test(html), false);
  assert.equal(/case "smart-route":/.test(app), true);
  assert.equal(/SMART_ROUTING_ENABLED: false/.test(runtime), true);
  assert.equal(/function isSmartRoutingAvailable\(\)/.test(app), true);
  assert.equal(/\["tehran", "tehran_bus"\]\.includes\(state\.cityId\)/.test(app), true);
  assert.equal(/id: "karaj"|id: "golshahr"|id: "soleimani"/.test(app), false);
});

test("smart routing offers a broad Tehran area list", () => {
  for (const areaId of ["tajrish", "vanak", "narmak", "ekbatan", "naziyabad", "tehranpars"]) {
    assert.equal(new RegExp(`id: "${areaId}"`).test(runtime), true);
  }
});

test("smart routing retains transit line and transfer instructions", () => {
  assert.equal(/function buildSmartTransitGraph\(\)/.test(app), true);
  assert.equal(/function buildSmartSegments\(nodes, edges\)/.test(app), true);
  assert.equal(/class="smart-route-step/.test(app), true);
  assert.equal(/class="smart-route-line-chip/.test(app), true);
  assert.equal(/تعویض BRT و مترو/.test(app), true);
});

test("mobile map links and history actions keep independent layout containers", () => {
  assert.equal(/class="route-history-row"/.test(appRouteRendererSource), true);
  assert.equal(/@media \(max-width: 700px\)[\s\S]*?\.detail-ribbon-text \{ display: none; \}/.test(css), true);
  assert.equal(/\.route-history-row \{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) 36px/s.test(css), true);
  assert.equal(/\.detail-map-links \{[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/s.test(css), true);
});

test("smart routing uses first-party area pickers and location actions", () => {
  assert.equal(/data-action="pick-smart-from"/.test(app), true);
  assert.equal(/data-action="pick-smart-to"/.test(app), true);
  assert.equal(/data-action="use-smart-location"/.test(app), true);
  assert.equal(/function renderSmartAreaSheet\(\)/.test(app), true);
  assert.equal(/function setNearestSmartArea\(target\)/.test(app), true);
  assert.equal(/\.smart-area-picker \{/.test(css), true);
});

test("desktop navigation keeps the compact visual behavior without accessibility controls", () => {
  assert.equal(/\.header-nav \{[^}]*border:\s*0/s.test(css), true);
  assert.equal(/\.header-nav-item\.is-active \{[^}]*background:\s*var\(--accent-strong\)/s.test(css), true);
  assert.equal(/accessibility-fab/.test(html), false);
});

test("smart routing prioritizes viable mixed transit without a duplicate area directory", () => {
  assert.equal(/function findSmartPath\(graph, startKeys, endKeys, requireMixed\)/.test(appRoutingSource), true);
  assert.equal(/hasMetroRide: current\.hasMetroRide \|\| edge\.mode === "metro"/.test(appRoutingSource), true);
  assert.equal(/hasBusRide: current\.hasBusRide \|\| edge\.mode === "bus"/.test(appRoutingSource), true);
  assert.equal(/Correct a malformed reciprocal relation/.test(app), false);
  assert.equal(/مسیر ترکیبی BRT و مترو/.test(app), true);
  assert.equal(/class="smart-area-directory"/.test(app), false);
  assert.equal(/\.smart-route-card \{[^}]*width:\s*min\(100%, 980px\)/s.test(css), true);
  assert.equal(/\.smart-area-picker \.route-geo-button i \{ color:\s*#7c3aed;/.test(css), true);
});

test("route sharing, release notes, and offline cache have a versioned first-party implementation", () => {
  assert.equal(/APP_VERSION: "3\.0\.0"/.test(runtime), true);
  assert.equal(/RELEASE_NOTES_READY: true/.test(runtime), true);
  assert.equal(/function getShareRouteUrl\(\)/.test(app), true);
  assert.equal(/city/.test(app) && /from/.test(app) && /to/.test(app), true);
  assert.equal(/copyTextToClipboard\(shareUrl\)/.test(app), true);
  assert.equal(/function isInstalledApp\(\)/.test(app), true);
  assert.equal(/data-action="dismiss-release-notes"/.test(html), true);
  assert.equal(runtime.includes('SUPPORT_URL: "https://github.com/amirrezashf/istgahyab/issues/new"'), true);
  assert.equal(/نسخه ۳\.۰\.۰/.test(html), true);
  assert.equal(/const CACHE_NAME = "istgahyab-v\d+-[0-9a-f]{12}";/.test(serviceWorker), true);
  assert.equal(/updateViaCache:\s*"none"/.test(app), true);
  assert.equal(/controllerchange/.test(app), false);
  assert.equal(/location\.reload\(\)/.test(app), false);
  assert.equal(/skipWaiting\(\)/.test(serviceWorker), false);
  assert.equal(/event\.request\.mode === "navigate" \? networkFirst\(event\.request\) : cacheFirst\(event\.request\)/.test(serviceWorker), true);
  assert.equal(/cache-lazy-assets/.test(serviceWorker), true);
  assert.equal(/function ensureCityData\(cityId(?:,|\))/.test(app), true);
  assert.equal(/function ensureTehranSchedule\(line\)/.test(app), true);
  assert.equal(/OFFLINE_DATA\.read\("timetables", scope, entry\?\.integrity\)/.test(app), true);
  assert.equal(/OFFLINE_DATA\.write\("timetables", scope, entry\.integrity, schedule\)/.test(app), true);
  assert.equal(/assets\/fonts\/fontawesome\/css\/all\.min\.css/.test(serviceWorker), true);
  assert.equal(/LOADER_MIN_DURATION: 800/.test(runtime), true);
  assert.equal(/registration\.waiting \? "install\.updateReady" : "install\.updateChecked"/.test(app), true);
});

test("loads city networks and Tehran timetables independently", () => {
  assert.equal(/METRO_PLUS_DATA_MANIFEST/.test(lazyDataManifest), true);
  assert.equal(/data\/cities\/tehran\.bundle\.js/.test(lazyDataManifest), true);
  assert.equal(/data\/schedules\/tehran-line-1\.bundle\.js/.test(lazyDataManifest), true);
  assert.equal(/"schedules":\{\}/.test(tehranCityBundle), true);
  assert.equal(/"schedules":\{"1"/.test(tehranCityBundle), false);
  assert.equal(/function preloadSchedules\(lines, routeReference = null\)/.test(app), true);
  assert.equal(/const pendingLines = uniqueLines\.filter\(\(line\) => !state\.data\?\.schedules\?\.\[line\]\);/.test(app), true);
  assert.equal(/data\/data\.bundle\.js/.test(html), false);
  assert.equal(/data\/cities\.bundle\.js/.test(html), false);
  assert.equal(/data\/data\.bundle\.js/.test(serviceWorker), false);
  assert.equal(/data\/cities\.bundle\.js/.test(serviceWorker), false);
});

test("withholds unsafe station coordinates and validates map data by city", () => {
  assert.equal(/const CITY_COORDINATE_BOUNDS = \{/.test(runtime), true);
  assert.equal(/function getValidCoordinates\(lat, lon, cityId = state\.cityId\)/.test(app), true);
  assert.equal(/latitude: coordinates \? Number\(coordinates\.lat\) : null/.test(appDataSource), true);
  assert.equal(/getValidCoordinates\(station\.latitude, station\.longitude\)/.test(app), true);
  assert.equal(/"Khaghani"[\s\S]*?"latitude":null/.test(brtCityBundle), true);
  assert.equal(/"Fajr"[\s\S]*?"latitude":null/.test(readFileSync(new URL("../data/cities/mashhad.bundle.js", import.meta.url), "utf8")), true);
  assert.equal(/duplicateGroups/.test(coordinateAudit), true);
  assert.equal(/Coordinate quality check failed/.test(coordinateAudit), true);
});

test("the final visual layer keeps route-install copy readable across transit themes", () => {
  assert.equal(/\.route-install-hint\s*\{[\s\S]*?background:\s*linear-gradient\(135deg, #0b2944, #123c5b\)/.test(redesignCss), true);
  assert.equal(/\.route-install-hint \.route-install-hint-copy > span\s*\{\s*color:\s*#d3e1eb/.test(redesignCss), true);
  assert.equal(/:root\[data-theme="dark"\]\s*\{[\s\S]*?--muted:\s*#c4d4e0/.test(redesignCss), true);
  assert.equal(/\.more-settings-card \.settings-row-copy \.meta-text\s*\{[\s\S]*?white-space:\s*normal/.test(redesignCss), true);
});

test("the 2.3 visual layer keeps route controls readable without nested outlines", () => {
  assert.equal(/\.route-picker-row\s*\{[\s\S]*?border:\s*0;/.test(redesignCss), true);
  assert.equal(/\.route-picker\s*\{[\s\S]*?border:\s*0 !important;/.test(redesignCss), true);
  assert.equal(/\.route-swap-button, \.route-swap-inline\s*\{[\s\S]*?color:\s*var\(--orange-strong\) !important;/.test(redesignCss), true);
  assert.equal(/\.route-swap-button \.route-swap-icon i\s*\{[\s\S]*?color:\s*inherit !important;/.test(redesignCss), true);
});

test("route completion, route feedback, timeline, and line showcase keep explicit contrast", () => {
  assert.equal(/\.route-empty\.is-ready \.route-empty-mark\s*\{[\s\S]*?color:\s*#177a46/.test(redesignCss), true);
  assert.equal(/\.route-overview \.route-accuracy-feedback\s*\{[\s\S]*?background:\s*rgb\(255 255 255 \/ 9%\)/.test(redesignCss), true);
  assert.equal(/\.journey-station-rail::before\s*\{[\s\S]*?background:\s*var\(--line-color, var\(--orange\)\) !important/.test(redesignCss), true);
  assert.equal(/\.journey-station:last-child \.journey-station-rail::before\s*\{ display:\s*none; \}/.test(redesignCss), true);
  assert.equal(/\.line-showcase \.line-showcase-title\s*\{ color:\s*#fff !important; \}/.test(redesignCss), true);
});

test("recent routes restore the calculated journey immediately and station pages reset scroll", () => {
  assert.equal(/function applyRouteHistory\(index\)[\s\S]*?state\.routeRequested = true;[\s\S]*?calculateRoute\(\);[\s\S]*?requestRender\(\{ withLoader: true \}\);/.test(app), true);
  assert.equal(/state\.scrollToTopOnNextRender = true;/.test(app), true);
  assert.equal(/window\.scrollTo\(\{ top: 0, left: 0, behavior: "auto" \}\)/.test(app), true);
  assert.equal(/\.journey-card\s*\{[\s\S]*?padding:\s*0;[\s\S]*?border:\s*0;/.test(redesignCss), true);
  assert.equal(/\.more-section \.more-copy\s*\{\s*color:\s*var\(--muted\) !important;/.test(redesignCss), true);
});

test("brand remains visually stable and dark surfaces use an explicit midnight palette", () => {
  assert.equal(/\.brand-block:hover \.brand-mark[\s\S]*?transform:\s*none !important/.test(redesignCss), true);
  assert.equal(/:root\[data-theme="dark"\]\s*\{[\s\S]*?--canvas:\s*#07131f[\s\S]*?--muted:\s*#bdcbd7/.test(redesignCss), true);
  assert.equal(/:root\[data-theme="dark"\] \.route-overview\s*\{[\s\S]*?background:\s*linear-gradient\(135deg, #0d2a42, #124560\)/.test(redesignCss), true);
  assert.equal(/:root\[data-theme="dark"\] \.line-showcase\s*\{[\s\S]*?background:\s*linear-gradient\(135deg, #0d2940, #15506c\)/.test(redesignCss), true);
  assert.equal(/:root\[data-theme="dark"\] \.bottom-nav,[\s\S]*?background:\s*linear-gradient\(120deg, #05131f, #09263b 56%, #071b2d\)/.test(redesignCss), true);
  assert.equal(/:root\[data-theme="dark"\] \.route-submit:disabled\s*\{[\s\S]*?color:\s*#dce8f0[\s\S]*?background:\s*#40576a/.test(redesignCss), true);
});

test("the integrated route summary has explicit endpoints and the dark route picker has layered contrast", () => {
  assert.equal(/header-route-stop header-route-origin/.test(app), true);
  assert.equal(/header-route-direction/.test(app), true);
  assert.equal(/header-route-stop header-route-destination/.test(app), true);
  assert.equal(/\.header-route-summary\s*\{[\s\S]*?position:\s*absolute[\s\S]*?inset-block-start:\s*100%[\s\S]*?width:\s*100% !important/.test(redesignCss), true);
  assert.equal(/:root\[data-theme="dark"\] \.route-picker-row\s*\{[\s\S]*?background:\s*#091d2c/.test(redesignCss), true);
  assert.equal(/:root\[data-theme="dark"\] \.route-picker\s*\{[\s\S]*?background:\s*#163149/.test(redesignCss), true);
  assert.equal(/grid-template-columns:\s*repeat\(5, minmax\(0, 1fr\)\)/.test(redesignCss), true);
  assert.equal(/\.header-route-direction\s*\{[\s\S]*?color:\s*#fff !important[\s\S]*?background:\s*linear-gradient\(135deg, #ee7b20, #c9540d\)/.test(redesignCss), true);
});

test("the install action is grouped with the active city and the quick station panel opens details", () => {
  assert.equal(/class="header-city-actions"[\s\S]*?id="activeCityLabel"[\s\S]*?id="installButton"/.test(html), true);
  assert.equal(/case "open-quick-station-detail":/.test(app), true);
  assert.equal(/data-action="open-quick-station-detail"/.test(app), true);
  assert.equal(/queryPage === "station" && queryStation/.test(appNavigationSource), true);
  assert.equal(/\.station-quick-detail-action\s*\{[\s\S]*?grid-column:\s*1 \/ -1/.test(redesignCss), true);
});

test("keeps iOS Safari installation and update guidance separate from the Android prompt", () => {
  assert.equal(/function isIOSDevice\(\)/.test(app), true);
  assert.equal(/function getInstallGuideCopy\(\)/.test(app), true);
  assert.equal(/install\.\$\{platform\}/.test(app), true);
  assert.equal(/"ios\.step1"/.test(i18nSource), true);
  assert.equal(/function requestPwaUpdate\(\)/.test(app), true);
  assert.equal(/state\.installPrompt = null;[\s\S]*?syncInstallButton\(\);[\s\S]*?await installPrompt\.prompt\(\)/.test(app), true);
  assert.equal(/id="installGuideContent"/.test(html), true);
  assert.equal(/iOS, installation happens inside Safari/.test(i18nSource), true);
  assert.equal(/const CACHE_NAME = "istgahyab-v\d+-[0-9a-f]{12}";/.test(serviceWorker), true);
});

test("the approved 3.0.0 release notes are present and localized", () => {
  const notes = [
    "بهبود و اصلاح و رفع مشکلات بنیادی",
    "اعمال و اصلاح فنی و عملکردی پروژه",
    "اعمال پیشنهادات و انتقادات کاربران!",
    "افزودن باگ های بیشتر برای رفع کردن!",
  ];
  notes.forEach((note) => assert.equal(html.includes(`<li>${note}</li>`), true));
  assert.equal(i18nSource.includes('"رفع مشکلات جزئی جستجو و مسیریابی": "Fixed minor search and route-planning issues"'), true);
  assert.equal(i18nSource.includes('"رفع مشکلات جزئی جستجو و مسیریابی": "إصلاح مشكلات طفيفة في البحث والتخطيط للمسارات"'), true);
  assert.equal(i18nSource.includes('"رفع مشکلات جزئی جستجو و مسیریابی": "Arama ve rota planlamadaki küçük sorunlar giderildi"'), true);
});

test("mobile navigation includes map access and external map references have explicit actions", () => {
  assert.equal(/data-nav="map"[\s\S]*?data-i18n="nav\.map"/.test(html), true);
  assert.equal(/class="extra-map-link-button"/.test(app), true);
  assert.equal(/\.more-section-icon\s*\{[\s\S]*?color:\s*#16834d !important/.test(redesignCss), true);
  assert.equal(/page-loader-minimal/.test(app), true);
  assert.equal(/\.page-loader-spinner\s*\{[\s\S]*?page-loader-spin/.test(css), true);
});

test("the final visual pass reserves green for route completion and removes field outlines", () => {
  assert.equal(/\.journey-remaining\s*\{[\s\S]*?color:\s*#50677b[\s\S]*?background:\s*#edf2f5/.test(redesignCss), true);
  assert.equal(/\.journey-remaining\.is-close,\s*\.journey-remaining\.is-arrived\s*\{[\s\S]*?color:\s*#167746/.test(redesignCss), true);
  assert.equal(/:where\(input, textarea, select\):focus,[\s\S]*?outline:\s*none !important;/.test(redesignCss), true);
  assert.equal(/\.section-caption\s*\{ text-align:\s*center; \}/.test(redesignCss), true);
  assert.equal(/\.more-section\s*\{ background:\s*#fff !important; \}/.test(redesignCss), true);
  assert.equal(/\.header-nav-item\.is-active,[\s\S]*?color:\s*#fff !important;/.test(redesignCss), true);
  assert.equal(/\.line-option\s*\{[\s\S]*?display:\s*flex;[\s\S]*?border:\s*0 !important;/.test(redesignCss), true);
  assert.equal(/\.line-selector-grid\s*\{ grid-template-columns:\s*minmax\(0, 1fr\) !important; gap:\s*9px; \}/.test(redesignCss), true);
});

test("route timing includes a 30-second per-stop addition, transfer buffers, then rounds upward", () => {
  assert.equal(/ROUTE_STOP_BUFFER_MINUTES: 0\.5/.test(runtime), true);
  assert.equal(/ROUTE_TRANSFER_BUFFER_MINUTES: 1/.test(runtime), true);
  assert.equal(/return 2\.6 \+ stopBufferMinutes;/.test(appRoutingSource), true);
  assert.equal(/return 2\.15 \+ stopBufferMinutes;/.test(appRoutingSource), true);
  assert.equal(/return 1\.9 \+ stopBufferMinutes;/.test(appRoutingSource), true);
  assert.equal(/return 1\.75 \+ stopBufferMinutes;/.test(appRoutingSource), true);
  assert.equal(/function getConservativeRouteMinutes\(routeCost\)/.test(app), true);
  assert.equal(/Math\.ceil\(baseCost\)/.test(appRoutingSource), true);
  assert.equal(/transferWeight \+ transferBufferMinutes/.test(appRoutingSource), true);
  assert.equal(/function applyTimetableTiming\(routeResult\)/.test(app), true);
  assert.equal(/reliabilityBufferMinutes: routeResult\.totalStops \* ROUTE_STOP_BUFFER_MINUTES/.test(app), true);
  assert.equal(/getRouteTravelMinutes\(line\)/.test(app), true);
});

test("station search ranks exact and prefix matches consistently across all station selectors", () => {
  assert.equal(/function rankStations\(stations, query\)/.test(app), true);
  assert.equal(/const results = rankStations\(state\.data\.activeStationsList/.test(app), true);
  assert.equal(/const stations = rankStations\(state\.data\.stationsList\.filter\(stationPassesFacilityFilters\), query\);/.test(app), true);
  assert.equal(/const rankedStations = rankStations\(getUniqueLineStations\(state\.data\.lines\[lineNumber\]\), safeQuery\);/.test(app), true);
  assert.equal(/function renderStationDirectory\(stations, query = ""\)/.test(app), true);
  assert.equal(/class="card detail-sections-pair"/.test(appStationRendererSource), true);
  assert.equal(/fa-arrow-left directional-arrow/.test(html), true);
  assert.equal(/\.detail-sections-pair \{[\s\S]*?gap:\s*0;[\s\S]*?background:\s*var\(--surface\)/.test(redesignCss), true);
});

test("line directories retain declared stations when a source graph relation is incomplete", () => {
  assert.equal(/const disconnectedStations = Object\.values\(stationMap\)/.test(appDataSource), true);
  assert.equal(/station\.lines\.includes\(lineNumber\) && !orderedNames\.has\(station\.name\)/.test(appDataSource), true);
  assert.equal(/\[\.\.\.\(lineData\?\.main \|\| \[\]\), \.\.\.\(lineData\?\.branch \|\| \[\]\)\]/.test(appDataSource), true);
});

test("the timeline content does not receive a hover surface treatment", () => {
  assert.equal(/\/\* A station row stays visually stable;/.test(redesignCss), true);
  assert.equal(/\.journey-station:hover \.journey-station-content,[\s\S]*?background:\s*transparent !important;/.test(redesignCss), true);
  assert.equal(/\.journey-station:hover \.journey-station-content,[\s\S]*?transition:\s*none !important;/.test(redesignCss), true);
});

test("route results expose a last-train notice and persist a compact accuracy rating", () => {
  assert.equal(/ROUTE_ACCURACY_STORAGE_KEY: "istgahyab-route-accuracy-v1"/.test(runtime), true);
  assert.equal(/function getRouteLastTrainNotice\(\)/.test(app), true);
  assert.equal(/class="route-last-train-notice"/.test(appRouteRendererSource), true);
  assert.equal(/data-action="rate-route-accuracy"/.test(appRouteRendererSource), true);
  assert.equal(/function saveRouteAccuracyRating\(rating\)/.test(app), true);
  assert.equal(/route\.accuracyPrompt/.test(appRouteRendererSource), true);
  assert.equal(/\.route-accuracy-feedback/.test(css), true);
});

test("long transfer routes expose a persisted preference without offering duplicate choices", () => {
  assert.equal(/ROUTE_PREFERENCE_STORAGE_KEY: "istgahyab-route-preference-v1"/.test(runtime), true);
  assert.equal(/const storedRoutePreference = safeStorageGet\(ROUTE_PREFERENCE_STORAGE_KEY\);/.test(app), true);
  assert.equal(/const state = APP_STATE\.createInitialAppState\(\{/.test(app), true);
  assert.equal(/routePreference: storedRoutePreference/.test(app), true);
  assert.equal(/case "set-route-preference":/.test(app), true);
  assert.equal(/function shouldOfferRouteChoice\(\)/.test(app), true);
  assert.equal(/state\.routeResult\.transferCount > 0/.test(app), true);
  assert.equal(/state\.routeResult\.totalStops >= 8/.test(app), true);
  assert.equal(/settings\.routePreference/.test(app), true);
  assert.equal(/\.route-preference-options/.test(css), true);
});

test("release notes and metadata have explicit RTL layout and crawlable app identity", () => {
  assert.equal(/:root\[dir="rtl"\] \.release-notes-panel \{ direction: rtl; \}/.test(css), true);
  assert.equal(/:root\[dir="rtl"\] \.release-notes-panel li \{ padding-right: 16px;/.test(css), true);
  assert.equal(/property="og:image"/.test(html), true);
  assert.equal(/hreflang="fa"/.test(html) && /hreflang="ar"/.test(html) && /hreflang="en"/.test(html) && /hreflang="tr"/.test(html), true);
  assert.equal(/"@type": "BreadcrumbList"/.test(appSeoSource), true);
  assert.equal(/name="application-name" content="ایستگاه یاب"/.test(html), true);
  assert.equal(/<h1>ایستگاه یاب<\/h1>/.test(html), true);
  assert.equal(/"@type":"WebSite"/.test(html), true);
  assert.equal(/"@type":"WebApplication"/.test(html), true);
  assert.equal((html.match(/"integrity":"sha384-/g) || []).length, 18);
  assert.equal(/app-storage\.js\?v=2\.6\.1-r1/.test(html), true);
  assert.equal(/app-state\.js\?v=2\.6\.1-r1/.test(html), true);
  assert.equal(/app-storage\.js\?v=2\.6\.1-r1/.test(serviceWorker), true);
  assert.equal(/app-state\.js\?v=2\.6\.1-r1/.test(serviceWorker), true);
  assert.equal(/app-data\.js\?v=2\.6\.1-r1/.test(html), true);
  assert.equal(/app-search\.js\?v=2\.6\.1-r1/.test(html), true);
  assert.equal(/app-routing\.js\?v=2\.6\.1-r1/.test(html), true);
  assert.equal(/app-navigation\.js\?v=2\.6\.1-r1/.test(html), true);
  assert.equal(/app-seo\.js\?v=3\.0\.0-r2/.test(html), true);
  assert.equal(/app-directory-renderer\.js\?v=2\.6\.1-r1/.test(html), true);
  assert.equal(/app-station-renderer\.js\?v=2\.6\.1-r1/.test(html), true);
  assert.equal(/app-route-renderer\.js\?v=3\.0\.0-r2/.test(html), true);
  assert.equal(/app-ui-controller\.js\?v=3\.0\.0-r1/.test(html), true);
  assert.equal(/app-data\.js\?v=2\.6\.1-r1/.test(serviceWorker), true);
  assert.equal(/app-search\.js\?v=2\.6\.1-r1/.test(serviceWorker), true);
  assert.equal(/app-routing\.js\?v=2\.6\.1-r1/.test(serviceWorker), true);
  assert.equal(/app-navigation\.js\?v=2\.6\.1-r1/.test(serviceWorker), true);
  assert.equal(/app-seo\.js\?v=3\.0\.0-r2/.test(serviceWorker), true);
  assert.equal(/app-directory-renderer\.js\?v=2\.6\.1-r1/.test(serviceWorker), true);
  assert.equal(/app-station-renderer\.js\?v=2\.6\.1-r1/.test(serviceWorker), true);
  assert.equal(/app-route-renderer\.js\?v=3\.0\.0-r2/.test(serviceWorker), true);
  assert.equal(/app-ui-controller\.js\?v=3\.0\.0-r1/.test(serviceWorker), true);
  assert.equal(/offline-data\.js\?v=2\.5\.1-r1/.test(html), true);
  assert.equal(/offline-data\.js\?v=2\.5\.1-r1/.test(serviceWorker), true);
  assert.equal(/route-timing\.js\?v=3\.0\.0-r2/.test(html), true);
  assert.equal(/route-timing\.js\?v=3\.0\.0-r2/.test(serviceWorker), true);
  assert.equal(/const useSri = \/\^https\?:\$\/\.test\(location\.protocol\)/.test(html), true);
  assert.equal(/window\.history\.pushState\(null, "", `\$\{url\.pathname\}\$\{url\.search\}`\)/.test(app), true);
  assert.equal(/theme_color": "#d97018"/.test(manifest), true);
});

test("station detail metadata canonicalizes to the crawlable station landing page", () => {
  assert.equal(/function getStationSeoPath\(cityId, stationId\)/.test(app), true);
  assert.equal(/return APP_SEO\.getStationSeoPath\(cityId, stationId\);/.test(app), true);
  assert.equal(/function getPublicPageUrl\(\{ page = "route"/.test(appSeoSource), true);
  assert.equal(/setMetaContent\(documentRef, 'meta\[name="twitter:title"\]'/.test(appSeoSource), true);
  assert.equal(/setMetaContent\(documentRef, 'meta\[name="twitter:description"\]'/.test(appSeoSource), true);
  assert.equal(/address: station\.address/.test(appSeoSource), true);
  assert.equal(/"@type": isBusNetwork \? "BusStation" : "TrainStation"/.test(appSeoSource), true);
});

test("static city maps use the original network image and cached city images", () => {
  assert.equal(app.includes('<img src="./data/map.png"'), true);
  assert.equal(app.includes('function renderSchematicMap()'), false);
  assert.equal(/esfahan: \{[^\n]*hasMap: true, mapSrc: "\.\/assets\/images\/optimized\/esfahan-metro-map\.webp"/.test(runtime), true);
  assert.equal(/shiraz: \{[^\n]*hasMap: true, mapSrc: "\.\/assets\/images\/optimized\/shiraz-metro-map\.webp"/.test(runtime), true);
  assert.equal(app.includes('function renderMapUnavailable()'), true);
  assert.equal(/cacheFirst\(event\.request\)/.test(serviceWorker), true);
  assert.equal(/Promise\.allSettled/.test(serviceWorker), true);
  assert.equal(serviceWorker.includes('"./data/map.png"'), false);
  assert.equal(serviceWorker.includes('"./sitemap.xml"'), false);
});

test("the new circular brand asset drives install icons, loading, and post-city release notes", () => {
  assert.equal(/assets\/images\/icons\/icon-192\.png/.test(manifest), true);
  assert.equal(/assets\/images\/metrooo\.png/.test(app), true);
  assert.equal(/\.brand-loader-orbit \{/.test(css), true);
  assert.equal(/queueReleaseNotes\(\);\s*requestRender\(/.test(app), true);
  assert.equal(/release-notes-version/.test(html), false);
  assert.equal(/class="release-notes-head"/.test(html), true);
  assert.equal(/>خطوط مترو<\/span>/.test(html), true);
  assert.equal(/metro\.tehran\.ir/.test(app), true);
  assert.equal(/more\("disclaimer"\)/.test(app), true);
});

test("brand assets and release notes use the bundled icon font without accessibility controls", () => {
  assert.equal(/route-install-hint-icon i \{ color: #fff; font-size: 1\.08rem; \}/.test(css), true);
  assert.equal(/assets\/fonts\/fontawesome\/css\/all\.min\.css/.test(html), true);
  assert.equal(/rel="preload" href="\.\/assets\/fonts\/fontawesome\/webfonts\/fa-solid-900\.woff2"/.test(html), false);
  assert.equal(/class="release-notes-icon" aria-hidden="true"><i class="fa-solid fa-bullhorn"/.test(html), true);
  assert.equal(/\.fa-bullhorn\{--fa:"\\f0a1"\}/.test(readFileSync(new URL("../assets/fonts/fontawesome/css/all.min.css", import.meta.url), "utf8")), true);
  assert.equal(/Font Awesome 6 Free/.test(css), false);
  assert.equal(/release-notes-icon i::before/.test(css), false);
  assert.equal(/۰۲۱۸۸۷۴۰۱۶۳ و ۰۲۱۸۸۷۴۰۱۶۶/.test(app), false);
});

test("route station selection exposes complete line filters and avoids legacy detail blocks", () => {
  assert.equal(/sheetLineFilter: "all"/.test(appStateSource), true);
  assert.equal(/function renderSheetLineFilters\(\)/.test(app), true);
  assert.equal(/data-action="filter-sheet-line"/.test(app), true);
  assert.equal(/\.filter\(\(station\) => state\.sheetLineFilter === "all" \|\| station\.lines\.some/.test(app), true);
  const routeSheet = app.slice(app.indexOf("function renderSheet()"), app.indexOf("function renderSheetSavedShortcuts()"));
  assert.equal(/results\.slice\(0, 80\)/.test(routeSheet), true);
  assert.equal(/sheet\.showingFirstResults/.test(routeSheet), true);
  assert.equal(/detail-overview-grid/.test(app), false);
  assert.equal(/detail-ribbon-text/.test(app), false);
  assert.equal(/route-strip/.test(app), false);
  assert.equal(/route-overview-journey/.test(app), false);
  assert.equal(/line-service-status/.test(app), false);
});

test("station facility filters are mutually exclusive and route wait time is humanized", () => {
  assert.equal(/stationFacilityFilter: null/.test(appStateSource), true);
  assert.equal(/case "set-station-facility-filter"/.test(app), true);
  assert.equal(/state\.stationFacilityFilter = state\.stationFacilityFilter === facility \? null : facility;/.test(app), true);
  assert.equal(/formatMinutes\(minutes\)/.test(app), true);
  assert.equal(/accessibility-fab/.test(app), false);
  assert.equal(/\.station-quick-modal\.is-hidden \{[^}]*visibility: hidden/s.test(css), true);
  assert.equal(/route-service-warning/.test(appRouteRendererSource), true);
  assert.equal(/minutes > 90/.test(app), true);
});

test("route sheets keep line identity while removing verbose station addresses", () => {
  const sheetRenderer = app.slice(app.indexOf("function renderSheet()"), app.indexOf("function renderSheetSavedShortcuts()"));
  assert.equal(/function renderSheetSavedShortcuts\(\)/.test(app), true);
  assert.equal(/class="sheet-item-line"/.test(app), true);
  assert.equal(/sheet-item-interchange-icon/.test(app), true);
  assert.equal(/<small>\$\{station\.address/.test(sheetRenderer), false);
  assert.equal(/class="sheet-saved-station/.test(app), true);
  assert.equal(/\.sheet-saved-station:disabled/.test(css), true);
  assert.equal(/setRouteStation\(selectionTarget, target\.dataset\.station\)/.test(app), true);
  assert.equal(/\.sheet-line-filter-row \{[^}]*z-index:\s*3/s.test(css), true);
  assert.equal(/\.journey-station-info \{[^}]*color:\s*#fff[^}]*background:\s*var\(--accent-strong\)/s.test(css), true);
  assert.equal(/\.contact-placeholder a \{[^}]*color:\s*var\(--text\)/s.test(css), true);
});

test("route and station actions resolve encoded values to canonical station keys", () => {
  assert.equal(/function resolveStationKey\(value\)/.test(app), true);
  assert.equal(/candidate\.replaceAll\("\+", " "\)/.test(appDataSource), true);
  assert.equal(/APP_NAVIGATION\.parseLocation\(\{/.test(app), true);
  assert.equal(/cleanHash\.startsWith\("station\/"\)/.test(appNavigationSource), true);
  assert.equal(/if \(!setRouteStation\("from", state\.detailStation\)\) return;/.test(app), true);
  assert.equal(/if \(!setRouteStation\("to", state\.detailStation\)\) return;/.test(app), true);
  assert.equal(/stationLookup,/.test(appDataSource), true);
});

test("saved stations have enforceable local limits and editable controls", () => {
  assert.equal(/if \(target\.dataset\.station && !target\.dataset\.action\)/.test(app), true);
  assert.equal(/state\.favoriteStations\.length >= 3/.test(app), true);
  assert.equal(/function removeFavoriteStation\(stationName\)/.test(app), true);
  assert.equal(/function clearStationShortcut\(shortcut\)/.test(app), true);
  assert.equal(/data-action="pick-saved-station"/.test(app), true);
  assert.equal(/data-action="remove-favorite-station"/.test(app), true);
  assert.equal(/data-action="clear-station-shortcut"/.test(app), true);
  assert.equal(/more\("savedStationsHelp"\)/.test(app), true);
});

test("route sharing feedback is durable and journey controls are compact", () => {
  assert.equal(/tone === "success" \? 10000 : 5000/.test(app), true);
  assert.equal(/state\.routeFeedback && state\.routeFeedback\.tone !== "success"/.test(appRouteRendererSource), true);
  assert.equal(/class="journey-boarded-icon"/.test(appRouteRendererSource), true);
  assert.equal(/\.detail-actions-grid \{ margin-top: 14px; padding-top: 13px; border-top: 1px solid var\(--surface-border\); \}/.test(css), true);
  assert.equal(/\.route-share-nut\.is-hidden \{[\s\S]*?display:\s*flex !important[\s\S]*?visibility:\s*hidden/s.test(redesignCss), true);
});

test("empty route guidance and sheet motion retain the app visual language", () => {
  assert.equal(/function renderRouteEmptyState\(/.test(appRouteRendererSource), true);
  assert.equal(/class="route-empty-mark"/.test(appRouteRendererSource), true);
  assert.equal(/\.journey-transfer \{[^}]*border:\s*0[^}]*background:\s*transparent/s.test(css), true);
  assert.equal(/animation-iteration-count:\s*5/.test(css), true);
  assert.equal(/\.sheet-panel \{[^}]*transition:/s.test(css), true);
  assert.equal(/\.sheet\.is-hidden \{[^}]*opacity:\s*0/s.test(css), true);
});

test("journey alerts, local saved stations, and the footer version use the current interaction model", () => {
  assert.equal(/data-action="mark-boarded"/.test(appRouteRendererSource), true);
  assert.equal(/سوار اولین ایستگاه شدم/.test(appRouteRendererSource), true);
  assert.equal(/function syncJourneyAlerts\(\)/.test(app), true);
  assert.equal(/showJourneyNutbar/.test(app), true);
  assert.equal(/route-history-meta/.test(app), false);
  assert.equal(/FAVORITE_STATIONS_STORAGE_KEY/.test(app), true);
  assert.equal(/HOME_STATION_STORAGE_KEY/.test(app), true);
  assert.equal(/نسخه ۳\.۰\.۰/.test(html), true);
  assert.equal(/footer-station-directory/.test(html), false);
  assert.equal(/waitEstimate\?\.afterHours/.test(appRouteRendererSource), true);
  assert.equal(/station-quick-actions">\s*<button[^>]*data-action="set-from-station"/s.test(app), false);
  assert.equal(/\.directional-arrow\s*\{\s*transform:\s*scaleX\(-1\)/.test(css), true);
  assert.equal(/\.bottom-nav,\s*\.bottom-nav\.is-compact \{[^}]*transition:\s*none !important/s.test(redesignCss), true);
  assert.equal(/\.app-footer \.footer-development \{[^}]*display:\s*inline-flex[^}]*white-space:\s*nowrap/s.test(redesignCss), true);
  assert.equal(/\.app-footer \.footer-development > span,\s*\.app-footer \.footer-development > a \{[^}]*display:\s*inline/s.test(redesignCss), true);
});

test("journey alerts stay in-app and route timeline remains visually connected", () => {
  assert.equal(/Notification\.requestPermission/.test(app), false);
  assert.equal(/new Notification\(/.test(app), false);
  assert.equal(/\.journey-transfer \{[^}]*border:\s*0[^}]*border-top:\s*1px solid var\(--accent-strong\)/s.test(css), true);
  assert.equal(/\.route-overview \.summary-box \{[^}]*min-height:\s*44px/s.test(css), true);
  assert.equal(/\.journey-station-rail::before \{[^}]*bottom:\s*-8px/s.test(css), true);
});

test("offline storage can be managed without duplicating saved stations on the route page", () => {
  assert.equal(/function renderSavedRouteShortcuts\(\)/.test(app), false);
  assert.equal(/route-saved-card/.test(app), false);
  assert.equal(/data-action="clear-offline-storage"/.test(app), true);
  assert.equal(/function clearOfflineStorage\(\)/.test(app), true);
  assert.equal(/\.line-station-arrow \{[^}]*place-items:\s*center/s.test(css), true);
  assert.equal(/\.line-station-item \{[^}]*margin-block:\s*10px/s.test(css), true);
});

test("invalid hashes are isolated to the hero and the station sheet stays above mobile keyboards", () => {
  assert.equal(/APP_PAGES: new Set\(\["home", "route", "smart-route", "stations", "lines", "map", "more"\]\)/.test(runtime), true);
  assert.equal(/if \(!pages\?\.has\(page\)\) return \{ \.\.\.emptyResult, page: "not-found", detailOrigin: "not-found", isNotFound: true \};/.test(appNavigationSource), true);
  assert.equal(/if \(route\.isNotFound\) \{[^}]*state\.currentPage = "not-found"/s.test(app), true);
  assert.equal(/case "not-found":\s*dom\.viewRoot\.innerHTML = renderUnknownHashPage\(\);/s.test(app), true);
  assert.equal(/function renderUnknownHashPage\(\) \{\s*return renderHomeHero\(\);\s*\}/s.test(app), true);
  assert.equal(/مسیر خاصی برای مبدا و مقصد مشخص شده وجود ندارد\./.test(appRouteRendererSource), true);
  assert.equal(/route-empty-steps/.test(app), false);
  assert.equal(/function syncSheetViewport\(\)/.test(app), true);
  assert.equal(/window\.visualViewport\?\.addEventListener\("resize", syncSheetViewport/.test(app), true);
  assert.equal(/\.sheet-panel \{ height:\s*min\(82vh, 760px\); \}/.test(css), true);
  assert.equal(/\.sheet-panel \{[^}]*bottom:\s*var\(--sheet-keyboard-offset\)[^}]*max-height:/s.test(css), true);
});

test("internationalization, normalized station search, and gesture-safe haptics use shared utilities", () => {
  assert.equal(/"src":"\.\/i18n\.js\?v=3\.0\.0-r5&h=[0-9a-f]{16}"/.test(html), true);
  assert.equal(/"src":"\.\/haptics\.js\?v=2\.4\.1&h=[0-9a-f]{16}"/.test(html), true);
  assert.equal(/"src":"\.\/app-runtime\.js\?v=3\.0\.0-r1&h=[0-9a-f]{16}"/.test(html), true);
  assert.equal(/"src":"\.\/app-storage\.js\?v=2\.6\.1-r1&h=[0-9a-f]{16}"/.test(html), true);
  assert.equal(/"src":"\.\/app-state\.js\?v=2\.6\.1-r1&h=[0-9a-f]{16}"/.test(html), true);
  assert.equal(/const I18N = window\.ISTGAHYAB_I18N;/.test(app), true);
  assert.equal(/const HAPTICS = window\.ISTGAHYAB_HAPTICS;/.test(app), true);
  assert.equal(/const APP_RUNTIME = window\.ISTGAHYAB_APP_RUNTIME;/.test(app), true);
  assert.equal(/const APP_STORAGE = window\.ISTGAHYAB_APP_STORAGE;/.test(app), true);
  assert.equal(/const APP_STATE = window\.ISTGAHYAB_APP_STATE;/.test(app), true);
  assert.equal(/const APP_DATA = window\.ISTGAHYAB_APP_DATA;/.test(app), true);
  assert.equal(/const APP_SEARCH = window\.ISTGAHYAB_APP_SEARCH;/.test(app), true);
  assert.equal(/const APP_ROUTING = window\.ISTGAHYAB_APP_ROUTING;/.test(app), true);
  assert.equal(/const storedLocale = STARTUP_LOCALE \|\| savedLocale;/.test(app), true);
  assert.equal(/state\.locale = storedLocale;/.test(app), true);
  assert.equal(/if \(state\.locale\) \{\s*applyAppLocale\(state\.locale/s.test(app), true);
  assert.equal(/function renderLanguagePicker\(\)/.test(app), true);
  assert.equal(/if \(!state\.locale\) \{\s*renderLanguagePicker\(\);/s.test(app), true);
  assert.equal(/function applyAppLocale\(/.test(app), true);
  assert.equal(/HAPTICS\.triggerHapticFeedback\("success"\)/.test(app), true);
  assert.equal(/function emitDestinationAlert\(\) \{\s*if \(document\.visibilityState === "visible"\) HAPTICS\.triggerHapticFeedback\("routeStep"\)/s.test(app), true);
  assert.equal(/navigator\.vibrate/.test(app), false);
  assert.equal(/i18n\.matchesSearch\(getSearchIndex\(station, i18n\), query\)/.test(appSearchSource), true);
  assert.equal(/I18N\.sanitizeSearchInput\(event\.target\.value\)/.test(app), true);
  assert.equal(/sandbox="allow-scripts allow-same-origin" referrerpolicy="strict-origin-when-cross-origin"/.test(app), true);
  assert.equal(/normalized\.searchIndex = i18n\.buildSearchIndex/.test(appDataSource), true);
  for (const asset of ["i18n.js?v=3.0.0-r5", "haptics.js?v=2.4.1", "app-runtime.js?v=3.0.0-r1", "app-storage.js?v=2.6.1-r1", "app-state.js?v=2.6.1-r1", "app-data.js?v=2.6.1-r1", "app-search.js?v=2.6.1-r1", "app-routing.js?v=2.6.1-r1"]) {
    assert.equal(serviceWorker.includes(`"./${asset}&h=`), true);
  }
});

test("security boundaries sanitize dynamic sinks and tolerate poisoned client storage", () => {
  assert.equal(/function safeStorageGet\(key\)/.test(runtime), true);
  assert.equal(/function safeStorageSet\(key, value\)/.test(runtime), true);
  assert.equal(/function safeStorageRemove\(key\)/.test(runtime), true);
  assert.equal(/function readStoredJson\(/.test(app), false);
  assert.equal(/const \{ scopedKey, cityScopedKey, readJson, writeJson \} = APP_STORAGE;/.test(app), true);
  assert.equal(/return parsed && typeof parsed === "object" && !Array\.isArray\(parsed\) \? parsed : fallback;/.test(readFileSync(new URL("../app-storage.js", import.meta.url), "utf8")), true);
  assert.equal(/function sanitizeStationIdentifier\(value\)/.test(app), true);
  assert.equal(/\.slice\(0, 120\);/.test(appDataSource), true);
  assert.equal(/function sanitizeCssColor\(value, fallback = "var\(--accent\)"\)/.test(app), true);
  assert.equal(/\^#\[0-9a-f\]\{3,8\}\$\/i\.test\(color\)/.test(app), true);
  assert.equal(/script-src-attr 'none'/.test(html), true);
  assert.equal(/worker-src 'self'/.test(html), true);
  assert.equal(/manifest-src 'self'/.test(html), true);
  assert.equal(/media-src 'self'/.test(html), true);
});
