/**
 * basket.js
 * All pricing and basket maths. This is where the Linear Algebra is applied:
 *
 *   total      = p · q           (dot product)
 *   totals     = Pᵀ q            (matrix-vector product, one total per store)
 *   similarity = cos θ between product feature vectors
 *
 * Functions take the app `state` as an argument, so they can be tested
 * without a browser.
 */
(function (Pabili) {
  "use strict";

  const { Vector, Matrix } = Pabili.LinearAlgebra;
  const { STORES, ITEMS } = Pabili.Catalog;

  const MAX_QUANTITY = 99;
  const MAX_AUTO_SWAPS = 30;

  /* A swap candidate must be a similar kind of product of similar size. */
  const MIN_SIMILARITY = 0.6;   // cos θ
  const MIN_SIZE_RATIO = 0.6;   // grams(new) / grams(old)
  const MAX_SIZE_RATIO = 1.67;

  /* ---- Pricing ----------------------------------------------------------- */

  /** Store price = base price × store multiplier, rounded to the nearest ₱0.50. */
  const priceOf = (item, storeIndex) =>
    Math.round(item.basePrice * STORES[storeIndex].priceMultiplier * 2) / 2;

  /** P: one row per product, one column per store. Prices never change, so build it once. */
  const PRICE_MATRIX = new Matrix(
    ITEMS.map((item) => STORES.map((_, storeIndex) => priceOf(item, storeIndex)))
  );
  const PRICE_MATRIX_T = PRICE_MATRIX.transpose();

  /* ---- Basket totals ------------------------------------------------------ */

  const countPieces = (state) =>
    Object.values(state.quantities).reduce((sum, n) => sum + n, 0);

  /** q: quantity of every product, in catalog order. */
  const quantityVector = (state) =>
    new Vector(ITEMS.map((item) => state.quantities[item.key] || 0));

  /** Pᵀq: the basket total in each store (a Vector, one entry per store). */
  const storeTotals = (state) => PRICE_MATRIX_T.multiplyVector(quantityVector(state));

  const currentTotal = (state) => storeTotals(state).values[state.storeIndex];

  /** Fraction of the budget used. With a ₱0 budget, any spending counts as "over". */
  function budgetRatio(state) {
    const total = currentTotal(state);
    if (state.budget > 0) return total / state.budget;
    return total > 0 ? 2 : 0;
  }

  /* ---- Cheaper swaps -------------------------------------------------------- */

  /**
   * For each product in the basket, find the cheapest look-alike on the same shelf.
   * Returns swaps sorted by total savings, biggest first.
   */
  function findSwaps(state) {
    const { storeIndex, quantities } = state;
    const swaps = [];

    for (const from of ITEMS) {
      const count = quantities[from.key] || 0;
      if (!count) continue;

      let best = null;
      for (const to of ITEMS) {
        if (to.key === from.key || to.shelf !== from.shelf) continue;

        const cos = from.features.cosine(to.features);
        const sizeRatio = to.grams / from.grams;
        const similar = cos >= MIN_SIMILARITY;
        const sameSize = sizeRatio >= MIN_SIZE_RATIO && sizeRatio <= MAX_SIZE_RATIO;
        if (!similar || !sameSize) continue;

        const savingEach = priceOf(from, storeIndex) - priceOf(to, storeIndex);
        if (savingEach <= 0) continue;

        const isBetter =
          !best ||
          savingEach > best.each ||
          (savingEach === best.each && cos > best.cos);
        if (isBetter) {
          best = { from, to, n: count, each: savingEach, cos, save: savingEach * count };
        }
      }
      if (best) swaps.push(best);
    }
    return swaps.sort((a, b) => b.save - a.save);
  }

  /* ---- Basket edits (these change the state) ---------------------------------- */

  function setQuantity(state, key, quantity) {
    const clamped = Math.max(0, Math.min(MAX_QUANTITY, quantity));
    if (clamped) state.quantities[key] = clamped;
    else delete state.quantities[key];
  }

  /** Move the whole quantity of one product onto another. */
  function swapItem(state, fromKey, toKey) {
    const moved = state.quantities[fromKey] || 0;
    delete state.quantities[fromKey];
    setQuantity(state, toKey, (state.quantities[toKey] || 0) + moved);
  }

  /** Apply the best swap again and again until the basket fits the budget. */
  function swapUntilWithinBudget(state) {
    for (let i = 0; i < MAX_AUTO_SWAPS; i++) {
      if (currentTotal(state) <= state.budget) break;
      const [best] = findSwaps(state);
      if (!best) break;
      swapItem(state, best.from.key, best.to.key);
    }
  }

  Pabili.Basket = {
    priceOf,
    countPieces,
    quantityVector,
    storeTotals,
    currentTotal,
    budgetRatio,
    findSwaps,
    setQuantity,
    swapItem,
    swapUntilWithinBudget,
  };
})((window.Pabili = window.Pabili || {}));
