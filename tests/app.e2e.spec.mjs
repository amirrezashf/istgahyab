import { expect, test } from "@playwright/test";

async function openTehran(page, path = "/#route") {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto(path);
  await expect(page.locator("#viewRoot .route-card, #viewRoot .station-directory, #viewRoot .detail-hero, #viewRoot .smart-route-unavailable, #viewRoot .more-settings-card, #viewRoot .hero-card").first()).toBeVisible({ timeout: 8_000 });
}

async function openTehranBus(page, path = "/#route") {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran_bus");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto(path);
  await expect(page.locator("#viewRoot .route-card, #viewRoot .station-directory").first()).toBeVisible({ timeout: 8_000 });
}

async function openCity(page, cityId, path = "/#map") {
  await page.addInitScript(({ city }) => {
    localStorage.setItem("istgahyab-city", city);
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  }, { city: cityId });
  await page.goto(path);
  await expect(page.locator("#viewRoot .static-map-card")).toBeVisible({ timeout: 8_000 });
}

async function requestRoute(page) {
  await page.locator('button[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toBeVisible({ timeout: 8_000 });
}

test("applies smooth entry motion to ordinary page changes and the station picker", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openTehran(page, "/#route");

  await page.locator('.header-nav-item[data-nav="stations"]').click();
  await expect(page.locator("#viewRoot")).toHaveClass(/page-enter/);
  await expect(page.locator("#viewRoot > *").first()).toBeVisible();

  await page.locator('.header-nav-item[data-nav="route"]').click();
  await page.locator('[data-action="pick-from"]').click();
  await expect(page.locator("#pickerSheet")).not.toHaveClass(/is-hidden/);
  expect(await page.locator(".sheet-panel").evaluate((panel) => getComputedStyle(panel).transitionDuration)).not.toBe("0s");
});

test("keeps keyboard focus inside station selection, restores it on close, and exposes real state", async ({ page }) => {
  await openTehran(page, "/#route");

  const originPicker = page.locator('[data-action="pick-from"]');
  await originPicker.focus();
  await page.keyboard.press("Enter");

  const sheet = page.locator("#pickerSheet");
  const search = page.locator("#sheetSearchInput");
  await expect(sheet).toHaveAttribute("aria-hidden", "false");
  await expect(search).toBeFocused();
  await expect(page.locator("#sheetResultsStatus")).not.toHaveText("");
  await expect(page.locator('[data-sheet-line="all"]')).toHaveAttribute("aria-pressed", "true");

  await page.locator('[data-close-sheet="true"]').first().focus();
  await page.keyboard.press("Shift+Tab");
  await expect.poll(() => page.evaluate(() => document.activeElement?.closest("#pickerSheet") !== null)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(sheet).toHaveAttribute("aria-hidden", "true");
  await expect(originPicker).toBeFocused();
  await expect(page.locator('.header-nav-item[data-nav="route"]')).toHaveAttribute("aria-current", "page");
});

test("adds the per-stop 30-second reliability addition before rounding route duration upward", async ({ page }) => {
  await page.addInitScript(() => {
    const RealDate = Date;
    const fixedTime = new RealDate("2026-09-05T23:30:00").valueOf();
    class FixedDate extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [fixedTime]));
      }
      static now() {
        return fixedTime;
      }
    }
    globalThis.Date = FixedDate;
  });
  await openTehran(page, "/#route?from=Tajrish&to=Gheytariyeh");
  await requestRoute(page);
  await expect(page.locator(".route-overview")).toContainText("۳ دقیقه");
});

test("explains the evidence behind the displayed route time", async ({ page }) => {
  await openTehran(page, "/#route?from=Tajrish&to=Gheytariyeh");
  await requestRoute(page);
  await expect(page.locator(".route-time-confidence")).toBeVisible();
  await expect(page.locator(".route-time-confidence strong")).toContainText("سطح اطمینان زمان");
  await expect(page.locator(".route-time-confidence small")).not.toHaveText("");
});

test("shows a structured station summary and recorded amenities", async ({ page }) => {
  await openTehran(page, "/#station/Tajrish");
  await expect(page.locator(".station-facts")).toBeVisible();
  await expect(page.locator(".station-facts-grid .station-fact")).toHaveCount(4);
  await expect(page.locator(".facility-grid")).toBeVisible();
});

test("shows the bundled offline Esfahan network map without street-view", async ({ page }) => {
  await openCity(page, "esfahan");
  await expect(page.locator('.static-map-card img[src="./assets/images/optimized/esfahan-metro-map.webp"]')).toBeVisible();
  await expect(page.locator(".osm-map-card")).toHaveCount(0);
});

test("shows the bundled offline Shiraz network map without street-view", async ({ page }) => {
  await openCity(page, "shiraz");
  await expect(page.locator('.static-map-card img[src="./assets/images/optimized/shiraz-metro-map.webp"]')).toBeVisible();
  await expect(page.locator(".static-map-card .section-caption")).toContainText("این تصویر قدیمی است");
  await expect(page.locator(".osm-map-card")).toHaveCount(0);
});

test("shows seven Shiraz line 2 stations and routes through Imam Hossein", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "shiraz");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#lines");
  await expect(page.locator('.line-option[data-line="2"]')).toBeVisible();
  await page.locator('.line-option[data-line="2"]').click();
  await expect(page.locator(".line-route-card .line-station-item")).toHaveCount(7);
  await expect(page.locator(".line-station-item").first()).toContainText("قهرمانان");
  await expect(page.locator(".line-station-item").last()).toContainText("امام حسین");

  await page.goto(`/#route?from=${encodeURIComponent("شیراز-21")}&to=${encodeURIComponent("شیراز-20")}`);
  await expect(page.locator("#viewRoot .route-card")).toBeVisible();
  await page.locator('button[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toContainText("امام حسین");
  await expect(page.locator(".route-overview .is-transfers .summary-value")).toHaveText("۱");
});

test("ranks normalized station matches before address matches and groups compact detail sections", async ({ page }) => {
  await openTehran(page, "/#route");
  await page.locator('[data-action="pick-from"]').click();
  await page.locator("#sheetSearchInput").fill("ازادی");
  await expect(page.locator(".sheet-item strong").first()).toHaveText("میدان آزادی");

  await page.goto("/#station/Meydan-e%20Azadi");
  await expect(page.locator(".detail-sections-pair")).toBeVisible();
  await expect(page.locator(".detail-sections-pair .detail-section-card")).toHaveCount(2);
  await expect(page.locator("#backButton i")).toHaveClass(/fa-arrow-left/);
  await expect(page.locator(".detail-sections-pair")).toHaveCSS("row-gap", "0px");
});

test("keeps journey station content visually stable on hover", async ({ page }) => {
  await openTehran(page, "/#route?from=Tehranpars&to=Meydan-e%20Azadi");
  await requestRoute(page);
  await page.locator(".journey-intermediate-toggle").first().click();

  const content = page.locator(".journey-station-content").nth(1);
  const before = await content.evaluate((node) => ({
    background: getComputedStyle(node).backgroundColor,
    paddingInlineStart: getComputedStyle(node).paddingInlineStart,
  }));
  await page.locator(".journey-station").nth(1).hover();
  const after = await content.evaluate((node) => ({
    background: getComputedStyle(node).backgroundColor,
    paddingInlineStart: getComputedStyle(node).paddingInlineStart,
  }));

  expect(after).toEqual(before);
});

test("stores a route-time accuracy rating without leaving the route page", async ({ page }) => {
  await openTehran(page, "/#route?from=Qolhak&to=Tehranpars");
  await page.locator('button[data-action="find-route"]').click();
  await expect(page.locator("#routeChoiceModal")).toBeVisible({ timeout: 8_000 });
  await page.locator('.route-choice-option[data-route-choice="fast"]').click();
  await expect(page.locator(".journey-card")).toBeVisible({ timeout: 8_000 });

  const rating = page.locator('.route-accuracy-feedback [data-rating="up"]');
  await rating.click();
  await expect(rating).toHaveClass(/is-active/);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("istgahyab-route-accuracy-v1"))).toContain('"tehran:Qolhak:Tehranpars":"up"');

  await page.locator('.route-accuracy-feedback [data-rating="down"]').click();
  await expect(page.locator('.route-accuracy-feedback [data-rating="down"]')).toHaveClass(/is-active/);
});

