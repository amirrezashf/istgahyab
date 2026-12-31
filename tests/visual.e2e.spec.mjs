import { expect, test } from "@playwright/test";

const VISUAL_CASES = [
  {
    name: "Persian RTL light desktop",
    locale: "fa",
    theme: "light",
    viewport: { width: 1440, height: 960 },
  },
  {
    name: "Arabic RTL dark desktop",
    locale: "ar",
    theme: "dark",
    viewport: { width: 1440, height: 960 },
  },
  {
    name: "English LTR light mobile",
    locale: "en",
    theme: "light",
    viewport: { width: 390, height: 844 },
    mobile: true,
  },
  {
    name: "Turkish LTR dark mobile",
    locale: "tr",
    theme: "dark",
    viewport: { width: 390, height: 844 },
    mobile: true,
  },
];

async function openStableRoute(page, { locale, theme }) {
  await page.addInitScript(({ preferredLocale, preferredTheme }) => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", preferredLocale);
    localStorage.setItem("istgahyab-theme", preferredTheme);
    localStorage.setItem("istgahyab-seen-release", "3.1.0");

    // Keep time-dependent route labels deterministic for screenshot comparisons.
    const RealDate = Date;
    const fixedTime = new RealDate("2026-09-05T10:00:00+03:30").valueOf();
    class FixedDate extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [fixedTime]));
      }
      static now() {
        return fixedTime;
      }
    }
    globalThis.Date = FixedDate;
  }, { preferredLocale: locale, preferredTheme: theme });

  await page.goto("/#route?from=Tajrish&to=Gheytariyeh");
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".page-loader")).toBeHidden();
  await page.evaluate(async () => document.fonts.ready);
  await page.locator('button[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".route-timetable-note")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".route-timetable-note")).not.toContainText("NaN");
}

for (const scenario of VISUAL_CASES) {
  test(`keeps the route screen visually stable: ${scenario.name}`, async ({ browser }) => {
    const context = await browser.newContext({
      colorScheme: scenario.theme,
      hasTouch: Boolean(scenario.mobile),
      isMobile: Boolean(scenario.mobile),
      serviceWorkers: "block",
      viewport: scenario.viewport,
    });
    const page = await context.newPage();

    try {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openStableRoute(page, scenario);
      await expect(page).toHaveScreenshot(`route-${scenario.locale}-${scenario.theme}-${scenario.mobile ? "mobile" : "desktop"}.png`);
    } finally {
      await context.close();
    }
  });
}

for (const scenario of [VISUAL_CASES[0], VISUAL_CASES[3]]) {
  test(`keeps the station picker readable: ${scenario.name}`, async ({ browser }) => {
    const context = await browser.newContext({
      colorScheme: scenario.theme,
      hasTouch: Boolean(scenario.mobile),
      isMobile: Boolean(scenario.mobile),
      serviceWorkers: "block",
      viewport: scenario.viewport,
    });
    const page = await context.newPage();
    try {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript(({ locale, theme }) => {
        localStorage.setItem("istgahyab-city", "tehran");
        localStorage.setItem("istgahyab-locale-v1", locale);
        localStorage.setItem("istgahyab-theme", theme);
        localStorage.setItem("istgahyab-seen-release", "3.1.0");
        localStorage.setItem("istgahyab-home-station-tehran", "Tehranpars");
        localStorage.setItem("istgahyab-favorite-stations-tehran", JSON.stringify(["Tajrish"]));
      }, { locale: scenario.locale, theme: scenario.theme });
      await page.goto("/#route");
      await expect(page.locator(".route-planner-card")).toBeVisible({ timeout: 8_000 });
      await page.locator('[data-action="pick-from"]').click();
      await expect(page.locator(".sheet-item").first()).toBeVisible();
      await page.evaluate(async () => document.fonts.ready);
      await expect(page.locator(".sheet-panel")).toHaveScreenshot(`station-picker-${scenario.locale}-${scenario.theme}-${scenario.mobile ? "mobile" : "desktop"}.png`);
    } finally {
      await context.close();
    }
  });
}

test("shows why a saved origin is unavailable as a mobile destination", async ({ browser }) => {
  const context = await browser.newContext({
    colorScheme: "dark",
    hasTouch: true,
    isMobile: true,
    serviceWorkers: "block",
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  try {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", "tr");
      localStorage.setItem("istgahyab-theme", "dark");
      localStorage.setItem("istgahyab-seen-release", "3.1.0");
      localStorage.setItem("istgahyab-home-station-tehran", "Tehranpars");
    });
    await page.goto("/#route");
    await expect(page.locator(".route-planner-card")).toBeVisible({ timeout: 8_000 });
    await page.locator('[data-action="pick-from"]').click();
    await page.locator('.sheet-saved-station[data-station="Tehranpars"]').click();
    await page.locator('[data-action="pick-to"]').click();
    const savedOrigin = page.locator(".sheet-saved-station").filter({ hasText: "Tehranpars" });
    await expect(savedOrigin).toBeDisabled();
    await expect(savedOrigin).toContainText("Başlangıçla aynı");
    await page.evaluate(async () => document.fonts.ready);
    await expect(page.locator(".sheet-panel")).toHaveScreenshot("station-picker-disabled-destination-tr-dark-mobile.png");
  } finally {
    await context.close();
  }
});
