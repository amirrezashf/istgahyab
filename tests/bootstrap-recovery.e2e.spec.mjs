import { expect, test } from "@playwright/test";

test("retries a failed boot asset without dropping integrity", async ({ page }) => {
  const requests = [];
  await page.route("**/app-runtime.js?*", async (route) => {
    requests.push(route.request().url());
    if (!new URL(route.request().url()).searchParams.has("_asset_retry")) {
      await route.abort();
    } else {
      await route.continue();
    }
  });
  await page.goto("/");
  await expect(page.locator("#viewRoot")).toContainText("زبان");
  expect(requests).toHaveLength(2);
  expect(new URL(requests[1]).searchParams.has("_asset_retry")).toBe(true);
});

test("refreshes the shell once when both asset attempts fail", async ({ page }) => {
  let failed = 0;
  await page.route("**/app-runtime.js?*", async (route) => {
    if (failed < 2) {
      failed++;
      await route.abort();
    } else {
      await route.continue();
    }
  });
  await page.goto("/");
  await expect(page.locator("#viewRoot")).toContainText("زبان");
  await expect.poll(() => new URL(page.url()).searchParams.has("_app_refresh")).toBe(false);
  expect(failed).toBe(2);
});

test("stops automatic recovery after a persistent failure", async ({ page }) => {
  await page.route("**/app-runtime.js?*", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("button", { name: "تلاش دوباره" })).toBeVisible();
  expect(new URL(page.url()).searchParams.has("_app_refresh")).toBe(true);
});
