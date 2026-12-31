import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const shirazBundle = readFileSync(new URL("../data/cities/shiraz.bundle.js", import.meta.url), "utf8");
const shirazWithoutCoordinates = JSON.parse(shirazBundle.match(/window\.METRO_PLUS_CITY_DATA\["shiraz"\] = (\{.*\});/s)[1]);
Object.values(shirazWithoutCoordinates.stations).forEach((station) => { station.latitude = null; station.longitude = null; });

async function openHome(page, city = "tehran") {
  await page.addInitScript(({ cityId }) => {
    localStorage.setItem("istgahyab-city", cityId);
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  }, { cityId: city });
  await page.goto("/#home");
  await expect(page.locator(".home-hero")).toBeVisible();
}

test("defaults to light even on a dark system and follows the system only after opt-in", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await openHome(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.locator('[data-nav="more"]').first().click();
  await page.locator('.theme-setting-options [data-theme-choice="system"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("istgahyab-theme"))).toBe("system");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator('.theme-setting-options [data-theme-choice="system"]')).toHaveAttribute("aria-pressed", "true");
});

test("keeps explicit light and dark choices across reload and exposes all choices in the header", async ({ page }) => {
  await openHome(page);
  await page.locator("#themeButton").click();
  await expect(page.locator("#themeButton")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#themeButton")).toHaveAttribute("aria-haspopup", "dialog");
  await expect(page.locator("#themeMenu")).toHaveAttribute("role", "dialog");
  await expect(page.locator("#themeMenu [data-theme-choice]")).toHaveCount(3);
  await page.locator('#themeMenu [data-theme-choice="dark"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator("#themeButton").click();
  await page.locator('#themeMenu [data-theme-choice="light"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("restores an older saved dark preference and closes the theme menu with Escape", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("istgahyab-theme", "dark"));
  await openHome(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator("#themeButton").click();
  await expect(page.locator('#themeMenu [data-theme-choice="dark"]')).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator("#themeMenu")).toBeHidden();
  await expect(page.locator("#themeButton")).toBeFocused();
});

test("offers a setup path when no station is saved", async ({ page }) => {
  await openHome(page);
  await expect(page.locator(".home-shortcut-empty")).toBeVisible();
  await page.locator(".home-shortcut-empty [data-nav='stations']").click();
  await expect(page.locator(".station-directory")).toBeVisible();
});

test("updates the city hero and keeps route and map actions working after city selection", async ({ page }) => {
  await openHome(page);
  await page.locator('.home-hero [data-action="go-route"]').click();
  await expect(page.locator(".route-card")).toBeVisible();
  await page.locator('[data-nav="more"]').first().click();
  await page.locator('[data-action="change-city"]').last().click();
  await expect(page.locator(".city-picker")).toBeVisible();
  await page.locator('[data-action="select-city"][data-city="esfahan"]').click();
  await expect(page.locator(".route-card")).toBeVisible();
  await page.locator('[data-nav="more"]').first().click();
  await page.locator('.more-settings-card [data-nav="home"]').click();
  await expect(page.locator(".home-hero h1")).toContainText("اصفهان");
  await expect(page.locator(".home-hero h1")).not.toContainText("تهران");
  await page.locator('.home-hero [data-action="line-map"]').click();
  await expect(page.locator(".static-map-card img")).toBeVisible();
});

test("deduplicates saved and recent stations on the home page and routes only on request", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-home-station:city:tehran", "Tajrish");
    localStorage.setItem("istgahyab-favorite-stations:city:tehran", JSON.stringify(["Tajrish"]));
    localStorage.setItem("istgahyab-recents:city:tehran", JSON.stringify(["Tajrish"]));
  });
  await openHome(page);
  await expect(page.locator(".home-shortcut-item")).toHaveCount(1);
  await expect(page.locator(".home-shortcut-item")).toContainText("خانه");
  await expect(page.locator(".home-shortcut-item")).toContainText("علاقه‌مندی");
  await page.locator('.home-shortcut-item [data-action="set-from-station"]').click();
  await expect(page.locator(".route-card")).toBeVisible();
  await expect(page.locator(".journey-card")).toHaveCount(0);
});

test("keeps shortcuts in their own city after reload and ignores stale station keys", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-home-station:city:tehran", "Tajrish");
    localStorage.setItem("istgahyab-favorite-stations:city:tehran", JSON.stringify(["Tajrish", "removed-station"]));
  });
  await openHome(page);
  await expect(page.locator(".home-shortcut-item")).toHaveCount(1);
  await page.locator(".home-shortcut-item [data-station]").click();
  await expect(page.locator(".detail-hero")).toBeVisible();
  await page.goto("/?city=esfahan&page=home");
  await expect(page.locator(".home-shortcut-empty")).toBeVisible();
  await page.goto("/?city=tehran&page=home");
  await expect(page.locator(".home-shortcut-item")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".home-shortcut-item")).toHaveCount(1);
});

