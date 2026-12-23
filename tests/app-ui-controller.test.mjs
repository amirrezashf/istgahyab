import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);

test("manages dialog focus, keyboard dismissal and mobile sheet viewport values through injected browser APIs", () => {
  require("../app-ui-controller.js");
  const controller = globalThis.ISTGAHYAB_APP_UI_CONTROLLER;
  assert.ok(controller);

  const classes = new Set(["is-hidden"]);
  const dialog = {
    classList: {
      contains: (name) => classes.has(name),
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
    },
    attributes: new Map([["aria-hidden", "true"]]),
    setAttribute(name, value) { this.attributes.set(name, String(value)); },
    getAttribute(name) { return this.attributes.get(name) || null; },
    contains: () => false,
    querySelector: () => null,
    querySelectorAll: () => [],
    focus: () => { dialog.focused = true; },
  };
  const bodyClasses = new Set();
  const documentElementProperties = new Map();
  const body = { classList: { toggle: (name, enabled) => enabled ? bodyClasses.add(name) : bodyClasses.delete(name) } };
  const documentObject = {
    activeElement: { isConnected: true, disabled: false, closest: () => null, focus: () => { documentObject.originFocused = true; } },
    body,
    documentElement: { style: { setProperty: (name, value) => documentElementProperties.set(name, value) } },
  };
  const windowObject = {
    innerHeight: 800,
    visualViewport: { height: 620, offsetTop: 20 },
    clearTimeout: () => {},
    setTimeout: (callback) => { callback(); return 1; },
    requestAnimationFrame: (callback) => callback(),
  };
  const dom = { pickerSheet: dialog, viewRoot: { focus: () => { documentObject.rootFocused = true; } } };

  controller.setDialogVisibility({ dialog, isOpen: true, dom, documentObject, windowObject, exitDuration: 460 });
  assert.equal(dialog.getAttribute("aria-hidden"), "false");
  assert.equal(classes.has("is-opening"), false);
  assert.equal(bodyClasses.has("has-modal-open"), true);

  let closed = false;
  const escapeEvent = { key: "Escape", preventDefault: () => { escapeEvent.prevented = true; } };
  controller.trapDialogFocus({ event: escapeEvent, dom, documentObject, closeActiveDialog: () => { closed = true; } });
  assert.equal(escapeEvent.prevented, true);
  assert.equal(closed, true);

  controller.syncSheetViewport({ dom, documentObject, windowObject });
  assert.equal(documentElementProperties.get("--sheet-keyboard-offset"), "160px");
  assert.equal(documentElementProperties.get("--sheet-visible-height"), "620px");

  controller.setDialogVisibility({ dialog, isOpen: false, dom, documentObject, windowObject, exitDuration: 460 });
  assert.equal(classes.has("is-hidden"), true);
  assert.equal(documentObject.originFocused, true);
});
