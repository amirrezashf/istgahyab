import { expect, test } from "@playwright/test";

class RouteJourney {
  constructor(page) { this.page = page; }
  get segments() { return this.page.locator(".journey-segment"); }
  get toggles() { return this.page.locator(".journey-intermediate-toggle"); }

  async open({ from, to, locale, theme }) {
    await this.page.addInitScript(({ locale: chosenLocale, theme: chosenTheme }) => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", chosenLocale);
      localStorage.setItem("istgahyab-theme", chosenTheme);
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
    }, { locale, theme });
    await this.page.goto(`/#route?city=tehran&from=${from}&to=${to}`);
    await this.page.locator('[data-action="find-route"]').click();
    if (await this.page.locator("#routeChoiceModal").isVisible()) {
      await this.page.locator('.route-choice-option[data-route-choice="fast"]').click();
    }
    await expect(this.page.locator(".journey-card")).toBeVisible();
  }

  async stationNames(segment) {
    return segment.locator(".journey-station").evaluateAll((stations) => stations.map((station) =>
      station.querySelector(".journey-station-info")?.dataset.routeStationInfo));
  }

  async visibleStationNames(segment) {
    return segment.locator(".journey-station:visible").evaluateAll((stations) => stations.map((station) =>
      station.querySelector(".journey-station-info")?.dataset.routeStationInfo));
  }
}

const cases = [
  { name: "desktop, light, RTL", route: "direct", viewport: { width: 1366, height: 900 }, locale: "fa", theme: "light", dir: "rtl" },
  { name: "mobile, dark, LTR", route: "direct", viewport: { width: 390, height: 844 }, locale: "en", theme: "dark", dir: "ltr" },
  { name: "desktop, dark, RTL", route: "transfer", viewport: { width: 1366, height: 900 }, locale: "ar", theme: "dark", dir: "rtl" },
  { name: "mobile, light, LTR", route: "transfer", viewport: { width: 390, height: 844 }, locale: "tr", theme: "light", dir: "ltr" },
];