test("calculates a transfer journey from connected Tehran timetable legs", async ({ page }) => {
  await page.addInitScript(() => {
    const RealDate = Date;
    const fixedTime = new RealDate("2026-09-05T09:00:00").valueOf();
    class FixedDate extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [fixedTime]));
      }
      static now() {
        return fixedTime;
      }
    }
    globalThis.Date = FixedDate;
  });

  await openTehran(page, "/#route?from=Qolhak&to=Tehranpars");
  await page.locator('button[data-action="find-route"]').click();
  await expect(page.locator("#routeChoiceModal")).toBeVisible({ timeout: 8_000 });
  await page.locator('.route-choice-option[data-route-choice="fast"]').click();
  await expect(page.locator(".journey-card")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".route-timetable-note")).toContainText("بر اساس برنامه حرکت:", { timeout: 8_000 });
  await expect(page.locator(".route-timetable-note")).toContainText("رسیدن");
});

test("keeps bounded versioned map, nearby-place, and timetable data in IndexedDB", async ({ page }) => {
  await page.addInitScript(() => {
    const RealDate = Date;
    const fixedTime = new RealDate("2026-09-05T09:00:00").valueOf();
    class FixedDate extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [fixedTime]));
      }
      static now() {
        return fixedTime;
      }
    }
    globalThis.Date = FixedDate;
  });

  const getOfflineDataStats = () => page.evaluate(async () => new Promise((resolve, reject) => {
    const request = indexedDB.open("istgahyab-offline-data");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const stores = ["map-data", "nearby-places", "timetables"];
      const transaction = database.transaction(stores, "readonly");
      Promise.all(stores.map((storeName) => new Promise((done) => {
        const count = transaction.objectStore(storeName).count();
        count.onsuccess = () => done([storeName, count.result]);
        count.onerror = () => done([storeName, -1]);
      }))).then((entries) => resolve(Object.fromEntries(entries)));
    };
  }));

  await openTehran(page, "/#route?from=Tajrish&to=Gheytariyeh");
  await requestRoute(page);
  await expect(page.locator(".route-timetable-note")).toBeVisible({ timeout: 8_000 });
  await expect.poll(getOfflineDataStats).toEqual({ "map-data": 1, "nearby-places": 1, timetables: 1 });

  let scheduleRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/data/schedules/tehran-line-1.bundle.js")) scheduleRequests += 1;
  });
  await page.reload();
  await requestRoute(page);
  await expect(page.locator(".route-timetable-note")).toBeVisible({ timeout: 8_000 });
  expect(scheduleRequests).toBe(0);

  await page.evaluate(async () => {
    await Promise.all(Array.from({ length: 8 }, (_, index) => window.ISTGAHYAB_OFFLINE_DATA.write(
      "timetables", `capacity-check-${index}`, "test-version", { sample: index }
    )));
  });
  await expect.poll(getOfflineDataStats).toEqual({ "map-data": 1, "nearby-places": 1, timetables: 7 });

  await page.goto("/#more");
  await page.locator('[data-action="clear-offline-storage"]').click();
  await expect.poll(getOfflineDataStats).toEqual({ "map-data": 0, "nearby-places": 0, timetables: 0 });
});

test("shows the final night-train time from the active day schedule", async ({ page }) => {
  await page.addInitScript(() => {
    const RealDate = Date;
    const fixedTime = new RealDate("2026-09-05T01:00:00").valueOf();
    class FixedDate extends RealDate {
      constructor(...args) {
        if (args.length) {
          super(...args);
        } else {
          super(fixedTime);
        }
      }
      static now() {
        return fixedTime;
      }
    }
    globalThis.Date = FixedDate;
  });
  await openTehran(page, "/#route?from=Tajrish&to=Gheytariyeh");
  await expect.poll(() => page.evaluate(() => new Date().getHours())).toBe(1);
  await requestRoute(page);
  await expect(page.locator(".route-last-train-notice")).toContainText("آخرین حرکت شب در مبدا:");
});

test("does not show the first train of the next day as an active next departure", async ({ page }) => {
  await page.addInitScript(() => {
    const RealDate = Date;
    const fixedTime = new RealDate("2026-09-05T23:30:00").valueOf();
    class FixedDate extends RealDate {
      constructor(...args) {
        if (args.length) {
          super(...args);
        } else {
          super(fixedTime);
        }
      }
      static now() {
        return fixedTime;
      }
    }
    globalThis.Date = FixedDate;
  });

  await openTehran(page, "/#station/Tajrish");
  await expect(page.locator(".schedule-card").first()).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".schedule-next-pill").first()).toContainText("زمان بعدی نامشخص");
});

test("marks a metro route as outside service hours after the final departure", async ({ page }) => {
  await page.addInitScript(() => {
    const RealDate = Date;
    const fixedTime = new RealDate("2026-09-05T23:30:00").valueOf();
    class FixedDate extends RealDate {
      constructor(...args) {
        if (args.length) {
          super(...args);
        } else {
          super(fixedTime);
        }
      }
      static now() {
        return fixedTime;
      }
    }
    globalThis.Date = FixedDate;
  });

  await openTehran(page, "/#route?from=Tajrish&to=Gheytariyeh");
  await requestRoute(page);
  await expect(page.locator(".route-service-warning")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".journey-boarded-button")).toHaveCount(0);
  await expect(page.locator(".route-last-train-notice")).toHaveCount(0);
});

test("keeps the route alert available while the metro service is active", async ({ page }) => {
  await page.addInitScript(() => {
    const RealDate = Date;
    const fixedTime = new RealDate("2026-09-05T09:00:00").valueOf();
    class FixedDate extends RealDate {
      constructor(...args) {
        if (args.length) {
          super(...args);
        } else {
          super(fixedTime);
        }
      }
      static now() {
        return fixedTime;
      }
    }
    globalThis.Date = FixedDate;
  });

  await openTehran(page, "/#route?from=Tajrish&to=Gheytariyeh");
  await requestRoute(page);
  await expect(page.locator(".route-service-warning")).toHaveCount(0);
  await expect(page.locator(".route-last-train-notice")).toBeVisible();
  await expect(page.locator(".journey-boarded-button")).toBeVisible();
});

test("uses the saved English locale for city onboarding and switches the document to LTR", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.removeItem("istgahyab-city");
    localStorage.setItem("istgahyab-locale-v1", "en");
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Choose a city" })).toBeVisible({ timeout: 8_000 });
  await page.getByRole("button", { name: "Tehran and Karaj" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("button", { name: "Route" }).first()).toBeVisible();
});

test("shows the separate iOS Safari installation and update path when no native prompt exists", async ({ browser }) => {
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1",
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#route");
  await expect(page.locator("#installButton")).toBeVisible({ timeout: 8_000 });
  await page.locator("#installButton").click();
  await expect(page.locator("#installGuideModal")).toBeVisible();
  await expect(page.locator("#installGuideModal")).toContainText("Install on iPhone and iPad");
  await expect(page.locator("#installGuideModal")).toContainText("Add to Home Screen");
  await expect(page.locator("#installGuideModal")).toContainText("Get the latest version on iOS");
  await page.locator('[data-action="check-pwa-update"]').click();
  await expect(page.locator("#installGuideModal")).toContainText("Update checking is not available in this browser right now.");
  await context.close();
});

test("keeps the city from a shared hash route while a fresh visitor chooses only a language", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.removeItem("istgahyab-city");
    localStorage.removeItem("istgahyab-locale-v1");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#route?city=tehran&from=Ayatollah+Taleghani&to=Imam+Hossein");

  await expect(page.locator(".language-picker")).toBeVisible({ timeout: 8_000 });
  await page.locator('button[data-action="select-language"][data-locale="en"]').click();

  await expect(page.locator(".route-planner-card")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".city-option")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('button[data-action="pick-from"] strong')).toHaveText("Ayatollah Taleghani");
  await expect(page.locator('button[data-action="pick-to"] strong')).toHaveText("Imam Hossein");
});

test("opens a direct station URL with working navigation after first-run language selection", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.removeItem("istgahyab-city");
    localStorage.removeItem("istgahyab-locale-v1");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/?city=tehran&page=station&station=Tajrish");
  await expect(page.locator(".language-picker")).toBeVisible({ timeout: 8_000 });
  await page.locator('button[data-action="select-language"][data-locale="fa"]').click();

  await expect(page.locator(".detail-hero .detail-title")).toHaveText("تجریش", { timeout: 8_000 });
  await expect(page.locator("body")).not.toHaveClass(/city-picker-open|language-picker-open/);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".bottom-nav")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByLabel("منوی اصلی دسکتاپ").getByRole("link", { name: "ایستگاه‌ها" }).click();
  await expect(page.locator(".station-directory")).toBeVisible();
});

