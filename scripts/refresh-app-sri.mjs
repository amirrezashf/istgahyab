import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const indexUrl = new URL("../index.html", import.meta.url);
const html = await readFile(indexUrl, "utf8");
const manifestPattern = /(<script id="appScriptManifest" type="application\/json">)([\s\S]*?)(<\/script>)/;
const match = html.match(manifestPattern);
if (!match) throw new Error("Missing application script manifest.");

const manifest = JSON.parse(match[2]);
const refreshed = await Promise.all(manifest.map(async (entry) => {
  const relativePath = entry.src.split("?")[0].replace(/^\.\//, "");
  const contents = await readFile(new URL(`../${relativePath}`, import.meta.url));
  return {
    ...entry,
    integrity: `sha384-${createHash("sha384").update(contents).digest("base64")}`,
  };
}));

await writeFile(indexUrl, html.replace(manifestPattern, `${match[1]}${JSON.stringify(refreshed)}${match[3]}`));
console.log(`Refreshed SRI for ${refreshed.length} application scripts.`);
