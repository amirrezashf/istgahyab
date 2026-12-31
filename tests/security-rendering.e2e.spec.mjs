import { expect, test } from "@playwright/test";
import { renderStationSeoPage } from "../scripts/station-seo-pages.mjs";
import { findStaticRoute, renderRouteSeoPage } from "../scripts/route-seo-pages.mjs";

const payload = '</script><img id="attack-marker" src=x onerror="window.__xss=1">';
const city = { id: "tehran", name: "تهران و کرج", type: "metro" };
const first = { name: "SafeA", translations: { fa: `ایستگاه ${payload}` }, lines: [1], relations: ["SafeB"], address: payload };
const second = { name: "SafeB", translations: { fa: "ایستگاه دوم" }, lines: [1], relations: ["SafeA"], address: "آدرس" };
const stations = { SafeA: first, SafeB: second };

test("generated station and route pages render hostile-looking data as text and valid JSON-LD", async ({ page }) => {
  const route = findStaticRoute(stations, "tehran", "SafeA", "SafeB");
  for (const html of [
    renderStationSeoPage({ city, station: first, stations }),
    renderRouteSeoPage({ city, stations, from: first, to: second, fastest: route, fewest: route }),
  ]) {
    await page.setContent(html);
    await expect(page.locator("#attack-marker")).toHaveCount(0);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    expect(await page.locator("h1").innerText()).toContain(payload);
    const schema = await page.locator('script[type="application/ld+json"]').textContent();
    expect(JSON.parse(schema)["@context"]).toBe("https://schema.org");
  }
});

test("malicious-looking URL parameters do not create DOM elements", async ({ page }) => {
  await page.goto(`/?city=tehran&page=station&station=${encodeURIComponent(payload)}&lang=en`);
  await expect(page.locator("#attack-marker")).toHaveCount(0);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});
