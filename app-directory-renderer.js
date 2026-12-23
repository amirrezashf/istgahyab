/* Renders station-directory and line-explorer markup from an explicit application context. */
(function registerIstgahyabDirectoryRenderer(global) {
  "use strict";

  function renderStationsPage(context) {
    const { state, I18N, CITY_CONFIG, escapeHtml, getTransportLabel } = context;
    const showFacilityFilters = CITY_CONFIG[state.cityId]?.transport !== "bus";
    return `
      <section class="directory-intro">
        <h1 class="section-title">${escapeHtml(I18N.t("station.directoryTitle", { transport: getTransportLabel() }))}</h1>
        <p class="section-caption">ایستگاه موردنظر را جستجو کنید یا از میان خطوط انتخاب کنید.</p>
      </section>
      <section class="stations-search-card">
        <label class="search-box search-box-rich">
          <span class="search-box-icon"><i class="fa-solid fa-magnifying-glass"></i></span>
          <input id="stationsSearchInput" type="search" placeholder="جستجوی ایستگاه" />
        </label>
        ${showFacilityFilters ? renderFacilityFilters(context) : ""}
      </section>
      <section class="station-directory" id="stationsList">
        ${renderStationDirectory(context, state.data.stationsList)}
      </section>
    `;
  }

  function renderFacilityFilters({ state }) {
    const filters = [
      ["elevator", "fa-elevator", "آسانسور"],
      ["wc", "fa-restroom", "سرویس بهداشتی"],
      ["atm", "fa-building-columns", "خودپرداز"],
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
                <small>${escapeHtml(config.endpointsFa[0])} تا ${escapeHtml(config.endpointsFa[1])}</small>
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
                    <strong>${escapeHtml(station.fa)}</strong>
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
    const { state, lineConfig, fmt, escapeHtml, getTransportLabel, getLineColor, countUniqueLineStations, getUniqueLineStations, toFaDigits } = context;
    const hasSelectedLine = state.linesPreselected && Number.isInteger(state.selectedLine) && Boolean(lineConfig[state.selectedLine]);
    const line = hasSelectedLine ? lineConfig[state.selectedLine] : null;
    const lineData = hasSelectedLine ? state.data.lines[state.selectedLine] : null;
    const allStations = lineData ? getUniqueLineStations(lineData) : [];
    const interchangeCount = allStations.filter((station) => station.lines.length > 1).length;
    const totalStations = allStations.length;
    const branchCount = lineData?.branch.length || 0;

    return `
      <section class="card lines-overview-card">
        <div class="section-header section-header-stack">
          <div>
            <h1 class="section-title">خطوط ${getTransportLabel()}</h1>
            <p class="section-caption">هر خط را انتخاب کنید تا ایستگاه‌ها و مسیر حرکت آن واضح‌تر نمایش داده شود.</p>
          </div>
          <button class="small-button tone-button" type="button" data-nav="map">
            <i class="fa-solid fa-map-location-dot"></i>
            نقشه
          </button>
        </div>
        <div class="line-selector-grid">
          ${Object.entries(lineConfig).map(([lineNumber, config]) => `
            <button class="line-option ${hasSelectedLine && lineNumber == state.selectedLine ? "is-active" : ""}" type="button" data-action="select-line" data-line="${lineNumber}" style="--line-color:${getLineColor(lineNumber)}">
              <span class="line-option-badge">${escapeHtml(config.name)}</span>
              <strong>${escapeHtml(config.endpointsFa[0])} - ${escapeHtml(config.endpointsFa[1])}</strong>
              <small>${fmt.format(countUniqueLineStations(state.data.lines[lineNumber]))} ایستگاه</small>
            </button>
          `).join("")}
        </div>
      </section>
      ${hasSelectedLine ? renderSelectedLine(context, { line, lineData, totalStations, interchangeCount, branchCount }) : `
        <section class="card lines-empty-state">
          <h2 class="section-title">هنوز خطی انتخاب نشده</h2>
          <p class="section-caption">برای مشاهده مسیر و ایستگاه‌های هر خط، یکی از گزینه‌های بالا را انتخاب کنید.</p>
        </section>
      `}
    `;
  }

  function renderSelectedLine(context, { line, lineData, totalStations, interchangeCount, branchCount }) {
    const { state, fmt, escapeHtml, getLineColor, toFaDigits } = context;
    const lineNumber = state.selectedLine;
    return `
      <section class="line-showcase" style="--line-color:${getLineColor(lineNumber)}">
        <div class="line-showcase-top">
          <div>
            <span class="hero-badge line-showcase-badge">شبکه روزانه شهر</span>
            <h2 class="detail-title line-showcase-title">${escapeHtml(line.name)}</h2>
            <p class="section-caption line-showcase-caption">${escapeHtml(line.endpointsFa[0])} تا ${escapeHtml(line.endpointsFa[1])}</p>
          </div>
          <div class="line-showcase-orb">${toFaDigits(lineNumber)}</div>
        </div>
        <div class="line-summary-grid">
          <div class="summary-box"><div class="summary-label">تعداد ایستگاه</div><div class="summary-value">${fmt.format(totalStations)}</div></div>
          <div class="summary-box"><div class="summary-label">ایستگاه تعویض خط</div><div class="summary-value">${fmt.format(interchangeCount)}</div></div>
          <div class="summary-box"><div class="summary-label">شاخه فرعی</div><div class="summary-value">${branchCount ? fmt.format(branchCount) : "ندارد"}</div></div>
        </div>
        <div class="line-ribbon"><span class="line-ribbon-label">${escapeHtml(line.endpointsFa[0])}</span><span class="line-ribbon-track"></span><span class="line-ribbon-label">${escapeHtml(line.endpointsFa[1])}</span></div>
      </section>
      ${renderLineRoute(context, "مسیر اصلی", lineData.main, lineNumber)}
      ${lineData.branch.length ? renderLineRoute(context, "شاخه فرعی", lineData.branch, lineNumber, `${escapeHtml(line.branchPointFa)} تا ${escapeHtml(line.branchEndpointFa)}`) : ""}
    `;
  }

  function renderLineRoute(context, title, stations, lineNumber, badge = null) {
    const { fmt, getLineColor } = context;
    return `
      <section class="line-route-card ${badge ? "is-branch" : ""}">
        <div class="section-header"><h3 class="section-title">${title}</h3><span class="mini-badge">${badge || `${fmt.format(stations.length)} ایستگاه`}</span></div>
        <div class="line-track line-track-rich" style="--line-color:${getLineColor(lineNumber)}">
          ${stations.map((station, index) => renderLineStationItem(context, station, { index: index + 1, lineNumber })).join("")}
        </div>
      </section>
    `;
  }

  function renderLineStationItem(context, station, { index, lineNumber }) {
    const { fmt, I18N, escapeHtml, getLineColor } = context;
    const interchangeLines = station.lines.filter((line) => line !== lineNumber);
    const secondaryText = interchangeLines.length
      ? `اتصال به ${renderLineBadgesInline(context, interchangeLines)}`
      : station.address || renderLineBadgesInline(context, station.lines);
    return `
      <button class="line-station-item" type="button" data-station="${escapeHtml(station.name)}" style="--line-color:${getLineColor(lineNumber)}">
        <span class="line-station-index">${fmt.format(index)}</span>
        <span class="line-station-body">
          <strong>${escapeHtml(station.fa)}</strong>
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
