import { expect, test } from "@playwright/test";

test("road navigation labels track mode and locale while metro keeps its label", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.goto("/?city=tehran_bus&lang=en&page=lines");
  await expect(page.locator('.bottom-nav [data-nav="lines"]')).toContainText("BRT lines");
  await page.locator('[data-action="set-road-mode"][data-mode="bus"]').click();
  await expect(page.locator('.bottom-nav [data-nav="lines"]')).toContainText("Bus lines");
  await expect(page.locator('.bottom-nav [data-nav="stations"]')).toContainText("Bus stops");
  await page.locator("#activeCityLabel").click();
  await page.locator('[data-action="select-city"][data-city="tehran"]').click();
  await expect(page.locator('.bottom-nav [data-nav="lines"]')).toContainText("Metro lines");
  await expect(page.locator('.route-card')).toBeVisible();
});

test("bus pages expose mode-correct metadata and settings without metro-only contacts", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.goto("/?city=tehran_bus&mode=bus&lang=en&page=lines");
  await expect(page).toHaveTitle(/regular bus/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /mode=bus&page=lines/);
  await page.locator('[data-nav="more"]:visible').first().click();
  await expect(page.locator(".more-settings-card")).toContainText("Map · Regular bus");
  await expect(page.locator(".about-card")).toContainText("Browse recorded Tehran bus and BRT");
  await expect(page.locator(".official-contact-card")).toHaveCount(0);
  await page.goto("/?city=tehran_bus&mode=bus&lang=en&page=station&station=bus%3A6091");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /mode=bus&page=station&station=bus%3A6091/);
  await expect(page).toHaveTitle(/regular bus/);
  await page.goto("/?city=tehran_bus&mode=brt&lang=en&page=station&station=brt%3A4117");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /lang=en&city=tehran_bus&page=station&station=brt%3A4117/);
  await expect(page).toHaveTitle(/Tehran BRT stop/);
  await expect(page.locator('link[rel="alternate"][hreflang="fa"]')).toHaveAttribute("href", /\/stations\/tehran-bus\/brt-4117\/$/);
});

test("home shortcuts use the selected service after road mode and city changes", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.goto("/?city=tehran_bus&mode=brt&lang=en&page=home");
  await expect(page.locator('.quick-grid [data-nav="lines"]')).toContainText("BRT lines");
  await page.goto("/?city=tehran_bus&mode=bus&lang=en&page=home");
  await expect(page.locator('.quick-grid [data-nav="lines"]')).toContainText("Bus lines");
  await expect(page.locator('.quick-grid [data-nav="stations"]')).toContainText("Bus stops");
  await page.goto("/?city=tehran&lang=en&page=home");
  await expect(page.locator('.quick-grid [data-nav="lines"]')).toContainText("Metro lines");
  await expect(page.locator('.quick-grid [data-nav="stations"]')).toContainText("Stations");
});

test("a late city response cannot replace a later selection", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.route("**/data/cities/mashhad.bundle.js*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.goto("/");
  await page.locator('[data-action="select-city"][data-city="mashhad"]').click();
  await expect(page.locator("#cityPickerStatus")).toContainText("Loading");
  await page.locator('[data-action="select-city"][data-city="tehran"]').click();
  await expect(page.locator(".route-card")).toBeVisible();
  await page.waitForTimeout(600);
  await expect(page.locator("#activeCityLabel")).toContainText("Tehran");
  expect(await page.evaluate(() => localStorage.getItem("istgahyab-city"))).toBe("tehran");
});

test("a stalled city asset ends in a retryable error", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.goto("/");
  await page.clock.install();
  await page.route("**/data/cities/esfahan.bundle.js*", () => {});
  await page.locator('[data-action="select-city"][data-city="esfahan"]').click();
  await expect(page.locator("#cityPickerStatus")).toContainText("Loading");
  await page.clock.fastForward(20_001);
  await expect(page.locator(".city-picker-error")).toBeVisible();
  await expect(page.locator('[data-action="select-city"][data-city="esfahan"]')).toBeEnabled();
});

test("short road picker keeps a scrollable result area and reachable last item", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.goto("/?city=tehran_bus&mode=bus&lang=fa&page=route");
  await page.locator('[data-action="pick-from"]').click();
  await expect(page.locator(".sheet-item")).toHaveCount(80);
  await page.waitForFunction(() => document.querySelector(".sheet-panel").getBoundingClientRect().bottom <= innerHeight + 1);
  const sizing = await page.evaluate(() => {
    const panel = document.querySelector(".sheet-panel").getBoundingClientRect();
    const list = document.querySelector(".sheet-list");
    const rect = list.getBoundingClientRect();
    list.scrollTop = list.scrollHeight;
    return { panelBottom: panel.bottom, listHeight: rect.height, listScrollHeight: list.scrollHeight, reachedEnd: list.scrollTop + list.clientHeight >= list.scrollHeight - 1, overflow: document.documentElement.scrollWidth > innerWidth };
  });
  expect(sizing.panelBottom).toBeLessThanOrEqual(641);
  expect(sizing.listHeight).toBeGreaterThan(250);
  expect(sizing.listScrollHeight).toBeGreaterThan(sizing.listHeight);
  expect(sizing.reachedEnd).toBe(true);
  expect(sizing.overflow).toBe(false);
});

test("changing language preserves an active bus journey and localizes the picker", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.goto("/?city=tehran_bus&mode=bus&lang=en#route?from=bus%3A6091&to=bus%3A5768");
  await page.locator('[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toBeVisible();
  await page.locator('[data-nav="more"]:visible').first().click();
  await page.locator('[data-action="set-language"][data-locale="tr"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "tr-TR");
  await page.locator('[data-nav="route"]:visible').first().click();
  await expect(page.locator(".journey-card")).toBeVisible();
  await page.locator('[data-action="pick-from"]').click();
  await expect(page.locator("#sheetSearchLabel")).toHaveText("İstasyon ara");
  await expect(page.locator("#sheetLineFiltersLabel")).toHaveText("Hatta göre filtrele");
});
