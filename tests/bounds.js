"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const b = require("../src/bounds.js");
const read = (k) => fs.readFileSync(path.join(__dirname, "../study", k), "utf8");
const baskets = JSON.parse(read("baskets.json")).baskets;
const examples = JSON.parse(read("witness.json"));
const summarise = (rows) => [
  rows.reduce((x, [s, f, w]) => x + w, 0),
  rows.reduce((x, [s, f, w]) => x + f * w, 0),
  rows.reduce((x, [s, f, w]) => x + (f ? w : 0), 0),
];
const cleanRows = (rows) => rows.filter(([s, f]) => f).reverse();
function check(hist, e, n) {
  const rows = b.place(hist, e, n);
  assert.ok(rows.every(([s, f, w]) => s > 0 && f <= s && f >= 0 && w > 0));
  assert.deepEqual(b.normalize(rows.map(([s, f, w]) => [s, w])), b.normalize(hist));
  assert.deepEqual(summarise(rows), [b.normalize(hist).orders, e, n]);
  return rows;
}
let maskCount = 0,
  shapes = 0;
for (let l = 1; l <= 12; l++) {
  // Exhaust every ordering of positive basket sizes summing to l, and every error subset.
  const ones = new Uint8Array(1 << l);
  for (let m = 1; m < ones.length; m++) ones[m] = ones[m >> 1] + (m & 1);
  for (let cuts = 0; cuts < 1 << (l - 1); cuts++) {
    shapes++;
    const hist = [],
      masks = [];
    let last = 0;
    for (let t = 1; t <= l; t++)
      if (cuts & (1 << (t - 1)) || t === l) {
        hist.push([t - last, 1]);
        masks.push((1 << t) - (1 << last));
        last = t;
      }
    const seen = Array.from({ length: l + 1 }, () => new Set());
    for (let m = 0; m < 1 << l; m++) {
      let hit = 0;
      for (let i = 0; i < masks.length; i++) hit += Number((m & masks[i]) !== 0);
      seen[ones[m]].add(hit);
      maskCount++;
    }
    const byShown = new Map();
    for (let e = 0; e <= l; e++) {
      const a = b.evaluate({ hist, value: e });
      const shown = Number((2000n * BigInt(l - e) + BigInt(l)) / BigInt(2 * l));
      assert.equal(a.displayTenths, shown);
      const sets = byShown.get(shown) || new Set();
      for (const n of seen[e]) sets.add(n);
      byShown.set(shown, sets);
      assert.equal(a.min, Math.min(...seen[e]));
      assert.equal(a.max, Math.max(...seen[e]));
      for (let i = a.min; i <= a.max; i++) {
        assert.ok(seen[e].has(i));
        check(hist, e, i);
      }
    }
    for (const [shown, aff] of byShown) {
      const a = b.evaluate({ hist, value: (shown / 10).toFixed(1), mode: "shown" });
      assert.deepEqual([a.min, a.max], [Math.min(...aff), Math.max(...aff)]);
    }
  }
}
console.log(shapes, "compositions,", maskCount, "placements verified");
for (const n of [
  1, 3, 5, 12, 100, 300, 501, 995, 1000, 1001, 1102, 2000, 2001, 3501, 6000, 83091,
]) {
  const per = new Map();
  for (let e = 0; e <= n; e++) {
    const t = Number((2000n * BigInt(n - e) + BigInt(n)) / BigInt(2 * n));
    assert.equal(b.display(n, e), t);
    if (!per.has(t)) per.set(t, [e, e]);
    else per.get(t)[1] = e;
  }
  for (let t = 0; t <= 1000; t++) {
    if (!per.has(t)) assert.throws(() => b.possible(n, t), /impossible/);
    else assert.deepEqual(b.possible(n, t), per.get(t));
  }
}
const [hd, ...csv] = read("bounds.csv")
  .trim()
  .split("\n")
  .map((x) => x.split(","));