test("opens the Esfahan line from its direct Lines URL without a line-selection step", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/?city=esfahan&page=lines");
  await expect(page.locator(".line-showcase-title")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".line-route-card").first()).toBeVisible();
  await expect(page.locator(".line-selector-grid, .lines-empty-state")).toHaveCount(0);
  await expect(page).toHaveURL(/\?city=esfahan&page=lines$/);
});

test("retries a city after a transient data-load failure", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  let attempts = 0;
  await page.route("**/data/cities/esfahan.bundle.js*", (route) => {
    attempts += 1;
    return attempts === 1 ? route.abort("failed") : route.continue();
  });

  await page.goto("/");
  const esfahan = page.locator('[data-action="select-city"][data-city="esfahan"]');
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(esfahan).toBeVisible();
  await expect(page.locator(".page-loader")).toHaveCount(0);
  await esfahan.click();
  await expect(page.locator(".city-picker-error")).toBeVisible();
  await expect(page.locator("#viewRoot")).not.toHaveClass(/is-loading-view/);
  expect(attempts).toBe(1);

  await esfahan.click();
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 8_000 });
  expect(attempts).toBe(2);
  await page.locator("#activeCityLabel").click();
  await expect(page.locator(".city-picker-grid")).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.locator(".city-picker-grid")).toBeVisible();
  await page.locator('[data-action="select-city"][data-city="tehran"]').click();
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 8_000 });
});

test("keeps a direct city link recoverable when its first data load fails", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("istgahyab-locale-v1", "fa"));
  let attempts = 0;
  await page.route("**/data/cities/esfahan.bundle.js*", (route) => {
    attempts += 1;
    return attempts === 1 ? route.abort("failed") : route.continue();
  });

  await page.goto("/?city=esfahan&page=lines");
  await expect(page.locator(".city-picker-error")).toBeVisible();
  await page.locator('[data-action="select-city"][data-city="esfahan"]').click();
  await expect(page.locator(".line-showcase")).toBeVisible({ timeout: 8_000 });
  await expect(page).toHaveURL(/\?city=esfahan&page=lines$/);
  expect(attempts).toBe(2);
});

test("keeps every city option reachable on a mobile first visit", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("istgahyab-locale-v1", "fa"));
  await page.goto("/");
  await expect(page.locator(".city-picker-grid .city-option")).toHaveCount(6);
  await expect(page.locator(".bottom-nav")).toBeHidden();
  await page.locator('[data-action="select-city"][data-city="tehran_bus"]').click();
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 8_000 });
});

test("opens crawlable language and section URLs without requiring stored preferences", async ({ page }) => {
  await page.goto("/?lang=en&city=tehran&page=stations");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { name: "Metro station directory" })).toBeVisible({ timeout: 8_000 });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /lang=en.*city=tehran.*page=stations/);
});

test("uses history-based query URLs for internal navigation while keeping direct loading intact", async ({ page }) => {
  await openTehran(page);
  await page.getByLabel("منوی اصلی دسکتاپ").getByRole("link", { name: "ایستگاه‌ها" }).click();
  await expect(page).toHaveURL(/\?city=tehran&page=stations$/);
  await expect(page.locator(".station-directory")).toBeVisible({ timeout: 8_000 });
});

test("keeps the application usable after one unexpected runtime error", async ({ page }) => {
  await openTehran(page);
  await page.evaluate(() => window.dispatchEvent(new ErrorEvent("error", { error: new Error("test runtime boundary") })));
  await expect(page.locator(".runtime-error-notice")).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new ErrorEvent("error", { error: new Error("second runtime boundary") })));
  await expect(page.locator(".runtime-error-notice")).toHaveCount(1);
  await expect(page.locator(".route-planner-card")).toBeVisible();
});

test("keeps Dana as the interface font in every supported locale", async ({ browser }) => {
  for (const locale of ["fa", "ar", "en", "tr"]) {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const page = await context.newPage();
    await page.addInitScript((currentLocale) => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", currentLocale);
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
      const NativeDate = Date;
      class InServiceDate extends NativeDate {
        constructor(...args) {
          super(...(args.length ? args : ["2026-07-29T10:00:00"]));
        }
        static now() {
          return new NativeDate("2026-07-29T10:00:00").getTime();
        }
      }
      window.Date = InServiceDate;
    }, locale);
    await page.goto("/#route");
    await expect(page.locator(".route-planner-card")).toBeVisible({ timeout: 8_000 });
    await expect.poll(() => page.locator(".route-planner-card").evaluate((element) => getComputedStyle(element).fontFamily)).toContain("Dana");
    await context.close();
  }
});

test("mirrors core route controls exactly once between RTL and LTR", async ({ browser }) => {
  const inspect = async (locale) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const page = await context.newPage();
    await page.addInitScript((currentLocale) => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", currentLocale);
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
      const NativeDate = Date;
      class InServiceDate extends NativeDate {
        constructor(...args) {
          super(...(args.length ? args : ["2026-07-29T10:00:00"]));
        }
        static now() {
          return new NativeDate("2026-07-29T10:00:00").getTime();
        }
      }
      window.Date = InServiceDate;
    }, locale);
    await page.goto("/#route?city=tehran&from=Tehranpars&to=Meydan-e%20Azadi");
    await requestRoute(page);
    const layout = await page.evaluate(() => {
      const box = (selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return { left: rect.left, right: rect.right, center: rect.left + rect.width / 2 };
      };
      return {
        viewportWidth: window.innerWidth,
        brand: box(".brand-block"),
        city: box("#activeCityLabel"),
        theme: box("#themeButton"),
        pickerIcon: box(".route-picker-icon"),
        pickerCopy: box(".route-picker-content"),
        rail: box(".journey-station-rail"),
        content: box(".journey-station-content"),
        lineBorder: getComputedStyle(document.querySelector(".journey-card")).borderInlineStartWidth,
        backTransform: getComputedStyle(document.querySelector(".journey-boarded-chevron")).transform,
        font: getComputedStyle(document.querySelector(".route-planner-card")).fontFamily,
      };
    });
    await context.close();
    return layout;
  };

  const rtl = await inspect("fa");
  const ltr = await inspect("en");
  expect(rtl.brand.center).toBeCloseTo(rtl.viewportWidth / 2, 1);
  expect(ltr.brand.center).toBeCloseTo(ltr.viewportWidth / 2, 1);
  expect(rtl.city.center).toBeGreaterThan(rtl.brand.center);
  expect(rtl.theme.center).toBeLessThan(rtl.brand.center);
  expect(ltr.city.center).toBeLessThan(ltr.brand.center);
  expect(ltr.theme.center).toBeGreaterThan(ltr.brand.center);
  expect(rtl.pickerIcon.center).toBeGreaterThan(rtl.pickerCopy.center);
  expect(ltr.pickerIcon.center).toBeLessThan(ltr.pickerCopy.center);
  expect(rtl.rail.center).toBeGreaterThan(rtl.content.center);
  expect(ltr.rail.center).toBeLessThan(ltr.content.center);
  expect(rtl.lineBorder).toBe("3px");
  expect(ltr.lineBorder).toBe("3px");
  expect(rtl.backTransform).toBe("none");
  expect(ltr.backTransform).not.toBe("none");
  expect(ltr.font).toContain("Dana Latin Digits");
});

test("keeps the RTL desktop header in its Persian visual order", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#route");
  await expect(page.locator(".route-planner-card")).toBeVisible({ timeout: 8_000 });
  const header = await page.evaluate(() => {
    const center = (selector) => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return rect.left + rect.width / 2;
    };
    const verticalGaps = (selector) => {
      const topbar = document.querySelector(".topbar").getBoundingClientRect();
      const item = document.querySelector(selector).getBoundingClientRect();
      return { top: item.top - topbar.top, bottom: topbar.bottom - item.bottom };
    };
    const horizontalCenter = (selector) => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return rect.left + rect.width / 2;
    };
    return {
      brand: center(".brand-block"),
      controls: center(".topbar-left"),
      navGaps: verticalGaps(".header-nav"),
      brandGaps: verticalGaps(".brand-block"),
      routeCardCenter: horizontalCenter(".route-planner-card"),
      routeTitleCenter: horizontalCenter(".route-title"),
      routeCaptionCenter: horizontalCenter(".route-planner-top .section-caption"),
    };
  });
  expect(header.brand).toBeGreaterThan(header.controls);
  expect(header.navGaps.top).toBeCloseTo(header.navGaps.bottom, 1);
  expect(header.brandGaps.top).toBeCloseTo(header.brandGaps.bottom, 1);
  expect(header.routeTitleCenter).toBeCloseTo(header.routeCardCenter, 1);
  expect(header.routeCaptionCenter).toBeCloseTo(header.routeCardCenter, 1);
});

