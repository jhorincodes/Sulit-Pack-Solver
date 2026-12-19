/**
 * state.js
 * The single source of truth for the app, plus saving/loading it
 * in the browser (localStorage).
 */
(function (Pabili) {
  "use strict";

  const { STORES, SHELVES } = Pabili.Catalog;

  const STORAGE_KEY = "pabili_v5";

  const state = {
    budget: 350,        // pesos
    storeIndex: 2,      // index into STORES
    shelfIndex: 0,      // index into SHELVES
    quantities: {},     // product key -> pieces in the basket
    checked: {},        // product key -> ticked off in the shopping list
    query: "",          // search text (not saved)
  };

  const isValidIndex = (value, list) => Number.isInteger(value) && value >= 0 && value < list.length;

  function save() {
    const { budget, storeIndex, shelfIndex, quantities, checked } = state;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ budget, storeIndex, shelfIndex, quantities, checked }));
    } catch (_) {
      /* storage can be blocked (private mode); the app still works without it */
    }
  }

  function load() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch (_) {
      return;
    }
    if (!saved || typeof saved.quantities !== "object") return;

    if (Number.isFinite(saved.budget)) state.budget = Math.max(0, saved.budget);
    if (isValidIndex(saved.storeIndex, STORES)) state.storeIndex = saved.storeIndex;
    if (isValidIndex(saved.shelfIndex, SHELVES)) state.shelfIndex = saved.shelfIndex;
    state.quantities = saved.quantities;
    state.checked = saved.checked || {};
  }

  Pabili.State = { state, save, load };
})((window.Pabili = window.Pabili || {}));