test("shows six nearby stations with honest distances and route actions", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 35.804, longitude: 51.431 });
  await openHome(page);
  await page.locator('[data-action="use-nearest"]').click();
  await expect(page.locator(".home-nearby-item")).toHaveCount(6);
  await expect(page.locator(".home-nearby-item .home-nearby-lines").first()).not.toBeEmpty();
  await expect(page.locator(".home-nearby")).toContainText("فاصله‌ها مستقیم هستند");
  await expect(page.locator(".home-nearby-item").first()).toContainText("فاصلهٔ مستقیم");
  await page.locator('.home-nearby-item [data-action="set-to-station"]').first().click();
  await expect(page.locator(".route-card")).toBeVisible();
  await expect(page.locator(".journey-card")).toHaveCount(0);
});

test("shows sourced BRT candidates in distance order", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 35.7, longitude: 51.4 });
  await openHome(page, "tehran_bus");
  await page.locator('[data-action="use-nearest"]').click();
  await expect(page.locator(".home-nearby-item").first()).toBeVisible();
  await expect(page.locator(".home-nearby")).toContainText("فقط ایستگاه‌های دارای موقعیت ثبت‌شده");
  const distances = await page.locator(".home-nearby-copy small").allTextContents();
  const numbers = distances.map((text) => Number(text.replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit)).match(/[\d.]+/)?.[0]));
  expect(numbers.length).toBeGreaterThan(2);
  expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
});

test("shows an empty result without requesting location when a city has no coordinates", async ({ page }) => {
  await page.addInitScript((cityData) => {
    window.METRO_PLUS_CITY_DATA = { shiraz: cityData };
    window.nearbyRequests = 0;
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition: () => { window.nearbyRequests += 1; },
    } });
  }, shirazWithoutCoordinates);
  await openHome(page, "shiraz");
  await page.locator('[data-action="use-nearest"]').click();
  await expect(page.locator(".home-nearby")).toContainText("ایستگاهی با موقعیت ثبت‌شده پیدا نشد");
  expect(await page.evaluate(() => window.nearbyRequests)).toBe(0);
});

test("lists nearby Shiraz and Tabriz stations from recorded map points", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  for (const [city, position] of [
    ["shiraz", { latitude: 29.631, longitude: 52.52 }],
    ["tabriz", { latitude: 38.06, longitude: 46.32 }],
  ]) {
    await context.setGeolocation(position);
    await openHome(page, city);
    await page.locator('[data-action="use-nearest"]').click();
    await expect(page.locator(".home-nearby-item")).toHaveCount(6);
    await expect(page.locator(".home-nearby-copy small").first()).toContainText("فاصلهٔ مستقیم");
    await expect(page.locator(".home-nearby-attribution a")).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
    await page.locator(".home-nearby-item [data-station]").first().click();
    await expect(page.locator(".detail-map-links a")).toHaveCount(4);
    await expect(page.locator(".station-map-attribution a")).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
  }
});

test("distinguishes location timeout and prevents duplicate requests in progress", async ({ page }) => {
  await page.addInitScript(() => {
    window.nearbyRequests = 0;
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition: (_success, error) => {
        window.nearbyRequests += 1;
        window.setTimeout(() => error({ code: 3 }), 150);
      },
    } });
  });
  await openHome(page);
  await page.locator('[data-action="use-nearest"]').click();
  await expect(page.locator('[data-action="use-nearest"]')).toBeDisabled();
  await expect(page.locator(".home-nearby")).toContainText("زمان دریافت موقعیت مکانی به پایان رسید");
  expect(await page.evaluate(() => window.nearbyRequests)).toBe(1);
});

test("explains denied location access and allows retry", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  await openHome(page);
  await page.locator('[data-action="use-nearest"]').click();
  await expect(page.locator(".home-nearby")).toContainText("دسترسی به موقعیت مکانی داده نشد");
  await expect(page.locator('.home-nearby [data-action="use-nearest"]')).toBeVisible();
});