test("keeps the mobile dock out of desktop layouts", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openTehran(page);
  await expect(page.getByLabel("منوی اصلی دسکتاپ")).toBeVisible();
  await expect(page.getByLabel("منوی اصلی", { exact: true })).toBeHidden();
});

test("does not calculate a shared route before the commuter presses Show route", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#route?city=tehran&from=Tehranpars&to=Meydan-e%20Azadi");
  await expect(page.locator(".journey-card")).toHaveCount(0);
  await expect(page.locator(".route-empty")).toContainText("انتخاب‌ها کامل است");
  await requestRoute(page);
});

test("requires language selection before honoring legacy city storage", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.removeItem("istgahyab-locale-v1");
  });
  await page.goto("/#route");
  await expect(page.getByRole("heading", { name: "زبان موردنظر خود را انتخاب کنید" })).toBeVisible({ timeout: 8_000 });
  await expect(page.getByRole("button", { name: "Tehran and Karaj" })).toHaveCount(0);
});

test("renders the More page in English without Persian settings copy", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#more");
  await expect(page.getByRole("heading", { name: "More", exact: true })).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".more-settings-card")).toContainText("Active city");
  await expect(page.locator(".more-settings-card")).toContainText("App appearance");
  await expect(page.locator(".about-card")).toContainText("This web app is not affiliated");
  await expect(page.locator(".faq-card")).toContainText("Does it work offline?");
  await expect(page.locator(".more-settings-card")).not.toContainText("پوسته برنامه");
  const visiblePersian = await page.locator("#viewRoot").evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const results = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const value = node.nodeValue.trim();
      if (!value || !/[\u0600-\u06FF]/.test(value)) continue;
      const element = node.parentElement;
      if (element?.closest(".language-setting-options")) continue;
      if (element && getComputedStyle(element).display !== "none" && getComputedStyle(element).visibility !== "hidden") results.push(value);
    }
    return results;
  });
  expect(visiblePersian).toEqual([]);
});

test("renders localized More settings with the correct Arabic and Turkish document direction", async ({ browser }) => {
  const arabicContext = await browser.newContext({ serviceWorkers: "block" });
  const arabicPage = await arabicContext.newPage();
  await arabicPage.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "ar");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await arabicPage.goto("/#more");
  await expect(arabicPage.locator("html")).toHaveAttribute("lang", "ar");
  await expect(arabicPage.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(arabicPage.getByRole("heading", { name: "المزيد", exact: true })).toBeVisible({ timeout: 8_000 });
  await expect(arabicPage.locator(".more-settings-card")).toContainText("لغة التطبيق");
  await arabicContext.close();

  const turkishContext = await browser.newContext({ serviceWorkers: "block" });
  const turkishPage = await turkishContext.newPage();
  await turkishPage.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "tr");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await turkishPage.goto("/#more");
  await expect(turkishPage.locator("html")).toHaveAttribute("lang", "tr-TR");
  await expect(turkishPage.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(turkishPage.getByRole("heading", { name: "Diğer", exact: true })).toBeVisible({ timeout: 8_000 });
  await expect(turkishPage.locator(".more-settings-card")).toContainText("Uygulama dili");
  await turkishContext.close();
});

async function collectPersianInterfaceLeaks(page, locale) {
  return page.locator("body").evaluate((body, selectedLocale) => {
    const isVisible = (element) => {
      if (!element || element.closest("[data-preserve-language-name], .is-hidden, [hidden]")) return false;
      const style = getComputedStyle(element);
      return style.display !== "none" && style.visibility !== "hidden";
    };
    const hasLeak = (value) => selectedLocale === "ar"
      ? /[\u067E\u0686\u0698\u06AF\u06A9\u06CC]/.test(value)
      : /[\u0600-\u06FF]/.test(value);
    const leaks = [];
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const value = node.nodeValue.trim();
      if (value && hasLeak(value) && isVisible(node.parentElement)) leaks.push(value);
    }
    body.querySelectorAll("[placeholder], [aria-label], [title], [alt]").forEach((element) => {
      if (!isVisible(element)) return;
      ["placeholder", "aria-label", "title", "alt"].forEach((attribute) => {
        const value = element.getAttribute(attribute) || "";
        if (value && hasLeak(value)) leaks.push(`${attribute}: ${value}`);
      });
    });
    return [...new Set(leaks)];
  }, locale);
}

test("does not leak Persian interface text across primary screens, sheets, and modals", async ({ browser }) => {
  test.setTimeout(120_000);
  for (const locale of ["en", "ar", "tr"]) {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const page = await context.newPage();
    await page.addInitScript((currentLocale) => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", currentLocale);
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
    }, locale);

    await page.goto("/#route?city=tehran&from=Tehranpars&to=Meydan-e%20Azadi");
    await requestRoute(page);
    expect(await collectPersianInterfaceLeaks(page, locale)).toEqual([]);

    await page.locator(".journey-station-info").first().click();
    await expect(page.locator(".station-quick-panel")).toBeVisible();
    expect(await collectPersianInterfaceLeaks(page, locale)).toEqual([]);
    await page.locator(".station-quick-panel .station-quick-close").click();

    for (const path of ["/#station/Tehranpars", "/#stations", "/#lines", "/#map", "/#more"]) {
      await page.goto(path);
      await expect(page.locator("#viewRoot > *").first()).toBeVisible({ timeout: 8_000 });
      if (path === "/#lines") {
        await page.locator(".line-option").first().click();
        await expect(page.locator(".line-showcase")).toBeVisible();
      }
      expect(await collectPersianInterfaceLeaks(page, locale)).toEqual([]);
    }

    await page.goto("/#route");
    await page.locator(".route-picker").first().click();
    await expect(page.locator("#pickerSheet")).toBeVisible();
    expect(await collectPersianInterfaceLeaks(page, locale)).toEqual([]);
    await page.locator("#pickerSheet button[data-close-sheet]").first().click();
    await page.locator("#installGuideModal").evaluate((modal) => modal.classList.remove("is-hidden"));
    await expect(page.locator("#installGuideModal")).toBeVisible();
    expect(await collectPersianInterfaceLeaks(page, locale)).toEqual([]);
    await context.close();
  }
});

test("shows approved 3.0.0 release notes in every locale", async ({ browser }) => {
  const titles = {
    ar: "تحديثات الإصدار 3.0.0",
    en: "What’s new in version 3.0.0",
    tr: "3.0.0 sürümündeki yenilikler",
  };
  const notes = {
    ar: [
      "تحسين الجوانب الأساسية وإصلاح مشكلاتها",
      "تطبيق تحسينات وإصلاحات تقنية وتحسين الأداء",
      "الأخذ باقتراحات المستخدمين وملاحظاتهم!",
      "إضافة مزيد من الأخطاء لإصلاحها!",
    ],
    en: [
      "Improved and fixed core issues",
      "Applied technical and performance improvements",
      "Addressed user suggestions and feedback!",
      "Added more bugs to fix!",
    ],
    tr: [
      "Temel sorunlar giderildi ve iyileştirmeler yapıldı",
      "Teknik ve performans iyileştirmeleri uygulandı",
      "Kullanıcı önerileri ve geri bildirimleri değerlendirildi!",
      "Düzeltilecek daha fazla hata eklendi!",
    ],
  };
  for (const locale of ["en", "ar", "tr"]) {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const page = await context.newPage();
    await page.addInitScript((currentLocale) => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", currentLocale);
      localStorage.setItem("istgahyab-seen-release", "2.9.0");
    }, locale);
    await page.goto("/#route");
    await expect(page.locator("#releaseNotesModal")).toBeVisible({ timeout: 8_000 });
    await expect(page.locator("#releaseNotesTitle")).toHaveText(titles[locale]);
    await expect(page.locator("#releaseNotesModal li")).toHaveText(notes[locale]);
    expect(await collectPersianInterfaceLeaks(page, locale)).toEqual([]);
    await context.close();
  }
});

