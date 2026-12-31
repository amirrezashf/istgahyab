import { expect, test } from "@playwright/test";

async function waitForRoutePlanner(page) {
  await expect(page.locator("#viewRoot .route-planner-card")).toBeVisible({ timeout: 8_000 });
}

test("requires language selection before city selection on first entry", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator(".language-picker")).toBeVisible();
  await expect(page.locator(".city-picker-grid")).toHaveCount(0);
  await page.locator('[data-action="select-language"][data-locale="en"]').click();

  await expect(page.locator(".city-picker")).toBeVisible();
  await expect(page.locator(".city-option")).toHaveCount(6);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("restores a shared route selection without calculating before explicit confirmation", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.goto("/#route?city=tehran&from=Tajrish&to=Gheytariyeh");

  await waitForRoutePlanner(page);
  await expect(page.locator('[data-action="pick-from"]')).toContainText("تجریش");
  await expect(page.locator('[data-action="pick-to"]')).toContainText("قیطریه");
  await expect(page.locator(".journey-card")).toHaveCount(0);
  await expect(page.locator('[data-action="find-route"]')).toBeEnabled();
});

test("contains an unknown hash in the safe hero fallback", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.goto("/#this-route-does-not-exist");

  await expect(page.locator("#viewRoot .hero-card")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator("#viewRoot .route-planner-card, #viewRoot .station-directory, #viewRoot .line-route-card")).toHaveCount(0);
});

for (const scenario of [
  { name: "desktop RTL", width: 1440, height: 960, locale: "fa", theme: "light", mobile: false },
  { name: "narrow mobile LTR", width: 320, height: 700, locale: "en", theme: "dark", mobile: true },
]) {
  test(`keeps the compact planner usable through selection and swap: ${scenario.name}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: scenario.width, height: scenario.height },
      colorScheme: scenario.theme,
      hasTouch: scenario.mobile,
      isMobile: scenario.mobile,
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    try {
      await page.addInitScript(({ locale, theme }) => {
        localStorage.setItem("istgahyab-city", "tehran");
        localStorage.setItem("istgahyab-locale-v1", locale);
        localStorage.setItem("istgahyab-theme", theme);
        localStorage.setItem("istgahyab-seen-release", "3.1.0");
        Object.defineProperty(navigator, "geolocation", {
          configurable: true,
          value: { getCurrentPosition(onSuccess) { globalThis.completeNearestLocation = onSuccess; } },
        });
      }, scenario);
      await page.goto("/#route");
      await waitForRoutePlanner(page);

      const origin = page.locator('[data-action="pick-from"]');
      const destination = page.locator('[data-action="pick-to"]');
      const swap = page.locator('[data-action="swap-route"]');
      const nearest = page.locator('[data-action="use-nearest-from"]');
      const nearestDestination = page.locator('[data-action="use-nearest-to"]');
      const submit = page.locator('[data-action="find-route"]');
      await expect(submit).toBeDisabled();
      const disabledContrast = await submit.evaluate((button) => {
        const styles = getComputedStyle(button);
        const luminance = (color) => {
          const channels = color.match(/\d+(?:\.\d+)?/g).slice(0, 3).map((value) => {
            const channel = Number(value) / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
          return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
        };
        const foreground = luminance(styles.color);
        const background = luminance(styles.backgroundColor);
        return { opacity: styles.opacity, ratio: (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05) };
      });
      expect(disabledContrast.opacity).toBe("1");
      expect(disabledContrast.ratio).toBeGreaterThanOrEqual(4.5);
      for (const control of [origin, nearest, nearestDestination, swap]) {
        await control.focus();
        await expect.poll(() => control.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("solid");
        await expect.poll(() => control.evaluate((element) => getComputedStyle(element).outlineWidth)).toBe("3px");
      }
      const geometry = await page.evaluate(() => {
        const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
        const card = rect(".route-planner-card");
        return {
          cardCenter: card.left + card.width / 2,
          cardWidth: card.width,
          originY: rect('[data-action="pick-from"]').top,
          swapY: rect('[data-action="swap-route"]').top,
          destinationY: rect('[data-action="pick-to"]').top,
          submitY: rect('[data-action="find-route"]').top,
          swapWidth: rect('[data-action="swap-route"]').width,
          swapHeight: rect('[data-action="swap-route"]').height,
          nearestWidth: rect('[data-action="use-nearest-from"]').width,
          nearestHeight: rect('[data-action="use-nearest-from"]').height,
          scrollWidth: document.documentElement.scrollWidth,
        };
      });
      expect(geometry.cardCenter).toBeCloseTo(scenario.width / 2, 0);
      expect(geometry.cardWidth).toBeLessThanOrEqual(640);
      expect(geometry.originY).toBeLessThan(geometry.swapY);
      expect(geometry.swapY).toBeLessThan(geometry.destinationY);
      expect(geometry.destinationY).toBeLessThan(geometry.submitY);
      expect(Math.min(geometry.swapWidth, geometry.swapHeight, geometry.nearestWidth, geometry.nearestHeight)).toBeGreaterThan(43.9);
      expect(geometry.scrollWidth).toBeLessThanOrEqual(scenario.width);
      if (scenario.mobile) await expect(page.locator(".bottom-nav")).toBeVisible();

      if (scenario.mobile) await origin.tap(); else await origin.click();
      await page.locator('.sheet-item[data-station="Ayatollah Taleghani"]').click();
      await expect(origin.locator("strong")).toHaveText(scenario.locale === "fa" ? "آیت‌الله طالقانی" : "Ayatollah Taleghani");
      await expect(submit).toBeDisabled();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(scenario.width);
      await destination.click();
      await page.locator('.sheet-item[data-station="Gheytariyeh"]').click();
      await expect(submit).toBeEnabled();

      await swap.focus();
      await page.keyboard.press("Enter");
      await expect(origin.locator("strong")).toHaveText(scenario.locale === "fa" ? "قیطریه" : "Gheytariyeh");
      await expect(destination.locator("strong")).toHaveText(scenario.locale === "fa" ? "آیت‌الله طالقانی" : "Ayatollah Taleghani");
      await nearest.focus();
      await page.keyboard.press("Enter");
      await expect(nearest).toBeDisabled();
      await expect(nearest).toHaveClass(/is-loading/);
      await expect(page.locator(".route-feedback-loading")).toBeVisible();
      await page.evaluate(() => globalThis.completeNearestLocation({ coords: { latitude: 35.804, longitude: 51.428 } }));
      await expect(nearest).toBeEnabled();
      await expect(origin.locator("strong")).not.toHaveText(scenario.locale === "fa" ? "قیطریه" : "Gheytariyeh");

      if (scenario.mobile) await nearestDestination.tap(); else await nearestDestination.click();
      await expect(nearestDestination).toBeDisabled();
      await expect(nearestDestination).toHaveClass(/is-loading/);
      await page.evaluate(() => globalThis.completeNearestLocation({ coords: { latitude: 35.804, longitude: 51.428 } }));
      await expect(nearestDestination).toBeEnabled();
      const selectedStations = await page.evaluate(() => [
        document.querySelector('[data-action="pick-from"] strong').textContent,
        document.querySelector('[data-action="pick-to"] strong').textContent,
      ]);
      expect(selectedStations[0]).not.toBe(selectedStations[1]);
      await expect(submit).toBeEnabled();
    } finally {
      await context.close();
    }
  });
}
