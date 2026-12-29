import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, example } from "../site/engine.js";
const [options, rows] = example;
test("worked example", () => {
  const result = calculate(options, rows);
  assert.equal(result[0], "6.00");
  assert.equal(result[2].length, rows.length);
});
test("row boundaries", () => {
  assert.throws(() => calculate(options, []));
  assert.throws(() => calculate(options, Array(51).fill(rows[0])));
  assert.equal(calculate(options, Array(50).fill(rows[0]))[2].length, 50);
});
test("reject missing or malformed values", () => {
  for (const v of [
    "",
    null,
    NaN,
    "-1",
    "1e4",
    "0.0000001",
    "1,000",
    "9".repeat(40),
  ]) {
    assert.throws(() => calculate([v], rows));
    assert.throws(() => calculate(options, [[v]]));
  }
});
test("domain boundaries", () => {
  assert.equal(
    calculate(
      [100],
      [
        [100, 1],
        [50, 0.5],
      ],
    )[2][1][0],
    "Lowest total",
  );
  assert.equal(calculate([101], [[100, 3]])[0], "6.00");
  assert.throws(() => calculate([100], [[0, 10]]));
});

test("reject malformed shapes and preserve the original inputs", () => {
  const copy = structuredClone(example);
  assert.throws(() => calculate([], rows));
  assert.throws(() => calculate(options, new Array(1)));
  assert.throws(() => calculate(options, [[...rows[0], 1]]));
  const invalid = structuredClone(rows);
  invalid[0][0] = [invalid[0][0]];
  assert.throws(() => calculate(options, invalid));
  calculate(options, rows);
  assert.deepEqual(example, copy);
});

test("Whole-pack rounding", () => {
  const packs = [[400, 3], [500, 4]];
  assert.equal(calculate([400], packs)[0], "3.00");
  assert.equal(calculate([401], packs)[0], "4.00");
});

test("mixing sizes lowers checkout cost with an itemised exact plan", () => {
  const result = calculate([1000], [[600, 3], [400, 2.5]]);
  assert.equal(result[0], "6.00");
  assert.deepEqual(result[4], {
    counts: [1, 1], cost: "5.50", extra: 0, savings: "0.50", costCents: 550,
  });
});

test("mixed plans minimise excess then number of packs on equal cost", () => {
  assert.deepEqual(calculate([100], [[150, 1], [100, 1], [50, .5]])[4].counts, [0, 1, 0]);
  assert.equal(calculate([101], [[100, 0], [60, 0]])[4].extra, 19);
  assert.equal(calculate([101], [[100, 0], [60, 0]])[4].cost, "0.00");
});

test("mixed cost matches exhaustive search for all bounded example targets", () => {
  const rows = [[3, 0.04], [5, 0.06], [7, 0.07]];
  for (let target = 1; target <= 20; target++) {
    let optimum = null;
    for (let a = 0; a <= 7; a++) for (let b = 0; b <= 4; b++) for (let c = 0; c <= 3; c++) {
      const weight = a*3 + b*5 + c*7, cost = a*4 + b*6 + c*7, count = a+b+c;
      if (weight < target) continue;
      if (!optimum || cost < optimum.cost || (cost === optimum.cost &&
        (weight < optimum.weight || (weight === optimum.weight && count < optimum.count))))
        optimum = { cost, weight, count };
    }
    const mixed = calculate([target], rows)[4];
    assert.equal(mixed.costCents, optimum.cost);
    assert.equal(mixed.extra, optimum.weight - target);
    assert.equal(mixed.counts.reduce((a,b)=>a+b,0), optimum.count);
  }
});

test("gcd scaling covers nonmultiple targets and max-domain integer totals", () => {
  assert.equal(calculate([401], [[400, 3], [500, 4]])[4].extra, 99);
  assert.equal(calculate([1000000], [[1, 1000000]])[4].costCents, 100000000000000);
});