test("renders the empty route planner in English without Persian interface copy", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#route");
  await expect(page.locator(".route-planner-card")).toBeVisible({ timeout: 8_000 });
  const visiblePersian = await page.locator("#viewRoot").evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const results = [];
    while (walker.nextNode()) {
      const value = walker.currentNode.nodeValue.trim();
      const element = walker.currentNode.parentElement;
      if (value && /[\u0600-\u06FF]/.test(value) && element && getComputedStyle(element).display !== "none") results.push(value);
    }
    return results;
  });
  expect(visiblePersian).toEqual([]);
});

test("renders station-detail interface chrome in English while preserving source place data", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#station/Tehranpars");
  await expect(page.locator(".station-detail-layout")).toBeVisible({ timeout: 8_000 });
  await expect(page.getByRole("heading", { name: "Station amenities" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nearby places" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Train schedule" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Use as origin" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open in Google Maps" })).toBeVisible();
});

test("uses the canonical Persian station name after selecting an encoded detail URL as an origin or destination", async ({ page }) => {
  await openTehran(page, "/#station/Imam%20Hossein");
  await expect(page.locator(".detail-title")).toContainText("امام حسین");

  await page.getByRole("button", { name: "انتخاب به عنوان مبدا" }).click();
  await expect(page.locator('button[data-action="pick-from"] strong')).toContainText("امام حسین");
  await expect(page.locator('button[data-action="pick-from"] strong')).not.toContainText("%");

  await page.goto("/#station/Imam%2520Hossein");
  await expect(page.locator(".detail-title")).toContainText("امام حسین");
  await page.getByRole("button", { name: "انتخاب به عنوان مقصد" }).click();
  await expect(page.locator('button[data-action="pick-to"] strong')).toContainText("امام حسین");
  await expect(page.locator('button[data-action="pick-to"] strong')).not.toContainText("%");
});

test("starts a route alert from a user gesture with haptic and visual feedback", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
    localStorage.removeItem("istgahyab-haptics-enabled-v1");
    const NativeDate = Date;
    class InServiceDate extends NativeDate {
      constructor(...args) {
        super(...(args.length ? args : ["2026-07-29T10:00:00"]));
      }
      static now() {
        return new NativeDate("2026-07-29T10:00:00").getTime();
      }
    }
    window.Date = InServiceDate;
    window.__hapticPatterns = [];
    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      value: (pattern) => { window.__hapticPatterns.push(pattern); return true; },
    });
  });
  await page.goto("/#route?city=tehran&from=Tehranpars&to=Meydan-e%20Azadi");
  await requestRoute(page);
  await page.getByRole("button", { name: "سوار اولین ایستگاه شدم" }).click();
  await expect.poll(() => page.evaluate(() => window.__hapticPatterns.length)).toBe(1);
  await expect(page.locator(".journey-boarded-button")).toContainText("هشدار مسیر فعال است");
  await expect(page.locator(".journey-nutbar")).toBeVisible();

  const alertColors = await page.locator(".journey-boarded-button").evaluate((button) => {
    const lightColor = getComputedStyle(button).color;
    const lightBackground = getComputedStyle(button).backgroundImage;
    document.documentElement.dataset.theme = "dark";
    const darkColor = getComputedStyle(button).color;
    const darkBackground = getComputedStyle(button).backgroundImage;
    return {
      lightColor,
      lightBackground,
      darkColor,
      darkBackground,
    };
  });
  expect(alertColors.lightColor).toBe("rgb(255, 255, 255)");
  expect(alertColors.darkColor).toBe("rgb(255, 255, 255)");
  expect(alertColors.lightBackground).not.toBe("none");
  expect(alertColors.darkBackground).not.toBe("none");
});

test("shows a compact header route summary only while the journey is in view", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#route?city=tehran&from=Tehranpars&to=Meydan-e%20Azadi");
  await requestRoute(page);
  await expect(page.locator(".header-route-summary")).not.toHaveClass(/is-visible/);
  await page.evaluate(() => {
    const journey = document.querySelector(".journey-card");
    window.scrollTo(0, journey.getBoundingClientRect().top + window.scrollY);
    window.dispatchEvent(new Event("scroll"));
  });
  await expect(page.locator(".header-route-summary")).toHaveClass(/is-visible/);
  const layout = await page.evaluate(() => {
    const summary = document.querySelector(".header-route-summary").getBoundingClientRect();
    const topbar = document.querySelector(".topbar").getBoundingClientRect();
    const origin = document.querySelector(".header-route-origin").getBoundingClientRect();
    const direction = document.querySelector(".header-route-direction").getBoundingClientRect();
    const destination = document.querySelector(".header-route-destination").getBoundingClientRect();
    return { summary, topbar, origin, direction, destination, viewportWidth: innerWidth };
  });
  expect(layout.summary.height).toBeLessThanOrEqual(32);
  expect(layout.topbar.height).toBeLessThanOrEqual(100);
  expect(layout.summary.x).toBeCloseTo(0, 0);
  expect(layout.summary.width).toBeCloseTo(layout.viewportWidth, 0);
  expect(layout.summary.y).toBeCloseTo(layout.topbar.bottom, 0);
  expect(layout.origin.x).toBeGreaterThan(layout.direction.x);
  expect(layout.destination.x).toBeLessThan(layout.direction.x);
});

test("hides the boarding alert outside metro hours and keeps the quick panel map-only", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
    const NativeDate = Date;
    class BeforeServiceDate extends NativeDate {
      constructor(...args) {
        super(...(args.length ? args : ["2026-07-29T03:00:00"]));
      }
      static now() {
        return new NativeDate("2026-07-29T03:00:00").getTime();
      }
    }
    window.Date = BeforeServiceDate;
  });
  await page.goto("/#route?city=tehran&from=Tehranpars&to=Meydan-e%20Azadi");
  await requestRoute(page);
  await expect(page.locator(".route-service-warning")).toBeVisible();
  await expect(page.locator(".journey-boarded-button")).toHaveCount(0);

  await page.locator(".journey-station-info").first().click();
  await expect(page.locator(".station-quick-panel")).toBeVisible();
  await expect(page.locator(".station-quick-panel [data-action=\"set-from-station\"], .station-quick-panel [data-action=\"set-to-station\"]")).toHaveCount(0);
  await expect(page.locator(".station-quick-panel a.small-button")).toHaveCount(4);
  await expect(page.locator('.station-quick-panel [data-action="open-quick-station-detail"]')).toBeVisible();
  await page.locator('.station-quick-panel [data-action="open-quick-station-detail"]').click();
  await expect(page.locator(".station-detail-layout")).toBeVisible();
});

test("lets the commuter choose between the fastest route and fewest transfers", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#route");
  await page.locator(".route-picker-primary").first().click();
  await page.locator("button[data-station=\"Qolhak\"]").click();
  await page.locator(".route-picker-primary").nth(1).click();
  await page.locator("button[data-station=\"Tehranpars\"]").click();
  await page.getByRole("button", { name: "نمایش مسیر" }).click();
  await expect(page.locator("#routeChoiceModal")).toBeVisible({ timeout: 8_000 });
  await expect(page.getByRole("button", { name: "سریع‌ترین مسیر" })).toBeVisible();
  await expect(page.getByRole("button", { name: "کمترین تعویض" })).toBeVisible();

  await page.getByRole("button", { name: "کمترین تعویض" }).click();
  await expect(page.locator("#routeChoiceModal")).toBeHidden();
  await expect(page.locator(".journey-card")).toBeVisible();
});

test("stores the route preference in More and applies it to long transfer choices", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#more");
  await page.getByRole("button", { name: "کمترین تعویض" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("istgahyab-route-preference-v1"))).toBe("fewest");
  await page.goto("/#route?city=tehran&from=Qolhak&to=Tehranpars");
  await page.getByRole("button", { name: "نمایش مسیر" }).click();
  await expect(page.locator("#routeChoiceModal")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator('.route-choice-option[data-route-choice="fewest"]')).toHaveClass(/is-recommended/);
});

