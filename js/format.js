/**
 * format.js
 * Turns numbers and baskets into text.
 */
(function (Pabili) {
  "use strict";

  const { STORES, ITEMS } = Pabili.Catalog;
  const { priceOf, currentTotal } = Pabili.Basket;

  /** 15 → "₱15", 15.5 → "₱15.50" */
  const peso = (amount) =>
    "₱" + (Math.round(amount * 100) / 100).toFixed(2).replace(/\.00$/, "");

  /** Plain-text shopping list used by the Share and Copy buttons. */
  function shoppingListText(state) {
    const lines = ITEMS
      .filter((item) => state.quantities[item.key])
      .map((item) => {
        const qty = state.quantities[item.key];
        return `${qty}× ${item.name} — ${peso(priceOf(item, state.storeIndex) * qty)}`;
      });

    return [
      "PABILI LIST · " + STORES[state.storeIndex].name,
      ...lines,
      "",
      "Total: " + peso(currentTotal(state)),
      "Budget: " + peso(state.budget),
      "(Estimated prices)",
    ].join("\n");
  }

  Pabili.Format = { peso, shoppingListText };
})((window.Pabili = window.Pabili || {}));
