# Pabili: plan your basket before you spend

A small web app that helps you plan a grocery basket against a budget.
It is built for **MATH 018 Long Exam 2 (Linear Algebra Programming Project).
The totals, store comparison and "cheaper swap" suggestions are all computed with
Linear Algebra (dot products, a matrix-vector product, and cosine similarity),
using classes written from scratch, with no math libraries.

---

## 1. How to run the program

Requirements: any modern web browser (Chrome, Edge, Firefox, Safari).
No other installation, no build step, no libraries to download.

1. Download or unzip the project folder `pabili/`.
2. Open `index.html` by double-clicking it (or drag it into a browser window).
3. That's it. The app runs fully offline.
   *(If you are online, it also loads two Google Fonts for nicer text. Offline, it falls back to system fonts.)*
4. Link for online access (ctrl + click): https://sulit-pack-solver.vercel.app/ 


### Run the tests (optional)

Needs [Node.js](https://nodejs.org) 16 or newer:

```bash
cd pabili
node tests/math-tests.js
```

Expected result: `18 tests passed`.

---

## 2. How to use the app

1. On the front screen tap "Continue my basket" button.
2. Choose a store type at the top: "Grocery", "Mini-mart" or "Sari-sari". Prices change per store.
3. Tap the yellow "Budget" button to set your budget.
4. Tap a "Start fast" to get a bundle or you can browse the shelves and tap "＋ Add" to add the product. Use "− or +" to change quantity.
5. The bar at the bottom shows your total and how much budget is left.
6. Tap "🧾 View list" to see:
   - whether the basket fits the budget,
   - the same basket priced in all three store types,
   - "cheaper swaps" (similar product, similar size) and a "Swap until it fits" button,
   - your shopping list to tick off, with "Share" and "Copy",
   - "How was this computed?", which shows the actual Linear Algebra for your basket.

---

## 3. Project structure

```
pabili/
├── index.html            Page markup (front screen, app screen, dialogs)
├── README.md             This guide
├── css/
│   └── styles.css        All styling, organised by section, with colour tokens at the 
├── public/
│   └── basket.svg        The icon basket with a cat in it to be used in the website icon.
├── js/                   Loaded in this order by index.html
│   ├── linear-algebra.js   Vector and Matrix classes (dot, norm, cosine, transpose, A·x)
│   ├── catalog.js          Stores, shelves, products, bundles, and product feature vectors
│   ├── state.js            App state + saving/loading in localStorage
│   ├── basket.js           Pricing, store totals (Pᵀq), swap search, basket edits
│   ├── format.js           Peso formatting and the plain-text shopping list
│   ├── dom.js              DOM helpers: toast, status line, speech bubble, haptics
│   ├── views.js            All HTML rendering (reads state, never changes it)
│   ├── share.js            Share / copy the list (with fallbacks)
│   └── app.js              Event wiring and start-up
└── tests/
    └── math-tests.js       Unit tests for the Linear Algebra and basket logic
```

## 4. Notes and credits

- Prices are hardcoded sample estimates (approximate SRP) for planning only, not live prices.
- Your basket and budget are saved in your own browser (`localStorage`). Nothing is sent anywhere.
- No third-party code libraries are used.