test("aligns Persian release notes from the right without breaking LTR", async ({ browser }) => {
  for (const [locale, expectedDirection] of [["fa", "rtl"], ["en", "ltr"]]) {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const page = await context.newPage();
    await page.addInitScript((currentLocale) => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", currentLocale);
      localStorage.setItem("istgahyab-seen-release", "2.9.0");
    }, locale);
    await page.goto("/#route");
    await expect(page.locator("#releaseNotesModal")).toBeVisible({ timeout: 8_000 });
    await expect(page.locator(".release-notes-panel")).toHaveCSS("direction", expectedDirection);
    const layout = await page.locator(".release-notes-panel li").first().evaluate((item) => {
      const bullet = getComputedStyle(item, "::before");
      return { textAlign: getComputedStyle(item).textAlign, left: bullet.left, right: bullet.right };
    });
    expect(layout.textAlign).toBe(locale === "fa" ? "right" : "left");
    expect(locale === "fa" ? layout.right : layout.left).not.toBe("auto");
    await context.close();
  }
});

test("localizes route choices and copyright for every non-default locale", async ({ browser }) => {
  test.setTimeout(90_000);
  for (const locale of ["ar", "en", "tr"]) {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const page = await context.newPage();
    await page.addInitScript((currentLocale) => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", currentLocale);
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
    }, locale);
    await page.goto("/#route");
    await page.locator(".route-picker-primary").first().click();
    await page.locator("button[data-station=\"Qolhak\"]").click();
    await page.locator(".route-picker-primary").nth(1).click();
    await page.locator("button[data-station=\"Tehranpars\"]").click();
    await page.locator("button[data-action=\"find-route\"]").click();
    await expect(page.locator("#routeChoiceModal")).toBeVisible({ timeout: 8_000 });
    expect(await collectPersianInterfaceLeaks(page, locale)).toEqual([]);
    await expect(page.locator(".app-footer")).toContainText("Amirreza Shayesteh Far");
    await expect(page.locator(".app-footer")).toContainText("All material and intellectual rights");
    await context.close();
  }
});

function collectConsoleErrors(page) {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test.describe("desktop transit journeys", () => {
  test.use({ viewport: { width: 1366, height: 900 } });

  test("omits smart routing from desktop navigation", async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await openTehran(page);

    const desktopNavigation = page.getByLabel("منوی اصلی دسکتاپ");
    await expect(desktopNavigation.getByRole("button", { name: "هوشمند" })).toHaveCount(0);
    await expect(desktopNavigation.locator('[data-nav="smart-route"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("renders station groups as non-clickable desktop headings", async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await openTehran(page, "/#stations");

    const firstGroupHead = page.locator(".station-line-group-head").first();
    await expect(firstGroupHead).toHaveJSProperty("tagName", "DIV");
    await expect(page.locator(".station-line-group-chevron")).toHaveCount(0);
    await expect(page.locator(".station-directory-list").first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("keeps recent route removal aligned and functional", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("istgahyab-route-history-tehran", JSON.stringify([
        { from: "Tehranpars", to: "Meydan-e Azadi", stops: 12, transferCount: 1, estimatedTime: "۲۸ دقیقه" },
        { from: "Tajrish", to: "Ferdowsi", stops: 7, transferCount: 0, estimatedTime: "۱۶ دقیقه" },
      ]));
    });
    await openTehran(page);

    await expect(page.locator(".route-history-row")).toHaveCount(2);
    const alignment = await page.locator(".route-history-remove").first().evaluate((button) => {
      const icon = button.querySelector("i");
      const box = button.getBoundingClientRect();
      const iconBox = icon.getBoundingClientRect();
      return Math.abs((box.left + box.width / 2) - (iconBox.left + iconBox.width / 2)) + Math.abs((box.top + box.height / 2) - (iconBox.top + iconBox.height / 2));
    });
    expect(alignment).toBeLessThanOrEqual(1);
    await page.locator(".route-history-remove").first().click();
    await expect(page.locator(".route-history-row")).toHaveCount(1);
  });

  test("opens a recent route directly without requiring a second route submission", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("istgahyab-route-history-tehran", JSON.stringify([
        { from: "Tehranpars", to: "Meydan-e Azadi", stops: 12, transferCount: 1, estimatedTime: "۲۸ دقیقه" },
      ]));
    });
    await openTehran(page);
    await page.locator('button[data-action="use-route-history"]').click();
    await expect(page.locator(".journey-card")).toBeVisible({ timeout: 8_000 });
    await expect(page.locator(".route-empty.is-ready")).toHaveCount(0);
  });

  test("keeps recent route histories isolated for each city in browser storage", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("istgahyab-route-history-tehran", JSON.stringify([
        { from: "Tehranpars", to: "Meydan-e Azadi", stops: 12, transferCount: 1, estimatedTime: "۲۸ دقیقه" },
      ]));
      localStorage.setItem("istgahyab-route-history-mashhad", JSON.stringify([
        { from: "VakilAbad", to: "Azadi", stops: 10, transferCount: 0, estimatedTime: "۲۴ دقیقه" },
      ]));
    });

    await openTehran(page);
    await expect(page.locator(".route-history-row")).toHaveCount(1);
    await expect(page.locator(".route-history-item")).toContainText("تهرانپارس");

    await page.goto("/#route?city=mashhad");
    await expect(page.locator(".route-history-row")).toHaveCount(1);
    await expect(page.locator(".route-history-item")).toContainText("وکیل آباد");
    await expect(page.locator(".route-history-item")).not.toContainText("تهرانپارس");

    const storedHistories = await page.evaluate(() => ({
      tehran: localStorage.getItem("istgahyab-route-history-tehran"),
      mashhad: localStorage.getItem("istgahyab-route-history-mashhad"),
    }));
    expect(storedHistories.tehran).toContain("Tehranpars");
    expect(storedHistories.mashhad).toContain("VakilAbad");
  });

  test("opens a station detail from an in-page hash at the top of the page", async ({ page }) => {
    await openTehran(page);
    await page.evaluate(() => {
      window.scrollTo(0, 480);
      window.location.hash = "station/Daneshgah-e%20Sharif";
    });
    await expect(page.locator(".station-detail-layout")).toBeVisible({ timeout: 8_000 });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("copies a restorable route link without moving the page", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", "fa");
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: (value) => { window.__copiedRouteUrl = value; return Promise.resolve(); } },
      });
    });
    await page.goto("/#route?city=tehran&from=Tehranpars&to=Meydan-e%20Azadi");
    await requestRoute(page);
    await expect(page.locator(".route-share-card")).toBeVisible({ timeout: 8_000 });
    await page.locator(".journey-station-info").first().click();
    await expect(page.locator(".station-quick-panel")).toBeVisible();
    expect(await page.locator(".station-quick-panel").evaluate((panel) => getComputedStyle(panel).transitionDuration)).not.toBe("0s");
    await page.getByRole("button", { name: "بستن" }).click();
    await page.locator(".route-share-actions").scrollIntoViewIfNeeded();
    const scrollBeforeShare = await page.evaluate(() => window.scrollY);
    await page.getByRole("button", { name: "اشتراک‌گذاری مسیر" }).click();
    await expect(page.locator(".route-share-nut")).toContainText("لینک مسیر");
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBeforeShare);
    await expect.poll(() => page.evaluate(() => window.__copiedRouteUrl || "")).toContain("https://istgahyab.ir/#route?city=tehran&from=Tehranpars&to=Meydan-e+Azadi");
    const copiedRoute = await page.evaluate(() => window.__copiedRouteUrl);
    await page.getByRole("button", { name: "کپی مسیر" }).click();
    await expect(page.locator(".route-share-nut")).toContainText("جزئیات مسیر");
    await page.goto("/" + new URL(copiedRoute).hash);
    await requestRoute(page);
    await expect(page.locator(".route-share-card")).toBeVisible({ timeout: 8_000 });
  });

  test("keeps acknowledged release notes hidden and omits smart routing in BRT mode", async ({ page, browser }) => {
    await page.addInitScript(() => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", "fa");
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
    });
    await page.goto("/#route");
    await expect(page.locator("#releaseNotesModal")).toBeHidden({ timeout: 8_000 });

    const busContext = await browser.newContext({ serviceWorkers: "block" });
    const busPage = await busContext.newPage();
    await busPage.addInitScript(() => {
      localStorage.setItem("istgahyab-city", "tehran_bus");
      localStorage.setItem("istgahyab-locale-v1", "fa");
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
    });
    await busPage.goto("/#route");
    await expect(busPage.getByRole("button", { name: "هوشمند" })).toHaveCount(0);
    await expect(busPage.locator('[data-nav="smart-route"]')).toHaveCount(0);
    await busContext.close();
  });

  test("defers release notes until after city selection", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem("istgahyab-city");
      localStorage.setItem("istgahyab-locale-v1", "fa");
      localStorage.setItem("istgahyab-seen-release", "2.9.0");
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "کدام شهر را انتخاب می‌کنید؟" })).toBeVisible({ timeout: 8_000 });
    await expect(page.locator("#releaseNotesModal")).toBeHidden();
    await page.getByRole("button", { name: "تهران و کرج" }).click();
    await expect(page.locator("#releaseNotesModal")).toBeVisible({ timeout: 8_000 });
  });

  test("renders every Tehran line 3 station, keeps origin immediate, and loads the selected destination", async ({ page }) => {
    await openTehran(page);
    await page.getByRole("button", { name: /انتخاب ایستگاه مبدا/ }).click();
    const lineFilters = page.locator("#sheetLineFilters");
    await expect(lineFilters).toBeVisible();
    await expect(lineFilters.getByRole("button", { name: "همه" })).toHaveClass(/is-active/);
    await expect(page.locator(".sheet-item-line").first()).toContainText("خط");
    await expect(page.locator(".sheet-item small")).toHaveCount(0);
    await lineFilters.getByRole("button", { name: "خط ۳" }).click();
    await expect(page.locator(".sheet-item")).toHaveCount(25);
    await expect(page.locator(".sheet-line-filter-row")).toHaveCSS("z-index", "3");
    await page.getByRole("button", { name: /^قائم خط ۳/ }).click();
    await expect(page.locator(".page-loader")).toHaveCount(0);

    await page.getByRole("button", { name: /انتخاب ایستگاه مقصد/ }).click();
    await lineFilters.getByRole("button", { name: "خط ۳" }).click();
    await expect(page.getByRole("button", { name: /^قائم خط ۳/ })).toHaveCount(0);
    await page.locator(".sheet-item").filter({ hasText: "آزادگان" }).click();
    await expect(page.locator(".page-loader")).toHaveCount(0);
    await expect(page.locator(".journey-card")).toHaveCount(0);
    await requestRoute(page);
    await expect(page.locator(".route-overview-journey")).toHaveCount(0);
    await expect(page.locator(".journey-station-content small").first()).toContainText("زمان تقریبی رسیدن");
    expect((await page.locator(".journey-station-content").allTextContents()).join(" ")).not.toContain("ایستگاه بین مسیر");
  });

  test("matches Arabic and Persian keyboard variants in the station picker", async ({ page }) => {
    await openTehran(page);
    await page.getByRole("button", { name: /انتخاب ایستگاه مبدا/ }).click();
    await page.locator("#sheetSearchInput").fill("ازادی");
    await expect(page.locator(".sheet-item").filter({ hasText: "آزادی" }).first()).toBeVisible();
    await page.locator("#sheetSearchInput").fill("شهید آرمان علی وردی");
    await expect(page.locator(".sheet-item").filter({ hasText: "کوهسار" }).first()).toBeVisible();
    await expect(page.locator(".sheet-item").filter({ hasText: "شهید آرمان علی وردی" })).toHaveCount(0);
    await page.locator("#sheetSearchInput").fill("شهیدان باقری");
    await expect(page.locator(".sheet-item").filter({ hasText: "شهید باقری" }).first()).toBeVisible();
  });

  test("exposes saved stations in both route sheets and disables unspecified shortcuts", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("istgahyab-home-station-tehran", "Tehranpars");
      localStorage.setItem("istgahyab-favorite-stations-tehran", JSON.stringify(["Tajrish"]));
      localStorage.removeItem("istgahyab-work-station-tehran");
    });
    await openTehran(page);

    await page.locator(".route-picker-primary").first().click();
    await expect(page.locator(".sheet-saved-station").filter({ hasText: "تهرانپارس" })).toBeEnabled();
    await expect(page.locator(".sheet-saved-station").filter({ hasText: "محل کار" })).toBeDisabled();
    await page.getByRole("button", { name: "خانه تهرانپارس" }).click();
    await expect(page.locator(".route-picker-primary").first()).toContainText("تهرانپارس");

    await page.locator(".route-picker-primary").nth(1).click();
    await expect(page.locator(".sheet-saved-station").filter({ hasText: "تهرانپارس" })).toBeDisabled();
    await expect(page.locator(".sheet-saved-station").filter({ hasText: "تهرانپارس" })).toContainText("همان مبدا");
    await expect(page.locator(".sheet-saved-station").filter({ hasText: "تجریش" })).toBeEnabled();
  });

