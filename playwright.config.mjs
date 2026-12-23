import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const localChromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.e2e.spec.mjs",
  outputDir: "./other/test-results",
  snapshotPathTemplate: "{testDir}/{testFilePath}-snapshots/{arg}{ext}",
  timeout: 30_000,
  fullyParallel: false,
  use: {
    baseURL: "http://127.0.0.1:4195",
    browserName: "chromium",
    serviceWorkers: "block",
    launchOptions: {
      executablePath: existsSync(localChromePath) ? localChromePath : undefined,
    },
    screenshot: "only-on-failure",
  },
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.002,
      threshold: 0.2,
    },
  },
  webServer: {
    command: "python3 -m http.server 4195 --bind 127.0.0.1",
    port: 4195,
    reuseExistingServer: true,
  },
});
