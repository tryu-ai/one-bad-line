"use strict";
const assert = require("node:assert/strict"),
  E = require("../src/engine.js");
const expected = require("../study/shapes.json");
let tests = 0;
for (const data of expected) {
  const d = data.divisor;
  let total = 0,
    trigger = 0,
    affected = 0,
    without_length = 0;
  let top = 0,
    shortest = 0;
  const delta_counts = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, 0]));
  const trigger_mix = {};
  for (let a = 1; a <= 96; a++)
    for (let b = 1; b <= a; b++)
      for (let c = 1; c <= b; c++) {
        const girth = a + 2 * b + 2 * c,
          units = a * b * c;
        if (girth > 130 || units > 17280) {
          assert.equal(E.scenario(a, b, c, 1, d).status, "outside");
          continue;
        }
        total++;
        const dimensions = a >= 49 || b >= 31 || girth >= 106 || units >= 10369;
        const first = E.scenario(a, b, c, 1, d);
        if (dimensions) {
          trigger++;
          delta_counts[first.delta]++;
          if (first.delta > 0) {
            affected++;
            top = Math.max(top, c);
            if (a <= 48) {
              without_length++;
              shortest = Math.max(shortest, c);
            }
            const key = first.tags;
            trigger_mix[key] = (trigger_mix[key] || 0) + 1;
            assert.ok(!key.includes("C"));
            const options = E.fit(first);
            for (const { i, cap } of options) {
              const test = [a, b, c];
              test[i] = cap;
              assert.equal(E.evaluate(test, 1, false, d).status, "ordinary");
              test[i]++;
              assert.notEqual(E.evaluate(test, 1, false, d).status, "ordinary");
            }
          }
        }
        for (const weight of [
          1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
          26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47,
          48, 49, 50, 51, 60, 110, 111,
        ]) {
          const r = E.scenario(a, b, c, weight, d);
          const can = dimensions && weight < 50 && units <= 49 * d;
          assert.equal(r.status === "change", can);
          const prior = Math.max(weight, Math.floor((units + d - 1) / d), 40);
          assert.equal(r.delta, can ? 50 - prior : 0);
          if (weight === 111) assert.equal(r.status, "outside");
          if (weight > 50 && weight <= 110) assert.equal(r.status, "weight");
          if (can && d === 139) {
            assert(c <= 11);
            if (a <= 48) assert(c <= 7);
          }
          tests++;
        }
      }
  for (const [key, value] of Object.entries({
    total,
    trigger,
    affected,
    without_length,
    delta_counts,
    trigger_mix,
  }))
    assert.deepEqual(value, data[key]);
  assert.equal(top, data.maxima.all.min_side);
  assert.equal(shortest, data.maxima.shorter.min_side);
  for (const [key, item] of Object.entries(data.maxima)) {
    const x = E.evaluate(item.example, 1, false, d);
    assert.equal(x.delta, item.delta);
    assert.equal(x.base, item.weight);
    assert.equal(x.h, item.min_side);
    if (key === "shorter") assert(x.l <= 48);
    else if (key !== "all") assert.equal(x.tags, key[0].toUpperCase());
  }
  console.log(
    d,
    "max shortest side",
    top,
    "or",
    shortest,
    "excluding long cartons",
    affected,
    "changed shapes out of",
    total,
  );
}
console.log(tests, "weight × shape × divisor comparisons");
const sample = (a, b, c, w = 1, d = 139, metric = false) => E.evaluate([a, b, c], w, metric, d);
assert.equal(sample(48, 10, 10).status, "ordinary");
assert.equal(sample(48.00000001, 10, 10).delta, 10);
assert.equal(sample(48.01, 12, 12).delta, 0);
assert.equal(sample(48.01, 12, 12, 1, 166).delta, 7);
assert.equal(sample(48.01, 12, 12, 1, 200).delta, 10);
assert.equal(sample(31, 30, 7).status, "ordinary");
assert.equal(sample(32, 30, 7).delta, 1);
assert.equal(sample(22, 21, 21, 1, 200).delta, 1);
assert.equal(sample(31, 31, 6, 49).delta, 1);
assert.equal(sample(31, 31, 6, 49.00000001).delta, 0);
assert.equal(sample(31, 31, 6, 50).status, "covered");
assert.equal(sample(31, 31, 6, 50.000001).status, "weight");
assert.equal(sample(96, 10, 7, 50).status, "covered");
assert.equal(sample(96, 10, 7.01).status, "outside");
assert.equal(sample(97, 1, 1).status, "outside");
assert.equal(sample(40, 24, 18).status, "covered");
assert.equal(sample(40, 24, 18.1).status, "outside");
assert.equal(sample(49, 10, 10, 150).status, "outside");
assert.equal(sample(121.92, 25.4, 25.4, 0.45359237, 139, true).status, "ordinary");
assert.deepEqual(sample(121.92000001, 25.4, 25.4, 0.45359238, 139, true), sample(10, 49, 10, 2));
assert.deepEqual(sample(11, 49, 11), sample(49, 11, 11));
assert.equal(E.fit(sample(49, 11, 11))[0].cap, 48);
assert.equal(E.fit(sample(60, 20, 1))[0].cap, 48);
assert.deepEqual(E.fit(sample(36, 32, 1))[0], { i: 1, initial: 32, cap: 30, reduction: 2 });
assert.deepEqual(E.fit(sample(36, 30, 1)), []);
let rows = E.parse(
  E.headerWithPrices +
    "\r\n49,10,10,10,200,20,30\n30\t32\t7\t3\t2\t15.25\t14.25\n31,31,6,20,50,,\n20,20,14,12,20,1,30\n99,1,1,1,7\n49,11,11,53,6\n49,12,12,12,3",
  false,
  139,
);
assert.deepEqual(E.total(rows), {
  count: 288,
  change: 252,
  ordinary: 20,
  covered: 3,
  outside: 7,
  weight: 6,
  priced: 202,
  difference: 199800n,
  summedPounds: 2402,
});
assert.equal(E.dollars(-1n), "-0.01");
assert.equal(E.output(rows, 139).trim().split("\r\n").length, 8);
for (const row of [
  "",
  "1,2,3,4",
  "1,,2,3,4",
  "1,2,3,4,=6",
  "1,2,3,4,1,\n",
  "1,2,3,4,1.5",
  "1,2,-3,4,3",
  "0,3,2,1,1",
  "1,2,3,1e4,100",
  "1,2,3,4,5,6,7,8,9",
  "1,2,3,4,5,,,8",
  "1,2,3,4,5,1,2,3.001",
  "1,2,3,4,5,6,7,=8",
  "2,3,4,5,6,7,",
  "2,3,4,5,6,1.002,1",
  "a,b,c,d,e",
  "1,2,3,4,1\n".repeat(10001),
])
  assert.throws(() => E.parse(row, false, 139));