test("keeps theme selection available during city onboarding and gives the sheet a usable dismissal area", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/");
  await expect(page.locator(".city-picker")).toBeVisible();
  await page.locator("#themeButton").click();
  await expect(page.locator("#themeMenu")).toBeVisible();
  await page.locator('#themeMenu [data-theme-choice="dark"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByRole("button", { name: "تهران و کرج" }).click();
  await expect(page.locator(".route-card")).toBeVisible();
  await page.locator('[data-action="pick-from"]').click();
  await page.locator(".sheet-dismiss-area").click();
  await expect(page.locator("#pickerSheet")).toHaveAttribute("aria-hidden", "true");
});

test("offers saved-station management from the origin and destination sheets", async ({ page }) => {
  await openTehran(page);
  await page.locator('[data-action="pick-from"]').click();
  await page.locator('[data-action="manage-saved-stations"]').click();
  await expect(page.locator(".saved-stations-manager-card")).toBeVisible();

  await page.goto("/#route");
  await page.locator('[data-action="pick-to"]').click();
  await expect(page.locator('[data-action="manage-saved-stations"]')).toBeVisible();
});

  test("animates the station picker and presents a clear route empty state", async ({ page }) => {
    await openTehran(page);
    await expect(page.locator(".route-empty-mark")).toBeVisible();
    await expect(page.locator(".route-empty")).toContainText("مبدا و مقصد");
    await page.locator(".route-picker-primary").first().click();
    await expect(page.locator(".sheet-panel")).toBeVisible();
    expect(await page.locator(".sheet-panel").evaluate((panel) => getComputedStyle(panel).transitionDuration)).not.toBe("0s");
  });

  test("keeps station facility filters exclusive and removes redundant station detail blocks", async ({ page }) => {
    await openTehran(page, "/#stations");
    await page.getByRole("button", { name: "آسانسور" }).click();
    await expect(page.getByRole("button", { name: "آسانسور" })).toHaveClass(/is-active/);
    await page.getByRole("button", { name: "سرویس بهداشتی" }).click();
    await expect(page.getByRole("button", { name: "سرویس بهداشتی" })).toHaveClass(/is-active/);
    await expect(page.getByRole("button", { name: "آسانسور" })).not.toHaveClass(/is-active/);

    const newFilters = [
      { facility: "bicycleParking", present: "Gheytariyeh", absent: "Tajrish" },
      { facility: "prayerRoom", present: "Tajrish", absent: "Namayeshgah-e Shahr-e Aftab" },
      { facility: "cleanFood", present: "Tajrish", absent: "Shahid Sadr" },
    ];
    for (const { facility, present, absent } of newFilters) {
      const button = page.locator(`.station-filter-button[data-facility="${facility}"]`);
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator('.station-filter-button[aria-pressed="true"]')).toHaveCount(1);
      await expect(page.locator(`#stationsList [data-station="${present}"]`).first()).toBeAttached();
      await expect(page.locator(`#stationsList [data-station="${absent}"]`)).toHaveCount(0);
    }
    await page.locator('.station-filter-button[data-facility="cleanFood"]').click();
    await expect(page.locator('.station-filter-button[aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('#stationsList [data-station="Shahid Sadr"]').first()).toBeAttached();

    await page.goto("/#station/Tehranpars");
    await expect(page.locator(".detail-overview-grid")).toHaveCount(0);
    await expect(page.locator(".detail-ribbon-text")).toHaveCount(0);
  });

  test("hides the install settings row in standalone mode", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", "fa");
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
      Object.defineProperty(navigator, "standalone", { configurable: true, value: true });
    });
    await page.goto("/#more");
    await expect(page.locator(".more-settings-card")).toBeVisible({ timeout: 8_000 });
    await expect(page.locator(".more-settings-card .settings-row").filter({ hasText: "نصب روی گوشی" })).toHaveCount(0);
  });

  test("uses local saved stations from the picker", async ({ page }) => {
    await openTehran(page, "/#station/Tehranpars");
    await expect(page.getByRole("button", { name: "افزودن به علاقه‌مندی‌ها" })).toBeVisible();
    await page.getByRole("button", { name: "افزودن به علاقه‌مندی‌ها" }).click();
    await expect(page.getByRole("button", { name: "ذخیره شده" })).toBeVisible();
    await page.getByRole("button", { name: "خانه" }).click();
    await page.goto("/#route");
    await page.locator(".route-picker-primary").first().click();
    await expect(page.locator(".route-saved-card")).toHaveCount(0);
    await page.getByRole("button", { name: "خانه تهرانپارس" }).click();
    await expect(page.locator(".route-picker-primary").first()).toContainText("تهرانپارس");
    await page.locator(".route-picker-primary").first().click();
    await expect(page.locator(".route-history-meta")).toHaveCount(0);
    await page.locator(".sheet-panel button[data-close-sheet=\"true\"]").first().click();

    await page.getByLabel("منوی اصلی دسکتاپ").getByRole("link", { name: "بیشتر" }).click();
    await expect(page.locator(".saved-stations-manager-card")).toContainText("تهرانپارس");
    await page.locator(".saved-stations-manager-card").getByRole("button", { name: "تغییر" }).first().click();
    await expect(page.getByRole("heading", { name: "انتخاب ایستگاه خانه" })).toBeVisible();
    const selectedStation = await page.locator(".sheet-list .sheet-item strong").first().innerText();
    await page.locator(".sheet-list .sheet-item").first().click();
    await expect(page.locator(".saved-stations-manager-card")).toContainText(selectedStation.trim());
  });

  test("clears only offline caches from settings while preserving local app preferences", async ({ page }) => {
    await openTehran(page, "/#more");
    await expect(page.getByRole("button", { name: "پاکسازی" })).toBeVisible();
    await page.getByRole("button", { name: "پاکسازی" }).click();
    await expect(page.getByText("حافظه آفلاین پاک شد")).toBeVisible();
  });

  test("renders only the hero card for an unrelated hash", async ({ page }) => {
    await openTehran(page, "/#wewef");
    await expect(page.locator("#viewRoot .hero-card")).toHaveCount(1);
    await expect(page.locator("#viewRoot .quick-grid, #viewRoot .line-chip-row, #viewRoot .stats-row, #viewRoot .route-card")).toHaveCount(0);
  });
});

