import { expect, test } from "@playwright/test";

async function openMashhad(page, path) {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "mashhad");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto(path);
}

test("renders the complete Mashhad network and keeps every station available for route selection", async ({ page }) => {
  await openMashhad(page, "/#lines");
  await expect(page.locator(".line-option")).toHaveCount(3);
  await expect(page.locator(".line-option").filter({ hasText: "خط ۳" })).toBeVisible();

  await page.goto("/#route");
  await page.locator('[data-action="pick-from"]').click();
  await page.locator("#sheetSearchInput").fill("طالقانی");
  await expect(page.locator(".sheet-item strong").first()).toHaveText("شهید فرج الله شوشتری(طالقانی)");

  await page.locator("#sheetSearchInput").fill("فردوسی");
  await expect(page.locator(".sheet-item strong").first()).toHaveText("فردوسی");
});
