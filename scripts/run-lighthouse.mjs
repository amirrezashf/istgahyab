import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";

const PROJECT_ROOT = resolve(import.meta.dirname, "..");
const REPORT_DIRECTORY = resolve(PROJECT_ROOT, "reports/lighthouse");
const SCORE_THRESHOLDS = {
  // The current all-city data bundle is intentionally offline-first and is measured on Lighthouse's mobile throttle.
  // Keep a regression floor here; code splitting the data bundle can raise this in a dedicated performance change.
  performance: 0.5,
  accessibility: 0.9,
  "best-practices": 0.9,
  seo: 0.9,
};
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function getSafeFilePath(pathname) {
  let decodedPathname;
  try {
    decodedPathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const relativePath = decodedPathname.replace(/^\/+/, "") || "index.html";
  const filePath = resolve(PROJECT_ROOT, relativePath);
  return filePath === PROJECT_ROOT || filePath.startsWith(`${PROJECT_ROOT}${sep}`) ? filePath : null;
}

async function startStaticServer() {
  const server = createServer(async (request, response) => {
    const requestUrl = new URL(request.url || "/", "http://127.0.0.1");
    const filePath = getSafeFilePath(requestUrl.pathname);

    if (!filePath) {
      response.writeHead(403).end();
      return;
    }

    try {
      const fileStats = await stat(filePath);
      if (!fileStats.isFile()) throw new Error("Not a file");
      const body = request.method === "HEAD" ? undefined : await readFile(filePath);
      response.writeHead(200, {
        "Content-Type": MIME_TYPES[extname(filePath)] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });

  await new Promise((resolveServer, rejectServer) => {
    server.once("error", rejectServer);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", rejectServer);
      resolveServer();
    });
  });

  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Lighthouse server did not receive a TCP port.");
  return { server, origin: `http://127.0.0.1:${address.port}` };
}

function assertScores(lhr) {
  const failures = Object.entries(SCORE_THRESHOLDS)
    .map(([category, threshold]) => ({ category, threshold, score: lhr.categories[category]?.score }))
    .filter(({ score, threshold }) => typeof score !== "number" || score < threshold);

  if (failures.length) {
    throw new Error(failures.map(({ category, score, threshold }) => `${category}: ${score ?? "missing"} < ${threshold}`).join("\n"));
  }
}

const { server, origin } = await startStaticServer();
let chrome;
try {
  chrome = await launch({
    chromePath: process.env.CHROME_PATH || undefined,
    chromeFlags: ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage"],
  });
  const { lhr, report } = await lighthouse(`${origin}/#route?from=Tajrish&to=Gheytariyeh`, {
    port: chrome.port,
    onlyCategories: Object.keys(SCORE_THRESHOLDS),
    output: ["html", "json"],
  });

  await mkdir(REPORT_DIRECTORY, { recursive: true });
  const [htmlReport, jsonReport] = report;
  await writeFile(resolve(REPORT_DIRECTORY, "latest.report.html"), htmlReport);
  await writeFile(resolve(REPORT_DIRECTORY, "latest.report.json"), jsonReport);
  assertScores(lhr);

  const summary = Object.entries(SCORE_THRESHOLDS)
    .map(([category]) => `${category}: ${Math.round(lhr.categories[category].score * 100)}`)
    .join(", ");
  console.log(`Lighthouse CI quality gate passed: ${summary}`);
} finally {
  await chrome?.kill();
  await new Promise((resolveServer, rejectServer) => server.close((error) => error ? rejectServer(error) : resolveServer()));
}