test("continues safely with malformed persisted data and sanitizes station-search markup", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
    localStorage.setItem("istgahyab-route-history-tehran", "{not-json");
    localStorage.setItem("istgahyab-favorite-stations-tehran", "{\"not\":\"an-array\"}");
  });

  await page.goto("/#route?city=tehran&from=%3Cimg%20id%3Dsecurity-probe%20src%3Dx%3E");
  await expect(page.locator(".route-planner-card")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator("#security-probe")).toHaveCount(0);

  await page.locator(".route-picker-primary").first().click();
  const search = page.locator("#sheetSearchInput");
  await search.fill('<img id="security-probe" src=x> آزادی');
  await expect(search).not.toHaveValue(/[<>]/);
  await expect(page.locator("#security-probe")).toHaveCount(0);
  await expect(page.locator(".sheet-item")).toHaveCount(0);
});

test("opens the language-first flow when browser storage is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() { throw new DOMException("Storage disabled", "SecurityError"); },
    });
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "زبان موردنظر خود را انتخاب کنید" })).toBeVisible({ timeout: 8_000 });
});

test.describe("mobile station presentation", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("keeps all six facility filters usable without horizontal overflow", async ({ page }) => {
    await openTehran(page, "/#stations");
    const filters = page.locator(".station-filter-button");
    await expect(filters).toHaveCount(6);
    await filters.filter({ hasText: "پارکینگ دوچرخه" }).click();
    await expect(filters.filter({ hasText: "پارکینگ دوچرخه" })).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test("keeps the mobile header physically aligned in RTL", async ({ page }) => {
    await openTehran(page, "/#route");
    const layout = await page.evaluate(() => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
      return {
        brand: rect(".brand-block"),
        city: rect("#activeCityLabel"),
        theme: rect("#themeButton"),
        caption: rect(".brand-mobile-caption"),
        width: innerWidth,
      };
    });
    expect(layout.brand.x + layout.brand.width / 2).toBeCloseTo(layout.width / 2, 1);
    expect(layout.city.x).toBeGreaterThan(layout.brand.x);
    expect(layout.theme.x).toBeLessThan(layout.brand.x);
    expect(layout.caption.y).toBeGreaterThan(layout.brand.y);

    const beforeClick = layout.brand.x;
    await page.locator(".brand-block").click();
    await expect(page.locator(".route-planner-card")).toBeVisible();
    const afterClick = await page.locator(".brand-block").evaluate((element) => element.getBoundingClientRect().x);
    expect(afterClick).toBeCloseTo(beforeClick, 1);
  });

  test("keeps the theme button fixed when the mobile back button is shown", async ({ page }) => {
    await openTehran(page, "/#route");
    const themeAtRoute = await page.locator("#themeButton").evaluate((button) => button.getBoundingClientRect().x);
    await page.goto("/#station/Tehranpars");
    await expect(page.locator("#backButton")).toBeVisible();
    const controls = await page.evaluate(() => {
      const theme = document.querySelector("#themeButton").getBoundingClientRect();
      const back = document.querySelector("#backButton").getBoundingClientRect();
      return { theme, back };
    });
    expect(controls.theme.x).toBeCloseTo(themeAtRoute, 1);
    expect(controls.back.x).toBeGreaterThan(controls.theme.x);
  });

  test("uses the redesigned dock as the only mobile primary navigation", async ({ page }) => {
    await openTehran(page, "/#route");
    const dock = page.getByLabel("منوی اصلی", { exact: true });
    await expect(dock).toBeVisible();
    await expect(page.getByLabel("منوی اصلی دسکتاپ")).toBeHidden();
    await expect(dock.getByRole("button")).toHaveCount(5);
    await expect(dock.getByRole("button", { name: "نقشه" })).toBeVisible();
    await expect(dock.getByRole("button", { name: "هوشمند" })).toHaveCount(0);
    await expect(dock.getByRole("button", { name: "مسیریابی" })).toHaveClass(/is-active/);

    const layout = await dock.evaluate((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return { position: style.position, bottom: rect.bottom, viewport: window.innerHeight };
    });
    expect(layout.position).toBe("fixed");
    expect(layout.bottom).toBeCloseTo(layout.viewport, 1);
  });

  test("keeps nearby places contained and station groups accordion-only", async ({ page }, testInfo) => {
    const errors = collectConsoleErrors(page);
    await openTehran(page, "/#station/Tehranpars");

    await expect(page.locator(".place-item.place-tile").first()).toBeVisible({ timeout: 8_000 });
    await expect(page.locator(".detail-ribbon-text")).toBeHidden();
    await expect(page.locator(".detail-map-links .detail-map-link")).toHaveCount(4);
    for (const box of await page.locator(".detail-map-links .detail-map-link").evaluateAll((items) => items.map((item) => ({ scrollWidth: item.scrollWidth, clientWidth: item.clientWidth })))) {
      expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
    }
    const gridColumns = await page.locator(".places-grid").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length);
    expect(gridColumns).toBe(2);
    for (const box of await page.locator(".place-item.place-tile").evaluateAll((items) => items.map((item) => ({ scrollWidth: item.scrollWidth, clientWidth: item.clientWidth })))) {
      expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
    }
    await page.screenshot({ path: testInfo.outputPath("mobile-place-tiles.png"), fullPage: true });

    await page.getByRole("button", { name: "ایستگاه‌ها" }).click();
    const firstGroupHead = page.locator(".station-line-group-head").first();
    await expect(firstGroupHead).toHaveJSProperty("tagName", "BUTTON");
    await expect(page.locator(".station-directory-list").first()).toBeHidden();
    await firstGroupHead.click();
    await expect(page.locator(".station-directory-list").first()).toBeVisible();
    await expect(page.locator(".station-directory")).toHaveCSS("opacity", "1");
    await page.screenshot({ path: testInfo.outputPath("mobile-station-groups.png"), fullPage: true });
    expect(errors).toEqual([]);
  });
});
