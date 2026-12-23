import { expect, test } from "@playwright/test";

async function openCity(page, cityId) {
  await page.addInitScript(({ city }) => {
    localStorage.setItem("istgahyab-city", city);
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  }, { city: cityId });
  await page.goto("/#route");
}

test("keeps saved stations and recent searches isolated per city while migrating legacy keys", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("istgahyab-city")) {
      localStorage.setItem("istgahyab-city", "tehran");
      localStorage.setItem("istgahyab-locale-v1", "fa");
      localStorage.setItem("istgahyab-seen-release", "3.0.0");
      localStorage.setItem("istgahyab-home-station-tehran", "Tajrish");
      localStorage.setItem("istgahyab-favorite-stations-tehran", JSON.stringify(["Tajrish"]));
      localStorage.setItem("istgahyab-recents-tehran", JSON.stringify(["Tajrish"]));
    }
  });
  await page.goto("/#route");
  await page.locator('[data-action="pick-from"]').click();
  await expect(page.locator(".sheet-saved-station").filter({ hasText: "خانه" })).toContainText("تجریش");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("istgahyab-home-station:city:tehran"))).toBe("Tajrish");

  await page.evaluate(() => {
    localStorage.setItem("istgahyab-city", "mashhad");
    localStorage.setItem("istgahyab-home-station:city:mashhad", "Shohada");
    localStorage.setItem("istgahyab-favorite-stations:city:mashhad", JSON.stringify(["Shohada"]));
    localStorage.setItem("istgahyab-recents:city:mashhad", JSON.stringify(["Shohada"]));
  });
  await page.reload();
  await page.locator('[data-action="pick-from"]').click();
  await expect(page.locator(".sheet-saved-station").filter({ hasText: "خانه" })).toContainText("شهدا");
  await expect(page.locator(".sheet-saved-station").filter({ hasText: "علاقه‌مندی" })).toContainText("شهدا");
  expect((await page.locator(".sheet-saved-station").allTextContents()).join(" ")).not.toContain("تجریش");
  await expect.poll(() => page.evaluate(() => ({
    tehran: localStorage.getItem("istgahyab-recents:city:tehran"),
    mashhad: localStorage.getItem("istgahyab-recents:city:mashhad"),
  }))).toEqual({ tehran: JSON.stringify(["Tajrish"]), mashhad: JSON.stringify(["Shohada"]) });
});

test("keeps source-marked Mashhad stations selectable without an unavailable label", async ({ page }) => {
  await openCity(page, "mashhad");
  await page.locator('[data-action="pick-from"]').click();
  await page.locator("#sheetSearchInput").fill("فردوسی");
  await expect(page.locator(".sheet-item strong").first()).toHaveText("فردوسی");
  await expect(page.locator(".sheet-item").first()).not.toContainText("خارج از سرویس");
});
