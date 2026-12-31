import { expect, test } from "@playwright/test";

async function openRoute(page, { locale = "fa", theme = "light", path = "/#route" } = {}) {
  await page.addInitScript(({ locale, theme }) => {
    localStorage.setItem("istgahyab-city", "tehran");
    localStorage.setItem("istgahyab-locale-v1", locale);
    localStorage.setItem("istgahyab-theme", theme);
    localStorage.setItem("istgahyab-seen-release", "3.0.0");
    localStorage.setItem("istgahyab-home-station-tehran", "Tehranpars");
    localStorage.setItem("istgahyab-favorite-stations-tehran", JSON.stringify(["Tajrish"]));
    localStorage.removeItem("istgahyab-work-station-tehran");
  }, { locale, theme });
  await page.goto(path);
  await expect(page.locator(".route-planner-card")).toBeVisible({ timeout: 8_000 });
  await expect(page.locator(".page-loader")).toBeHidden();
}

test("keeps keyboard selection and filter focus through origin and destination renders", async ({ page }) => {
  await openRoute(page);
  const origin = page.locator('[data-action="pick-from"]');
  await origin.focus();
  await page.keyboard.press("Enter");
  const search = page.locator("#sheetSearchInput");
  await expect(search).toBeFocused();
  expect(await page.locator(".sheet-panel .search-box").evaluate((box) => getComputedStyle(box).boxShadow)).not.toBe("none");
  await expect(page.locator("#sheetResultsStatus")).toBeVisible();
  await expect(page.locator("#sheetSavedStations")).toBeVisible();
  expect(await page.locator(".sheet-list").evaluate((list) => list.scrollHeight > list.clientHeight)).toBeTruthy();

  await search.fill("نامی‌که‌وجود‌ندارد");
  await expect(page.locator(".sheet-item")).toHaveCount(0);
  await expect(page.locator("#sheetResultsStatus")).toContainText("نتیجه‌ای پیدا نشد");
  await search.fill("");
  const lineThree = page.locator('[data-sheet-line="3"]');
  await lineThree.focus();
  await page.keyboard.press("Enter");
  await expect(lineThree).toBeFocused();
  expect(await lineThree.evaluate((button) => getComputedStyle(button).outlineStyle)).not.toBe("none");
  await expect(lineThree).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".sheet-item")).toHaveCount(25);
  await expect(page.locator("#sheetResultsStatus")).toContainText("۲۵");
  await page.locator(".sheet-item").first().focus();
  await page.keyboard.press("Enter");
  await expect(origin).toHaveClass(/is-selected/);
  await expect(origin).toBeFocused();

  const destination = page.locator('[data-action="pick-to"]');
  await destination.focus();
  await page.keyboard.press("Enter");
  await expect(search).toBeFocused();
  await expect(page.locator('.sheet-saved-station').filter({ hasText: "محل کار" })).toBeDisabled();
  await page.locator('.sheet-saved-station[data-station="Tajrish"]').click();
  await expect(destination).toHaveClass(/is-selected/);
  await expect(destination).toBeFocused();
});

test("shows readable touch and state controls in dark LTR mobile layout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openRoute(page, { locale: "en", theme: "dark" });
  await expect(page.locator('[data-action="find-route"]')).toBeDisabled();
  await page.locator('[data-action="pick-from"]').click();
  await expect(page.locator("#sheetSearchLabel")).toHaveText("Search stations");
  await expect(page.locator("#sheetLineFiltersLabel")).toHaveText("Filter by line");
  await expect(page.locator("#sheetResultsStatus")).toContainText("results found");
  for (const selector of [".sheet-panel .search-box", ".sheet-line-filter-button", ".sheet-saved-station", ".sheet-item"]) {
    const height = await page.locator(selector).first().evaluate((element) => element.getBoundingClientRect().height);
    expect(height, selector).toBeGreaterThanOrEqual(44);
  }
  const lastFilter = page.locator(".sheet-line-filter-button").last();
  await lastFilter.focus();
  await page.keyboard.press("Enter");
  await expect(lastFilter).toBeFocused();
  await expect(lastFilter).toHaveAttribute("aria-pressed", "true");
  expect(await lastFilter.evaluate((button) => {
    const filter = button.getBoundingClientRect();
    const rail = button.parentElement.getBoundingClientRect();
    return filter.left >= rail.left && filter.right <= rail.right;
  })).toBeTruthy();
  await page.locator("#sheetSearchInput").fill("no-station-here");
  await expect(page.locator("#sheetResultsStatus")).toHaveText("No results found.");
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-action="pick-from"]')).toBeFocused();
  await page.locator('[data-action="pick-to"]').click();
  await page.locator(".sheet-backdrop").click({ position: { x: 5, y: 5 } });
  await expect(page.locator('[data-action="pick-to"]')).toBeFocused();
});

