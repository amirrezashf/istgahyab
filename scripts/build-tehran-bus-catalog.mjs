import { readFile, writeFile } from "node:fs/promises";
import { sha256, SOURCE_FILE, SOURCE_LICENSE, SOURCE_REPOSITORY, validateSource } from "./tehran-bus-data-quality.mjs";

const source = await readFile(new URL("../source-data/tehran-bus-stations.json", import.meta.url));
const provenance = JSON.parse(await readFile(new URL("../data/tehran-bus-catalog-provenance.json", import.meta.url), "utf8"));
if (provenance.source !== SOURCE_REPOSITORY || provenance.file !== SOURCE_FILE || provenance.license !== SOURCE_LICENSE
  || !/^[0-9a-f]{40}$/.test(provenance.revision) || sha256(source) !== provenance.sha256) {
  throw new Error("Tehran bus source provenance or checksum is invalid");
}
const originalRevision = "41e970fd2ede9d9be55d99b84cf363dd36aa06a0";
const originalSha256 = "64c67d8ba9a68eb66eec7340f3b799df70ee005ce5ea09ab74eb92654dd3cef3";
if (provenance.revision === originalRevision && provenance.sha256 !== originalSha256) {
  throw new Error("Original bus revision cannot be changed without a new reviewed revision");
}
if (provenance.revision !== originalRevision) {
  const expectedReport = `reports/tehran-bus-candidates/${provenance.revision}/report.md`;
  if (provenance.reviewReport !== expectedReport || !provenance.reviewedAt || !provenance.reviewDecision) {
    throw new Error("New bus revision has no explicit review record");
  }
  const report = JSON.parse(await readFile(new URL(`../reports/tehran-bus-candidates/${provenance.revision}/report.json`, import.meta.url), "utf8"));
  if (report.revision !== provenance.revision || report.sha256 !== provenance.sha256 || report.blockers?.length
    || report.acceptedAt !== provenance.reviewedAt || report.reviewDecision !== provenance.reviewDecision) {
    throw new Error("New bus revision does not match an unblocked comparison report");
  }
}
const { lines } = validateSource(source);
const output = { sourceRevision: provenance.revision, lines };
await writeFile(new URL("../data/tehran-bus-catalog.json", import.meta.url), `${JSON.stringify(output)}\n`);
for (const type of ["bus", "brt"]) {
  await writeFile(new URL(`../data/tehran-${type}-lines.json`, import.meta.url),
    `${JSON.stringify({ sourceRevision: provenance.revision, lines: lines.filter((line) => line.type === type) })}\n`);
}
console.log(`Built ${lines.length} Tehran bus line records (${lines.filter((line) => line.type === "brt").length} BRT).`);
