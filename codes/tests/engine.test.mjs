import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { parseCSV, decode, inspect, syntaxDate } from "../src/data.js";
import { form, loadBook, saveBook, evaluate, exportRows, integerTail, bucket } from "../src/engine.js";
const a = Object.freeze({ batch: 0, style: 1, code: 2, qty: 3, date: 4 });
const day = { mode: "date", cut: "2026-06-01", format: "ymd", trim: false, dot: false, style: true };
const demo = (k) =>
  parseCSV(readFileSync(new URL("../examples/" + k + ".csv", import.meta.url), "utf8"));
function trial(l = demo("orders"), r = demo("picks"), opts = day) {
  return form(l, r, a, a, opts);
}
const code = (t) => (e) => e.detail?.[0] === t;
test("synthetic training and holdout separate at a full-day boundary", () => {
  const c = trial(),
    r = evaluate(c, c.defaulted);
  assert.deepEqual(
    c.pairs.map((p) => [p.a, p.b, p.n]),
    [
      ["105", "10.5", 11],
      ["85", "8.5", 9],
    ],
  );
  assert.deepEqual([c.facts.learn, c.facts.trial, c.facts.weak], [12, 7, 1]);
  assert.deepEqual(
    [r.initial, r.after, r.left, r.right, r.added, r.lost, r.newBatches],
    [3, 9, 18, 17, 6, 0, 2],
  );
  assert.equal(c.pairs[0].miss, 1);
  assert.equal(c.pairs[1].lossRisk, 1);
});
test("a gain can include a broken previously exact batch", () => {
  const c = trial(),
    r = evaluate(c, [0, 1], "lost");
  assert.deepEqual([r.after, r.added, r.lost, r.plus, r.minus], [13, 11, 1, 3, 1]);
  assert.equal(r.hits, 1);
  assert.equal(r.shown[0].batch, "A03");
});
test("code rules carry no source identifiers and reject conflicting mappings", () => {
  const c = trial(),
    s = saveBook(c, [0]);
  assert.ok(!s.includes("A02") && !s.includes("R1"));
  const book = loadBook(s);
  assert.deepEqual([book.pairs[0].a, book.pairs[0].b], ["105", "10.5"]);
  const v = JSON.parse(s);
  for (const k of ["105", "10.5"])
    assert.throws(
      () => loadBook(JSON.stringify({ ...v, pairs: [...v.pairs, ["x", k]] })),
      code("badBook"),
    );
  assert.throws(
    () => form(demo("orders"), demo("picks"), a, a, { ...day, mode: "book", dot: true }, book),
    code("badBook"),
  );
  assert.throws(() => saveBook(c, []), code("nothing"));
});
test("code reuse scores all batches", () => {
  const c = trial();
  const d = form(
    demo("orders"),
    demo("picks"),
    a,
    a,
    { ...day, mode: "book" },
    loadBook(saveBook(c, [0, 1])),
  );
  assert.equal(d.facts.trial, 19);
  assert.deepEqual(d.defaulted, [0]);
  assert.equal(evaluate(d, [0, 1]).minus, 1);
});
test("CSV BOM, line endings, delimiters, quotes and quoted newlines", () => {
  for (const sep of ["\t", ",", ";", "|"]) {
    const v = parseCSV('\ufeff"header"' + sep + "second\r\n00" + sep + '"a""b\nc"\r\n');
    assert.equal(v.sep, sep);
    assert.deepEqual(v.rows, [["00", 'a"b\nc']]);
  }
  assert.throws(() => parseCSV('A,B\n1,"unfinished'), code("csv"));
  assert.throws(() => parseCSV('A,B\n1,"x"e'), code("csv"));
  assert.throws(() => parseCSV("A,B\n1,2,3"), code("width"));
  assert.throws(() => parseCSV("A,\n1,2"), code("header"));
});
test("strict encodings", () => {
  assert.equal(decode(Uint8Array.of(255, 254, 65, 0)).text, "A");
  assert.equal(decode(Uint8Array.of(0xd6, 0xd0), "gb18030").text, "中");
  assert.throws(() => decode(Uint8Array.of(0xc3)), code("encoding"));
});
test("code normalization preserves leading zeros, signs and significant decimals", () => {
  assert.deepEqual(["010.0", "010", "010.000", "10.005", "+2.0", "35", "21.5"].map(integerTail), [
    "010",
    "010",
    "010",
    "10.005",
    "+2.0",
    "35",
    "21.5",
  ]);
  const c = trial();
  const r = evaluate(c, c.defaulted);
  assert.ok(r.shown.find((o) => o.batch === "A07" && o.now === 0));
});
test("invalid and duplicate field selections stop", () => {
  for (const key of ["code", "qty", "style", "date"]) {
    assert.throws(() => form(demo("orders"), demo("picks"), { ...a, [key]: 0 }, a, day), code("map"));
  }
});
test("repeated lines are summed before voting, not treated as repeated evidence", () => {
  const x = demo("orders"),
    y = demo("picks");
  for (const side of [x, y]) {
    side.rows.push(...Array(500).fill(side.rows[0]));
    side.lines.push(...Array(500).fill(999));
  }
  const c = trial(x, y);
  assert.equal(c.pairs[0].n, 11);
  assert.equal(evaluate(c, [0]).after, 9);
});
test("date unknown on right, zero rows, missing code, negative units and large identifiers", () => {
  let y = demo("picks");
  y.rows.push(["onlyR", "R9", "X", "17"]);
  let x = demo("orders");
  x.rows.push(["ignored", "", "X", "0"]);
  const c = trial(x, y);
  assert.deepEqual([c.facts.unknown, c.facts.undated, c.facts.a.zero, c.facts.a.blank], [17, 1, 1, 1]);
  for (const [index, bad, reason] of [
    [3, "-1", "quantity"],
    [3, "3.21", "quantity"],
    [3, "1,000", "quantity"],
    [0, "", "badId"],
    [2, "s\u202ea", "badId"],
    [2, "X".repeat(200), "badId"],
    [4, "2026-02-29", "date"],
  ]) {
    x = demo("orders");
    x.rows[1][index] = bad;
    assert.throws(() => trial(x), code(reason));
  }
  x = demo("orders");
  x.rows[0][4] = "2026-06-19";
  assert.throws(() => trial(x), code("days"));
});
test("id split is deterministic and independent of row order", () => {
  let x = demo("orders"),
    y = demo("picks");
  const opt = { ...day, mode: "hash" };
  let p = trial(x, y, opt);
  x.rows.reverse();
  y.rows.reverse();
  let r = trial(x, y, opt);
  assert.equal(r.facts.trial, p.facts.trial);
  assert.equal(r.facts.trial + r.facts.learn, 19);
  assert.equal(evaluate(p, p.defaulted).after, evaluate(r, r.defaulted).after);
  assert.notEqual(bucket("A01"), bucket("A02"));
});
test("date formats and leap boundaries", () => {
  assert.equal(syntaxDate("29/02/2024 23:59:00", "dmy"), "2024-02-29");
  assert.equal(syntaxDate("02/29/2024", "mdy"), "2024-02-29");
  assert.equal(syntaxDate("2026-02-29"), null);
  assert.equal(syntaxDate("2026/12/07"), "2026-12-07");
  assert.equal(syntaxDate("45292.32", "serial"), "2024-01-01");
});
test("original code on the other side suppresses a training suggestion", () => {
  const x = demo("picks");
  x.rows.push(["P01", "Z", "105", "1"]);
  const r = trial(undefined, x);
  assert.equal(r.facts.shared, 1);
  assert.deepEqual(
    r.pairs.map((p) => p.a),
    ["85"],
  );
});
test("anonymous SKU-only mode needs 5 batches, no style column", () => {
  const side = (n, k) =>
    parseCSV(
      "B,S,C,Q,D\n" +
        Array.from({ length: n + 1 }, (_, i) =>
          [i, "A", k, "1", i === n ? "2026-06-01" : "2026-01-01"].join(","),
        ).join("\n"),
    );
  assert.equal(trial(side(5, "a"), side(5, "b")).pairs.length, 0);
  for (const n of [4, 5]) {
    assert.equal(
      trial(side(n, "a"), side(n, "b"), { ...day, style: false }).pairs.length,
      n < 5 ? 0 : 1,
    );
  }
});
test("vote threshold must pass in both directions", () => {
  function infer(m, flip) {
    const side = (k) =>
      parseCSV(
        "B,S,C,Q,D\n" +
          Array.from({ length: m + 2 }, (_, i) =>
            [i, i % 4, !k ? "z" : i === m ? "b" : "a", 1, i > m ? "2026-06-01" : "2026-01-01"].join(","),
          ).join("\n"),
      );
    return trial(side(flip), side(!flip)).pairs;
  }
  for (const k of [true, false]) {
    assert.equal(infer(18, k).length, 0);
    assert.equal(infer(19, k).length, 1);
  }
});
test("the detail export keeps split counts, missing codes and first record numbers", () => {
  const ctx = trial(),
    rows = parseCSV(exportRows(ctx, [0], "trace", "all", false).text);
  const sums = [5, 6, 7, 8, 9, 10].map((i) => rows.rows.reduce((a, row) => a + Number(row[i]), 0));
  assert.deepEqual(sums, [18, 18, 17, 9, 9, 8]);
  assert.ok(rows.rows.find((r) => r[0] === "A06" && !r[4] && r[9] === "1"));
  assert.ok(rows.rows.find((r) => r[2] && r[3] && r[4] === "105" && r[11] === "10.5"));
});
test("CSV formula-like text is prefixed, rule JSON retains the literal code", () => {
  const x = demo("orders");
  for (const row of x.rows) if (row[2] === "105") row[2] = "=1+2";
  const r = trial(x);
  assert.equal(parseCSV(exportRows(r, [0], "review", null, true).text).rows[0][1], "'=1+2");
  assert.equal(JSON.parse(saveBook(r, [0])).pairs[0][0], "=1+2");
});
test("collisions cannot create surplus matches", () => {
  const x = demo("orders");
  x.rows.push(["A01", "R0", "10.5", "3", "2026-06-01"]);
  const r = trial(x);
  assert.equal(r.pairs[0].blocks, 3);
  assert.deepEqual(r.defaulted, []);
  assert.equal(evaluate(r, [0]).overlap, 1);
});
