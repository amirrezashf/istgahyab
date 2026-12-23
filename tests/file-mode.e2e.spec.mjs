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
