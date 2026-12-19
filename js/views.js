/**
 * views.js
 * Everything that turns state into HTML. Nothing here changes the state.
 */
(function (Pabili) {
  "use strict";

  const { STORES, SHELVES, BUNDLES, ITEMS, itemByKey } = Pabili.Catalog;
  const { state } = Pabili.State;
  const Basket = Pabili.Basket;
  const { peso } = Pabili.Format;
  const { byId } = Pabili.Dom;

  /* ---- Budget status ------------------------------------------------------- */

  const NEAR_BUDGET = 0.8;

  /** "over" at 100%+, "near" above 80%, otherwise "fits". */
  function budgetStatus(ratio) {
    if (ratio >= 1) return "over";
    if (ratio > NEAR_BUDGET) return "near";
    return "fits";
  }

  const STATUS_STYLE = {
    over: { color: "#C2413A", mood: "😿", messageClass: "bad" },
    near: { color: "#B07A00", mood: "😼", messageClass: "warn" },
    fits: { color: "#1E8E4E", mood: "😺", messageClass: "ok" },
  };

  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  /* ---- Front screen ---------------------------------------------------------- */

  function renderFront() {
    const pieces = Basket.countPieces(state);
    byId("catBadge").textContent = plural(pieces, "item");
    byId("bubble").textContent = pieces
      ? `Basket: ${plural(pieces, "item")} ready`
      : "Hi! What are we buying today?";
    byId("start").textContent = pieces ? "Continue my basket" : "Start planning";
  }

  /* ---- Header: store tabs and shelf chips ------------------------------------- */

  function renderStoreTabs() {
    byId("stores").innerHTML = STORES.map(
      (store, i) =>
        `<button class="tab" role="tab" aria-selected="${i === state.storeIndex}" data-store="${i}">${store.name}<small>${store.markupLabel}</small></button>`
    ).join("");
  }

  function renderShelfChips() {
    byId("shelves").innerHTML = SHELVES.map((shelf, i) => {
      const piecesOnShelf = ITEMS
        .filter((item) => item.shelf === i)
        .reduce((sum, item) => sum + (state.quantities[item.key] || 0), 0);
      const selected = !state.query && i === state.shelfIndex;
      const badge = piecesOnShelf ? ` · ${piecesOnShelf}` : "";
      return `<button class="chip" aria-pressed="${selected}" data-shelf="${i}">${shelf.icon} ${shelf.name}${badge}</button>`;
    }).join("");
  }

  /* ---- Product list ---------------------------------------------------------- */

  function bundlePickerHtml() {
    const cards = BUNDLES.map((bundle) => {
      const total = Object.entries(bundle.items).reduce(
        (sum, [key, qty]) => sum + Basket.priceOf(itemByKey[key], state.storeIndex) * qty, 0);
      return `<button class="bcard" data-bundle="${bundle.name}"><span class="bi">${bundle.icon}</span><b>${bundle.name}</b><small>about ${peso(total)}</small></button>`;
    }).join("");

    return `<div class="empty"><h2>Start fast</h2><p class="hint">Tap a set, then change anything you like.</p><div class="bundles">${cards}</div></div>`;
  }

  function shelfHeaderHtml() {
    const shelf = SHELVES[state.shelfIndex];
    const items = ITEMS.filter((item) => item.shelf === state.shelfIndex);
    const pieces = items.reduce((sum, item) => sum + (state.quantities[item.key] || 0), 0);
    const spent = items.reduce(
      (sum, item) => sum + (state.quantities[item.key] || 0) * Basket.priceOf(item, state.storeIndex), 0);
    const summary = pieces ? `${pieces} added · ${peso(spent)}` : `${items.length} items`;
    return `<div class="shead"><b>${shelf.icon} ${shelf.name}</b><span>${summary}</span></div>`;
  }

  function stepperHtml(item, qty) {
    return `<div class="step" role="group" aria-label="Quantity of ${item.name}"><button data-q="${item.key}" data-d="-1" aria-label="Remove one ${item.name}">−</button><span>${qty}</span><button data-q="${item.key}" data-d="1" aria-label="Add one ${item.name}">+</button></div>`;
  }

  function addButtonHtml(item) {
    return `<button class="add" data-q="${item.key}" data-d="1" aria-label="Add ${item.name}">＋ Add</button>`;
  }

  function swapChipHtml(swap) {
    return `<button class="swapchip" data-swap="${swap.from.key}|${swap.to.key}">🔄 Swap to ${swap.to.name} · save ${peso(swap.save)}</button>`;
  }

  function itemRowHtml(item, swap) {
    const qty = state.quantities[item.key] || 0;
    return `
    <div class="item ${qty ? "on" : ""}"><div><b>${item.name}</b><small>${item.sizeLabel}</small><span class="price">${peso(Basket.priceOf(item, state.storeIndex))}</span></div>
    ${qty ? stepperHtml(item, qty) : addButtonHtml(item)}
    ${swap ? swapChipHtml(swap) : ""}</div>`;
  }

  function renderItemList() {
    const query = state.query.trim().toLowerCase();
    const swapByKey = new Map(Basket.findSwaps(state).map((swap) => [swap.from.key, swap]));

    const visible = query
      ? ITEMS.filter((item) => (item.name + " " + item.type).toLowerCase().includes(query))
      : ITEMS.filter((item) => item.shelf === state.shelfIndex);

    let html = "";
    if (!Basket.countPieces(state) && !query) html += bundlePickerHtml();
    if (!query) html += shelfHeaderHtml();

    html += visible.length
      ? `<div class="list">${visible.map((item) => itemRowHtml(item, swapByKey.get(item.key))).join("")}</div>`
      : `<p class="hint">Nothing found. Try another word.</p>`;

    byId("items").innerHTML = html;
  }

  /* ---- Dock (bottom bar) ---------------------------------------------------- */

  function renderDock() {
    const total = Basket.currentTotal(state);
    const ratio = Basket.budgetRatio(state);
    const left = state.budget - total;
    const pieces = Basket.countPieces(state);
    const style = STATUS_STYLE[budgetStatus(ratio)];

    byId("dockCount").textContent = plural(pieces, "item");
    byId("dockTotal").textContent = peso(total);
    byId("dockFill").style.width = Math.min(100, ratio * 100) + "%";
    byId("dockFill").style.setProperty("--c", style.color);
    byId("dockMsg").style.setProperty("--c", style.color);

    byId("dockMsg").textContent = !pieces
      ? `Budget ${peso(state.budget)}. Add items to begin.`
      : left < 0
        ? `Over budget by ${peso(-left)}`
        : `${peso(left)} left of ${peso(state.budget)}`;

    byId("budVal").textContent = peso(state.budget);
    byId("mood").textContent = style.mood;
  }

  /* ---- "Your list" sheet ------------------------------------------------------- */

  function budgetMessageHtml(ratio, left) {
    const status = budgetStatus(ratio);
    const text = {
      over: `Over budget by ${peso(-left)}. Try the swaps below.`,
      near: `Almost at your budget. ${peso(left)} left.`,
      fits: `It fits! ${peso(left)} left.`,
    }[status];
    return `<div class="card"><div class="msg ${STATUS_STYLE[status].messageClass}">${text}</div></div>`;
  }

  function storeComparisonHtml(totals) {
    const cheapest = Math.min(...totals);
    const rows = STORES.map((store, i) => {
      const isCheapest = totals[i] === cheapest;
      const extra = totals[i] > cheapest ? ` <small>(+${peso(totals[i] - cheapest)})</small>` : "";
      return `<div class="store ${isCheapest ? "best" : ""} ${i === state.storeIndex ? "cur" : ""}"><span>${store.name}${isCheapest ? " · cheapest" : ""}</span><b>${peso(totals[i])}${extra}</b></div>`;
    }).join("");

    return `<div class="card"><h3>Where is it cheaper?</h3><p class="hint">Same basket in three kinds of stores.</p>${rows}</div>`;
  }

  function swapSuggestionsHtml(swaps, ratio) {
    let body;
    if (swaps.length) {
      const rows = swaps.map((s) =>
        `<div class="swap"><b>${s.from.name} → ${s.to.name}</b><div class="hint">${s.n}× · ${peso(Basket.priceOf(s.from, state.storeIndex))} → ${peso(Basket.priceOf(s.to, state.storeIndex))} · <span class="save">save ${peso(s.save)}</span> · ${Math.round(s.cos * 100)}% similar</div><button class="btn btn--alt" data-swap="${s.from.key}|${s.to.key}">Swap</button></div>`
      ).join("");
      const swapAll = `<button class="btn btn--block swap-all" data-act="auto" ${ratio >= 1 ? "" : "disabled"}>✨ Swap until it fits</button>`;
      body = rows + swapAll;
    } else {
      body = `<p class="hint hint--flush">No cheaper look-alike found. Nice picks!</p>`;
    }
    return `<div class="card"><h3>Cheaper swaps</h3><p class="hint">Same kind of product, similar size.</p>${body}</div>`;
  }

  function shoppingListHtml(basketItems) {
    const rows = basketItems.map((item) => {
      const qty = state.quantities[item.key];
      const done = state.checked[item.key];
      return `<label class="chk ${done ? "done" : ""}"><input type="checkbox" data-tick="${item.key}" ${done ? "checked" : ""}><b>${qty}× ${item.name}</b><span class="price">${peso(Basket.priceOf(item, state.storeIndex) * qty)}</span></label>`;
    }).join("");

    return `<div class="card"><h3>Shopping list</h3><p class="hint">Tick items as you put them in your basket.</p>${rows}
    <div class="acts"><button class="btn btn--alt" data-act="clear">🗑️ Clear all</button></div></div>`;
  }

  /** The "How was this computed?" panel: shows p · q, the matrix Pᵀq, and cosine similarity. */
  function mathExplanationHtml(basketItems, totals) {
    if (!basketItems.length) return `<p class="hint">Add a product to see the math.</p>`;

    const storeIndex = state.storeIndex;
    const dotTerms = basketItems
      .map((item) => `${peso(Basket.priceOf(item, storeIndex))} × ${state.quantities[item.key]}`)
      .join(" + ");

    const matrixLines = basketItems.map((item) => {
      const prices = STORES.map((_, s) => String(Basket.priceOf(item, s)).padStart(5)).join(" ");
      return `[${prices} ]  q=${state.quantities[item.key]}  ${item.name}`;
    }).join("\n");

    const topSwap = Basket.findSwaps(state)[0];
    const cosineNote = topSwap
      ? `<p class="hint">"Similar" is <b>cosine similarity</b>: cos θ = x·y / (‖x‖‖y‖), where each product is a vector [size, kcal, type]. ${topSwap.from.name} vs ${topSwap.to.name}: cos θ = ${topSwap.cos.toFixed(3)} (θ ≈ ${(Math.acos(Math.min(1, topSwap.cos)) * 180 / Math.PI).toFixed(1)}°).</p>`
      : "";

    return `<p class="hint">The total is the <b>dot product</b> of the price vector p and quantity vector q: p · q = p₁q₁ + p₂q₂ + …</p><pre>${STORES[storeIndex].name}\np · q = ${dotTerms}\n      = ${peso(totals[storeIndex])}</pre>
  <p class="hint">Store totals use a price matrix P (products × stores): Pᵀq, a matrix-vector product.</p><pre>P (grocery, mini, sari)    q\n${matrixLines}\n\nPᵀq = [${totals.map((x) => x.toFixed(2)).join(", ")}]</pre>
  ${cosineNote}<p class="hint">Prices are sample estimates, not live prices.</p>`;
  }

  function renderSheet() {
    const body = byId("sheetBody");

    if (!Basket.countPieces(state)) {
      body.innerHTML = `<div class="card"><p class="hint hint--flush">Your basket is empty. Close this and tap Add on any item.</p></div>`;
      return;
    }

    const totals = Basket.storeTotals(state).values;
    const ratio = Basket.budgetRatio(state);
    const left = state.budget - Basket.currentTotal(state);
    const basketItems = ITEMS.filter((item) => state.quantities[item.key]);

    body.innerHTML =
      budgetMessageHtml(ratio, left) +
      storeComparisonHtml(totals) +
      swapSuggestionsHtml(Basket.findSwaps(state), ratio) +
      shoppingListHtml(basketItems) +
      `<details class="card"><summary>How was this computed? (Linear Algebra)</summary>${mathExplanationHtml(basketItems, totals)}</details>`;
  }

  Pabili.Views = {
    renderFront,
    renderStoreTabs,
    renderShelfChips,
    renderItemList,
    renderDock,
    renderSheet,
  };
})((window.Pabili = window.Pabili || {}));
