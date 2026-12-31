/* Renders station-directory and line-explorer markup from an explicit application context. */
(function registerIstgahyabDirectoryRenderer(global) {
  "use strict";

  function renderEndpointPair({ state, escapeHtml }, config) {
    if (state.cityId !== "tehran_bus") return `${escapeHtml(config.endpointsFa[0])} — ${escapeHtml(config.endpointsFa[1])}`;
    return `<span lang="fa" dir="rtl" data-preserve-language-name>${escapeHtml(config.endpointsFa[0])}</span> — <span lang="fa" dir="rtl" data-preserve-language-name>${escapeHtml(config.endpointsFa[1])}</span>`;
  }

  function renderStationsPage(context) {
    const { state, I18N, CITY_CONFIG, escapeHtml, getTransportLabel } = context;
    const showFacilityFilters = CITY_CONFIG[state.cityId]?.transport !== "bus";
    const regularHelp = ({
      fa: "برای مشاهده ایستگاه‌های اتوبوس عادی، نام ایستگاه را جستجو کنید.",
      ar: "ابحث عن اسم محطة الحافلة العادية لعرضها.",
      en: "Search for a regular bus stop by name.",
      tr: "Normal otobüs durağını adıyla arayın.",
    })[state.locale] || "برای مشاهده ایستگاه‌های اتوبوس عادی، نام ایستگاه را جستجو کنید.";
    return `
      <section class="directory-intro">
        <h1 class="section-title">${escapeHtml(I18N.t("station.directoryTitle", { transport: getTransportLabel() }))}</h1>
        <p class="section-caption">${escapeHtml(state.cityId === "tehran_bus" && state.roadMode === "bus" ? regularHelp : "ایستگاه موردنظر را جستجو کنید یا از میان خطوط انتخاب کنید.")}</p>
      </section>
      <section class="stations-search-card">
        <label class="search-box search-box-rich">
          <span class="search-box-icon"><i class="fa-solid fa-magnifying-glass"></i></span>
          <input id="stationsSearchInput" type="search" placeholder="${escapeHtml(I18N.t("search.stationPlaceholder"))}" aria-label="${escapeHtml(I18N.t("search.station"))}" />
        </label>
        ${showFacilityFilters ? renderFacilityFilters(context) : ""}
      </section>
      <section class="station-directory" id="stationsList">
        ${state.cityId === "tehran_bus" && state.roadMode === "bus" ? "" : renderStationDirectory(context, state.data.stationsList)}
      </section>
    `;
  }

  function renderFacilityFilters({ state }) {
    const filters = [
      ["elevator", "fa-elevator", "آسانسور"],
      ["wc", "fa-restroom", "سرویس بهداشتی"],
      ["atm", "fa-building-columns", "خودپرداز"],
      ["bicycleParking", "fa-bicycle", "پارکینگ دوچرخه"],
      ["prayerRoom", "fa-person-praying", "نمازخانه"],
      ["cleanFood", "fa-mug-saucer", "بوفه"],
    ];
    return `<div class="station-filter-row" role="group" aria-label="فیلتر امکانات ایستگاه">${filters.map(([facility, icon, label]) => `
      <button class="station-filter-button ${state.stationFacilityFilter === facility ? "is-active" : ""}" type="button" data-action="set-station-facility-filter" data-facility="${facility}" aria-pressed="${state.stationFacilityFilter === facility}"><i class="fa-solid ${icon}"></i><span>${label}</span></button>
    `).join("")}</div>`;
  }

  function renderStationDirectory(context, stations, query = "") {
    const {
      state, I18N, lineConfig, escapeHtml, stationPassesFacilityFilters,
      getUniqueLineStations, rankStations, isMobileViewport, getLineColor,
    } = context;
    const matchingNames = new Set(stations.filter(stationPassesFacilityFilters).map((station) => station.name));

    return Object.entries(lineConfig)
      .filter(([, config]) => state.cityId !== "tehran_bus" || config.type === state.roadMode)
      .map(([lineNumber, config]) => {
        const lineStations = rankStations(getUniqueLineStations(state.data.lines[lineNumber]).filter((station) => matchingNames.has(station.name)), query);
        if (!lineStations.length) return "";

        const mobileView = isMobileViewport();
        const isOpen = !mobileView || state.openStationLine === Number(lineNumber);
        const headTag = mobileView ? "button" : "div";
        const listId = `stationLineStations-${lineNumber}`;
        const headAttributes = mobileView ? `type="button" data-action="toggle-station-line" data-line="${lineNumber}" aria-expanded="${isOpen}" aria-controls="${listId}"` : "";
        const chevron = mobileView ? `<i class="fa-solid fa-angle-down station-line-group-chevron" aria-hidden="true"></i>` : "";
        return `
          <section class="station-line-group ${isOpen ? "is-open" : ""}" style="--line-color:${getLineColor(lineNumber)}">
            <${headTag} class="station-line-group-head" ${headAttributes}>
              <div>
                <span class="station-line-group-title"><span></span>${escapeHtml(config.name)}</span>
                <small>${renderEndpointPair(context, config)}</small>
              </div>
              ${chevron}
            </${headTag}>
            <label class="station-line-search-box">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="search" data-line-search="${lineNumber}" placeholder="جستجو در ${escapeHtml(config.name)}" aria-label="${escapeHtml(`${I18N.t("search.station")}: ${config.name}`)}" />
            </label>
            <div class="station-directory-list" id="${listId}">
              ${lineStations.map((station) => `
                <button class="station-directory-item" type="button" data-station="${escapeHtml(station.name)}">
                  <span class="station-directory-marker"></span>
                  <span class="station-directory-copy">
                    <strong ${state.cityId === "tehran_bus" ? 'lang="fa" dir="rtl" data-preserve-language-name' : ""}>${escapeHtml(station.fa)}</strong>
                    <small>${station.address ? escapeHtml(station.address) : renderLineBadgesInline(context, station.lines)}</small>
                  </span>
                  ${station.lines.length > 1 ? `<span class="station-directory-transfer"><i class="fa-solid fa-shuffle"></i></span>` : ""}
                  <i class="fa-solid fa-angle-left directional-arrow"></i>
                </button>
              `).join("")}
            </div>
          </section>
        `;
      })
      .join("");
  }

  function renderLinesPage(context) {
    const { state, I18N, fmt, lineConfig, escapeHtml, getTransportLabel, getLineColor, countUniqueLineStations, getUniqueLineStations, toFaDigits, busCatalogCopy } = context;
    const text = linesCopy(state.locale);
    const lineNumbers = Object.keys(lineConfig).filter((number) => state.cityId !== "tehran_bus" || lineConfig[number].type === state.roadMode);
    const isSingleLine = lineNumbers.length === 1;
    const selectedLine = isSingleLine ? Number(lineNumbers[0]) : state.linesPreselected && Number.isInteger(state.selectedLine) && lineNumbers.includes(String(state.selectedLine)) ? state.selectedLine : null;
    const hasSelectedLine = selectedLine !== null;
    const line = hasSelectedLine ? lineConfig[selectedLine] : null;
    const lineData = hasSelectedLine ? state.data.lines[selectedLine] : null;
    const allStations = lineData ? getUniqueLineStations(lineData) : [];
    const interchangeCount = allStations.filter((station) => station.lines.length > 1).length;
    const totalStations = allStations.length;
    const branchCount = lineData?.branch.length || 0;
    const selectedDetail = hasSelectedLine ? renderSelectedLine(context, { lineNumber: selectedLine, line, lineData, totalStations, interchangeCount, branchCount }) : `
        <section class="card lines-empty-state">
          <h2 class="section-title">${escapeHtml(text.noLine)}</h2>
          <p class="section-caption">${escapeHtml(text.noLineHelp)}</p>
        </section>`;

    return `
      ${state.cityId === "tehran_bus" ? `<section class="card lines-overview-card"><h2 class="section-title">${escapeHtml(busCatalogCopy.title)} / ${escapeHtml(busCatalogCopy.brt)}</h2><div class="road-mode-picker" role="group" aria-label="${escapeHtml(busCatalogCopy.title)} / ${escapeHtml(busCatalogCopy.brt)}"><button type="button" data-action="set-road-mode" data-mode="bus" aria-pressed="${state.roadMode === "bus"}">${escapeHtml(busCatalogCopy.title)}</button><button type="button" data-action="set-road-mode" data-mode="brt" aria-pressed="${state.roadMode === "brt"}">${escapeHtml(busCatalogCopy.brt)}</button></div><p class="section-caption">${escapeHtml(busCatalogCopy.help)}</p>${state.regularBusLoadError ? `<p role="alert">${escapeHtml(busCatalogCopy.error)}</p>` : ""}</section>` : ""}
      ${state.cityId === "tehran_bus" && hasSelectedLine ? selectedDetail : ""}
      <section class="card lines-overview-card">
        <div class="section-header section-header-stack">
          <div>
            <h1 class="section-title">${escapeHtml(text.linesTitle(getTransportLabel()))}</h1>
            ${isSingleLine ? "" : `<p class="section-caption">${escapeHtml(text.selectLine)}</p>`}
          </div>
          <button class="small-button tone-button" type="button" data-nav="map">
            <i class="fa-solid fa-map-location-dot"></i>
            ${escapeHtml(text.map)}
          </button>
        </div>
        ${state.cityId === "tehran_bus" ? `<label class="line-search-box"><span>${escapeHtml(I18N.t("lines.search"))}</span><input id="lineSearchInput" type="search" value="${escapeHtml(state.lineSearchQuery || "")}" placeholder="${escapeHtml(I18N.t("lines.searchHint"))}" /></label><p id="lineSearchStatus" class="section-caption" role="status" aria-live="polite"></p>` : ""}
        ${isSingleLine ? "" : `<div class="line-selector-grid">
          ${lineNumbers.map((lineNumber) => [lineNumber, lineConfig[lineNumber]]).map(([lineNumber, config]) => `
            <button class="line-option ${lineNumber == selectedLine ? "is-active" : ""}" type="button" data-action="select-line" data-line="${lineNumber}" data-line-search="${escapeHtml(`${lineNumber} ${config.name} ${config.endpointsFa.join(" ")}`)}" aria-pressed="${lineNumber == selectedLine}" style="--line-color:${getLineColor(lineNumber)}">
              <span class="line-option-symbol" aria-hidden="true"><i class="fa-solid ${state.cityId === "tehran_bus" ? "fa-bus" : "fa-train-subway"}"></i></span>
              <span class="line-option-content"><span class="line-option-badge">${escapeHtml(config.name)}</span><strong>${renderEndpointPair(context, config)}</strong><small>${escapeHtml(I18N.plural("plural.station", countUniqueLineStations(state.data.lines[lineNumber])))}</small></span>
              <i class="fa-solid fa-check line-option-check" aria-hidden="true"></i>
            </button>
          `).join("")}
        </div>`}
      </section>
      ${state.cityId === "tehran_bus" && hasSelectedLine ? "" : selectedDetail}
    `;
  }

  function renderSelectedLine(context, { lineNumber, line, lineData, totalStations, interchangeCount, branchCount }) {
    const { fmt, escapeHtml, getLineColor, toFaDigits, state } = context;
    const isBrt = state.cityId === "tehran_bus";
    const copy = brtCopy(state.locale);
    const text = linesCopy(state.locale);
    return `
      <section class="line-showcase" style="--line-color:${getLineColor(lineNumber)}">
        <div class="line-showcase-top">
          <div>
            <span class="hero-badge line-showcase-badge">${escapeHtml(isBrt ? line.type === "bus" ? copy.busCategory[line.category] || copy.regular : copy.category[line.category] : "شبکه روزانه شهر")}</span>
            <h2 class="detail-title line-showcase-title">${escapeHtml(line.name)}</h2>
            <p class="section-caption line-showcase-caption">${renderEndpointPair(context, line)}</p>
          </div>
          <div class="line-showcase-orb">${toFaDigits(lineNumber)}</div>
        </div>
        <div class="line-summary-grid">
          <div class="summary-box"><div class="summary-label">${escapeHtml(text.stationCount)}</div><div class="summary-value">${fmt.format(totalStations)}</div></div>
          <div class="summary-box"><div class="summary-label">${escapeHtml(text.transferStops)}</div><div class="summary-value">${fmt.format(interchangeCount)}</div></div>
          <div class="summary-box"><div class="summary-label">${escapeHtml(isBrt ? text.reverseStops : text.branchStops)}</div><div class="summary-value">${branchCount ? fmt.format(branchCount) : escapeHtml(text.none)}</div></div>
        </div>
        <div class="line-ribbon"><span class="line-ribbon-label" ${isBrt ? 'lang="fa" dir="rtl" data-preserve-language-name' : ""}>${escapeHtml(line.endpointsFa[0])}</span><span class="line-ribbon-track"></span><span class="line-ribbon-label" ${isBrt ? 'lang="fa" dir="rtl" data-preserve-language-name' : ""}>${escapeHtml(line.endpointsFa[1])}</span></div>
      </section>
      ${isBrt ? `<p class="section-caption" role="note">${escapeHtml(copy.snapshot)}</p>` : ""}
      ${renderLineRoute(context, isBrt ? copy.forward : text.mainRoute, lineData.main, lineNumber)}
      ${isBrt ? (lineData.branch.length ? renderLineRoute(context, copy.reverse, lineData.branch, lineNumber) : `<section class="card" role="note"><h3 class="section-title">${escapeHtml(copy.reverse)}</h3><p>${escapeHtml(copy.missing)}</p></section>`) : lineData.branch.length ? renderLineRoute(context, text.branchStops, lineData.branch, lineNumber, `${escapeHtml(line.branchPointFa)} ${escapeHtml(text.to)} ${escapeHtml(line.branchEndpointFa)}`) : ""}
    `;
  }

  function brtCopy(locale) {
    return ({
      fa: { forward: "رفت", reverse: "برگشت", regular: "اتوبوس عادی", busCategory: { regular: "اتوبوس عادی", feeder: "اتوبوس تغذیه‌کننده", express: "اتوبوس سریع", special: "اتوبوس ویژه" }, missing: "فهرست ایستگاه این جهت در منبع وجود ندارد.", snapshot: "مسیر و دسته‌بندی از snapshot ثبت‌شده است؛ ساعت فعالیت و وضعیت زنده مشخص نیست.", category: { main: "خط اصلی BRT", special: "خط ویژه BRT", night: "خط شبانه طبق منبع" } },
      ar: { forward: "ذهاب", reverse: "إياب", regular: "حافلة عادية", busCategory: { regular: "حافلة عادية", feeder: "حافلة رابط", express: "حافلة سريعة", special: "حافلة خاصة" }, missing: "لا توجد محطات لهذا الاتجاه في المصدر.", snapshot: "المسار والتصنيف من نسخة بيانات محفوظة؛ ساعات العمل والحالة المباشرة غير معروفتين.", category: { main: "خط BRT رئيسي", special: "خط BRT خاص", night: "خط ليلي حسب المصدر" } },
      en: { forward: "Outbound", reverse: "Inbound", regular: "Regular bus", busCategory: { regular: "Regular bus", feeder: "Feeder bus", express: "Express bus", special: "Special bus" }, missing: "No stops for this direction in the source.", snapshot: "Route and category come from a saved snapshot; operating hours and live status are unknown.", category: { main: "Main BRT", special: "Special BRT", night: "Night, per source" } },
      tr: { forward: "Gidiş", reverse: "Dönüş", regular: "Normal otobüs", busCategory: { regular: "Normal otobüs", feeder: "Besleme otobüsü", express: "Ekspres otobüs", special: "Özel otobüs" }, missing: "Kaynakta bu yönün durakları yok.", snapshot: "Güzergâh ve kategori kayıtlı verilerden gelir; çalışma saatleri ve canlı durum bilinmiyor.", category: { main: "Ana BRT", special: "Özel BRT", night: "Kaynağa göre gece hattı" } },
    })[locale] || ({ forward: "رفت", reverse: "برگشت", regular: "اتوبوس عادی", busCategory: { regular: "اتوبوس عادی", feeder: "اتوبوس تغذیه‌کننده", express: "اتوبوس سریع", special: "اتوبوس ویژه" }, missing: "فهرست ایستگاه این جهت در منبع وجود ندارد.", snapshot: "مسیر و دسته‌بندی از snapshot ثبت‌شده است؛ ساعت فعالیت و وضعیت زنده مشخص نیست.", category: { main: "خط اصلی BRT", special: "خط ویژه BRT", night: "خط شبانه طبق منبع" } });
  }

  function linesCopy(locale) {
    return ({
      fa: { linesTitle: (mode) => `خطوط ${mode}`, selectLine: "هر خط را انتخاب کنید تا ایستگاه‌ها و مسیر حرکت آن واضح‌تر نمایش داده شود.", map: "نقشه", noLine: "هنوز خطی انتخاب نشده", noLineHelp: "برای مشاهده مسیر و ایستگاه‌های هر خط، یکی از گزینه‌های بالا را انتخاب کنید.", stationCount: "تعداد ایستگاه", transferStops: "ایستگاه تعویض خط", reverseStops: "ایستگاه‌های برگشت", branchStops: "شاخه فرعی", none: "ندارد", mainRoute: "مسیر اصلی", stations: "ایستگاه", connectingTo: "اتصال به", to: "تا" },
      ar: { linesTitle: (mode) => `خطوط ${mode}`, selectLine: "اختر خطاً لعرض محطاته ومساره.", map: "الخريطة", noLine: "لم يُحدَّد خط بعد", noLineHelp: "اختر خطاً أعلاه لعرض المسار والمحطات.", stationCount: "عدد المحطات", transferStops: "محطات التبديل", reverseStops: "محطات العودة", branchStops: "فرع جانبي", none: "لا يوجد", mainRoute: "المسار الرئيسي", stations: "محطات", connectingTo: "اتصال مع", to: "إلى" },
      en: { linesTitle: (mode) => `${mode} lines`, selectLine: "Choose a line to see its stops and route.", map: "Map", noLine: "No line selected", noLineHelp: "Choose a line above to see its route and stops.", stationCount: "Stops", transferStops: "Transfer stops", reverseStops: "Return stops", branchStops: "Branch", none: "None", mainRoute: "Main route", stations: "stops", connectingTo: "Connects to", to: "to" },
      tr: { linesTitle: (mode) => `${mode} hatları`, selectLine: "Durakları ve güzergâhı görmek için bir hat seçin.", map: "Harita", noLine: "Henüz hat seçilmedi", noLineHelp: "Güzergâhı ve durakları görmek için yukarıdan bir hat seçin.", stationCount: "Durak sayısı", transferStops: "Aktarma durakları", reverseStops: "Dönüş durakları", branchStops: "Yan kol", none: "Yok", mainRoute: "Ana güzergâh", stations: "durak", connectingTo: "Bağlantı", to: "ile" },
    })[locale] || linesCopy("fa");
  }

  function renderLineRoute(context, title, stations, lineNumber, badge = null) {
    const { fmt, getLineColor } = context;
    const text = linesCopy(context.state.locale);
    return `
      <section class="line-route-card ${badge ? "is-branch" : ""}">
        <div class="section-header"><h3 class="section-title">${title}</h3><span class="mini-badge">${badge || `${fmt.format(stations.length)} ${text.stations}`}</span></div>
        <div class="line-track line-track-rich" style="--line-color:${getLineColor(lineNumber)}">
          ${stations.map((station, index) => renderLineStationItem(context, station, { index: index + 1, lineNumber })).join("")}
        </div>
      </section>
    `;
  }

  function renderLineStationItem(context, station, { index, lineNumber }) {
    const { fmt, I18N, escapeHtml, getLineColor } = context;
    const text = linesCopy(context.state.locale);
    const interchangeLines = station.lines.filter((line) => line !== lineNumber);
    const secondaryText = interchangeLines.length
      ? `${text.connectingTo} ${renderLineBadgesInline(context, interchangeLines)}`
      : station.address || renderLineBadgesInline(context, station.lines);
    return `
      <button class="line-station-item" type="button" data-station="${escapeHtml(station.name)}" style="--line-color:${getLineColor(lineNumber)}">
        <span class="line-station-index">${fmt.format(index)}</span>
        <span class="line-station-body">
          <strong ${context.state.cityId === "tehran_bus" ? 'lang="fa" dir="rtl" data-preserve-language-name' : ""}>${escapeHtml(station.fa)}</strong>
          <span class="line-station-meta">${escapeHtml(secondaryText)}</span>
          ${interchangeLines.length ? `<span class="line-station-transfer">${renderLineBadges(context, interchangeLines)}</span>` : ""}
        </span>
        <span class="line-station-arrow"><i class="fa-solid fa-angle-left directional-arrow"></i></span>
      </button>
    `;
  }

  function renderLineBadges(context, lines) {
    const { lineConfig, escapeHtml, getLineColor } = context;
    return lines.map((line) => {
      const config = lineConfig[line];
      return `<span class="mini-badge"><span class="line-dot" style="--line-color:${getLineColor(line)}"></span> ${escapeHtml(config.name)}</span>`;
    }).join("");
  }

  function renderLineBadgesInline({ lineConfig }, lines) {
    return lines.map((line) => lineConfig[line].name).join(" • ");
  }

  const api = Object.freeze({
    renderStationsPage,
    renderStationDirectory,
    renderLinesPage,
    renderLineStationItem,
    renderLineBadges,
    renderLineBadgesInline,
  });
  global.ISTGAHYAB_APP_DIRECTORY_RENDERER = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
