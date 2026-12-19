/**
 * catalog.js
 * Static data: stores, shelves/products, and quick-start bundles.
 * Prices are estimated SRP values for planning, not live prices.
 *
 * Every product also gets a feature vector used for "similar product" swaps:
 *   [ size, kcal, one-hot product type × TYPE_WEIGHT ]
 */
(function (Pabili) {
  "use strict";

  const { Vector } = Pabili.LinearAlgebra;

  /** How strongly "same product type" counts in the feature vector. */
  const TYPE_WEIGHT = 1.5;

  const STORES = [
    { name: "Grocery",   markupLabel: "SRP",  priceMultiplier: 1.0 },
    { name: "Mini-mart", markupLabel: "+6%",  priceMultiplier: 1.06 },
    { name: "Sari-sari", markupLabel: "+18%", priceMultiplier: 1.18 },
  ];

  /*
   * Product row format:
   *   [key, type, name, sizeLabel, basePrice (₱), grams, kcal]
   */
  const SHELVES = [
    { name: "Noodles", icon: "🍜", rows: [
      ["cn1", "pancit", "Pancit Canton Original",  "60g",  15, 60, 290],
      ["cn2", "pancit", "Pancit Canton Kalamansi", "60g",  15, 60, 285],
      ["cn3", "pancit", "Pancit Canton Chilimansi","60g",  16, 60, 295],
      ["mm1", "mami",   "Instant Mami Chicken",    "55g",  11, 55, 240],
      ["mm2", "mami",   "Instant Mami Beef",       "55g",  11, 55, 245],
      ["cup", "mami",   "Cup Noodles Bulalo",      "40g",  23, 40, 185],
    ] },
    { name: "Canned", icon: "🥫", rows: [
      ["sd1", "sardines", "Sardines in Tomato", "155g", 24, 155, 190],
      ["sd2", "sardines", "Spicy Sardines",     "155g", 25, 155, 195],
      ["tun", "tuna",     "Tuna Flakes",        "155g", 38, 155, 210],
      ["cb",  "meat",     "Corned Beef",        "150g", 46, 150, 245],
      ["bl",  "meat",     "Beef Loaf",          "150g", 28, 150, 260],
      ["ml",  "meat",     "Meat Loaf",          "150g", 27, 150, 255],
    ] },
    { name: "Drinks & Dairy", icon: "🥛", rows: [
      ["k2", "coffee", "3-in-1 Coffee Twin",   "56g",  15, 56,  240],
      ["k1", "coffee", "3-in-1 Coffee Single", "28g",   8, 28,  120],
      ["cm", "choco",  "Choco Malt Drink",     "24g",  10, 24,  100],
      ["pm", "milk",   "Powdered Milk",        "33g",  14, 33,  155],
      ["em", "milk",   "Evaporated Milk",      "140ml",26, 140, 175],
      ["wt", "water",  "Purified Water",       "500ml",15, 500,   0],
    ] },
    { name: "Rice & Bread", icon: "🍚", rows: [
      ["r1", "rice",  "Rice (Sinandomeng)", "1kg",  56, 1000, 3600],
      ["r5", "rice",  "Rice, small pack",   "500g", 29,  500, 1800],
      ["pd", "bread", "Pandesal (6 pcs)",   "210g", 24,  210,  600],
      ["tl", "bread", "Tasty Bread (half)", "300g", 44,  300,  780],
      ["eg", "egg",   "Egg",                "1 pc",  9,   55,   72],
    ] },
    { name: "Cooking", icon: "🧂", rows: [
      ["sy", "sauce", "Soy Sauce",           "200ml", 16, 200,  110],
      ["vg", "sauce", "Vinegar",             "200ml", 14, 200,   30],
      ["ts", "sauce", "Tomato Sauce",        "115g",  21, 115,   65],
      ["ol", "oil",   "Cooking Oil, small",  "100ml", 15,  92,  810],
      ["op", "oil",   "Cooking Oil, pouch",  "250ml", 32, 230, 2030],
    ] },
    { name: "Snacks", icon: "🍪", rows: [
      ["sk", "biscuit", "SkyFlakes",         "25g", 8,  25, 115],
      ["ft", "biscuit", "Fita",              "30g", 9,  30, 140],
      ["cs", "biscuit", "Chocolate Biscuit", "33g", 9,  33, 160],
      ["pn", "nuts",    "Peanuts",           "40g", 12, 40, 220],
      ["ch", "chips",   "Corn Chips",        "35g", 10, 35, 175],
    ] },
    { name: "Household", icon: "🧼", rows: [
      ["dt", "laundry", "Laundry Powder",       "65g",  10,  65, 0],
      ["fc", "laundry", "Fabric Conditioner",   "40ml",  9,  40, 0],
      ["dp", "dish",    "Dishwashing, pouch",   "250ml",36, 250, 0],
      ["ds", "dish",    "Dishwashing, sachet",  "40ml",  8,  40, 0],
      ["bs", "soap",    "Bath Soap",            "60g",  24,  60, 0],
      ["tp", "teeth",   "Toothpaste Sachet",    "22g",  10,  22, 0],
    ] },
  ];

  /** Quick-start baskets: product key → quantity. */
  const BUNDLES = [
    { name: "Breakfast",    icon: "🍳", items: { pd: 1, eg: 3, k2: 1, pm: 2, cb: 1 } },
    { name: "Snack",        icon: "🍪", items: { cn2: 2, sk: 2, cs: 1, cm: 1, k1: 2 } },
    { name: "Home cooking", icon: "🍚", items: { r1: 1, sd1: 2, tun: 1, sy: 1, vg: 1, ol: 1, ds: 1 } },
  ];

  /* ---- Build the flat product list with feature vectors ------------------ */

  const allTypes = [...new Set(SHELVES.flatMap((shelf) => shelf.rows.map((row) => row[1])))];

  function buildShelfItems(shelf, shelfIndex) {
    // Scale size and kcal by the largest value on the same shelf (so both fall in 0..1).
    const maxGrams = Math.max(1, ...shelf.rows.map((row) => row[5]));
    const maxKcal = Math.max(1, ...shelf.rows.map((row) => row[6]));

    return shelf.rows.map(([key, type, name, sizeLabel, basePrice, grams, kcal]) => ({
      key,
      shelf: shelfIndex,
      type,
      name,
      sizeLabel,
      basePrice,
      grams,
      features: new Vector([
        grams / maxGrams,
        kcal / maxKcal,
        ...allTypes.map((t) => (t === type ? TYPE_WEIGHT : 0)),
      ]),
    }));
  }

  const ITEMS = SHELVES.flatMap(buildShelfItems);
  const itemByKey = Object.fromEntries(ITEMS.map((item) => [item.key, item]));

  Pabili.Catalog = { STORES, SHELVES, BUNDLES, ITEMS, itemByKey };
})((window.Pabili = window.Pabili || {}));
