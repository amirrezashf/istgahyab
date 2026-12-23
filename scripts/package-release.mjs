import { spawn } from "node:child_process";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = new URL("../", import.meta.url);
const projectRootPath = fileURLToPath(projectRoot);
const releaseDirectory = join(projectRootPath, "other/releases");
const packageJson = JSON.parse(await readFile(join(projectRootPath, "package.json"), "utf8"));
const version = packageJson.version;
const archiveName = `istgahyab-v${version}.zip`;
const outputArchive = join(releaseDirectory, archiveName);
const temporaryArchive = join(releaseDirectory, `.${archiveName}.next`);
const fileList = join(releaseDirectory, `.${archiveName}.files`);

const rootFiles = [
  ".htaccess", "404.html", "LICENSE", "NOTICE.md", "app-data.js", "app-directory-renderer.js", "app-navigation.js",
  "app-route-renderer.js", "app-routing.js", "app-runtime.js", "app-search.js",
  "app-seo.js", "app-state.js", "app-station-renderer.js", "app-storage.js",
  "app-ui-controller.js", "app.js", "components.css", "haptics.js", "i18n.js",
  "index.html", "manifest.webmanifest", "offline-data.js", "redesign.css", "robots.txt",
  "route-seo.css", "route-timing.js", "sitemap.xml", "style.css", "sw.js",
];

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
      } else if (entry.isFile() && entry.name !== ".DS_Store") {
        entries.push(relative(projectRootPath, filePath).replaceAll("\\", "/"));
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
    if (normalized.includes("../")) throw new Error(`Unsafe manifest path: ${normalized}`);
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
