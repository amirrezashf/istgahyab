import { expect, test } from "@playwright/test";

async function openBusRoute(page, from, to, locale = "fa") {
  await page.addInitScript(({ language }) => {
    localStorage.setItem("istgahyab-city", "tehran_bus");
    localStorage.setItem("istgahyab-locale-v1", language);
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  }, { language: locale });
  await page.goto(`/?city=tehran_bus&lang=${locale}#route?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-action="find-route"]').click();
}

for (const locale of ["fa", "ar", "en", "tr"]) for (const size of ["desktop", "mobile"]) {
  test(`shows a directional BRT route to keyboard and screen-reader users: ${locale} ${size}`, async ({ page }) => {
    await page.setViewportSize(size === "mobile" ? { width: 390, height: 844 } : { width: 1280, height: 900 });
    await openBusRoute(page, "brt:4117", "brt:4024", locale);
    await expect(page.locator(".journey-card")).toBeVisible();
    await expect(page.locator(".journey-segment-meta")).toContainText(({ fa: "رفت", ar: "ذهاب", en: "Outbound", tr: "Gidiş" })[locale]);
    await expect(page.locator('button[data-action="find-route"]')).toHaveAccessibleName(/.+/);
    expect(await page.locator(".journey-card").ariaSnapshot()).toContain(({ fa: "رفت", ar: "ذهاب", en: "Outbound", tr: "Gidiş" })[locale]);
    await expect(page.locator("html")).toHaveAttribute("lang", new RegExp(`^${locale}(?:-|$)`));
    await expect(page.locator("html")).toHaveAttribute("dir", ["fa", "ar"].includes(locale) ? "rtl" : "ltr");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}

test("old shared route IDs resolve and reverse platform crossing is rejected", async ({ page }) => {
  await openBusRoute(page, "Chaharrah-e Tehranpars", "Dariush");
  await expect(page.locator(".journey-card")).toBeVisible();
  await page.goto("/?city=tehran_bus&lang=fa#route?from=brt%3A4207&to=brt%3A4209");
  await expect(page.locator(".route-card")).toBeVisible();
  await page.locator('[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toHaveCount(0);
  await expect(page.locator(".route-empty.is-warning")).toBeVisible();
  await page.goto("/?city=tehran_bus&lang=fa#station/Forodgah");
  await expect(page.locator(".detail-hero")).toBeVisible();
});

test("old favorites and recent route endpoints resolve to source codes", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-favorite-stations-tehran_bus", JSON.stringify(["Chaharrah-e Tehranpars"]));
    localStorage.setItem("istgahyab-route-history-tehran_bus", JSON.stringify([{ from: "Chaharrah-e Tehranpars", to: "Dariush" }]));
  });
  await openBusRoute(page, "Chaharrah-e Tehranpars", "Dariush");
  await page.goto("/?city=tehran_bus&lang=fa#route");
  await page.reload();
  await expect(page.locator(".route-history-card")).toBeVisible();
  await page.goto("/?city=tehran_bus&lang=fa#station/Chaharrah-e%20Tehranpars");
  await expect(page.locator('.detail-station-save-actions [data-action="toggle-favorite-station"]')).toHaveClass(/is-active/);
  await expect(page.locator(".detail-hero")).toContainText("چهارراه تهرانپارس");
});

test("an old static route URL opens the reviewed route in the new planner", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/routes/tehran-bus/chaharrah-e-tehranpars-to-dariush/");
  await expect(page.locator("main h1")).toContainText("مسیر قدیمی");
  await page.getByRole("link", { name: "بررسی این مسیر در مسیریاب جدید" }).click();
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toBeVisible();
});

test("labels special and night service and reports the missing reverse direction", async ({ page }) => {
  await page.goto("/?city=tehran_bus&lang=en&page=lines");
  await page.locator('.line-option[data-line="161"]').click();
  await expect(page.locator(".line-showcase-badge")).toContainText("Special BRT");
  await expect(page.locator("#viewRoot")).toContainText("No stops for this direction in the source");
  await page.locator("#lineSearchInput").fill("901");
  await page.locator('.line-option[data-line="901"]').click();
  await expect(page.locator(".line-showcase-badge")).toContainText("Night, per source");
});

for (const locale of ["en", "fa"]) {
  test(`in-app road modes work with a keyboard: ${locale}`, async ({ page }) => {
    await page.goto(`/?city=tehran_bus&mode=bus&lang=${locale}&page=lines`);
    const bus = page.locator('[data-action="set-road-mode"][data-mode="bus"]').first();
    const brt = page.locator('[data-action="set-road-mode"][data-mode="brt"]').first();
    await expect(bus).toHaveAttribute("aria-pressed", "true");
    await brt.focus();
    await page.keyboard.press("Enter");
    await expect(brt).toHaveAttribute("aria-pressed", "true");
    await expect(page).not.toHaveURL(/mode=bus/);
    await page.locator('[data-action="set-road-mode"][data-mode="bus"]').first().focus();
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-action="set-road-mode"][data-mode="bus"]').first()).toHaveAttribute("aria-pressed", "true");
  });
}

test("BRT network remains usable offline after its lazy bundle loads", async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: "allow" });
  const page = await context.newPage();
  await openBusRoute(page, "brt:4117", "brt:4024");
  await expect(page.locator(".journey-card")).toBeVisible();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".route-card")).toBeVisible();
  await page.locator('[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toBeVisible();
  await context.close();
});

test("the in-app BRT line explorer stays available offline after first view", async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: "allow" });
  const page = await context.newPage();
  await page.goto("/?city=tehran_bus&lang=en#lines");
  await expect(page.locator(".lines-overview-card").first()).toBeVisible({ timeout: 10_000 });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));
  await page.locator('.line-option[data-line="101"]').click();
  await expect(page.locator(".line-showcase-badge")).toContainText("Main BRT");
  await context.setOffline(true);
  await page.reload();
  await page.locator('.line-option[data-line="101"]').click();
  await expect(page.locator(".line-showcase-badge")).toContainText("Main BRT");
  await context.close();
});
