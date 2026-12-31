import { expect, test } from "@playwright/test";

async function openRegularRoute(page, locale = "en") {
  await page.addInitScript(({ language }) => {
    localStorage.setItem("istgahyab-locale-v1", language);
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  }, { language: locale });
  await page.goto(`/?city=tehran_bus&mode=bus&lang=${locale}#route?from=bus%3A6091&to=bus%3A5768`);
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 15_000 });
}

for (const locale of ["fa", "ar", "en", "tr"]) {
  test(`regular bus route and line details work in ${locale}`, async ({ page }) => {
    await page.setViewportSize(locale === "fa" || locale === "tr" ? { width: 390, height: 844 } : { width: 1280, height: 900 });
    await openRegularRoute(page, locale);
    await expect(page.locator("html")).toHaveAttribute("dir", ["fa", "ar"].includes(locale) ? "rtl" : "ltr");
    await expect(page.locator('[data-action="set-road-mode"][data-mode="bus"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-action="pick-from"]')).toContainText("شهرک شهید بروجردی خاوران");
    await page.locator('[data-action="find-route"]').click();
    await expect(page.locator(".journey-card")).toBeVisible();
    await expect(page.locator(".journey-segment-line")).toContainText(({ fa: "اتوبوس عادی", ar: "حافلة عادية", en: "Regular bus", tr: "Normal otobüs" })[locale]);
    await expect(page.locator(".route-overview")).not.toContainText("NaN");
    await page.goto(`/?city=tehran_bus&mode=bus&lang=${locale}&page=lines`);
    await page.locator('.line-option[data-line="202"]').click();
    await expect(page.locator(".line-showcase")).toBeVisible();
    await expect(page.locator("#viewRoot")).toContainText(({ fa: "فهرست ایستگاه این جهت در منبع وجود ندارد", ar: "لا توجد محطات", en: "No stops for this direction", tr: "Kaynakta bu yönün durakları yok" })[locale]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}

test("BRT startup does not download regular bus graph and mode switch loads it", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("istgahyab-locale-v1", "en"); localStorage.setItem("istgahyab-seen-release", "3.0.0"); });
  const fetched = [];
  page.on("request", (request) => fetched.push(request.url()));
  await page.goto("/?city=tehran_bus&lang=en#route");
  await expect(page.locator(".route-card")).toBeVisible();
  expect(fetched.some((url) => url.includes("tehran-regular-bus.bundle.js"))).toBe(false);
  await page.locator('[data-action="set-road-mode"][data-mode="bus"]').click();
  await expect(page.locator('[data-action="set-road-mode"][data-mode="bus"]')).toHaveAttribute("aria-pressed", "true");
  expect(fetched.some((url) => url.includes("tehran-regular-bus.bundle.js"))).toBe(true);
});

test("in-app line stop choice opens the matching station", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("istgahyab-locale-v1", "en"); localStorage.setItem("istgahyab-seen-release", "3.0.0"); });
  await page.goto("/?city=tehran_bus&mode=bus&lang=en&page=lines");
  await page.locator('.line-option[data-line="201"]').click();
  await page.locator(".line-route-card .line-station-item").first().click();
  await expect(page.locator(".station-detail-layout")).toBeVisible({ timeout: 15_000 });
});

test("mixed regular bus and BRT journey labels both services without inventing a timetable", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("istgahyab-locale-v1", "en"); localStorage.setItem("istgahyab-seen-release", "3.0.0"); });
  await page.goto("/?city=tehran_bus&mode=bus&lang=en#route?from=brt%3A1029&to=brt%3A1094");
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 15_000 });
  await page.locator('[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toBeVisible();
  await expect(page.locator(".journey-card")).toContainText("Special bus");
  await expect(page.locator(".journey-card")).toContainText("BRT");
  await expect(page.locator(".journey-station-content small")).toHaveCount(0);
  await expect(page.locator(".route-timetable-note")).toHaveCount(0);
});

