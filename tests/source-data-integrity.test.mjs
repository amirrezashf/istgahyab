import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { downloadPinnedStations, sha256, validateStations, verifySourceSnapshot } from "../scripts/source-data-integrity.mjs";

const root = new URL("../", import.meta.url);
const source = (network) => readFileSync(new URL(`source-data/${network === "tehran" ? "stations" : "mashhad-stations"}.json`, root), "utf8");
const provenance = (network) => JSON.parse(readFileSync(new URL(`data/${network}-data-provenance.json`, root), "utf8"));

for (const network of ["tehran", "mashhad"]) {
  test(`${network} pinned download survives a moving main branch`, async () => {
    const revision = "a".repeat(40);
    const repository = `https://github.com/example/${network}`;
    let moved = false;
    const result = await downloadPinnedStations({
      network, repository,
      resolveRevision: async () => revision,
      fetchResponse: async (url) => {
        moved = true;
        assert.equal(url, `https://raw.githubusercontent.com/example/${network}/${revision}/data/stations.json`);
        return { ok: true, url, arrayBuffer: async () => Uint8Array.from(Buffer.from(source(network))).buffer };
      },
    });
    assert.ok(moved);
    assert.equal(result.revision, revision);
    assert.equal(result.sha256, sha256(source(network)));
  });

  test(`${network} rejects a response redirected to another revision`, async () => {
    await assert.rejects(downloadPinnedStations({
      network, repository: "https://github.com/example/data", resolveRevision: async () => "a".repeat(40),
      fetchResponse: async (url) => ({ ok: true, url: url.replace("a".repeat(40), "b".repeat(40)), arrayBuffer: async () => Uint8Array.from(Buffer.from(source(network))).buffer }),
    }), /pinned revision/);
  });

  test(`${network} rejects a mismatched snapshot hash and malformed station fields`, () => {
    const record = provenance(network);
    assert.doesNotThrow(() => verifySourceSnapshot(source(network), record, network));
    assert.throws(() => verifySourceSnapshot(source(network), { ...record, source: { ...record.source, sha256: "0".repeat(64) } }, network), /SHA-256 mismatch/);
    const stations = JSON.parse(source(network));
    const first = Object.keys(stations)[0];
    stations[first].relations = ["missing-station"];
    assert.throws(() => validateStations(stations, network), /Invalid .* station record/);
    stations[first].relations = JSON.parse(source(network))[first].relations;
    stations[first].latitude = "not-a-coordinate";
    assert.throws(() => validateStations(stations, network), /latitude/);
  });
}
