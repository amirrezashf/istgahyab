(function registerIstgahyabHaptics(global) {
  "use strict";

  const HAPTICS_STORAGE_KEY = "istgahyab-haptics-enabled-v1";
  const PATTERNS = {
    light: [16],
    success: [28, 35, 48],
    warning: [70, 45, 70],
    error: [90, 50, 90, 50, 120],
    routeStep: [42, 34, 42],
  };
  let lastRequestedAt = 0;
  let lastPattern = null;

  function isEnabled() {
    try { return global.localStorage?.getItem(HAPTICS_STORAGE_KEY) !== "disabled"; } catch { return true; }
  }

  function setEnabled(enabled) {
    try { global.localStorage?.setItem(HAPTICS_STORAGE_KEY, enabled ? "enabled" : "disabled"); } catch { /* Storage is optional for haptics. */ }
    return Boolean(enabled);
  }

  function triggerHapticFeedback(name = "light", { force = false } = {}) {
    if (!isEnabled()) return { requested: false, reason: "disabled" };
    const pattern = PATTERNS[name] || PATTERNS.light;
    const now = Date.now();
    if (!force && now - lastRequestedAt < 180 && lastPattern === name) return { requested: false, reason: "throttled" };

    try {
      const nativeHaptics = global.Capacitor?.Plugins?.Haptics;
      if (nativeHaptics?.impact) {
        nativeHaptics.impact({ style: name === "error" || name === "warning" ? "MEDIUM" : "LIGHT" });
        lastRequestedAt = now;
        lastPattern = name;
        return { requested: true, method: "native" };
      }
      if (typeof global.navigator?.vibrate !== "function") return { requested: false, reason: "unsupported" };
      const accepted = global.navigator.vibrate(pattern);
      if (!accepted) return { requested: false, reason: "blocked" };
      lastRequestedAt = now;
      lastPattern = name;
      return { requested: true, method: "vibrate", pattern: [...pattern] };
    } catch {
      return { requested: false, reason: "error" };
    }
  }

  const api = { HAPTICS_STORAGE_KEY, PATTERNS, isEnabled, setEnabled, triggerHapticFeedback };
  global.ISTGAHYAB_HAPTICS = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
