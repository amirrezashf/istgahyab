import { readFile, mkdir, rename, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compareSnapshots, markdownReport, sha256, SOURCE_FILE, SOURCE_LICENSE,
  SOURCE_MAX_BYTES, SOURCE_REPOSITORY, validateSource } from "./tehran-bus-data-quality.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourcePath = new URL("../source-data/tehran-bus-stations.json", import.meta.url);
const provenancePath = new URL("../data/tehran-bus-catalog-provenance.json", import.meta.url);
const mappingPath = new URL("../data/tehran-brt-legacy-mapping.json", import.meta.url);
const args = process.argv.slice(2);
const operation = args.shift();
function option(name) {
  const index = args.indexOf(name);
  return index < 0 ? undefined : args[index + 1];
}
function requireOption(name, pattern) {
  const value = option(name);
  if (!value || pattern && !pattern.test(value)) throw new Error(`Missing or invalid ${name}`);
  return value;
}
if (!["prepare", "accept"].includes(operation)) {
  throw new Error("Usage: update-tehran-bus-data.mjs prepare|accept --revision <40-hex> --sha256 <64-hex> --license ODbL-1.0 [--snapshot <local-path>] [--review-note <text>]");
}
const revision = requireOption("--revision", /^[0-9a-f]{40}$/);
const expectedHash = requireOption("--sha256", /^[0-9a-f]{64}$/);
if (requireOption("--license") !== SOURCE_LICENSE) throw new Error("Only the reviewed ODbL-1.0 source license is accepted");
const candidateDir = resolve(root, "reports", "tehran-bus-candidates", revision);
const candidatePath = resolve(candidateDir, "snapshot.json");
const previousProvenance = JSON.parse(await readFile(provenancePath, "utf8"));
if (previousProvenance.source !== SOURCE_REPOSITORY || previousProvenance.file !== SOURCE_FILE
  || previousProvenance.license !== SOURCE_LICENSE) throw new Error("Unexpected existing bus provenance");
const previousBytes = await readFile(sourcePath);
if (sha256(previousBytes) !== previousProvenance.sha256) throw new Error("Existing bus snapshot checksum mismatch");
const previous = validateSource(previousBytes);
const mapping = JSON.parse(await readFile(mappingPath, "utf8"));
if (mapping.sourceRevision !== previousProvenance.revision) throw new Error("Legacy mapping revision mismatch");

async function fetchPinnedSnapshot() {
  const url = `https://raw.githubusercontent.com/${SOURCE_REPOSITORY}/${revision}/${SOURCE_FILE}`;
  const response = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(30000) });
  if (!response.ok || !response.body) throw new Error(`Pinned source request failed: HTTP ${response.status}`);
  const declared = Number(response.headers.get("content-length"));
  if (declared > SOURCE_MAX_BYTES) throw new Error("Pinned source exceeds size limit");
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > SOURCE_MAX_BYTES) throw new Error("Pinned source exceeds size limit");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

