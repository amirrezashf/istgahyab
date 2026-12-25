import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`shows the original Tehran map image at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", "fa");
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
    });
    await page.goto("/#map");
    const image = page.locator(".static-map-card img");
    await expect(image).toBeVisible();
    await expect(image).toHaveAttribute("src", "./data/map.png");
    await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.locator(".schematic-map")).toHaveCount(0);
    const initialWidth = await image.evaluate((img) => img.getBoundingClientRect().width);
    await page.locator('[data-zoom="in"]').click();
    await expect.poll(() => image.evaluate((img) => img.getBoundingClientRect().width)).toBeGreaterThan(initialWidth);
    await page.locator('[data-zoom="reset"]').click();
    await expect.poll(() => image.evaluate((img) => img.getBoundingClientRect().width)).toBe(initialWidth);
  });
}
