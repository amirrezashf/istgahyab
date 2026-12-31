/* Produces public URLs and page metadata independently from application rendering. */
(function registerIstgahyabAppSeo(global) {
  "use strict";

  function getStationSeoPath(cityId, stationId) {
    const citySlug = String(cityId || "").replaceAll("_", "-");
    const stationSlug = String(stationId || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return `/stations/${citySlug}/${stationSlug || "station"}/`;
  }

  function getPublicPageUrl({ page = "route", stationId = null, cityId = null, mode = null, locale = "fa", domain }) {
    if (page === "station" && stationId && locale === "fa" && !(cityId === "tehran_bus" && (mode === "bus" || String(stationId).startsWith("bus:")))) {
      const url = new URL(`https://${domain}${getStationSeoPath(cityId, stationId)}`);
      return url.toString();
    }
    const url = new URL(`https://${domain}/`);
    if (locale && locale !== "fa") url.searchParams.set("lang", locale);
    if (cityId) url.searchParams.set("city", cityId);
    if (cityId === "tehran_bus" && mode === "bus") url.searchParams.set("mode", "bus");
    if (page && page !== "route") url.searchParams.set("page", page);
    if (page === "station" && stationId) url.searchParams.set("station", stationId);
    return url.toString();
  }

  function createPageSeo({
    currentPage,
    detailStation,
    station,
    cityId,
    cityName,
    cityConfig,
    roadMode = "brt",
    appName,
    appDomain,
    locale,
    localeTag,
    appLabel,
    getCoordinates,
  }) {
    const isBusNetwork = cityConfig?.transport === "bus";
    const isRegularBus = isBusNetwork && roadMode === "bus";
    const stationType = isBusNetwork ? isRegularBus ? "ایستگاه اتوبوس" : "ایستگاه BRT" : "ایستگاه مترو";
    const pageMeta = {
      home: [`ایستگاه یاب | مسیریاب آفلاین مترو ${cityName}`, `مسیریاب فارسی و آفلاین مترو ${cityName} برای پیدا کردن سریع‌ترین مسیر بین ایستگاه‌ها.`],
      route: [`مسیریاب مترو ${cityName} | کوتاه‌ترین مسیر با ایستگاه یاب`, `مبدا و مقصد را انتخاب کن تا کوتاه‌ترین مسیر مترو ${cityName}، ایستگاه‌ها و تعویض خط‌ها را ببینی.`],
      stations: [`فهرست ایستگاه‌های مترو ${cityName} | ایستگاه یاب`, `جستجو و مرور ایستگاه‌های مترو ${cityName} بر اساس هر خط، همراه با جزئیات و اطلاعات مسیر.`],
      lines: [`خطوط مترو ${cityName} و ایستگاه‌ها | ایستگاه یاب`, `مسیر، ایستگاه‌ها و نقاط تعویض هر خط مترو ${cityName} را یک‌جا مرور کن.`],
      map: [`نقشه مترو ${cityName} | ایستگاه یاب`, `نقشه مترو ${cityName} و وضعیت دسترسی آفلاین آن در ایستگاه یاب.`],
      more: [`درباره و راهنمای ایستگاه یاب | مترو ${cityName}`, `راهنمای نصب، تنظیمات و منابع کاربردی مترو ${cityName} در ایستگاه یاب.`],
    };
    const fallback = pageMeta[currentPage] || pageMeta.home;
    const localized = {
      en: { route: `${cityName} Metro Route Planner | Istgahyab`, description: `Plan a metro journey in ${cityName}, including stations and transfers.` },
      ar: { route: `مخطط مسارات مترو ${cityName} | إیستگاه یاب`, description: `خطط لرحلتك في مترو ${cityName} واستعرض المحطات والتبديلات.` },
      tr: { route: `${cityName} Metro Rota Planlayıcı | Istgahyab`, description: `${cityName} metro yolculuğunuzu, istasyonları ve aktarmaları planlayın.` },
    }[locale];
    const labels = {
      en: { stations: "Metro stations", lines: "Metro lines", map: "Metro map", more: "About and help", station: "Station", brand: "Istgahyab" },
      ar: { stations: "محطات المترو", lines: "خطوط المترو", map: "خريطة المترو", more: "حول التطبيق والمساعدة", station: "محطة", brand: "إیستگاه یاب" },
      tr: { stations: "Metro istasyonları", lines: "Metro hatları", map: "Metro haritası", more: "Hakkında ve yardım", station: "İstasyon", brand: "Istgahyab" },
    }[locale];
    const roadLabels = {
      fa: { city: "تهران", bus: "اتوبوس عادی", brt: "BRT", route: "مسیریاب", stations: "ایستگاه‌ها", lines: "خطوط", map: "نقشه", more: "راهنما و تنظیمات", station: "ایستگاه", brand: "ایستگاه یاب", description: "مرور خطوط، ایستگاه‌ها و مسیرهای ثبت‌شدهٔ {{service}} تهران؛ بدون اطلاعات زندهٔ سرویس." },
      ar: { city: "طهران", bus: "الحافلات العادية", brt: "BRT", route: "مخطط مسارات", stations: "مواقف", lines: "خطوط", map: "خريطة", more: "المساعدة والإعدادات", station: "موقف", brand: "دليل المحطة", description: "تصفح خطوط ومواقف ومسارات {{service}} المسجلة في طهران، دون بيانات خدمة مباشرة." },
      en: { city: "Tehran", bus: "regular bus", brt: "BRT", route: "Route planner", stations: "Stops", lines: "Lines", map: "Map", more: "Help and settings", station: "Stop", brand: "Istgahyab", description: "Browse recorded Tehran {{service}} lines, stops and routes. Live service information is unavailable." },
      tr: { city: "Tahran", bus: "normal otobüs", brt: "BRT", route: "rota planlayıcısı", stations: "durakları", lines: "hatları", map: "haritası", more: "yardım ve ayarlar", station: "Durak", brand: "İstasyon Bul", description: "Tahran'daki kayıtlı {{service}} hatlarını, duraklarını ve rotalarını inceleyin. Canlı sefer bilgisi yoktur." },
    }[locale] || null;
    const stationName = station?.translations?.[locale] || station?.names?.[locale] || station?.fa;
    const roadService = isRegularBus ? roadLabels?.bus : roadLabels?.brt;
    const roadCity = roadLabels?.city || cityName;
    const roadPage = roadLabels?.[currentPage] || roadLabels?.route;
    const roadTitle = locale === "en"
      ? station ? `${stationName} | ${roadCity} ${roadService} stop` : `${roadCity} ${roadService} ${roadPage.toLowerCase()}`
      : locale === "tr"
        ? station ? `${stationName} | ${roadCity} ${roadService} durağı` : `${roadCity} ${roadService} ${roadPage.toLocaleLowerCase("tr")}`
        : locale === "ar"
          ? station ? `موقف ${stationName} على ${roadService} في ${roadCity}` : `${roadPage} ${roadService} في ${roadCity}`
          : station ? `ایستگاه ${roadService} ${stationName} در ${roadCity}` : `${roadPage} ${roadService} ${roadCity}`;
    const title = isBusNetwork && roadLabels
      ? `${roadTitle} | ${roadLabels.brand}` : labels && station ? `${stationName} | ${labels.station} ${cityName} | ${labels.brand}` :
      labels?.[currentPage] ? `${labels[currentPage]} | ${cityName} | ${labels.brand}` :
      station ? `${station.fa} | ${stationType} ${cityName} | ایستگاه یاب` : locale !== "fa" && localized && currentPage === "route" ? localized.route : fallback[0];
    const description = isBusNetwork && roadLabels ? `${station ? `${stationName}. ` : ""}${roadLabels.description.replace("{{service}}", roadService)}` : !station && locale !== "fa" && localized && currentPage === "route" ? localized.description : station
      ? `اطلاعات ${stationType} ${station.fa}، خطوط عبوری، ایستگاه‌های مرتبط، مکان‌های نزدیک و مسیریابی در ایستگاه یاب.`
      : fallback[1];
    const publicPageUrl = getPublicPageUrl({ page: currentPage, stationId: detailStation, cityId, mode: roadMode, locale, domain: appDomain });
    const alternateUrls = Object.fromEntries(["fa", "ar", "en", "tr"].map((language) => [language, getPublicPageUrl({ page: currentPage, stationId: detailStation, cityId, mode: roadMode, locale: language, domain: appDomain })]));
    alternateUrls["x-default"] = alternateUrls.fa;
    const coordinates = station ? getCoordinates?.(station.latitude, station.longitude) : null;
    const pageEntity = station
      ? {
          "@type": isBusNetwork ? "BusStation" : "TrainStation",
          name: isBusNetwork && roadLabels ? `${roadLabels.station} ${stationName}` : `${stationType} ${station.fa}`,
          url: publicPageUrl,
          address: station.address || `${isBusNetwork ? roadCity : cityName}، ایران`,
          geo: coordinates ? { "@type": "GeoCoordinates", latitude: coordinates.lat, longitude: coordinates.lon } : undefined,
        }
      : {
          "@type": "WebApplication",
          name: appName,
          url: publicPageUrl,
          applicationCategory: "TravelApplication",
          operatingSystem: "Web, Android",
          inLanguage: localeTag,
          description,
        };
    return {
      title,
      description,
      publicPageUrl,
      alternateUrls,
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          pageEntity,
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: appLabel, item: getPublicPageUrl({ page: "route", cityId, mode: roadMode, locale, domain: appDomain }) },
              ...(currentPage !== "route" ? [{ "@type": "ListItem", position: 2, name: title, item: publicPageUrl }] : []),
            ],
          },
        ],
      },
    };
  }

  function setMetaContent(documentRef, selector, content) {
    const element = documentRef?.querySelector(selector);
    if (element) element.setAttribute("content", content);
  }

  function setLinkHref(documentRef, selector, href) {
    const element = documentRef?.querySelector(selector);
    if (element) element.setAttribute("href", href);
  }

  function applyPageSeo(documentRef, pageSeo) {
    if (!documentRef || !pageSeo) return;
    documentRef.title = pageSeo.title;
    setMetaContent(documentRef, 'meta[name="description"]', pageSeo.description);
    setMetaContent(documentRef, 'meta[property="og:title"]', pageSeo.title);
    setMetaContent(documentRef, 'meta[property="og:description"]', pageSeo.description);
    setMetaContent(documentRef, 'meta[name="twitter:title"]', pageSeo.title);
    setMetaContent(documentRef, 'meta[name="twitter:description"]', pageSeo.description);
    setLinkHref(documentRef, 'link[rel="canonical"]', pageSeo.publicPageUrl);
    documentRef.querySelectorAll('link[rel="alternate"][hreflang]').forEach((link) => {
      const language = link.getAttribute("hreflang");
      const href = pageSeo.alternateUrls?.[language];
      if (href) link.setAttribute("href", href);
    });
    setMetaContent(documentRef, 'meta[property="og:url"]', pageSeo.publicPageUrl);
    let script = documentRef.getElementById("pageStructuredData");
    if (!script) {
      script = documentRef.createElement("script");
      script.id = "pageStructuredData";
      script.type = "application/ld+json";
      documentRef.head.appendChild(script);
    }
    script.textContent = JSON.stringify(pageSeo.jsonLd);
  }

  const api = Object.freeze({ getStationSeoPath, getPublicPageUrl, createPageSeo, setMetaContent, setLinkHref, applyPageSeo });
  global.ISTGAHYAB_APP_SEO = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
