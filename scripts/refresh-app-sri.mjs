import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const indexUrl = new URL("../index.html", import.meta.url);
const serviceWorkerUrl = new URL("../sw.js", import.meta.url);
const html = await readFile(indexUrl, "utf8");
const manifestPattern = /(<script id="appScriptManifest" type="application\/json">)([\s\S]*?)(<\/script>)/;
const match = html.match(manifestPattern);
if (!match) throw new Error("Missing application script manifest.");

const manifest = JSON.parse(match[2]);
const refreshed = await Promise.all(manifest.map(async (entry) => {
  const relativePath = entry.src.split("?")[0].replace(/^\.\//, "");
  const contents = await readFile(new URL(`../${relativePath}`, import.meta.url));
  const search = new URLSearchParams(entry.src.split("?")[1] || "");
  search.set("h", createHash("sha384").update(contents).digest("hex").slice(0, 16));
  return {
    ...entry,
    src: `./${relativePath}?${search}`,
    integrity: `sha384-${createHash("sha384").update(contents).digest("base64")}`,
  };
}));

const serviceWorker = await readFile(serviceWorkerUrl, "utf8");
const scriptUrls = new Map(refreshed.map((entry) => [entry.src.split("?")[0], entry.src]));
const assetsPattern = /(const APP_ASSETS = \[)([\s\S]*?)(\];)/;
const assetsMatch = serviceWorker.match(assetsPattern);
if (!assetsMatch) throw new Error("Missing service worker asset list.");
const cacheNamePattern = /const CACHE_NAME = "istgahyab-v\d+(?:-[0-9a-f]{12})?";/;
if (!cacheNamePattern.test(serviceWorker)) throw new Error("Missing service worker cache name.");
const assets = assetsMatch[2].replace(/^  "(\.\/[^"\n]+)",$/gm, (line, asset) => {
  const current = scriptUrls.get(asset.split("?")[0]);
  return current ? `  ${JSON.stringify(current)},` : line;
});
for (const entry of refreshed) {
  if (!assets.includes(JSON.stringify(entry.src))) throw new Error(`Missing service worker asset: ${entry.src}`);
}
const cacheName = `istgahyab-v173-${createHash("sha256").update(assets).digest("hex").slice(0, 12)}`;
const updatedServiceWorker = serviceWorker
  .replace(assetsPattern, `${assetsMatch[1]}${assets}${assetsMatch[3]}`)
  .replace(cacheNamePattern, `const CACHE_NAME = "${cacheName}";`);
await writeFile(serviceWorkerUrl, updatedServiceWorker);
await writeFile(indexUrl, html.replace(manifestPattern, `${match[1]}${JSON.stringify(refreshed)}${match[3]}`));
console.log(`Refreshed SRI for ${refreshed.length} application scripts.`);
