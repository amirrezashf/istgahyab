import { expect, test } from "@playwright/test";

test("keeps route planning available after the app is cached and the network is disabled", async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: "allow" });
  const page = await context.newPage();
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });

  await page.goto("/#route");
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 8_000 });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));
  await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.includes("sw.js?v=3.0.0"));
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".route-card")).toBeVisible({ timeout: 8_000 });
  await context.close();
});