test.describe("line based route journey", () => {
  for (const scenario of cases) {
    test(`${scenario.route} route on ${scenario.name}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: scenario.viewport, isMobile: scenario.viewport.width < 700, hasTouch: scenario.viewport.width < 700, serviceWorkers: "block" });
      const page = await context.newPage();
      try {
        const journey = new RouteJourney(page);
        await journey.open({
          from: scenario.route === "direct" ? "Tajrish" : "Qolhak",
          to: scenario.route === "direct" ? "Qolhak" : "Tehranpars",
          locale: scenario.locale,
          theme: scenario.theme,
        });
        await expect(page.locator("html")).toHaveAttribute("dir", scenario.dir);
        await expect(page.locator("html")).toHaveAttribute("data-theme", scenario.theme);
        await expect(page.locator(".route-summary .summary-box")).toHaveCount(3);
        await expect(page.locator(".route-summary .summary-value")).not.toHaveText(["", "", ""]);
        await expect(page.locator(".route-time-confidence")).toBeVisible();
        await expect(page.locator(".route-accuracy-feedback")).toBeVisible();
        await expect(page.locator(".route-share-card")).toBeVisible();

        const expected = scenario.route === "direct"
          ? [["Tajrish", "Gheytariyeh", "Shahid Sadr", "Qolhak"]]
          : [
            ["Qolhak", "Doctor Shariati", "Mirdamad", "Shahid Haghani", "Shahid Hemmat", "Mosalla-ye Imam Khomeini", "Shahid Beheshti", "Shahid Mofattah", "Shohada-ye Haftom-e Tir"],
            ["Shohada-ye Haftom-e Tir", "Bahar Shiraz (Khanevadeh Hospital)", "Sarbaz", "Imam Hossein"],
            ["Imam Hossein", "Shahid Madani", "Sabalan", "Fadak", "Janbazan", "Sarsabz", "Daneshgah-e Elm-o San'at", "Shahid Bagheri", "Tehranpars"],
          ];
        await expect(journey.segments).toHaveCount(expected.length);
        await expect(journey.toggles).toHaveCount(expected.length);
        if (scenario.viewport.width < 700) {
          for (const selector of [".journey-intermediate-toggle", ".journey-station-info"]) {
            const size = await page.locator(selector).first().evaluate((element) => element.getBoundingClientRect());
            expect(size.width, selector).toBeGreaterThanOrEqual(44);
            expect(size.height, selector).toBeGreaterThanOrEqual(44);
          }
        }
        for (const [index, names] of expected.entries()) {
          const segment = journey.segments.nth(index);
          const toggle = segment.locator(".journey-intermediate-toggle");
          await expect(segment.locator(".journey-segment-meta")).not.toBeEmpty();
          await expect(segment.locator(".journey-segment-line .segment-badge")).not.toBeEmpty();
          await expect(segment.locator(".journey-intermediate")).toBeHidden();
          expect(await journey.visibleStationNames(segment)).toEqual([names[0], names.at(-1)]);
          await expect(toggle).toHaveAttribute("aria-controls", `journey-intermediate-${index}`);
          await toggle.focus();
          await page.keyboard.press("Enter");
          await expect(toggle).toHaveAttribute("aria-expanded", "true");
          expect(await toggle.innerText()).toBe(await toggle.getAttribute("data-hide-label"));
          await expect(segment.locator(".journey-intermediate")).toBeVisible();
          expect(await journey.stationNames(segment)).toEqual(names);
          await expect(segment.locator(".journey-intermediate .journey-station-info")).toHaveCount(names.length - 2);
          await expect(segment.locator(".journey-intermediate .journey-station-info").first()).toHaveAttribute("aria-label", {
            fa: /^اطلاعات /, ar: /^معلومات محطة /, en: /^Information about /, tr: / istasyonu bilgileri$/,
          }[scenario.locale]);
          await expect(segment.locator(".journey-intermediate .journey-station-content small")).toHaveCount(names.length - 2);
          await expect(segment.locator(".journey-intermediate .journey-remaining")).toHaveCount(names.length - 2);
        }
        if (scenario.route === "transfer") {
          await expect(page.locator(".journey-transfer")).toHaveCount(2);
          await expect(journey.segments.nth(0).locator(".journey-station.is-transfer")).toBeVisible();
          await expect(journey.segments.nth(1).locator(".journey-station.is-boarding")).toBeVisible();
          await expect(journey.segments.nth(2).locator(".journey-station.is-end")).toBeVisible();
        }
        await journey.segments.first().locator(".journey-intermediate .journey-station-info").first().click();
        await expect(page.locator(".station-quick-panel")).toBeVisible();
        await page.locator(".station-quick-panel .station-quick-close").click();
        await expect(journey.toggles.first()).toHaveAttribute("aria-expanded", "false");
        await expect(journey.segments.first().locator(".journey-intermediate")).toBeHidden();
        await journey.toggles.first().click();
        await expect(journey.toggles.first()).toHaveAttribute("aria-expanded", "true");
        await journey.toggles.first().click();
        await expect(journey.toggles.first()).toHaveAttribute("aria-expanded", "false");
        expect(await journey.toggles.first().innerText()).toBe(await journey.toggles.first().getAttribute("data-show-label"));
        await expect(journey.segments.first().locator(".journey-intermediate")).toBeHidden();
        await page.locator('.route-accuracy-feedback [data-rating="up"]').click();
        await expect(journey.toggles.first()).toHaveAttribute("aria-expanded", "false");
        await expect(journey.segments.first().locator(".journey-intermediate")).toBeHidden();
      } finally {
        await context.close();
      }
    });
  }

  test("resets expansion for a new route and omits empty controls", async ({ page }) => {
    const journey = new RouteJourney(page);
    await journey.open({ from: "Tajrish", to: "Qolhak", locale: "fa", theme: "light" });
    await journey.toggles.first().click();
    await expect(journey.toggles.first()).toHaveAttribute("aria-expanded", "true");

    await page.locator('[data-action="pick-to"]').click();
    await page.locator("#sheetSearchInput").fill("قیطریه");
    await page.locator(".sheet-item").filter({ hasText: "قیطریه" }).first().click();
    await expect(page.locator(".journey-card")).toHaveCount(0);
    await page.locator('[data-action="find-route"]').click();
    await expect(journey.segments).toHaveCount(1);
    expect(await journey.visibleStationNames(journey.segments.first())).toEqual(["Tajrish", "Gheytariyeh"]);
    await expect(journey.toggles).toHaveCount(0);
  });

  test("shows real timetable clock times in every supported locale", async ({ browser }) => {
    test.setTimeout(60_000);
    for (const locale of ["fa", "ar", "en", "tr"]) {
      const context = await browser.newContext({ serviceWorkers: "block" });
      const page = await context.newPage();
      try {
        await page.addInitScript(() => {
          const RealDate = Date;
          const fixedTime = new RealDate("2026-09-05T10:00:00+03:30").valueOf();
          class FixedDate extends RealDate {
            constructor(...args) { super(...(args.length ? args : [fixedTime])); }
            static now() { return fixedTime; }
          }
          globalThis.Date = FixedDate;
        });
        const journey = new RouteJourney(page);
        await journey.open({ from: "Tajrish", to: "Gheytariyeh", locale, theme: "light" });
        const timetable = page.locator(".route-timetable-note");
        await expect(timetable).toBeVisible();
        await expect(timetable).toContainText(/[0-9۰-۹٠-٩]{2}:[0-9۰-۹٠-٩]{2}/);
        await expect(timetable).not.toContainText("NaN");
        await expect(page.locator(".route-last-train-notice")).not.toContainText("NaN");
      } finally {
        await context.close();
      }
    }
  });

  test("shares the selected route URL and copies the full journey", async ({ page }) => {
    const journey = new RouteJourney(page);
    await journey.open({ from: "Tajrish", to: "Qolhak", locale: "fa", theme: "light" });
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: async (value) => { globalThis.lastCopiedRoute = value; } },
      });
    });

    await page.locator('[data-action="share-route"]').click();
    await expect.poll(() => page.evaluate(() => globalThis.lastCopiedRoute)).toContain("#route?city=tehran&from=Tajrish&to=Qolhak");
    await page.locator('[data-action="copy-route"]').click();
    await expect.poll(() => page.evaluate(() => globalThis.lastCopiedRoute)).toContain("تجریش -> قلهک");
    await expect.poll(() => page.evaluate(() => globalThis.lastCopiedRoute)).toContain("قیطریه");
    await expect(journey.segments).toHaveCount(1);
  });
});
