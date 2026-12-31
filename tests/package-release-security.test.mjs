import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { cp, mkdtemp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const run = promisify(execFile);
const root = new URL("../", import.meta.url);

test("release packaging rejects unexpected public files and keeps the required ZIP manifest", async () => {
  const temporary = await mkdtemp(join(tmpdir(), "istgahyab-package-"));
  try {
    for (const entry of await readdir(root, { withFileTypes: true })) {
      if (entry.isFile()) await cp(new URL(entry.name, root), join(temporary, entry.name));
    }
    await cp(new URL("assets/", root), join(temporary, "assets"), { recursive: true });
    await cp(new URL("data/", root), join(temporary, "data"), { recursive: true });
    for (const directory of ["stations", "routes"]) {
      await mkdir(join(temporary, directory));
      await cp(new URL(`${directory}/index.html`, root), join(temporary, directory, "index.html"));
      await writeFile(join(temporary, directory, `.istgahyab-${directory === "stations" ? "station" : "route"}-seo-manifest.json`), JSON.stringify({ files: ["index.html"] }));
    }
    const env = { ...process.env, ISTGAHYAB_PACKAGE_ROOT: temporary };
    const script = fileURLToPath(new URL("../scripts/package-release.mjs", import.meta.url));
    await writeFile(join(temporary, "data", ".unexpected-secret"), "harmless sentinel");
    await assert.rejects(run(process.execPath, [script], { env }), /Unexpected data file: data\/\.unexpected-secret/);
    await rm(join(temporary, "data", ".unexpected-secret"));
    await writeFile(join(temporary, "assets", "debug.map"), "harmless sentinel");
    await assert.rejects(run(process.execPath, [script], { env }), /Unexpected asset file: assets\/debug.map/);
    await rm(join(temporary, "assets", "debug.map"));
    await run(process.execPath, [script], { env });
    const { stdout } = await run("unzip", ["-Z1", join(temporary, "releases/istgahyab-v3.0.0.zip")]);
    const files = stdout.trim().split("\n");
    for (const required of [".htaccess", "index.html", "sw.js", "assets/fonts/dana/dana-fanum-regular.woff2", "assets/fonts/fontawesome/webfonts/fa-solid-900.woff2", "data/map.png", "data/tehran-data-provenance.json", "data/tehran-bus-catalog.json", "data/tehran-bus-lines.json", "data/tehran-brt-lines.json", "data/cities/tehran-regular-bus.bundle.js", "data/mashhad-data-provenance.json", "data/cities/mashhad.bundle.js", "data/schedules/tehran-line-7.bundle.js", "stations/index.html", "routes/index.html"]) {
      assert.ok(files.includes(required), required);
    }
    assert.ok(files.every((file) => !file.startsWith("bus-lines/")));
    assert.ok(files.every((file) => !file.includes("secret") && !file.includes("debug.map") && !file.startsWith("node_modules/")));
    assert.equal(new Set(files).size, files.length);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
});