if (operation === "prepare") {
  if (revision === previousProvenance.revision && previousProvenance.reviewedAt) {
    throw new Error("This revision is already accepted; its review report is immutable");
  }
  const snapshot = option("--snapshot");
  const bytes = snapshot ? await readFile(resolve(snapshot)) : await fetchPinnedSnapshot();
  const hash = sha256(bytes);
  if (hash !== expectedHash) throw new Error(`Candidate checksum mismatch: ${hash}`);
  const candidate = validateSource(bytes);
  const report = compareSnapshots(previous, candidate, mapping.mapping);
  // Removed IDs need a migration mechanism for saved routes and direct URLs.
  if (report.removedStops.length || report.removedLines.length) report.blockers.push("Removed IDs require a compatibility mapping before acceptance");
  const full = { source: SOURCE_REPOSITORY, file: SOURCE_FILE, license: SOURCE_LICENSE,
    previousRevision: previousProvenance.revision, previousSha256: previousProvenance.sha256,
    revision, sha256: hash, excludedStops: candidate.excludedStops, relationAnomalies: candidate.relationAnomalies,
    positionGaps: candidate.positionGaps, ...report };
  await mkdir(candidateDir, { recursive: true });
  await Promise.all([
    writeFile(candidatePath, bytes),
    writeFile(resolve(candidateDir, "report.json"), `${JSON.stringify(full, null, 2)}\n`),
    writeFile(resolve(candidateDir, "report.md"), markdownReport(report, full.previousRevision, revision, full.previousSha256, hash)),
  ]);
  console.log(`Prepared ${candidateDir}/report.md (${report.blockers.length} blockers; ${report.review.length} review topics). No published data changed.`);
} else {
  const report = JSON.parse(await readFile(resolve(candidateDir, "report.json"), "utf8"));
  const bytes = await readFile(candidatePath);
  if (report.revision !== revision || report.sha256 !== expectedHash || sha256(bytes) !== expectedHash
    || report.previousRevision !== previousProvenance.revision || report.previousSha256 !== previousProvenance.sha256) {
    throw new Error("Candidate or previous snapshot differs from prepared report; prepare again");
  }
  const fresh = compareSnapshots(previous, validateSource(bytes), mapping.mapping);
  if (fresh.removedStops.length || fresh.removedLines.length) fresh.blockers.push("Removed IDs require a compatibility mapping before acceptance");
  if (JSON.stringify(fresh) !== JSON.stringify(Object.fromEntries(Object.keys(fresh).map((key) => [key, report[key]])))) {
    throw new Error("Prepared comparison is stale; prepare again");
  }
  if (fresh.blockers.length) throw new Error(`Candidate blocked: ${fresh.blockers.join("; ")}`);
  const reviewNote = option("--review-note");
  if (fresh.review.length && (!reviewNote || reviewNote.trim().length < 20)) {
    throw new Error("Explicit --review-note (at least 20 characters) is required for changed routes or metadata");
  }
  const reviewDecision = reviewNote || "No risk flags; revision and checksum approved explicitly.";
  const acceptedAt = new Date().toISOString();
  const provenance = { ...previousProvenance, revision, sha256: expectedHash,
    reviewedAt: acceptedAt, reviewReport: `reports/tehran-bus-candidates/${revision}/report.md`, reviewDecision };
  const updates = [
    ["report.json", resolve(candidateDir, "report.json"), `${JSON.stringify({ ...report, acceptedAt, reviewDecision }, null, 2)}\n`],
    ["report.md", resolve(candidateDir, "report.md"),
      `${markdownReport(fresh, report.previousRevision, revision, report.previousSha256, expectedHash)}\n## Acceptance decision\n\n- Accepted locally at: ${acceptedAt}\n- Review: ${reviewDecision}\n`],
    ["source.json", fileURLToPath(sourcePath), bytes],
    ["provenance.json", fileURLToPath(provenancePath), `${JSON.stringify(provenance, null, 2)}\n`],
    ["legacy-mapping.json", fileURLToPath(mappingPath), `${JSON.stringify({ ...mapping, sourceRevision: revision }, null, 2)}\n`],
  ];
  const backupDir = resolve(candidateDir, "before-accept");
  await mkdir(backupDir, { recursive: true });
  for (const [name, path] of updates) await writeFile(resolve(backupDir, name), await readFile(path));
  try {
    for (const [, path, content] of updates) {
      await writeFile(`${path}.next`, content);
      await rename(`${path}.next`, path);
    }
  } catch (error) {
    for (const [name, path] of updates) await writeFile(path, await readFile(resolve(backupDir, name)));
    throw error;
  } finally {
    for (const [, path] of updates) await rm(`${path}.next`, { force: true });
  }
  console.log(`Accepted locally: ${revision}. Run npm run build, npm test and npm run lint before packaging.`);
}