assert.equal(csv.length, 108);
for (const cols of csv) {
  const r = Object.fromEntries(hd.map((k, i) => [k, cols[i]]));
  const hist = baskets[r.cut][r.month];
  const a = b.evaluate({ hist, value: r.errors }),
    d = b.evaluate({ hist, value: String(+r.clean_tenths / 10), mode: "shown" });
  assert.deepEqual(
    [a.orders, a.lines, a.min, a.max, a.displayTenths, a.status],
    [+r.orders, +r.lines, +r.min_affected, +r.max_affected, +r.clean_tenths, r.exact],
  );
  assert.deepEqual(
    [d.e0, d.e1, d.min, d.max, d.status],
    [+r.min_errors, +r.max_errors, +r.min_display_affected, +r.max_display_affected, r.display],
  );
  for (const x of [a, d]) {
    const low = check(hist, x.e0, x.min),
      high = check(hist, x.e1, x.max);
    if (x === a && r.cut === "all" && +r.denominator === 1000) {
      assert.deepEqual(cleanRows(low), examples[r.month].stack);
      assert.deepEqual(cleanRows(high), examples[r.month].spread);
    }
    assert.equal(b.csv(x).trim().split("\r\n").length, 1 + low.length + high.length);
  }
}
assert.equal(b.evaluate({ hist: [[1, 200]], value: 1 }).status, "meets");
assert.equal(b.evaluate({ hist: [[1, 199]], value: 1 }).status, "misses");
assert.equal(b.evaluate({ hist: [[1, 200]], value: 1, target: "99.5001" }).status, "misses");
assert.equal(b.evaluate({ hist: [[10, 1000]], value: 10 }).status, "unresolved");
assert.deepEqual(b.possible(2000, 1000), [0, 1]);
assert.deepEqual(b.possible(2000, 999), [2, 3]);
assert.deepEqual(b.parse("\ufefflines_per_order,orders\r\n1,2\r\n1\t3\n\n2,1"), [
  [2, 1],
  [1, 5],
]);
check([[2, 50000000]], 99999999, 50000000);
check([[100000000, 1]], 0, 0);
assert.equal(b.evaluate({ hist: [[1, 100000000]], value: 1, target: "99.9999" }).allow, 100);
for (const s of [
  "",
  "1.0,3",
  "1,0",
  "-1,1",
  "email,orders\n1,example_address.invalid",
  "1;3",
  "3,1,2",
  "3,1e2",
  "1,1\n+1,2",
  "1,3\n=2,5",
  "3,33333334",
  "0,1",
  "1,\t2",
  " 3,1\n 0,4",
  "1,1\n".repeat(5001),
])
  assert.throws(() => b.parse(s));
for (const x of [
  { value: 2 },
  { value: "-0" },
  { mode: "shown", value: 99.9 },
  { mode: "shown", value: "99.95" },
  { mode: "foo", value: 0 },
  { target: "100.0001", value: 1 },
  { target: ".12345", value: 0 },
])
  assert.throws(() => b.evaluate({ hist: [[1, 1]], ...x }));
assert.throws(() => b.place([[2, 2]], 3, 1), /placement/);
assert.throws(() => b.place([[2, 2]], 1, 2), /placement/);
console.log("108 cross-language scenarios, 24 saved witnesses, decimal and input boundaries OK");

const C = require("../src/economics.js");
const t = b.evaluate({ hist: [[10, 1000]], value: 10 });
assert.deepEqual(C.credit(t, null, "100000", "30"), [0n, 15000n]);
assert.deepEqual(C.credit(t, 5, "100000", "30"), [0n, 0n]);
assert.deepEqual(C.credit(t, 6, "100000", "30"), [3000n, 3000n]);
assert.deepEqual(C.credit(t, 10, "1", "100"), [1n, 1n]);
assert.throws(() => C.credit(t, 0, "1", "100"), /observed/);
assert.throws(() => C.credit(t, 2, "2", "101"), RangeError);
assert.throws(() => C.credit(t, null, "1.002", "100"), RangeError);
console.log("Illustrative credits checked");
