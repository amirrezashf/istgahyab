import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../sw.js", import.meta.url), "utf8");

function installWithFailedAsset(failedPath) {
  const handlers = new Map();
  const self = { addEventListener(type, handler) { handlers.set(type, handler); } };
  const caches = {
    async open() {
      return {
        async add(asset) {
          if (asset.split("?")[0] === failedPath) throw new Error("Unavailable asset");
        },
      };
    },
  };
  runInNewContext(source, { self, caches });
  let installation;
  handlers.get("install")({ waitUntil(promise) { installation = promise; } });
  return installation;
}

test("rejects an incomplete offline shell when a boot script cannot be cached", async () => {
  await assert.rejects(installWithFailedAsset("./app-runtime.js"), /App shell unavailable/);
});

test("keeps installation available when an optional image cannot be cached", async () => {
  await installWithFailedAsset("./assets/images/metrooo.png");
});
