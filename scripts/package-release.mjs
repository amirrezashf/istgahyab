import { spawn } from "node:child_process";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const projectRootPath = process.env.ISTGAHYAB_PACKAGE_ROOT || fileURLToPath(new URL("../", import.meta.url));
const releaseDirectory = join(projectRootPath, "releases");
const packageJson = JSON.parse(await readFile(join(projectRootPath, "package.json"), "utf8"));
const version = packageJson.version;
const archiveName = `istgahyab-v${version}.zip`;
const outputArchive = join(releaseDirectory, archiveName);
const temporaryArchive = join(releaseDirectory, `.${archiveName}.next`);
const fileList = join(releaseDirectory, `.${archiveName}.files`);

const rootFiles = [
  ".htaccess", "404.html", "NOTICE.md", "app-data.js", "app-directory-renderer.js", "app-navigation.js",
  "app-route-renderer.js", "app-routing.js", "app-runtime.js", "app-search.js",
  "app-seo.js", "app-state.js", "app-station-renderer.js", "app-storage.js",
  "app-ui-controller.js", "app.js", "components.css", "haptics.js", "i18n.js",
  "index.html", "manifest.webmanifest", "offline-data.js", "redesign.css", "robots.txt",
  "route-seo.css", "route-timing.js", "sitemap.xml", "style.css", "sw.js",
];

const allowedAssets = new Set([
  "assets/fonts/dana/dana-fanum-bold.woff2", "assets/fonts/dana/dana-fanum-medium.woff2", "assets/fonts/dana/dana-fanum-regular.woff2",
  "assets/fonts/fontawesome/css/all.min.css", "assets/fonts/fontawesome/css/fontawesome.min.css", "assets/fonts/fontawesome/css/solid.min.css",
  "assets/fonts/fontawesome/webfonts/fa-solid-900.woff2",
  "assets/icons/icon-192.svg", "assets/icons/icon-512.svg", "assets/icons/icon.svg",
  "assets/images/icons/apple-touch-icon.png", "assets/images/icons/favicon-16.png", "assets/images/icons/favicon-32.png",
  "assets/images/icons/favicon-64.png", "assets/images/icons/icon-192.png", "assets/images/icons/icon-512.png",
  "assets/images/metrooo.png", "assets/images/optimized/esfahan-metro-map.webp", "assets/images/optimized/metrooo.webp",
  "assets/images/optimized/shiraz-metro-map.webp", "assets/images/optimized/tehran-metro-map.webp",
]);
const allowedData = new Set([
  "data/map.png", "data/data-manifest.js", "data/mashhad-data-provenance.json", "data/tehran-data-provenance.json",
  "data/tehran-schedule-provenance.json", "data/osm-station-coordinates.json",
  "data/tehran-bus-catalog.json", "data/tehran-bus-catalog-provenance.json", "data/tehran-brt-legacy-mapping.json",
  "data/tehran-bus-lines.json", "data/tehran-brt-lines.json",
  ...["esfahan", "mashhad", "shiraz", "tabriz", "tehran", "tehran_bus", "tehran-regular-bus"].map((city) => `data/cities/${city}.bundle.js`),
  ...Array.from({ length: 7 }, (_, index) => `data/schedules/tehran-line-${index + 1}.bundle.js`),
]);

function assertExactFiles(actual, allowed, directory) {
  for (const file of actual) if (!allowed.has(file)) throw new Error(`Unexpected ${directory} file: ${file}`);
  for (const file of allowed) if (!actual.includes(file)) throw new Error(`Missing ${directory} file: ${file}`);
}

function run(command, args, input = "") {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: projectRootPath, stdio: ["pipe", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    child.once("error", reject);
    child.once("close", (code) => code === 0 ? resolve(output) : reject(new Error(`${command} failed with code ${code}: ${output}`)));
    child.stdin.end(input);
  });
}

async function listFiles(directory) {
  const rootPath = join(projectRootPath, directory);
  const entries = [];

  async function visit(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const filePath = join(current, entry.name);
      if (entry.isDirectory()) {
        await visit(filePath);
      } else if (entry.isFile()) {
        const path = relative(projectRootPath, filePath).replaceAll("\\", "/");
        entries.push(path);
      } else if (!entry.isFile()) {
        throw new Error(`Unsupported production entry: ${filePath}`);
      }
    }
  }

  await visit(rootPath);
  return entries;
}

async function readManifestFiles(directory, manifestName) {
  const manifest = JSON.parse(await readFile(join(projectRootPath, directory, manifestName), "utf8"));
  if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
    throw new Error(`${directory} manifest has no generated pages.`);
  }
  return manifest.files.map((file) => {
    const normalized = `${directory}/${file}`;
    if (!/^(?:[a-z0-9-]+\/)*index\.html$/.test(file)
      && !(directory === "stations" && /^(?:[a-z0-9-]+\/)+\.htaccess$/.test(file))) {
      throw new Error(`Unsafe manifest path: ${normalized}`);
    }
    return normalized;
  });
}

async function assertFilesExist(files) {
  for (const file of files) {
    const fileStats = await stat(join(projectRootPath, file));
    if (!fileStats.isFile()) throw new Error(`Missing production file: ${file}`);
  }
}

const [assetFiles, dataFiles, routeFiles, stationFiles] = await Promise.all([
  listFiles("assets"),
  listFiles("data"),
  readManifestFiles("routes", ".istgahyab-route-seo-manifest.json"),
  readManifestFiles("stations", ".istgahyab-station-seo-manifest.json"),
]);
assertExactFiles(assetFiles, allowedAssets, "asset");
assertExactFiles(dataFiles, allowedData, "data");
const productionFiles = [...new Set([...rootFiles, ...assetFiles, ...dataFiles, ...routeFiles, ...stationFiles])].sort();
await assertFilesExist(productionFiles);

await mkdir(releaseDirectory, { recursive: true });
await rm(temporaryArchive, { force: true });
await writeFile(fileList, `${productionFiles.join("\n")}\n`);

try {
  await run("zip", ["-q", "-9", temporaryArchive, "-@"], `${productionFiles.join("\n")}\n`);
  await run("unzip", ["-tqq", temporaryArchive]);
  await rename(temporaryArchive, outputArchive);
  const archiveStats = await stat(outputArchive);
  console.log(`Created ${archiveName}: ${productionFiles.length} production files, ${Math.ceil(archiveStats.size / 1024 / 1024)} MB.`);
} finally {
  await rm(fileList, { force: true });
  await rm(temporaryArchive, { force: true });
}
