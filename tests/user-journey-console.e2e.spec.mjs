import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

const cities = ["tehran", "tehran_bus", "esfahan", "shiraz", "mashhad", "tabriz"];

function watchBrowser(page) {
  const issues = [];
  page.on("console", (message) => {
    if (["warning", "error"].includes(message.type())) issues.push(`console ${message.type()}: ${message.text()}`);
  });
  page.on("pageerror", (error) => issues.push(`page error: ${error.message}`));
  page.on("response", (response) => {
    if (response.url().startsWith("http://127.0.0.1:4195/") && response.status() >= 400) {
      issues.push(`HTTP ${response.status()}: ${response.url()}`);
    }
  });
  return issues;
}

for (const city of cities) {
  test(`opens all core user pages without browser errors: ${city}`, async ({ page }) => {
    test.setTimeout(60_000);
    const issues = watchBrowser(page);
    await page.route("https://www.openstreetmap.org/**", (route) => route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><html><body>Map frame loaded</body></html>",
    }));
    await page.addInitScript((cityId) => {
      localStorage.setItem("istgahyab-city", cityId);
      localStorage.setItem("istgahyab-locale-v1", "fa");
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
    }, city);
    await page.goto("/#route");
    await expect(page.locator(".route-planner-card")).toBeVisible();
    await page.locator('.header-nav-item[data-nav="stations"]').click();
    await expect(page.locator(".station-directory-item").first()).toBeVisible();
    await page.locator(".station-directory-item").first().click();
    await expect(page.locator(".station-detail-layout")).toBeVisible();
    await page.locator('.header-nav-item[data-nav="lines"]').click();
    if (["esfahan", "tabriz"].includes(city)) {
      await expect(page.locator(".line-showcase")).toBeVisible();
    } else {
      await expect(page.locator(".line-option").first()).toBeVisible();
    }
    await page.locator('.header-nav-item[data-nav="map"]').click();
    await expect(page.locator(".static-map-card")).toBeVisible();
    await page.locator('.header-nav-item[data-nav="more"]').click();
    await expect(page.locator(".more-settings-card")).toBeVisible();
    expect(issues).toEqual([]);
  });
}

test("completes a first-use journey without browser errors", async ({ page }) => {
  const issues = watchBrowser(page);
  await page.goto("/");
  await expect(page.locator(".language-picker")).toBeVisible();
  await page.locator('[data-action="select-language"][data-locale="fa"]').click();
  await page.locator('[data-action="select-city"][data-city="tehran"]').click();
  await expect(page.locator(".route-planner-card")).toBeVisible();
  await page.locator('[data-action="pick-from"]').click();
  await page.locator('.sheet-item[data-station="Tajrish"]').click();
  await page.locator('[data-action="pick-to"]').click();
  await page.locator('.sheet-item[data-station="Gheytariyeh"]').click();
  await expect(page.locator(".journey-card")).toHaveCount(0);
  await page.locator('[data-action="find-route"]').click();
  await expect(page.locator(".journey-card")).toBeVisible();
  expect(issues).toEqual([]);
});

for (const locale of ["fa", "ar", "en", "tr"]) {
  test(`keeps mobile dark-mode navigation free of browser errors: ${locale}`, async ({ page }) => {
    const issues = watchBrowser(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((currentLocale) => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", currentLocale);
      localStorage.setItem("istgahyab-theme", "dark");
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
    }, locale);
    await page.goto("/#route");
    await expect(page.locator("html")).toHaveAttribute("lang", { fa: "fa-IR", ar: "ar", en: "en", tr: "tr-TR" }[locale]);
    await expect(page.locator("html")).toHaveAttribute("dir", ["fa", "ar"].includes(locale) ? "rtl" : "ltr");
    await expect(page.locator(".route-planner-card")).toBeVisible();
    await page.locator('.bottom-nav [data-nav="stations"]').click();
    await page.locator(".station-line-group-head").first().click();
    await expect(page.locator(".station-directory-item").first()).toBeVisible();
    await page.locator('.bottom-nav [data-nav="more"]').click();
    await expect(page.locator(".more-settings-card")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(issues).toEqual([]);
  });
}

test("keeps manual route selection available when location access is denied", async ({ page }) => {
  const issues = watchBrowser(page);
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition(_success, failure) { failure({ code: 1 }); } },
    });
  });
  await page.goto("/#route");
  await expect(page.locator(".route-planner-card")).toBeVisible();
  await page.locator('[data-action="use-nearest-from"]').click();
  await expect(page.locator(".route-feedback-error")).toBeVisible();
  await expect(page.locator('[data-action="use-nearest-from"]')).toBeEnabled();
  await page.locator('[data-action="pick-from"]').click();
  await page.locator('.sheet-item[data-station="Tajrish"]').click();
  await expect(page.locator('[data-action="pick-from"]')).toContainText("تجریش");
  expect(issues).toEqual([]);
});
