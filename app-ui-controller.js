/* Coordinates dialog focus, motion state and mobile sheet viewport without app data access. */
(function registerIstgahyabUiController(global) {
  "use strict";

  const dialogTimers = new WeakMap();
  const dialogFocusOrigins = new WeakMap();

  function getDialogs(dom) {
    return [
      dom?.pickerSheet,
      dom?.routeChoiceModal,
      dom?.stationQuickModal,
      dom?.installGuideModal,
      dom?.releaseNotesModal,
    ].filter(Boolean);
  }

  function getActiveDialog(dom) {
    return [...getDialogs(dom)].reverse().find((dialog) => (
      !dialog.classList.contains("is-hidden") && dialog.getAttribute("aria-hidden") !== "true"
    )) || null;
  }

  function getDialogFocusableElements(dialog) {
    if (!dialog?.querySelectorAll) return [];
    return [...dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter((element) => !element.closest?.('[aria-hidden="true"]') && (typeof element.getClientRects !== "function" || element.getClientRects().length > 0));
  }

  function focusDialogInitialElement(dialog) {
    if (!dialog) return;
    const initial = dialog.querySelector?.("[data-dialog-initial-focus]");
    const target = initial || getDialogFocusableElements(dialog)[0] || dialog;
    target.focus?.({ preventScroll: true });
  }

  function restoreDialogFocus({ dialog, dom }) {
    const origin = dialogFocusOrigins.get(dialog);
    dialogFocusOrigins.delete(dialog);
    if (origin?.isConnected && !origin.disabled && !origin.closest?.('[aria-hidden="true"]')) {
      origin.focus?.({ preventScroll: true });
      return;
    }
    const returnAction = dialog.dataset?.returnFocusAction;
    if (returnAction === "pick-from" || returnAction === "pick-to") {
      const replacement = dom?.viewRoot?.querySelector?.(`[data-action="${returnAction}"]`);
      if (replacement && !replacement.disabled) {
        replacement.focus?.({ preventScroll: true });
        return;
      }
    }
    dom?.viewRoot?.focus?.({ preventScroll: true });
  }

  function syncDialogScrollLock({ dom, documentObject }) {
    const hasOpenDialog = getDialogs(dom).some((dialog) => !dialog.classList.contains("is-hidden"));
    documentObject?.body?.classList?.toggle("has-modal-open", hasOpenDialog);
  }

  // Keep the dialog mounted for the complete shared panel exit transition.
  function setDialogVisibility({ dialog, isOpen, dom, documentObject, windowObject, exitDuration = 540 }) {
    if (!dialog) return;
    const pendingTimer = dialogTimers.get(dialog);
    if (pendingTimer) windowObject?.clearTimeout?.(pendingTimer);

    if (isOpen) {
      const activeElement = documentObject?.activeElement;
      if (activeElement?.focus && !dialog.contains?.(activeElement)) {
        dialogFocusOrigins.set(dialog, activeElement);
      }
      dialog.setAttribute("aria-hidden", "false");
      dialog.classList.remove("is-hidden", "is-closing");
      dialog.classList.add("is-opening");
      syncDialogScrollLock({ dom, documentObject });
      // Move focus before motion begins so keyboard users cannot lose it while
      // the sheet is transitioning from its hidden condition.
      focusDialogInitialElement(dialog);
      const animate = windowObject?.requestAnimationFrame || ((callback) => callback());
      animate(() => {
        animate(() => {
          if (dialog.classList.contains("is-opening")) {
            dialog.classList.remove("is-opening");
            if (!dialog.contains?.(documentObject?.activeElement)) focusDialogInitialElement(dialog);
          }
        });
      });
      return;
    }

    if (dialog.classList.contains("is-hidden")) return;
    dialog.setAttribute("aria-hidden", "true");
    dialog.classList.remove("is-opening");
    dialog.classList.add("is-closing");
    syncDialogScrollLock({ dom, documentObject });
    const complete = () => {
      dialog.classList.remove("is-closing");
      dialog.classList.add("is-hidden");
      dialogTimers.delete(dialog);
      syncDialogScrollLock({ dom, documentObject });
      restoreDialogFocus({ dialog, dom });
    };
    const timer = windowObject?.setTimeout?.(complete, exitDuration);
    if (timer !== undefined) dialogTimers.set(dialog, timer);
    else complete();
  }

  function trapDialogFocus({ event, dom, documentObject, closeActiveDialog }) {
    const dialog = getActiveDialog(dom);
    if (!dialog) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeActiveDialog?.(dialog);
      return;
    }

    if (event.key !== "Tab") return;
    const focusable = getDialogFocusableElements(dialog);
    if (!focusable.length) {
      event.preventDefault();
      dialog.focus?.({ preventScroll: true });
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && documentObject?.activeElement === first) {
      event.preventDefault();
      last.focus?.({ preventScroll: true });
    } else if (!event.shiftKey && documentObject?.activeElement === last) {
      event.preventDefault();
      first.focus?.({ preventScroll: true });
    }
  }

  function syncSheetViewport({ documentObject, windowObject }) {
    const viewport = windowObject?.visualViewport;
    const viewportHeight = viewport?.height || windowObject?.innerHeight || 0;
    const viewportOffset = viewport?.offsetTop || 0;
    const keyboardOffset = Math.max(0, (windowObject?.innerHeight || viewportHeight) - viewportHeight - viewportOffset);
    const style = documentObject?.documentElement?.style;
    style?.setProperty("--sheet-keyboard-offset", `${Math.round(keyboardOffset)}px`);
    style?.setProperty("--sheet-visible-height", `${Math.round(viewportHeight)}px`);
  }

  const api = Object.freeze({
    getDialogs,
    getActiveDialog,
    getDialogFocusableElements,
    focusDialogInitialElement,
    restoreDialogFocus,
    syncDialogScrollLock,
    setDialogVisibility,
    trapDialogFocus,
    syncSheetViewport,
  });
  global.ISTGAHYAB_APP_UI_CONTROLLER = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window === "undefined" ? globalThis : window);
