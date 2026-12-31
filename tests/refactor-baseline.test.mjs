import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (relativePath) => readFileSync(new URL(relativePath, root), "utf8");
const packageJson = JSON.parse(read("package.json"));
const runtime = read("app-runtime.js");
const html = read("index.html");
const dataManifestSource = read("data/data-manifest.js");

function extractJsonAssignment(source, name) {
  const match = source.match(new RegExp(`${name} = Object\\.freeze\\((\\{[\\s\\S]*\\})\\);`));
  assert.ok(match, `Missing ${name} JSON assignment`);
  return JSON.parse(match[1]);
}

function sha384(value) {
  return `sha384-${createHash("sha384").update(value).digest("base64")}`;
}

function localPath(source) {
  return source.replace(/^\.\//, "").split("?", 1)[0];
}

function assertSRIEntry(entry) {
  assert.equal(typeof entry.src, "string");
  assert.match(entry.integrity, /^sha384-[A-Za-z0-9+/]+={0,2}$/);
  const file = new URL(localPath(entry.src), root);
  assert.equal(existsSync(file), true, `Missing asset ${entry.src}`);
  assert.equal(sha384(readFileSync(file)), entry.integrity, `Outdated SRI for ${entry.src}`);
}

test("keeps the shell, lazy-data and package release versions aligned", () => {
  const runtimeVersion = runtime.match(/APP_VERSION:\s*"([^"]+)"/)?.[1];
  const lazyData = extractJsonAssignment(dataManifestSource, "window.METRO_PLUS_DATA_MANIFEST");

  assert.equal(runtimeVersion, packageJson.version);
  assert.equal(lazyData.version, packageJson.version);
  assert.deepEqual(Object.keys(lazyData.cities).sort(), ["esfahan", "mashhad", "shiraz", "tabriz", "tehran", "tehran_bus"]);
  assert.deepEqual(Object.keys(lazyData.schedules).sort(), ["1", "2", "3", "4", "5", "6", "7"]);
});

test("keeps SRI valid for the boot shell and lazy city and timetable payloads", () => {
  const scriptManifestMatch = html.match(/<script id="appScriptManifest" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(scriptManifestMatch, "Missing application script manifest");
  const appScripts = JSON.parse(scriptManifestMatch[1]);
  const lazyData = extractJsonAssignment(dataManifestSource, "window.METRO_PLUS_DATA_MANIFEST");

  appScripts.forEach(assertSRIEntry);
  const serviceWorker = read("sw.js");
  for (const entry of appScripts) {
    const contents = readFileSync(new URL(localPath(entry.src), root));
    const expectedHash = createHash("sha384").update(contents).digest("hex").slice(0, 16);
    assert.equal(new URL(entry.src, "https://example.invalid/").searchParams.get("h"), expectedHash);
    assert.ok(serviceWorker.includes(JSON.stringify(entry.src)), `Service worker does not precache ${entry.src}`);
  }
  Object.values(lazyData.cities).forEach(assertSRIEntry);
  Object.values(lazyData.schedules).forEach(assertSRIEntry);
});

test("keeps generated SEO manifests complete, unique and backed by real pages", () => {
  for (const manifestPath of ["stations/.istgahyab-station-seo-manifest.json", "routes/.istgahyab-route-seo-manifest.json"]) {
    const manifest = JSON.parse(read(manifestPath));
    const generatedRoot = new URL(`${manifestPath.split("/", 1)[0]}/`, root);
    assert.ok(Array.isArray(manifest.files) && manifest.files.length > 0, `${manifestPath} has no generated files`);
    assert.equal(new Set(manifest.files).size, manifest.files.length, `${manifestPath} lists duplicate generated files`);

    manifest.files.forEach((relativePath) => {
      assert.match(relativePath, /(?:^|\/)(?:index\.html|\.htaccess)$/);
      assert.equal(existsSync(new URL(relativePath, generatedRoot)), true, `Missing generated page ${relativePath}`);
    });
  }
});