test("southern line 449 keeps its two recorded stops in each direction", async ({ page }) => {
  await page.goto("/?city=tehran_bus&mode=bus&lang=en&page=lines");
  await page.locator('#lineSearchInput').fill('449');
  await page.locator('.line-option[data-line="449"]').click();
  await expect(page.locator(".line-route-card")).toHaveCount(2);
  await expect(page.locator(".line-route-card").first().locator(".line-station-item")).toHaveCount(2);
  await expect(page.locator(".line-route-card").last().locator(".line-station-item")).toHaveCount(2);
  await expect(page.locator("#viewRoot")).toContainText("ندامتگاه تهران بزرگ");
});

test("regular bus route remains available offline after its data loads", async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: "allow" });
  const page = await context.newPage();
  await openRegularRoute(page);
  await page.locator('[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toBeVisible();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".route-card")).toBeVisible();
  await page.locator('[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toBeVisible();
  await context.close();
});

test("first offline bus request reports missing data after the shell was installed", async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: "allow" });
  const page = await context.newPage();
  await page.addInitScript(() => { localStorage.setItem("istgahyab-locale-v1", "en"); localStorage.setItem("istgahyab-seen-release", "3.0.0"); });
  await page.goto("/?city=tehran_bus&lang=en#route");
  await expect(page.locator(".route-card")).toBeVisible();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));
  await page.evaluate(async () => {
    for (const key of await caches.keys()) {
      const cache = await caches.open(key);
      for (const request of await cache.keys()) if (request.url.includes("tehran-regular-bus.bundle.js")) await cache.delete(request);
    }
  });
  await page.route("**/tehran-regular-bus.bundle.js*", (route) => route.abort());
  await context.setOffline(true);
  await page.locator('[data-action="set-road-mode"][data-mode="bus"]').click();
  await expect(page.getByRole("alert")).toContainText("Regular bus data is unavailable");
  await context.close();
});

test("in-app line search accepts Persian and Latin line numbers", async ({ page }) => {
  await page.goto("/?city=tehran_bus&mode=bus&lang=fa&page=lines");
  const search = page.locator("#lineSearchInput");
  await search.fill("۲۰۱");
  await expect(page.locator(".line-option:visible")).toHaveCount(1);
  await search.fill("201");
  await expect(page.locator(".line-option:visible")).toHaveCount(1);
  await page.locator('[data-nav="route"]').first().click();
  await page.locator('[data-action="pick-from"]').click();
  await page.locator('#sheetSearchInput').fill('6091');
  await expect(page.locator('.sheet-item')).toHaveCount(1);
});

for (const [locale, number, feeder, express, special, appFeeder, stationLabel, firstStopNumber] of [
  ["fa", "۴۰۰", "تغذیه‌کننده", "سریع", "ویژه", "اتوبوس تغذیه‌کننده", "تعداد ایستگاه", "۱"],
  ["ar", "٤٠٠", "رابطة", "سريعة", "خاصة", "حافلة رابط", "عدد المحطات", "١"],
  ["en", "400", "Feeder", "Express", "Special", "Feeder bus", "Stops", "1"],
  ["tr", "400", "Besleme", "Ekspres", "Özel", "Besleme otobüsü", "Durak sayısı", "1"],
]) {
  test(`bus source categories and numerals appear in ${locale}`, async ({ page }) => {
    if (["fa", "tr"].includes(locale)) await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(({ language }) => {
      localStorage.setItem("istgahyab-locale-v1", language);
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
    }, { language: locale });
    await page.goto(`/?city=tehran_bus&mode=bus&lang=${locale}#lines`);
    await page.locator('.line-option[data-line="400"]').click();
    await expect(page.locator(".line-showcase-badge")).toHaveText(appFeeder);
    await expect(page.locator(".line-showcase-title")).toContainText(number);
    await expect(page.locator(".line-summary-grid .summary-label").first()).toHaveText(stationLabel);
    for (const [line, label] of [["701", express], ["802", special]]) {
      await page.locator(`[data-nav="lines"]:visible`).first().click();
      await page.locator(`.line-option[data-line="${line}"]`).click();
      await expect(page.locator(".line-showcase-badge")).toContainText(label);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
