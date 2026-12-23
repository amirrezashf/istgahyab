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
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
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
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto("/#this-route-does-not-exist");

  await expect(page.locator("#viewRoot .hero-card")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator("#viewRoot .route-planner-card, #viewRoot .station-directory, #viewRoot .line-route-card")).toHaveCount(0);
});
