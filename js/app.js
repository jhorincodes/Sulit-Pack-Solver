/**
 * app.js
 * Wires user actions to the state and re-renders. This is the only file
 * that adds event listeners.
 */
(function (Pabili) {
  "use strict";

  const { BUNDLES } = Pabili.Catalog;
  const { state, save, load } = Pabili.State;
  const Basket = Pabili.Basket;
  const Views = Pabili.Views;
  const Share = Pabili.Share;
  const { byId, haptic, showToast, popBubble } = Pabili.Dom;

  /* ---- Rendering shortcuts ------------------------------------------------- */

  /** Refresh everything that depends on the basket total, then save. */
  function refreshPlan() {
    Views.renderDock();
    if (byId("sheet").open) Views.renderSheet();
    save();
  }

  function refreshAll() {
    Views.renderStoreTabs();
    Views.renderShelfChips();
    Views.renderItemList();
    refreshPlan();
  }

  function refreshProducts() {
    Views.renderShelfChips();
    Views.renderItemList();
  }

  function showApp(visible) {
    byId("front").hidden = visible;
    byId("app").hidden = !visible;
    window.scrollTo(0, 0);
    if (!visible) Views.renderFront();
  }

  function clearSearch() {
    state.query = "";
    byId("q").value = "";
  }

  /* ---- Click actions (matched by data-* attribute) --------------------------- */

  /** Buttons marked data-act="..." */
  const buttonActions = {
    close: () => byId("sheet").close(),
    budDone: () => byId("budDlg").close(),
    share: () => Share.shareList(),
    copy: () => Share.copyList(),
    auto: () => {
      Basket.swapUntilWithinBudget(state);
      refreshAll();
    },
    clear: clearBasket,
  };

  function clearBasket() {
    const previous = { quantities: { ...state.quantities }, checked: { ...state.checked } };
    state.quantities = {};
    state.checked = {};
    byId("sheet").close();
    refreshAll();
    showToast("Basket cleared.", () => {
      Object.assign(state, previous);
      refreshAll();
    });
  }

  /**
   * One handler per data attribute. They are checked in this order, and the first
   * attribute found on the clicked element (or its parents) wins.
   */
  const clickHandlers = [
    ["store", (el) => {
      state.storeIndex = Number(el.dataset.store);
      refreshAll();
    }],
    ["shelf", (el) => {
      state.shelfIndex = Number(el.dataset.shelf);
      clearSearch();
      refreshProducts();
    }],
    ["bundle", (el) => {
      const bundle = BUNDLES.find((b) => b.name === el.dataset.bundle);
      state.quantities = { ...bundle.items };
      haptic();
      refreshAll();
    }],
    ["q", (el) => {
      const change = Number(el.dataset.d);
      const current = state.quantities[el.dataset.q] || 0;
      Basket.setQuantity(state, el.dataset.q, current + change);
      if (change > 0) haptic();
      refreshProducts();
      refreshPlan();
    }],
    ["swap", (el) => {
      const [fromKey, toKey] = el.dataset.swap.split("|");
      Basket.swapItem(state, fromKey, toKey);
      haptic();
      refreshProducts();
      refreshPlan();
    }],
    ["tick", (el) => {
      state.checked[el.dataset.tick] = el.checked;
      Views.renderSheet();
      save();
    }],
    ["amt", (el) => {
      state.budget = Number(el.dataset.amt);
      byId("budIn").value = state.budget;
      refreshPlan();
    }],
    ["act", (el) => buttonActions[el.dataset.act]()],
  ];

  document.addEventListener("click", (event) => {
    for (const [attribute, handler] of clickHandlers) {
      const element = event.target.closest(`[data-${attribute}]`);
      if (element) {
        handler(element);
        return;
      }
    }
  });

  /* ---- Other controls --------------------------------------------------------- */

  byId("openSheet").onclick = () => {
    Views.renderSheet();
    byId("sheet").showModal();
  };

  byId("budBtn").onclick = () => {
    byId("budIn").value = state.budget;
    byId("budDlg").showModal();
  };

  byId("budIn").addEventListener("input", (event) => {
    state.budget = Math.max(0, Number(event.target.value) || 0);
    refreshPlan();
    Views.renderItemList();
  });

  byId("q").addEventListener("input", (event) => {
    state.query = event.target.value;
    refreshProducts();
  });

  byId("start").onclick = () => showApp(true);
  byId("home").onclick = () => showApp(false);

  // "Jump straight to a shelf" chips on the front screen
  byId("fchips").onclick = (event) => {
    const chip = event.target.closest("[data-jump]");
    if (!chip) return;
    state.shelfIndex = Number(chip.dataset.jump);
    clearSearch();
    refreshAll();
    showApp(true);
  };

  // The three cats on the front screen each say something when touched
  document.querySelectorAll(".cat").forEach((cat) => {
    const speak = () => popBubble(cat.dataset.cat);
    cat.addEventListener("click", speak);
    cat.addEventListener("mouseenter", speak);
    cat.addEventListener("focus", speak);
    cat.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        speak();
      }
    });
  });

  /* ---- Start ------------------------------------------------------------------- */

  load();
  refreshAll();
  showApp(false);
})((window.Pabili = window.Pabili || {}));
