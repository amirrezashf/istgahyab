/* Renders station detail, station cards, and schedules from explicit, prepared view models. */
(function registerIstgahyabStationRenderer(global) {
  "use strict";

  function renderStationDetailPage(context, detail) {
    const { state, lineConfig, fmt, I18N, escapeHtml, getLineColor, renderLineBadges, getLocalizedStationName, getStationAddress, toFaDigits } = context;
    const { station, nearbyPlaces, facilities, schedules, maps, intermodal } = detail;
    if (!station) return `<section class="card"><p class="hero-text">ایستگاه موردنظر پیدا نشد.</p></section>`;

    const primaryLine = lineConfig[station.lines[0]];
    const isBrt = state.cityId === "tehran_bus";
    const brtNote = ({
      fa: station.legacyOnly ? "شناسهٔ قدیمی این ایستگاه نگاشت قطعی ندارد؛ مسیریابی آن در دسترس نیست." : "کد ایستگاه و خطوط از snapshot ثبت‌شده‌اند؛ زمان حرکت و وضعیت زنده مشخص نیست.",
      ar: station.legacyOnly ? "لم يتأكد ربط معرّف هذه المحطة القديم؛ التوجيه غير متاح." : "رمز المحطة والخطوط من نسخة بيانات محفوظة؛ لا تتوفر مواعيد أو حالة مباشرة.",
      en: station.legacyOnly ? "This old stop ID has no verified match; routing is unavailable." : "Stop code and lines come from a saved snapshot; timetables and live status are unknown.",
      tr: station.legacyOnly ? "Bu eski durak kimliğinin doğrulanmış eşleşmesi yok; rota kullanılamıyor." : "Durak kodu ve hatlar kayıtlı verilerden gelir; saatler ve canlı durum bilinmiyor.",
    })[state.locale] || "";
    const address = getStationAddress?.(station) || station.address;
    const isInterchange = station.lines.length > 1;
    const isFavorite = state.favoriteStations.includes(station.name);
    const serviceSummary = isInterchange ? I18N.t("station.transferSummary", { count: fmt.format(station.lines.length) }) : "";
    const detailNoticeMarkup = state.detailNotice
      ? `<div class="detail-notice detail-notice-${state.detailNotice.tone}"><i class="fa-solid ${state.detailNotice.tone === "error" ? "fa-circle-xmark" : "fa-circle-check"}"></i><span>${escapeHtml(state.detailNotice.message)}</span></div>`
      : "";

    return `
      <div class="station-detail-layout">
        <section class="detail-hero" style="--station-line-color:${primaryLine ? getLineColor(station.lines[0]) : "var(--accent)"}">
          <div class="detail-hero-top">
            <div class="detail-hero-main">
              <div class="badge-row">${renderLineBadges(station.lines)}</div>
              <div class="detail-title-wrap">${serviceSummary ? `<span class="detail-kicker">${escapeHtml(serviceSummary)}</span>` : ""}<h1 class="detail-title">${escapeHtml(getLocalizedStationName?.(station) || station.fa)}</h1></div>
              ${address ? `<div class="hero-text detail-address">${escapeHtml(address)}</div>` : ""}
            </div>
            <div class="detail-orb" aria-hidden="true"><span>${toFaDigits(station.lines.length)}</span><small>خط</small></div>
          </div>
          ${isBrt ? `<p class="section-caption" role="note">${escapeHtml(brtNote)}</p>` : ""}
          ${station.legacyOnly ? "" : `<div class="detail-actions-grid">
              <button class="primary-button detail-action-button" type="button" data-action="set-from-current"><i class="fa-solid fa-location-dot"></i>انتخاب به عنوان مبدا</button>
              <button class="secondary-button detail-action-button" type="button" data-action="set-to-current"><i class="fa-solid fa-flag-checkered"></i>انتخاب به عنوان مقصد</button>
            </div>`}
          <div class="detail-station-save-actions" aria-label="ذخیره ایستگاه">
            <button class="small-button ${isFavorite ? "is-active" : ""}" type="button" data-action="toggle-favorite-station" data-station="${escapeHtml(station.name)}"><i class="fa-solid fa-star"></i>${isFavorite ? "ذخیره شده" : "افزودن به علاقه‌مندی‌ها"}</button>
            <button class="small-button" type="button" data-action="save-station-shortcut" data-shortcut="home" data-station="${escapeHtml(station.name)}"><i class="fa-solid fa-house"></i> خانه</button>
            <button class="small-button" type="button" data-action="save-station-shortcut" data-shortcut="work" data-station="${escapeHtml(station.name)}"><i class="fa-solid fa-briefcase"></i> محل کار</button>
          </div>
          ${detailNoticeMarkup}
          ${isInterchange ? `<div class="interchange-note"><i class="fa-solid fa-shuffle"></i><span>${escapeHtml(I18N.t("station.transferHelp"))}</span></div>` : ""}
          ${intermodal ? `<div class="intermodal-note"><i class="fa-solid fa-bus"></i><span>${escapeHtml(I18N.t("station.intermodalHelp", { station: intermodal }))}</span></div>` : ""}
          ${maps.google ? renderMapLinks(escapeHtml, maps) : ""}
          ${maps.google && ["shiraz", "tabriz"].includes(state.cityId) ? `<p class="section-caption station-map-attribution">${escapeHtml(I18N.t("location.osmAttribution"))} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> (ODbL)</p>` : ""}
          ${renderStationFacts(context, station, facilities, nearbyPlaces, Boolean(maps.google))}
        </section>
        ${isBrt ? "" : `<div class="card detail-sections-pair">
          ${renderFacilities(context, facilities)}
          ${renderNearbyPlaces(context, nearbyPlaces)}
        </div>
        ${renderSchedules(context, schedules)}`}
      </div>
    `;
  }

  function renderStationFacts({ fmt, I18N, escapeHtml }, station, facilities, nearbyPlaces, hasLocation) {
    const facts = [
      { icon: "fa-solid fa-arrows-left-right-to-line", label: I18N.t("station.connections"), value: fmt.format(station.connectionCount ?? station.relations.length) },
      { icon: "fa-solid fa-screwdriver-wrench", label: I18N.t("station.recordedFacilities"), value: fmt.format(facilities.length) },
      { icon: "fa-solid fa-location-dot", label: I18N.t("station.nearbyCount"), value: fmt.format(nearbyPlaces.length) },
      { icon: hasLocation ? "fa-solid fa-map-location-dot" : "fa-solid fa-location-crosshairs", label: hasLocation ? I18N.t("station.locationRecorded") : I18N.t("station.locationMissing"), value: hasLocation ? I18N.t("common.enabled") : I18N.t("common.unknown") },
    ];
    return `<section class="station-facts" aria-label="${escapeHtml(I18N.t("station.summary"))}">
      <div class="station-facts-head"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><strong>${escapeHtml(I18N.t("station.summary"))}</strong></div>
      <div class="station-facts-grid">${facts.map((fact) => `<div class="station-fact"><span class="station-fact-icon"><i class="${fact.icon}" aria-hidden="true"></i></span><span><small>${escapeHtml(fact.label)}</small><strong>${escapeHtml(fact.value)}</strong></span></div>`).join("")}</div>
    </section>`;
  }

  function renderMapLinks(escapeHtml, maps) {
    return `<div class="detail-map-links detail-map-links-standalone">
      <a class="detail-map-link is-balad" href="${escapeHtml(maps.balad)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-map-pin"></i><span>نمایش ایستگاه روی بلد</span></a>
      <a class="detail-map-link is-neshan" href="${escapeHtml(maps.neshan)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-location-dot"></i><span>نمایش ایستگاه روی نشان</span></a>
      <a class="detail-map-link is-google" href="${escapeHtml(maps.google)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-map-location-dot"></i><span>نمایش ایستگاه روی گوگل مپس</span></a>
      <a class="detail-map-link is-waze" href="${escapeHtml(maps.waze)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-location-arrow"></i><span>نمایش ایستگاه روی Waze</span></a>
    </div>`;
  }

  function renderFacilities({ I18N, escapeHtml }, facilities) {
    return `<section class="detail-section-card detail-section-card-compact">
      <div class="detail-section-head"><div><h2 class="section-title">امکانات ایستگاه</h2><p class="section-caption">خدمات و امکانات ثبت‌شده برای این ایستگاه</p></div><span class="detail-count-badge">${escapeHtml(I18N.plural("station.item", facilities.length))}</span></div>
      <div class="detail-info-grid facility-grid">${facilities.length ? facilities.map((item) => `
        <article class="facility-item detail-tile"><span class="detail-tile-icon"><i class="${getFacilityIcon(item.key)}"></i></span><div class="detail-tile-body"><strong>${escapeHtml(item.label)}</strong><span class="meta-text">${escapeHtml(I18N.t("station.available"))}</span></div></article>
      `).join("") : `<div class="empty-state">امکانات ثبت‌شده‌ای برای این ایستگاه وجود ندارد.</div>`}</div>
    </section>`;
  }

  function renderNearbyPlaces({ fmt, I18N, escapeHtml, getLocalizedSourceText }, nearbyPlaces) {
    return `<section class="detail-section-card detail-section-card-compact">
      <div class="detail-section-head"><div><h2 class="section-title">مکان‌های نزدیک</h2><p class="section-caption">نقاط مهم اطراف ایستگاه برای ادامه مسیر</p></div><span class="detail-count-badge">${escapeHtml(I18N.plural("station.item", nearbyPlaces.length))}</span></div>
      <div class="detail-info-grid places-grid">${nearbyPlaces.length ? nearbyPlaces.map((place) => `
        <article class="place-item place-tile"><div class="place-tile-top"><span class="detail-tile-icon place-tile-icon"><i class="${getPlaceIcon(place.category)}"></i></span><span class="place-distance">حدود ${fmt.format(place.distanceKm)} کیلومتر</span></div><strong>${escapeHtml(getLocalizedSourceText(place.name) || I18N.t("station.nearbyPlace"))}</strong><div class="place-category">${escapeHtml(getLocalizedSourceText(place.category) || I18N.t("station.nearbyCategory"))}</div></article>
      `).join("") : `<div class="empty-state">مکان نزدیک ثبت نشده است.</div>`}</div>
    </section>`;
  }

  function renderSchedules({ I18N, escapeHtml }, schedules) {
    return `<section class="card detail-section-card">
      <div class="detail-section-head"><div><h2 class="section-title">زمان‌بندی حرکت قطار</h2><p class="section-caption">نمای خلاصه از زمان‌های حرکت این ایستگاه</p></div><span class="detail-count-badge">${escapeHtml(I18N.plural("station.route", schedules.length))}</span></div>
      <div class="schedule-groups detail-schedule-groups">${schedules.length ? schedules.map((group) => renderScheduleCard({ escapeHtml }, group)).join("") : `<div class="empty-state">برای این ایستگاه زمان‌بندی قابل نمایش پیدا نشد.</div>`}</div>
    </section>`;
  }

  function renderStationCard(context, station) {
    const { lineConfig, fmt, I18N, escapeHtml, getLineColor, renderLineBadges } = context;
    const primaryLine = lineConfig[station.lines[0]];
    const isInterchange = station.lines.length > 1;
    const routeSummary = isInterchange ? `تقاطع ${fmt.format(station.lines.length)} خط` : primaryLine?.name || "خط مترو";
    const connectionCount = station.connectionCount ?? station.relations.length;
    const relationSummary = connectionCount ? `${fmt.format(connectionCount)} ایستگاه متصل` : "بدون اتصال ثبت‌شده";
    return `
      <article class="station-card" style="--station-line-color:${primaryLine ? getLineColor(primaryLine) : "var(--accent)"}">
        <div class="station-card-top"><div class="station-card-main"><div class="station-card-head"><div><span class="station-card-kicker">${escapeHtml(routeSummary)}</span><strong class="station-card-title">${escapeHtml(station.fa)}</strong></div><span class="station-card-chevron"><i class="fa-solid fa-angle-left directional-arrow"></i></span></div>${station.address ? `<div class="station-card-address">${escapeHtml(station.address)}</div>` : ""}<div class="station-card-meta-row"><span class="station-card-meta"><i class="fa-solid fa-arrows-left-right-to-line"></i>${escapeHtml(relationSummary)}</span>${isInterchange ? `<span class="station-card-meta is-accent"><i class="fa-solid fa-shuffle"></i>ایستگاه تعویض خط</span>` : ""}</div></div><div class="station-card-badges">${renderLineBadges(station.lines)}</div></div>
        <div class="station-card-actions"><button class="small-button station-action-primary" type="button" data-station="${escapeHtml(station.name)}"><i class="fa-solid fa-circle-info"></i>جزئیات</button><button class="small-button station-action-soft" type="button" data-action="set-from-station" data-route-station="${escapeHtml(station.name)}"><i class="fa-solid fa-location-dot"></i>مبدا</button><button class="small-button station-action-soft" type="button" data-action="set-to-station" data-route-station="${escapeHtml(station.name)}"><i class="fa-solid fa-flag-checkered"></i>مقصد</button></div>
      </article>
    `;
  }

  function renderScheduleCard({ escapeHtml }, group) {
    const hasNextDeparture = Boolean(group.nextDeparture && group.nextDeparture !== "زمان بعدی نامشخص");
    return `
      <article class="schedule-card" style="--line-color:${group.lineColor}">
        <div class="schedule-item-top"><div class="schedule-heading"><span class="schedule-line-chip">${escapeHtml(group.lineName)}</span><strong class="schedule-destination">به سمت ${escapeHtml(group.destination)}</strong></div><span class="schedule-next-pill ${hasNextDeparture ? "is-live" : ""}"><small>نزدیک‌ترین حرکت</small><strong>${escapeHtml(group.nextDeparture || "زمان بعدی نامشخص")}</strong></span></div>
        <div class="schedule-stack">${group.items.map((item) => `<section class="schedule-block"><div class="schedule-block-head"><span class="schedule-label">${escapeHtml(item.label)}</span></div><div class="schedule-times"><span class="time-pill"><small>اولین حرکت</small><strong>${escapeHtml(item.first)}</strong></span><span class="time-pill"><small>آخرین حرکت</small><strong>${escapeHtml(item.last)}</strong></span></div></section>`).join("")}</div>
      </article>
    `;
  }

  function getFacilityIcon(key) {
    const icons = { wc: "fa-solid fa-restroom", coffeeShop: "fa-solid fa-mug-hot", groceryStore: "fa-solid fa-bag-shopping", fastFood: "fa-solid fa-burger", atm: "fa-solid fa-building-columns", bicycleParking: "fa-solid fa-bicycle", waterCooler: "fa-solid fa-glass-water", prayerRoom: "fa-solid fa-hands-praying", freeWifi: "fa-solid fa-wifi", elevator: "fa-solid fa-elevator", cleanFood: "fa-solid fa-utensils", metroPolice: "fa-solid fa-shield-halved" };
    return icons[key] || "fa-solid fa-circle-check";
  }

  function getPlaceIcon(category) {
    const normalized = String(category || "").replace(/[يىئ]/g, "ی").replace(/ك/g, "ک");
    if (normalized.includes("بیمار") || normalized.includes("درمان")) return "fa-solid fa-hospital";
    if (normalized.includes("پارک") || normalized.includes("بوستان")) return "fa-solid fa-tree-city";
    if (normalized.includes("دانشگاه") || normalized.includes("مدرسه")) return "fa-solid fa-graduation-cap";
    if (normalized.includes("خرید") || normalized.includes("بازار") || normalized.includes("مرکز")) return "fa-solid fa-store";
    if (normalized.includes("فرودگاه") || normalized.includes("ترمینال")) return "fa-solid fa-plane-departure";
    if (normalized.includes("هتل")) return "fa-solid fa-hotel";
    if (normalized.includes("ورزش")) return "fa-solid fa-dumbbell";
    if (normalized.includes("موزه") || normalized.includes("فرهنگ")) return "fa-solid fa-landmark";
    return "fa-solid fa-location-dot";
  }

  const api = Object.freeze({ renderStationDetailPage, renderStationCard, renderScheduleCard, getFacilityIcon, getPlaceIcon });
  global.ISTGAHYAB_APP_STATION_RENDERER = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
