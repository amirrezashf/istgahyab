(() => {
  "use strict";

  function renderRoutePage(context) {
    const { state, I18N, escapeHtml, stationFa, getTransportLabel } = context;
    const canFindRoute = Boolean(state.routeFrom && state.routeTo);
    const routeFeedbackIcons = {
      loading: "fa-solid fa-spinner",
      success: "fa-solid fa-circle-check",
      error: "fa-solid fa-triangle-exclamation",
    };
    const feedbackMarkup = state.routeFeedback && state.routeFeedback.tone !== "success"
      ? `
      <div class="route-feedback route-feedback-${state.routeFeedback.tone}">
        <i class="${routeFeedbackIcons[state.routeFeedback.tone] || routeFeedbackIcons.success}"></i>
        <span>${escapeHtml(state.routeFeedback.message)}</span>
      </div>
    `
      : "";

    return `
    ${state.cityId === "tehran_bus" ? renderRoadModePicker(state, escapeHtml) : ""}
    <section class="route-card route-planner-card">
      <div class="route-planner-top">
        <div>
          <h1 class="section-title route-title">${escapeHtml(I18N.t("route.title", { transport: getTransportLabel() }))}</h1>
          <p class="section-caption">${escapeHtml(I18N.t("route.plannerCaption"))}</p>
        </div>
      </div>
      <div class="route-inputs route-pickers">
        <div class="route-picker-row">
          <button class="route-picker route-picker-primary ${state.routeFrom ? "is-selected" : ""}" type="button" data-action="pick-from">
            <span class="route-picker-icon"><i class="fa-solid fa-location-dot"></i></span>
            <span class="route-picker-content">
              <span class="route-picker-label">مبدا</span>
              <strong>${state.routeFrom ? escapeHtml(stationFa(state.routeFrom)) : "انتخاب ایستگاه مبدا"}</strong>
            </span>
          </button>
          <button
            class="route-geo-button ${state.locatingRouteFrom ? "is-loading" : ""}"
            type="button"
            data-action="use-nearest-from"
            aria-label="${state.locatingRouteFrom ? escapeHtml(I18N.t("common.loading")) : "انتخاب نزدیک‌ترین ایستگاه برای مبدا"}"
            aria-busy="${Boolean(state.locatingRouteFrom)}"
            ${state.locatingRouteFrom ? "disabled aria-disabled=\"true\"" : ""}
          >
            <i class="fa-solid ${state.locatingRouteFrom ? "fa-spinner" : "fa-location-crosshairs"}" aria-hidden="true"></i>
          </button>
        </div>
        <button class="route-swap-button route-swap-inline" type="button" data-action="swap-route" aria-label="${escapeHtml(`${I18N.t("route.swap")} ${I18N.t("common.origin")} ${I18N.t("common.destination")}`)}">
          <span class="route-swap-icon"><i class="fa-solid fa-arrow-right-arrow-left"></i></span>
          <span class="route-swap-label">${escapeHtml(I18N.t("route.swap"))}</span>
        </button>
        <div class="route-picker-row is-full">
          <button class="route-picker route-picker-primary ${state.routeTo ? "is-selected" : ""}" type="button" data-action="pick-to">
            <span class="route-picker-icon"><i class="fa-solid fa-flag-checkered"></i></span>
            <span class="route-picker-content">
              <span class="route-picker-label">مقصد</span>
              <strong>${state.routeTo ? escapeHtml(stationFa(state.routeTo)) : "انتخاب ایستگاه مقصد"}</strong>
            </span>
          </button>
          <button
            class="route-geo-button ${state.locatingRouteTo ? "is-loading" : ""}"
            type="button"
            data-action="use-nearest-to"
            aria-label="${state.locatingRouteTo ? escapeHtml(I18N.t("common.loading")) : "انتخاب نزدیک‌ترین ایستگاه برای مقصد"}"
            aria-busy="${Boolean(state.locatingRouteTo)}"
            ${state.locatingRouteTo ? "disabled aria-disabled=\"true\"" : ""}
          ><i class="fa-solid ${state.locatingRouteTo ? "fa-spinner" : "fa-location-crosshairs"}" aria-hidden="true"></i></button>
        </div>
        ${feedbackMarkup}
        <button class="primary-button route-submit" type="button" data-action="find-route" ${canFindRoute ? "" : "disabled aria-disabled=\"true\""}>
          <i class="fa-solid fa-route"></i>
          نمایش مسیر
        </button>
      </div>
    </section>
    ${renderRouteResult(context)}
  `;
  }

  function renderRoadModePicker(state, escapeHtml) {
    const copy = ({
      fa: { bus: "خطوط اتوبوس", brt: "خطوط BRT", error: "دادهٔ اتوبوس عادی در دسترس نیست. پس از اتصال دوباره تلاش کنید." },
      ar: { bus: "خطوط الحافلات", brt: "خطوط BRT", error: "بيانات الحافلات غير متاحة. أعد المحاولة عند الاتصال." },
      en: { bus: "Bus lines", brt: "BRT lines", error: "Regular bus data is unavailable. Retry when connected." },
      tr: { bus: "Otobüs hatları", brt: "BRT hatları", error: "Otobüs verisi kullanılamıyor. Bağlanınca yeniden deneyin." },
    })[state.locale] || { bus: "خطوط اتوبوس", brt: "خطوط BRT", error: "دادهٔ اتوبوس عادی در دسترس نیست." };
    return `<section class="card road-mode-picker" role="group" aria-label="${escapeHtml(copy.bus)} / ${escapeHtml(copy.brt)}">
      <button type="button" data-action="set-road-mode" data-mode="bus" aria-pressed="${state.roadMode === "bus"}">${escapeHtml(copy.bus)}</button>
      <button type="button" data-action="set-road-mode" data-mode="brt" aria-pressed="${state.roadMode === "brt"}">${escapeHtml(copy.brt)}</button>
      ${state.regularBusLoadError ? `<p role="alert">${escapeHtml(copy.error)}</p>` : ""}
    </section>`;
  }

  function renderRouteHistory(context) {
    const { state, escapeHtml, stationFa } = context;
    if (!state.routeHistory.length) return "";

    return `
    <section class="card route-history-card">
      <div class="section-header">
        <div>
          <h2 class="section-title">۳ مسیر اخیر</h2>
          <p class="section-caption">یکی از مسیرهای اخیر را سریع دوباره باز کنید.</p>
        </div>
      </div>
      <div class="route-history-list">
        ${state.routeHistory
          .slice(0, 3)
          .map((item, index) => `
              <div class="route-history-row">
                <button class="route-history-item" type="button" data-action="use-route-history" data-history-index="${index}">
                  <span class="route-history-top">
                    <strong>${escapeHtml(stationFa(item.from))}</strong>
                    <i class="fa-solid fa-arrow-left-long directional-arrow"></i>
                    <strong>${escapeHtml(stationFa(item.to))}</strong>
                  </span>
                </button>
                <button class="route-history-remove" type="button" data-action="remove-route-history" data-history-index="${index}" aria-label="حذف این مسیر از تاریخچه"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
              </div>
            `)
          .join("")}
      </div>
    </section>
  `;
  }

  function renderRouteResult(context) {
    const {
      state,
      I18N,
      escapeHtml,
      fmt,
      toFaDigits,
      buildRouteSummaryText,
      getLocalizedRouteDuration,
      getRouteTimeConfidence,
      getRouteWaitEstimate,
      getRouteLastTrainNotice,
      getRouteAccuracyRating,
      decimalToTime,
    } = context;
    const installHint = renderRouteInstallHint(context);
    const routeHistory = renderRouteHistory(context);
    if (!state.routeFrom || !state.routeTo) {
      return `${renderRouteEmptyState(context, "fa-route", "مسیر خود را بسازید", "برای شروع، مبدا و مقصد را انتخاب کنید.")}${installHint}${routeHistory}`;
    }
    if (!state.routeRequested || !state.routeResult) {
      return `${renderRouteEmptyState(context, "fa-circle-check", "انتخاب‌ها کامل است", "برای دیدن جزئیات حرکت، دکمه «نمایش مسیر» را انتخاب کنید.", "is-ready")}${installHint}${routeHistory}`;
    }
    if (!state.routeResult.path.length) {
      return `${renderRouteEmptyState(context, "fa-triangle-exclamation", "مسیر خاصی برای مبدا و مقصد مشخص شده وجود ندارد.", "برای این دو ایستگاه، مسیر معتبری در داده فعلی ثبت نشده است.", "is-warning")}${installHint}${routeHistory}`;
    }

    const totalStops = Math.max(state.routeResult.path.length - 1, 0);
    const routeDuration = getLocalizedRouteDuration();
    const briefSummary = buildRouteSummaryText(totalStops, state.routeResult.transferCount, routeDuration);
    const waitEstimate = getRouteWaitEstimate();
    const lastTrainNotice = getRouteLastTrainNotice();
    const routeAccuracyRating = getRouteAccuracyRating();
    const timetable = state.routeResult.timetable;
    const timeConfidence = typeof getRouteTimeConfidence === "function" ? getRouteTimeConfidence() : null;

    return `
    <section class="card route-overview">
     <div class="route-brief">
        <i class="fa-solid fa-route"></i>
        <span>${escapeHtml(briefSummary)}</span>
      </div>
      <div class="route-summary">
        <div class="summary-box is-stops"><i class="fa-solid ${state.cityId === "tehran_bus" ? "fa-bus" : "fa-train-subway"}" aria-hidden="true"></i><div class="summary-label">${escapeHtml(I18N.t("route.stopsOnRoute"))}</div><div class="summary-value">${fmt.format(totalStops)}</div></div>
        <div class="summary-box is-transfers"><i class="fa-solid fa-right-left" aria-hidden="true"></i><div class="summary-label">${escapeHtml(I18N.t("route.transfers"))}</div><div class="summary-value">${fmt.format(state.routeResult.transferCount)}</div></div>
        <div class="summary-box is-duration"><i class="fa-solid fa-clock" aria-hidden="true"></i><div class="summary-label">${escapeHtml(I18N.t("route.estimatedTime"))}</div><div class="summary-value">${escapeHtml(routeDuration)}</div></div>
      </div>
      ${waitEstimate ? `<div class="route-wait-row"><div class="route-wait-note"><i class="fa-solid fa-clock"></i>${escapeHtml(waitEstimate.label)}</div>${waitEstimate.afterHours ? `<div class="route-service-warning"><i class="fa-solid fa-triangle-exclamation"></i> در حال حاضر ساعت کاری مترو نیست.</div>` : ""}</div>` : ""}
      ${timetable ? `<div class="route-timetable-note"><i class="fa-solid fa-calendar-check"></i><span>${escapeHtml(I18N.t("route.timetable", { departure: decimalToTime(timetable.departure), arrival: decimalToTime(timetable.arrival) }))}</span></div>` : ""}
      ${timetable ? `<p class="route-timetable-explanation">${escapeHtml(I18N.t("route.timeExplanation"))}</p>` : ""}
      ${lastTrainNotice ? `<div class="route-last-train-notice"><i class="fa-solid fa-moon"></i><span>${escapeHtml(lastTrainNotice)}</span></div>` : ""}
      ${timeConfidence ? `<div class="route-time-confidence is-${escapeHtml(timeConfidence.level)}" role="note"><i class="fa-solid fa-gauge-high" aria-hidden="true"></i><div><strong>${escapeHtml(I18N.t("route.timeConfidence"))}: ${escapeHtml(timeConfidence.label)}</strong><small>${escapeHtml(timeConfidence.description)}</small></div></div>` : ""}
      ${state.routeAlternative && !state.routeAlternative.isEquivalent ? `<button class="route-alternative" type="button" data-action="use-route-alternative"><i class="fa-solid fa-shuffle"></i><span>مسیر جایگزین با ${toFaDigits(state.routeAlternative.transferCount)} تعویض خط</span><small>${toFaDigits(state.routeAlternative.totalStops)} ایستگاه</small></button>` : ""}
      ${!(state.cityId !== "tehran_bus" && waitEstimate?.afterHours) ? `<button class="journey-boarded-button ${state.destinationAlertActive ? "is-active" : ""}" type="button" data-action="mark-boarded">
        <span class="journey-boarded-icon"><i class="fa-solid ${state.destinationAlertActive ? "fa-bell" : state.cityId === "tehran_bus" ? "fa-bus" : "fa-train-subway"}"></i></span>
        <strong>${state.destinationAlertActive ? "هشدار مسیر فعال است" : "سوار اولین ایستگاه شدم"}</strong>
        <i class="fa-solid fa-chevron-left journey-boarded-chevron directional-arrow" aria-hidden="true"></i>
      </button>` : ""}
      <div class="route-accuracy-feedback" aria-label="${escapeHtml(I18N.t("route.accuracyPrompt"))}">
        <span><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i>${escapeHtml(I18N.t("route.accuracyPrompt"))}</span>
        <div class="route-accuracy-actions">
          <button class="route-accuracy-button ${routeAccuracyRating === "up" ? "is-active" : ""}" type="button" data-action="rate-route-accuracy" data-rating="up" aria-label="${escapeHtml(I18N.t("route.accuracyUp"))}" aria-pressed="${routeAccuracyRating === "up"}"><span aria-hidden="true">👍</span></button>
          <button class="route-accuracy-button ${routeAccuracyRating === "down" ? "is-active" : ""}" type="button" data-action="rate-route-accuracy" data-rating="down" aria-label="${escapeHtml(I18N.t("route.accuracyDown"))}" aria-pressed="${routeAccuracyRating === "down"}"><span aria-hidden="true">👎</span></button>
        </div>
      </div>
    </section>
    <section class="journey-card">
      <div class="journey-header"><div><h2 class="section-title">${escapeHtml(I18N.t("route.journey"))}</h2><div class="meta-text">${escapeHtml(I18N.t("route.journeyHelp"))}</div></div></div>
      <div class="journey-track">
      ${state.routeResult.segments.length
        ? state.routeResult.segments.map((segment, index) => renderJourneySegment(context, segment, index, state.routeResult.segments.length)).join("")
        : `<div class="journey-transfer">${escapeHtml(I18N.t("route.sameStation"))}</div>`}
      </div>
    </section>
    ${renderRouteShareSection(context)}
  `;
  }

  function renderRouteEmptyState({ escapeHtml }, icon, title, description, tone = "") {
    return `
    <section class="card route-empty ${tone}">
      <span class="route-empty-mark"><i class="fa-solid ${icon}"></i></span>
      <div class="route-empty-copy"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div>
    </section>
  `;
  }

  function renderRouteInstallHint({ I18N, escapeHtml, isInstalledApp }) {
    if (isInstalledApp()) return "";
    return `
    <section class="route-install-hint" aria-label="راهنمای نصب برنامه">
      <span class="route-install-hint-icon"><i class="fa-solid fa-mobile-screen-button"></i></span>
      <div class="route-install-hint-copy"><span>${escapeHtml(I18N.t("route.installName", { app: I18N.t("app.name") }))}</span><strong>${escapeHtml(I18N.t("route.installText"))}</strong></div>
      <button class="small-button" type="button" data-action="open-install-guide"><i class="fa-solid fa-arrow-left directional-arrow"></i> ${escapeHtml(I18N.t("route.installAction"))}</button>
    </section>
  `;
  }

  function renderJourneySegment(context, segment, index, totalSegments) {
    const { state, I18N, escapeHtml, fmt, formatMinutes, getLocalizedRouteDuration } = context;
    const isLastSegment = index === totalSegments - 1;
    const stations = segment.stations;
    const intermediateStations = stations.slice(1, -1);
    const intermediateId = `journey-intermediate-${index}`;
    const pathNames = state.routeResult.path.map((station) => station.name);
    const routeDuration = getLocalizedRouteDuration();
    const renderStation = (station, stationIndex) => {
      const isStart = index === 0 && stationIndex === 0;
      const isBoarding = index > 0 && stationIndex === 0;
      const isLastStation = isLastSegment && stationIndex === stations.length - 1;
      const isTransferStation = !isLastSegment && stationIndex === stations.length - 1;
      const pathIndex = pathNames.indexOf(station.name);
      const remainingStops = pathIndex >= 0 ? Math.max(pathNames.length - pathIndex - 1, 0) : 0;
      const totalStops = Math.max(pathNames.length - 1, 1);
      const elapsedStops = pathIndex >= 0 ? pathIndex : 0;
      const arrivalMinutes = Math.max(0, Math.ceil((state.routeResult.estimatedMinutes || 0) * (elapsedStops / totalStops)));
      const timetable = state.routeResult.timetable;
      const leg = timetable?.legs?.[index];
      const stationTime = leg?.stationTimes?.[segment.stations.indexOf(station)];
      const scheduledMinutes = Number.isFinite(stationTime)
        ? Math.max(0, Math.ceil((stationTime - timetable.referenceTime) * 1440 - 1e-8))
        : null;
      const note = state.cityId === "tehran_bus" && state.routeResult.estimatedMinutes === null ? "" : isStart ? I18N.t("route.arrivalNow") : isLastStation ? I18N.t("route.arrivalAt", { time: routeDuration }) :
        scheduledMinutes !== null ? I18N.t("route.arrivalIn", { time: formatMinutes(scheduledMinutes) }) :
        timetable ? I18N.t("route.arrivalUnknown") : I18N.t("route.arrivalIn", { time: formatMinutes(arrivalMinutes) });
      const extraClass = isStart ? "is-start" : isLastStation ? "is-end" : isTransferStation ? "is-transfer" : isBoarding ? "is-boarding" : "";
      const role = isStart ? I18N.t("common.origin") : isLastStation ? I18N.t("common.destination") :
        isTransferStation ? I18N.t("route.transferAt") : isBoarding ? I18N.t("route.boardAt") : "";
      return `
          <div class="journey-station ${extraClass}" aria-label="${escapeHtml(station.fa)}">
            <span class="journey-station-rail" style="--line-color:${segment.color}"><span class="journey-station-dot"></span></span>
            <span class="journey-station-content"><strong>${role ? `<span class="journey-station-role">${escapeHtml(role)}</span> ` : ""}${state.cityId === "tehran_bus" ? `<span lang="fa" dir="rtl" data-preserve-language-name>${escapeHtml(station.fa)}</span>` : escapeHtml(station.fa)}</strong>${note ? `<small>${escapeHtml(note)}</small>` : ""}<span class="journey-remaining ${isLastStation ? "is-arrived" : remainingStops <= 3 ? "is-close" : ""}">${isLastStation ? I18N.t("route.arrivedBadge") : I18N.t("route.remainingStops", { count: fmt.format(remainingStops) })}</span></span>
            <button class="journey-station-info" type="button" data-action="open-route-station-info" data-route-station-info="${escapeHtml(station.name)}" ${state.cityId === "tehran_bus" ? "data-preserve-language-name" : ""} aria-label="${escapeHtml(I18N.t("route.stationInfo", { station: station.fa }))}"><i class="fa-solid fa-info"></i></button>
          </div>
        `;
    };

    return `
    <article class="journey-segment ${index > 0 ? "is-transfer-leg" : ""}" style="--segment-line-color:${segment.color}">
      <div class="journey-segment-head">
        <span class="journey-segment-line"><i class="fa-solid ${index > 0 ? "fa-right-left" : segment.mode === "metro" ? "fa-train-subway" : "fa-bus"} journey-segment-transfer-icon" aria-hidden="true"></i><span class="segment-badge" style="--line-color:${segment.color}">${escapeHtml(segment.lineName)}</span></span>
        <span class="journey-segment-meta"><i class="fa-solid fa-arrow-left directional-arrow" aria-hidden="true"></i>${escapeHtml(I18N.t("route.direction", { direction: segment.direction }))}</span>
      </div>
      <div class="journey-stations">
        ${stations.length ? renderStation(stations[0], 0) : ""}
        ${intermediateStations.length ? `<div class="journey-intermediate" id="${intermediateId}" hidden>${intermediateStations.map((station, stationIndex) => renderStation(station, stationIndex + 1)).join("")}</div>` : ""}
        ${stations.length > 1 ? renderStation(stations[stations.length - 1], stations.length - 1) : ""}
      </div>
      ${intermediateStations.length ? `<button class="journey-intermediate-toggle" type="button" data-action="toggle-journey-intermediate" aria-expanded="false" aria-controls="${intermediateId}" data-show-label="${escapeHtml(I18N.t("route.showIntermediate", { count: fmt.format(intermediateStations.length), line: segment.lineName }))}" data-hide-label="${escapeHtml(I18N.t("route.hideIntermediate", { count: fmt.format(intermediateStations.length), line: segment.lineName }))}"><i class="fa-solid fa-chevron-down" aria-hidden="true"></i><span>${escapeHtml(I18N.t("route.showIntermediate", { count: fmt.format(intermediateStations.length), line: segment.lineName }))}</span></button>` : ""}
      ${!isLastSegment ? `<div class="journey-transfer"><i class="fa-solid fa-arrow-rotate-left"></i><span>${escapeHtml(I18N.t("route.transferInstruction", { station: segment.transferAt, line: state.routeResult.segments[index + 1].lineName }))}</span></div>` : ""}
    </article>
  `;
  }

  function renderRouteShareSection(context) {
    const { state, I18N, escapeHtml, fmt, stationFa, buildRouteSummaryText, getLocalizedRouteDuration, appDomain } = context;
    if (!state.routeResult?.path?.length) return "";
    const summary = buildRouteSummaryText(
      state.routeResult.totalStops ?? Math.max(state.routeResult.path.length - 1, 0),
      state.routeResult.transferCount,
      getLocalizedRouteDuration()
    );
    return `
    <section class="card route-share-card">
      <div class="route-share-head"><div class="route-share-brand"><img src="./assets/images/metrooo.png" alt="" /><div><h2>اشتراک‌گذاری مسیر</h2><span>${escapeHtml(appDomain)}</span></div></div><span class="route-share-ready"><i class="fa-solid fa-circle-check"></i> آماده ارسال</span></div>
      <div class="route-share-preview"><div class="route-share-preview-strip"><span class="route-share-preview-endpoint">${escapeHtml(stationFa(state.routeFrom))}</span><i class="fa-solid fa-arrow-left-long directional-arrow"></i><span class="route-share-preview-endpoint">${escapeHtml(stationFa(state.routeTo))}</span></div><div class="route-share-stats"><span>${escapeHtml(summary)}</span><span>${escapeHtml(`${fmt.format(state.routeResult.path.length)} ${I18N.t("route.stopsOnRoute")}`)}</span></div></div>
      <div class="route-share-actions">
        <button class="primary-button" type="button" data-action="share-route" ${state.routeMediaBusy ? "disabled aria-disabled=\"true\"" : ""}><i class="fa-solid fa-share-nodes"></i> اشتراک‌گذاری مسیر</button>
        <button class="secondary-button" type="button" data-action="copy-route" ${state.routeMediaBusy ? "disabled aria-disabled=\"true\"" : ""}><i class="fa-solid fa-copy"></i> کپی مسیر</button>
      </div>
      <div class="route-share-nut is-hidden" id="routeShareNut" role="status" aria-live="polite"></div>
    </section>
  `;
  }

  globalThis.ISTGAHYAB_APP_ROUTE_RENDERER = Object.freeze({
    renderRoutePage,
    renderRouteResult,
    renderRouteHistory,
    renderJourneySegment,
    renderRouteShareSection,
  });
})();
