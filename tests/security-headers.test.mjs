import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

test("Apache sends resource CSP, frame protection, and feature policy for generated HTML", () => {
  const config = read(".htaccess");
  const csp = config.match(/Header always set Content-Security-Policy "([^"]+)"/)?.[1];
  assert.ok(csp);
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self' 'sha256-[^']+'/);
  assert.match(csp, /script-src-attr 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /frame-src https:\/\/www\.openstreetmap\.org/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
  assert.match(config, /Header always set X-Frame-Options "DENY"/);
  assert.match(config, /Header always set Permissions-Policy "geolocation=\(self\), camera=\(\), microphone=\(\), payment=\(\), usb=\(\)"/);
  assert.doesNotMatch(read("index.html"), /http-equiv="Permissions-Policy"/);
  const loader = read("index.html").match(/<script id="appScriptLoader">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(loader);
  const hash = createHash("sha256").update(loader).digest("base64");
  assert.ok(csp.includes(`'sha256-${hash}'`), "response CSP must allow the exact app loader");
});

test("representative station and route pages contain parseable JSON-LD and no executable inline script", () => {
  for (const path of ["stations/index.html", "stations/tehran/tajrish/index.html", "routes/index.html", "routes/tehran/meydan-e-mohammadiyeh-to-sabalan/index.html"]) {
    const html = read(path);
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
    assert.ok(scripts.length, path);
    for (const [, attributes, body] of scripts) {
      assert.match(attributes, /type="application\/ld\+json"/, path);
      assert.ok(JSON.parse(body)["@context"], path);
    }
  }
});