test("keeps the line filters, result count and station list separated on short mobile screens", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const viewport of [{ width: 390, height: 667 }, { width: 575, height: 637 }]) {
    await page.setViewportSize(viewport);
    await openRoute(page);
    await page.locator('[data-action="pick-from"]').click();
    await expect(page.locator("#pickerSheet")).not.toHaveClass(/is-opening/);

    const layout = await page.evaluate(() => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
      const panel = rect(".sheet-panel");
      const handle = rect(".sheet-handle");
      const label = rect("#sheetLineFiltersLabel");
      const filters = rect("#sheetLineFilters");
      const status = rect("#sheetResultsStatus");
      const list = rect("#sheetList");
      return {
        panelTop: panel.top,
        panelBottom: panel.bottom,
        handleOnTop: Boolean(document.elementFromPoint(handle.x + handle.width / 2, handle.y + handle.height / 2)?.closest(".sheet-dismiss-area")),
        labelBottom: label.bottom,
        filtersTop: filters.top,
        filtersBottom: filters.bottom,
        statusTop: status.top,
        statusBottom: status.bottom,
        listTop: list.top,
        listHeight: list.height,
      };
    });
    expect(layout.panelTop).toBeGreaterThanOrEqual(0);
    expect(layout.panelBottom).toBeLessThanOrEqual(viewport.height);
    expect(layout.handleOnTop).toBe(true);
    expect(layout.filtersTop).toBeGreaterThanOrEqual(layout.labelBottom);
    expect(layout.statusTop).toBeGreaterThanOrEqual(layout.filtersBottom);
    expect(layout.listTop).toBeGreaterThanOrEqual(layout.statusBottom);
    expect(layout.listHeight).toBeGreaterThanOrEqual(120);
    await expect(page.locator("#sheetResultsStatus")).toContainText("نتیجه پیدا شد");
    await page.keyboard.press("Escape");
  }
});

test("marks nearest-station lookup as loading and disabled", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition() {} },
    });
  });
  await openRoute(page);
  await page.locator('[data-action="use-nearest-from"]').click();
  const button = page.locator('[data-action="use-nearest-from"]');
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute("aria-busy", "true");
  await expect(button).toHaveClass(/is-loading/);
  await expect(button.locator(".fa-spinner")).toBeVisible();
  await expect(page.locator(".route-feedback-loading")).toBeVisible();
});

test("keeps a saved origin identifiable while disabling it as destination", async ({ page }) => {
  await openRoute(page);
  await page.locator('[data-action="pick-from"]').click();
  await page.locator('.sheet-saved-station[data-station="Tehranpars"]').click();
  await page.locator('[data-action="pick-to"]').click();
  const savedOrigin = page.locator(".sheet-saved-station").filter({ hasText: "تهرانپارس" });
  await expect(savedOrigin).toBeDisabled();
  await expect(savedOrigin).toContainText("همان مبدا");
  await expect(page.locator('.sheet-item[data-station="Tehranpars"]')).toHaveCount(0);
  await expect(page.locator('.sheet-saved-station[data-station="Tajrish"]')).toBeEnabled();
});

test("starts updated results at the top after search, filter, and reopening", async ({ page }) => {
  await openRoute(page);
  await page.locator('[data-action="pick-from"]').click();
  const list = page.locator(".sheet-list");
  const scrollToEnd = () => list.evaluate((element) => { element.scrollTop = element.scrollHeight; return element.scrollTop; });
  expect(await scrollToEnd()).toBeGreaterThan(0);
  await page.locator("#sheetSearchInput").fill("آزادگان");
  await expect(page.locator(".sheet-item")).toHaveCount(1);
  expect(await list.evaluate((element) => element.scrollTop)).toBe(0);
  await page.locator("#sheetSearchInput").fill("");
  expect(await scrollToEnd()).toBeGreaterThan(0);
  await page.locator('[data-sheet-line="3"]').click();
  expect(await list.evaluate((element) => element.scrollTop)).toBe(0);
  expect(await scrollToEnd()).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("#pickerSheet")).toHaveClass(/is-hidden/);
  await page.locator('[data-action="pick-from"]').click();
  expect(await list.evaluate((element) => element.scrollTop)).toBe(0);
  await expect(page.locator('[data-sheet-line="all"]')).toHaveAttribute("aria-pressed", "true");
});