assert.throws(() => sample(1, 1, 1, 1, 0));
console.log("Boundary, conversion and aggregate checks OK");

const list = E.parse(
  require("node:fs").readFileSync(require("node:path").join(__dirname, "../example.csv"), "utf8"),
  false,
  139,
);
assert.deepEqual(E.separate(list), {
  known: 60,
  need: 16,
  negative: 0,
  floor: 26500n,
  other: 48000n,
  net: 74500n,
});
assert.deepEqual(
  E.ranked(list, "money").map((q) => q.row),
  [3, 2, 7],
);
assert.deepEqual(
  E.ranked(list, "missing").map((q) => q.row),
  [5],
);
assert.deepEqual(
  E.ranked(list, "weight")
    .slice(0, 2)
    .map((q) => q.row),
  [2, 3],
);
let tries = 0;
for (const p of ["0", "0.01", "19.97", "25.00", "2222.22", "1000000"]) {
  for (const q of ["0", "0.03", "20.00", "43.55", "1000000"]) {
    for (const z of ["0", "0.02", "24.00", "64.50", "1000000"]) {
      for (const n of [1, 2, 49, 1000000]) {
        const x = E.parse(["49", "11", "11", "12", n, p, q, z].join(","), false, 139);
        const item = E.separate(x);
        const cents = (s) => BigInt(Math.round(Number(s) * 100));
        assert.equal(item.floor, (cents(q) - cents(z)) * BigInt(n));
        assert.equal(item.other, (cents(z) - cents(p)) * BigInt(n));
        assert.equal(item.floor + item.other, E.total(x).difference);
        assert.equal(item.known, n);
        assert.equal(item.negative, Number(q) < Number(z) ? n : 0);
        const out = E.output(x, 139).trim().split("\r\n")[1].split(",");
        assert.deepEqual(out.slice(-3), [
          E.dollars(cents(z)),
          E.dollars(item.floor),
          E.dollars(item.other),
        ]);
        tries++;
      }
    }
  }
}
const ceiling = E.parse("49,10,8,12,1000000,0,1000000,0\n".repeat(10000), false, 139);
assert.equal(E.dollars(E.separate(ceiling).floor), "10000000000000000.00");
console.log(tries, "three-price decompositions, signed ranking and extreme totals OK");
