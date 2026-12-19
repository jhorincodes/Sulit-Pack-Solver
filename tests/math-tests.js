/**
 * Unit tests for the Linear Algebra and basket logic.
 * Run with:  node tests/math-tests.js      (needs Node.js 16 or newer)
 *
 * The pure modules are loaded exactly as the browser loads them,
 * using a fake `window` object.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

global.window = global;
for (const file of ["linear-algebra", "catalog", "basket"]) {
  const source = fs.readFileSync(path.join(__dirname, "..", "js", file + ".js"), "utf8");
  vm.runInThisContext(source, { filename: file + ".js" });
}

const { Vector, Matrix } = Pabili.LinearAlgebra;
const { ITEMS, STORES, itemByKey } = Pabili.Catalog;
const Basket = Pabili.Basket;

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("  ok  " + name);
  } catch (error) {
    console.error("FAIL  " + name + "\n      " + error.message);
    process.exitCode = 1;
  }
}
const near = (actual, expected, eps = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < eps, `expected ${expected}, got ${actual}`);

const newState = (quantities, storeIndex = 0, budget = 350) => ({ budget, storeIndex, quantities, checked: {} });

console.log("Vector");
test("dot product: [1,2,3]·[4,5,6] = 32", () => {
  assert.strictEqual(new Vector([1, 2, 3]).dot(new Vector([4, 5, 6])), 32);
});
test("dot product rejects different sizes", () => {
  assert.throws(() => new Vector([1, 2]).dot(new Vector([1, 2, 3])));
});
test("norm: ‖[3,4]‖ = 5", () => near(new Vector([3, 4]).norm(), 5));
test("cosine of parallel vectors is 1", () => near(new Vector([1, 2]).cosine(new Vector([2, 4])), 1));
test("cosine of perpendicular vectors is 0", () => near(new Vector([1, 0]).cosine(new Vector([0, 5])), 0));
test("cosine with a zero vector is 0 (no division by zero)", () => {
  assert.strictEqual(new Vector([0, 0]).cosine(new Vector([1, 1])), 0);
});

console.log("Matrix");
test("transpose of a 2×3 matrix", () => {
  assert.deepStrictEqual(new Matrix([[1, 2, 3], [4, 5, 6]]).transpose().rows, [[1, 4], [2, 5], [3, 6]]);
});
test("A·x for A = [[1,2],[3,4]], x = [5,6]  →  [17, 39]", () => {
  assert.deepStrictEqual(new Matrix([[1, 2], [3, 4]]).multiplyVector(new Vector([5, 6])).values, [17, 39]);
});

console.log("Catalog and pricing");
test("catalog has 39 products with unique keys", () => {
  assert.strictEqual(ITEMS.length, 39);
  assert.strictEqual(new Set(ITEMS.map((i) => i.key)).size, 39);
});
test("store prices round to the nearest ₱0.50", () => {
  const pancit = itemByKey.cn1; // base ₱15
  assert.deepStrictEqual(STORES.map((_, s) => Basket.priceOf(pancit, s)), [15, 16, 17.5]);
});
test("every feature vector has 2 + (number of types) entries", () => {
  const sizes = new Set(ITEMS.map((i) => i.features.size));
  assert.strictEqual(sizes.size, 1);
});

console.log("Basket totals");
test("Pᵀq equals the hand-computed total in every store", () => {
  const quantities = { cn1: 2, cb: 1, k2: 3 };
  const totals = Basket.storeTotals(newState(quantities)).values;
  STORES.forEach((_, s) => {
    const byHand = Object.entries(quantities).reduce((sum, [key, n]) => sum + Basket.priceOf(itemByKey[key], s) * n, 0);
    near(totals[s], byHand);
  });
});
test("empty basket costs nothing", () => {
  assert.deepStrictEqual(Basket.storeTotals(newState({})).values, [0, 0, 0]);
});
test("budget ratio with a ₱0 budget: over if anything is bought, 0 otherwise", () => {
  assert.strictEqual(Basket.budgetRatio(newState({ cn1: 1 }, 0, 0)), 2);
  assert.strictEqual(Basket.budgetRatio(newState({}, 0, 0)), 0);
});
test("quantities are clamped to 0..99", () => {
  const s = newState({});
  Basket.setQuantity(s, "cn1", 500);
  assert.strictEqual(s.quantities.cn1, 99);
  Basket.setQuantity(s, "cn1", -3);
  assert.strictEqual(s.quantities.cn1, undefined);
});

console.log("Swaps");
test("every suggested swap is cheaper, on the same shelf, and similar", () => {
  const s = newState({ cb: 2, cn3: 1, k2: 1, ol: 1, sk: 2, dp: 1 }, 2);
  const swaps = Basket.findSwaps(s);
  assert.ok(swaps.length > 0);
  for (const sw of swaps) {
    assert.strictEqual(sw.from.shelf, sw.to.shelf);
    assert.ok(sw.each > 0);
    assert.ok(sw.cos >= 0.6);
    near(sw.save, sw.each * sw.n);
  }
  for (let i = 1; i < swaps.length; i++) assert.ok(swaps[i - 1].save >= swaps[i].save);
});
test("swapItem moves the whole quantity and merges with an existing one", () => {
  const s = newState({ cb: 2, bl: 1 });
  Basket.swapItem(s, "cb", "bl");
  assert.deepStrictEqual(s.quantities, { bl: 3 });
});
test("'swap until it fits' never increases the total", () => {
  const s = newState({ cb: 3, cn3: 4, k2: 2, ol: 2 }, 2, 100);
  const before = Basket.currentTotal(s);
  Basket.swapUntilWithinBudget(s);
  assert.ok(Basket.currentTotal(s) <= before);
});

console.log(`\n${passed} tests passed`);
