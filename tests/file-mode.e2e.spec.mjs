import { expect, test } from "@playwright/test";

const appFileUrl = new URL("../index.html", import.meta.url).href;

test("loads the app directly from file URLs without CORS or font errors", async ({ page }) => {
  const consoleIssues = [];
  const failedRequests = [];

  page.on("console", (entry) => {
    if (["error", "warning"].includes(entry.type())) consoleIssues.push(`${entry.type()}: ${entry.text()}`);
  });
  page.on("requestfailed", (request) => failedRequests.push(request.url()));

  await page.goto(appFileUrl, { waitUntil: "load" });
  await expect(page.locator(".language-option")).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);

  expect(failedRequests).toEqual([]);
  expect(consoleIssues).toEqual([]);
});

test("renders every Tehran metro line in station directory and line explorer when opened from a file URL", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });

  await page.goto(`${appFileUrl}#stations`, { waitUntil: "load" });
  await expect(page.locator(".station-line-group")).toHaveCount(7, { timeout: 8_000 });
  await expect(page.locator(".station-line-group-head")).toHaveCount(7);

  await page.goto(`${appFileUrl}#lines`, { waitUntil: "load" });
  await expect(page.locator(".line-option")).toHaveCount(7, { timeout: 8_000 });
  await expect(page.locator(".line-option").filter({ hasText: "خط ۷" })).toHaveCount(1);
});

test("switches cities immediately on a file URL with the same route hash and keeps the choice after reload", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("istgahyab-city")) localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", "fa");
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
  });
  await page.goto(`${appFileUrl}#route`);
  await expect(page.locator("#activeCityLabel")).toContainText("تهران و کرج");
  await page.locator("#activeCityLabel").click();
  await page.locator('[data-action="select-city"][data-city="mashhad"]').click();
  await expect(page.locator("#activeCityLabel")).toContainText("مشهد");
  await expect(page.locator(".city-picker")).toHaveCount(0);
  await expect(page.locator(".route-card")).toBeVisible();
  await expect(page).toHaveURL(/\?city=mashhad#route$/);

  await page.reload();
  await expect(page.locator("#activeCityLabel")).toContainText("مشهد");
  await page.goto(`${appFileUrl}?city=tehran#route`);
  await page.locator("#activeCityLabel").click();
  await page.locator('[data-action="select-city"][data-city="esfahan"]').click();
  await expect(page.locator("#activeCityLabel")).toContainText("اصفهان");
  await expect(page).toHaveURL(/\?city=esfahan#route$/);
  await page.reload();
  await expect(page.locator("#activeCityLabel")).toContainText("اصفهان");
});
