/* Safe persistence helpers shared by the application shell and future modules. */
(function registerIstgahyabAppStorage(root) {
  "use strict";

  function scopedKey(baseKey, scope) {
    const normalizedBaseKey = String(baseKey || "");
    const normalizedScope = String(scope || "").trim();
    return normalizedScope ? `${normalizedBaseKey}-${normalizedScope}` : normalizedBaseKey;
  }

  // Keep commuter-specific choices isolated even when station names overlap
  // between cities. The explicit namespace also makes future migrations safe.
  function cityScopedKey(baseKey, cityId) {
    const normalizedBaseKey = String(baseKey || "").trim();
    const normalizedCityId = String(cityId || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    return normalizedCityId ? `${normalizedBaseKey}:city:${normalizedCityId}` : normalizedBaseKey;
  }

  function readJson(readValue, key, fallback) {
    if (typeof readValue !== "function") return fallback;
    try {
      const raw = readValue(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (Array.isArray(fallback)) return Array.isArray(parsed) ? parsed : fallback;
      if (fallback && typeof fallback === "object") {
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : fallback;
      }
      return typeof parsed === typeof fallback ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(writeValue, key, value) {
    if (typeof writeValue !== "function") return false;
    try {
      const serialized = JSON.stringify(value);
      return typeof serialized === "string" && writeValue(key, serialized) === true;
    } catch {
      return false;
    }
  }

  root.ISTGAHYAB_APP_STORAGE = Object.freeze({ scopedKey, cityScopedKey, readJson, writeJson });
}(typeof window === "undefined" ? globalThis : window));
