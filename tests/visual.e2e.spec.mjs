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
    localStorage.setItem("istgahyab-seen-release", "3.0.0");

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