test("explains when geolocation is unavailable in the browser", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: undefined });
  });
  await openHome(page);
  await page.locator('[data-action="use-nearest"]').click();
  await expect(page.locator(".home-nearby")).toContainText("در این مرورگر ممکن نیست");
  await expect(page.locator('.home-nearby [data-action="use-nearest"]')).toBeVisible();
});

test("identifies the BRT city and opens its available street map", async ({ page }) => {
  await openHome(page, "tehran_bus");
  await expect(page.locator(".home-hero .hero-badge")).toContainText("BRT");
  await page.locator('.home-hero [data-action="line-map"]').click();
  await expect(page.locator(".osm-map-card")).toBeVisible();
});

test("puts primary station actions before maps and secondary facts", async ({ page }) => {
  await openHome(page);
  await page.goto("/#station/Tajrish");
  await expect(page.locator(".detail-hero")).toBeVisible();
  const order = await page.locator(".detail-hero > *").evaluateAll((nodes) => nodes.map((node) => node.className));
  expect(order.indexOf("detail-actions-grid")).toBeLessThan(order.indexOf("detail-map-links detail-map-links-standalone"));
  expect(order.indexOf("detail-actions-grid")).toBeLessThan(order.indexOf("station-facts"));
});

test("keeps station save, map, and route actions available in the new hierarchy", async ({ page }) => {
  await openHome(page);
  await page.goto("/#station/Tajrish");
  await expect(page.locator(".detail-map-links a")).toHaveCount(4);
  await page.locator('[data-action="toggle-favorite-station"]').click();
  await expect(page.locator(".detail-notice")).toBeVisible();
  await page.locator('[data-action="save-station-shortcut"][data-shortcut="home"]').click();
  await expect(page.locator(".detail-notice")).toContainText("خانه");
  await page.locator('[data-action="save-station-shortcut"][data-shortcut="work"]').click();
  await expect(page.locator(".detail-notice")).toContainText("محل کار");
  await page.locator('[data-action="set-to-current"]').click();
  await expect(page.locator(".route-card")).toBeVisible();
  await expect(page.locator(".journey-card")).toHaveCount(0);
});

test("shows transfer status and resolves an old BRT station link to sourced coordinates", async ({ page }) => {
  await openHome(page);
  await page.goto("/#station/Shahid%20Beheshti");
  await expect(page.locator(".detail-kicker")).toContainText("تقاطعی");
  await expect(page.locator(".detail-hero .badge-row")).not.toBeEmpty();
  await page.goto("/?city=tehran_bus&page=station&station=Khaghani");
  await expect(page.locator(".detail-hero")).toBeVisible();
  await expect(page.locator(".detail-map-links a").first()).toBeVisible();
  await expect(page.locator(".station-facts")).toContainText("موقعیت ثبت شده");
});

test("localizes transfer guidance without duplicating line facts", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "en");
    localStorage.setItem("istgahyab-seen-release", "3.1.0");
  });
  await page.goto("/#station/Shahid%20Beheshti");
  await expect(page.locator(".detail-kicker")).toContainText("Interchange");
  await expect(page.locator(".interchange-note")).toContainText("follow signs");
  await expect(page.locator(".station-fact")).toHaveCount(4);
});

for (const scenario of [
  { locale: "fa", theme: "light", dir: "rtl", width: 390 },
  { locale: "ar", theme: "dark", dir: "rtl", width: 1280 },
  { locale: "en", theme: "dark", dir: "ltr", width: 390 },
  { locale: "tr", theme: "light", dir: "ltr", width: 1280 },
]) {
  test(`keeps home, nearby and station views usable in ${scenario.locale}/${scenario.theme}/${scenario.width}`, async ({ page, context }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: scenario.width, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 35.804, longitude: 51.431 });
    await page.addInitScript(({ locale, theme }) => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", locale);
      localStorage.setItem("istgahyab-theme", theme);
      localStorage.setItem("istgahyab-seen-release", "3.1.0");
      localStorage.setItem("istgahyab-home-station:city:tehran", "Tajrish");
    }, scenario);
    await page.goto("/#home");
    await expect(page.locator(".home-hero")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", scenario.dir);
    await expect(page.locator("html")).toHaveAttribute("data-theme", scenario.theme);
    await expect(page.locator(".home-shortcut-item")).toHaveCount(1);
    await page.locator('[data-action="use-nearest"]').click();
    await expect(page.locator(".home-nearby-item")).toHaveCount(6);
    await page.locator(".home-nearby-item [data-station]").first().click();
    await expect(page.locator(".detail-hero")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    expect(errors).toEqual([]);
  });
}
