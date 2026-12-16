import fs from "node:fs";
import assert from "node:assert/strict";
import { form, evaluate, saveBook, loadBook } from "../src/engine.js";
import { decode, parseCSV } from "../src/data.js";
const root = process.argv[2];
if (!root) throw new Error("Pass a directory containing both public CSV files.");
const read = (name) => parseCSV(decode(fs.readFileSync(root + "/" + name)).text);
const left = read("Customer_Order.csv"),
  right = read("Picking_Wave.csv");
const ca = { batch: 7, style: 3, code: 4, qty: 5, date: 6 },
  cb = { batch: 0, style: 1, code: 2, qty: 3 };
const ctx = form(left, right, ca, cb, {
  mode: "date",
  format: "dmy",
  cut: "2023-07-01",
  trim: true,
  dot: true,
  style: true,
});
const result = JSON.parse(fs.readFileSync(new URL("../study/totals.json", import.meta.url))).scores
  .later;
const { trial: t, votes: v } = result;
assert.equal(ctx.pairs.length, v.choices.length);
assert.equal(ctx.facts.learn, result.train_waves);
for (const example of ctx.pairs) {
  const row = v.choices.find((o) => o.old === example.a);
  assert.deepEqual(
    [example.b, example.n, example.refs, example.left, example.right],
    [row.new, row.batches, row.products, row.from_votes, row.to_votes],
  );
  const e = t.by_alias[example.a];
  assert.deepEqual(
    [example.need, example.fit, example.oldMatch, example.occurs],
    [e.qty, e.supported, e.old_on_right, e.groups],
  );
}
const y = evaluate(ctx, ctx.defaulted);
assert.deepEqual(
  [y.left, y.right, y.initial, y.after, y.oldBatches, y.newBatches],
  [t.left, t.right, t.initial, t.after, t.full_before, t.full_after],
);
const loaded = loadBook(saveBook(ctx, ctx.defaulted));
const full = form(left, right, ca, cb, { mode: "book", style: true, dot: true, trim: true }, loaded);
const all = evaluate(full, full.defaulted);
assert.deepEqual([all.left, all.right, all.after, all.newBatches], [228195, 215192, 215168, 7390]);
console.log(ctx.facts, y.after, all.after);
