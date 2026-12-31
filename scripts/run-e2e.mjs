import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const playwright = fileURLToPath(new URL("../node_modules/playwright/cli.js", import.meta.url));
const excluded = new Set(["offline.e2e.spec.mjs", "visual.e2e.spec.mjs"]);
const files = (await readdir(new URL("../tests/", import.meta.url)))
  .filter((name) => name.endsWith(".e2e.spec.mjs") && !excluded.has(name))
  .sort()
  .map((name) => `tests/${name}`);
if (!files.includes("tests/app.e2e.spec.mjs")) throw new Error("Missing app E2E tests.");
const groups = [
  ["tests/app.e2e.spec.mjs"],
  files.filter((name) => name !== "tests/app.e2e.spec.mjs"),
];

for (const files of groups) {
  const code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [playwright, "test", ...files, "--workers=4", ...process.argv.slice(2)], {
      cwd: root,
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("close", (status, signal) => resolve(status ?? (signal ? 1 : 0)));
  });
  if (code !== 0) {
    process.exitCode = code;
    break;
  }
}
