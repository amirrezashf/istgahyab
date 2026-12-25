import { expect, test } from "@playwright/test";

test("embeds the station map with a usable origin and exposes alternative map links", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.route("https://www.openstreetmap.org/**", (route) => route.fulfill({
    contentType: "text/html",
    body: "<!doctype html><html><body><p>Map frame loaded</p></body></html>",
  }));
  await page.goto("/#map");
  const frame = page.locator(".osm-map-viewer iframe");
  await expect(frame).toHaveAttribute("sandbox", "allow-scripts allow-same-origin");
  await expect(frame).toHaveAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  await expect(page.frameLocator(".osm-map-viewer iframe").getByText("Map frame loaded")).toBeVisible();
  for (const host of ["nshn.ir", "balad.ir", "www.google.com"]) {
    await expect(page.locator(`.osm-map-card a[href*="${host}"]`)).toHaveCount(1);
  }
});
