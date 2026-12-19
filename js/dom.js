/**
 * dom.js
 * Small DOM helpers and user-feedback widgets (toast, status line, bubble, haptics).
 */
(function (Pabili) {
  "use strict";

  const byId = (id) => document.getElementById(id);

  function haptic() {
    try {
      if (navigator.vibrate) navigator.vibrate(12);
    } catch (_) {
      /* not supported */
    }
  }

  /* Undo toast ------------------------------------------------------------ */
  const TOAST_MS = 5000;
  let toastTimer;

  function showToast(message, onUndo) {
    const toast = byId("toast");
    toast.innerHTML = `<span>${message}</span>` + (onUndo ? `<button id="undo">Undo</button>` : "");
    toast.classList.add("on");
    if (onUndo) {
      byId("undo").onclick = () => {
        onUndo();
        toast.classList.remove("on");
      };
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("on"), TOAST_MS);
  }

  /* Speech bubble on the front screen --------------------------------------- */
  function popBubble(text) {
    const bubble = byId("bubble");
    bubble.textContent = text;
    bubble.classList.add("pop");
    setTimeout(() => bubble.classList.remove("pop"), 700);
  }

  /* Status line inside the "Your list" sheet ----------------------------------- */
  const STATUS_MS = 4500;
  let statusTimer;

  function showStatus(message, ok) {
    const line = byId("sstat");
    line.className = "sstat " + (ok ? "ok" : "bad");
    line.textContent = message;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      line.textContent = "";
      line.className = "sstat";
    }, STATUS_MS);
  }

  /** Last resort when copying fails: show the text so the person can copy it by hand. */
  function showManualCopy(text) {
    const line = byId("sstat");
    line.className = "sstat bad";
    line.innerHTML =
      'Could not copy automatically. Press and hold the text, then tap Copy:<textarea readonly rows="6"></textarea>';
    const box = line.querySelector("textarea");
    box.value = text;
    box.focus();
    box.select();
  }

  Pabili.Dom = { byId, haptic, showToast, popBubble, showStatus, showManualCopy };
})((window.Pabili = window.Pabili || {}));
