// Two independent steps: find candidates on old batches, then measure on new ones.
import { fail, MAX, invisible, syntaxDate } from "./data.js";
const key = (a, b) => JSON.stringify([a, b]);
const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
const get = (m, k) => m.get(k) || 0;
const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
function safeId(s) {
  return typeof s === "string" && s.trim().length > 0 && !invisible.test(s) && s.length <= MAX.id;
}
export function integerTail(value) {
  return value.replace(/^([0-9]+)\.0+$/, "$1");
}
export function bucket(s) {
  let h = 2166136261;
  for (const c of s) {
    h = Math.imul(h ^ c.codePointAt(0), 16777619);
  }
  return (h >>> 0) % 5;
}
export function loadBook(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    fail("badBook");
  }
  if (
    obj?.kind !== "pair-notes/v1" ||
    typeof obj.style !== "boolean" ||
    typeof obj.dot !== "boolean" ||
    typeof obj.trim !== "boolean" ||
    !Array.isArray(obj.pairs) ||
    !obj.pairs.length ||
    obj.pairs.length > 3000
  )
    fail("badBook");
  const occupied = new Set();
  const pairs = obj.pairs.map((pair) => {
    if (!Array.isArray(pair) || pair.length !== 2) fail("badBook");
    const [a, b] = pair;
    if (
      !safeId(a) ||
      !safeId(b) ||
      a === b ||
      occupied.has(a) ||
      occupied.has(b) ||
      (obj.dot && (integerTail(a) !== a || integerTail(b) !== b)) ||
      (obj.trim && (a.trim() !== a || b.trim() !== b))
    )
      fail("badBook");
    occupied.add(a);
    occupied.add(b);
    return { a, b, book: true, n: null, refs: null, left: null, right: null, example: "" };
  });
  return { pairs, style: obj.style, dot: obj.dot, trim: obj.trim };
}
export function saveBook(ctx, indexes) {
  const selected = checkSelection(ctx, indexes);
  if (!selected.length) fail("nothing");
  const { style, dot, trim } = ctx.opt;
  return (
    JSON.stringify(
      { kind: "pair-notes/v1", style, dot, trim, pairs: selected.map((p) => [p.a, p.b]) },
      null,
      2,
    ) + "\n"
  );
}
function checkSelection(ctx, indexes) {
  const set = new Set(indexes);
  if (
    set.size !== indexes.length ||
    indexes.some((i) => !Number.isInteger(i) || i < 0 || i >= ctx.pairs.length)
  )
    fail("badBook");
  return indexes.map((i) => ctx.pairs[i]);
}
function readSide(table, cols, side, batchDays, links, opt, stats) {
  const prefix = side === "a" ? "L" : "R";
  const { trim, dot } = opt,
    day = side === "a" && opt.mode === "date";
  const used = ["batch", "code", "qty", ...(opt.style ? ["style"] : []), ...(day ? ["date"] : [])];
  const fields = used.map((k) => cols[k]);
  if (
    used.some((k) => !Number.isInteger(cols[k]) || cols[k] < 0 || cols[k] >= table.header.length) ||
    fields.length !== new Set(fields).size
  )
    fail("map", prefix);
  const info = { zero: 0, blank: 0, trimmed: 0, stripped: 0, units: 0, rows: table.rows.length };
  const numeric = new Set(table.numeric || []);
  info.numeric = used.some((k) => !["qty", "date"].includes(k) && numeric.has(cols[k]));
  let row, n;
  function cell(f) {
    let s = row[cols[f]] ?? "";
    if (typeof s !== "string") fail(s.issue || "badCell", prefix, n, f);
    return s;
  }
  function field(f) {
    const s = cell(f);
    const value = trim ? s.trim() : s;
    if (value !== s) info.trimmed++;
    if (f === "code" && !value.trim()) return "";
    if (!safeId(value)) fail("badId", prefix, n, f);
    if (numeric.has(cols[f]) && /^\d{16,}/.test(value)) fail("number", prefix, n, f);
    return value;
  }
  for (let i = 0; i < table.rows.length; i++) {
    row = table.rows[i];
    n = table.lines[i];
    const text = cell("qty").trim();
    if (!/^[0-9]+(?:\.0+)?$/.test(text) || +text > 1000000000) fail("quantity", prefix, n);
    const qty = Number(text);
    if (qty === 0) {
      info.zero++;
      continue;
    }
    const batch = field("batch"),
      style = opt.style ? field("style") : "";
    let code = field("code");
    if (dot && code !== integerTail(code)) {
      code = integerTail(code);
      info.stripped++;
    }
    if (!code) info.blank += qty;
    const k = key(batch, style);
    if (!links.has(k)) links.set(k, { batch, style, a: new Map(), b: new Map(), ar: 0, br: 0 });
    const group = links.get(k);
    add(group[side], code, qty);
    group[side + "r"] ||= n;
    info.units += qty;
    if (day) {
      const stamp = syntaxDate(cell("date").trim(), opt.format);
      if (!stamp) fail("date", prefix, n);
      if (batchDays.has(batch) && batchDays.get(batch) !== stamp) fail("days", prefix, n);
      batchDays.set(batch, stamp);
    }
  }
  if (!info.units) fail("emptyQty", prefix);
  stats[side] = info;
}
function spare(a, b) {
  let code = "",
    units = 0;
  for (const [k, n] of a) {
    const rest = n - get(b, k);
    if (rest <= 0) continue;
    if (units || !k) return null;
    units = rest;
    code = k;
  }
  return units ? { code, units } : null;
}
function nominate(store, g) {
  const { a, b, batch, style } = g;
  for (const code of a.keys()) store.usedA.add(code);
  for (const code of b.keys()) store.usedB.add(code);
  const x = spare(a, b),
    y = spare(b, a);
  if (!x || !y || x.units !== y.units) return;
  const k = key(x.code, y.code);
  if (!store.bins.has(k))
    store.bins.set(k, {
      a: x.code,
      b: y.code,
      batches: new Set(),
      products: new Set(),
      example: batch,
      ref: style,
    });
  const v = store.bins.get(k);
  v.batches.add(batch);
  v.products.add(style);
  store.isolated++;
}
function choose(store, style, stats) {
  const ballotA = new Map(),
    ballotB = new Map();
  for (const q of store.bins.values()) {
    add(ballotA, q.a, q.batches.size);
    add(ballotB, q.b, q.batches.size);
  }
  const choices = [];
  let weak = 0,
    shared = 0,
    divided = 0;
  for (const q of store.bins.values()) {
    const { a, b, batches, products, example, ref } = q,
      n = batches.size;
    const left = ballotA.get(a),
      right = ballotB.get(b);
    if (store.usedB.has(a) || store.usedA.has(b)) {
      shared++;
      continue;
    }
    if (n < 5 || (style && products.size < 3)) {
      weak++;
      continue;
    }
    if (100 * n < 95 * Math.max(left, right)) {
      divided++;
      continue;
    }
    choices.push({ a, b, n, refs: products.size, left, right, example, ref });
  }
  if (choices.length > 3000) fail("many");
  Object.assign(stats, { weak, shared, divided, isolated: store.isolated, distinct: store.bins.size });
  return choices.sort((a, b) => b.n - a.n || order(a.a, b.a));
}
function mark(pairs, groups) {
  const old = new Map(),
    targets = new Map();
  for (const p of pairs) {
    old.set(p.a, p);
    targets.set(p.b, p);
    Object.assign(p, {
      need: 0,
      fit: 0,
      oldMatch: 0,
      blocks: 0,
      occurs: 0,
      miss: 0,
      lossRisk: 0,
      sample: null,
      counter: null,
    });
  }
  for (const { a, b, batch, style, ar, br } of groups) {
    for (const [k, n] of a) {
      const t = targets.get(k);
      if (t) {
        t.blocks += n;
        t.counter ??= { batch, style, ar, br };
      }
      const p = old.get(k);
      if (!p) continue;
      const before = Math.min(n, get(b, k));
      const gain = Math.min(n, Math.max(get(b, p.b) - get(a, p.b), 0));
      p.need += n;
      p.fit += gain;
      p.oldMatch += before;
      p.occurs++;
      if (gain > 0) p.sample ??= { batch, style, ar, br };
      if (gain < n) {
        p.miss += n - gain;
        p.counter ??= { batch, style, ar, br };
      }
    }
    for (const [k, n] of b) {
      const p = old.get(k);
      if (p) {
        p.lossRisk += n;
        p.counter ??= { batch, style, ar, br };
      }
    }
  }
}
export function form(left, right, ca, cb, opt, book = null) {
  if (!["hash", "date", "book"].includes(opt.mode)) fail("badBook");
  if (opt.mode === "date" && !syntaxDate(opt.cut)) fail("cut");
  if (
    opt.mode === "book" &&
    (!book || opt.dot !== book.dot || opt.trim !== book.trim || opt.style !== book.style)
  )
    fail("badBook");
  const days = new Map(),
    map = new Map();
  const facts = { learn: 0, trial: 0, undated: 0, unknown: 0, lr: 0, matched: 0, products: 0, held: 0 };
  readSide(left, ca, "a", days, map, opt, facts);
  readSide(right, cb, "b", days, map, opt, facts);
  const train = new Set(),
    apply = new Set(),
    undated = new Set(),
    family = new Set();
  const groups = [],
    store = { bins: new Map(), usedA: new Set(), usedB: new Set(), isolated: 0 };
  for (const g of map.values()) {
    const { batch, style, a, b } = g;
    const stamp = days.get(batch);
    if (a.size && b.size) facts.matched++;
    if (opt.mode === "date" && !stamp) {
      undated.add(batch);
      for (const n of b.values()) facts.unknown += n;
      continue;
    }
    if (opt.mode === "book" || (opt.mode === "date" ? stamp >= opt.cut : bucket(batch) === 0)) {
      apply.add(batch);
      groups.push(g);
      if (a.size && b.size) facts.held++;
    } else {
      train.add(batch);
      family.add(style);
      if (a.size && b.size) facts.lr++;
      nominate(store, g);
    }
  }
  facts.learn = train.size;
  facts.trial = apply.size;
  facts.undated = undated.size;
  facts.products = family.size;
  if (opt.mode !== "book" && !train.size) fail("noTrain");
  if (!apply.size) fail("noTest");
  const pairs = opt.mode === "book" ? book.pairs : choose(store, opt.style, facts);
  mark(pairs, groups);
  const ctx = { groups, pairs, facts, opt };
  ctx.defaulted = pairs.flatMap((p, i) => (p.fit && !(p.blocks || p.lossRisk) ? [i] : []));
  return ctx;
}
function sum(q) {
  let n = 0;
  for (const v of q.values()) n += v;
  return n;
}
function matched(a, b) {
  let n = 0;
  for (const [k, v] of a) if (k) n += Math.min(get(b, k), v);
  return n;
}
export function evaluate(ctx, indexes, mode = "open", emit = null) {
  const considered = checkSelection(ctx, indexes);
  const edits = new Map(considered.map((p) => [p.a, p.b]));
  const before = new Set(),
    after = new Set();
  const stats = {
    left: 0,
    right: 0,
    initial: 0,
    after: 0,
    added: sum(considered.map((p) => p.fit)),
    lost: sum(considered.map((p) => p.oldMatch)),
    oldBatches: 0,
    newBatches: 0,
    plus: 0,
    minus: 0,
    moved: 0,
    overlap: 0,
    open: 0,
    broken: 0,
    fixed: 0,
    hits: 0,
    shown: [],
  };
  const focus = typeof mode === "number" ? ctx.pairs[mode] : null;
  for (const g of ctx.groups) {
    const { a, b, batch, style, ar, br } = g,
      left = sum(a),
      right = sum(b);
    let x = a,
      changed = false;
    for (const code of a.keys())
      if (edits.has(code)) {
        x = new Map();
        changed = true;
        for (const [k, n] of a) add(x, edits.get(k) ?? k, n);
        break;
      }
    const was = matched(a, b),
      now = changed ? matched(x, b) : was;
    stats.initial += was;
    stats.after += now;
    stats.left += left;
    stats.right += right;
    const good = was === left && was === right,
      ok = now === left && now === right;
    if (!good) before.add(batch);
    if (!ok) after.add(batch);
    if (good && !ok) stats.broken++;
    if (ok && !good) stats.fixed++;
    if (changed) stats.moved++;
    if (x.size < a.size) stats.overlap++;
    const hit = focus
      ? a.has(focus.a) || b.has(focus.a) || a.has(focus.b) || b.has(focus.b)
      : mode === "changed"
        ? changed
        : mode === "lost"
          ? now < was
          : mode === "all" || !ok;
    if (!hit) continue;
    stats.hits++;
    if (!emit && stats.shown.length >= 24) continue;
    if (emit) {
      for (const k of new Set([...a.keys(), ...x.keys(), ...b.keys()])) {
        const need = get(x, k),
          have = get(b, k);
        emit([
          batch,
          style,
          ar || "",
          br || "",
          k,
          get(a, k),
          need,
          have,
          k ? Math.min(need, have) : 0,
          k ? Math.max(need - have, 0) : need,
          k ? Math.max(have - need, 0) : have,
          edits.get(k) || "",
        ]);
      }
    } else {
      const small = (m) => [...m].slice(0, 4);
      stats.shown.push({
        batch,
        style,
        ar,
        br,
        was,
        now,
        left,
        right,
        a: small(a),
        b: small(b),
        x: small(x),
        alen: a.size,
        blen: b.size,
        xlen: x.size,
      });
    }
  }
  for (const w of before) if (!after.has(w)) stats.plus++;
  for (const w of after) if (!before.has(w)) stats.minus++;
  stats.oldBatches = ctx.facts.trial - before.size;
  stats.newBatches = ctx.facts.trial - after.size;
  stats.open = after.size;
  if (
    stats.after - stats.initial !== stats.added - stats.lost ||
    stats.newBatches - stats.oldBatches !== stats.plus - stats.minus
  )
    fail("consistency");
  return stats;
}
function excelText(value) {
  let t = String(value ?? "");
  if (typeof value === "string" && /^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(t)) t = "'" + t;
  return '"' + t.replace(/"/g, '""') + '"';
}
export function csvWriter() {
  let chunk = "",
    size = 0;
  const pieces = ["\ufeff"];
  const push = (fields) => {
    const line = fields.map(excelText).join(",") + "\r\n";
    size += line.length;
    if (size > 44000000) fail("hugeExport");
    chunk += line;
    if (chunk.length > 128 * 1024) {
      pieces.push(chunk);
      chunk = "";
    }
  };
  return { push, download: () => ({ text: pieces.join("") + chunk, type: "text/csv;charset=utf-8" }) };
}
export function exportRows(ctx, indexes, kind, mode, zh) {
  const select = checkSelection(ctx, indexes),
    w = csvWriter();
  const mark = new Set(select);
  if (kind === "book") return { text: saveBook(ctx, indexes), type: "application/json" };
  if (kind === "review") {
    w.push(
      (zh
        ? "试算,左码,右码,训练批次,训练款数,左码票,右码票,训练例批次,训练例款号,检查出现组数,左侧件数,可新增匹配,仍无对应,将失原匹配,左侧已有目标码件数,右侧已有原码件数,支持批次示例,反例或待查批次,人工结论,核对依据"
        : "Trial,From,To,Training batches,Training styles,From votes,To votes,Example batch,Example style,Check groups,Left units,New matches,Still unmatched,Lost matches,Target on left,Source on right,Example match,Example to check,Decision,Evidence"
      ).split(","),
    );
    for (const p of ctx.pairs)
      w.push([
        mark.has(p) ? 1 : 0,
        p.a,
        p.b,
        p.n,
        ctx.opt.style ? p.refs : "",
        p.left,
        p.right,
        p.example,
        p.ref,
        p.occurs,
        p.need,
        p.fit,
        p.miss,
        p.oldMatch,
        p.blocks,
        p.lossRisk,
        p.sample?.batch,
        p.counter?.batch,
        "",
        "",
      ]);
  } else if (kind === "trace") {
    w.push(
      (zh
        ? "批次或订单,款号,左首记录,右首记录,编码,原左件数,试算左件数,右件数,试算对上,待查左,待查右,该原码试算为"
        : "Batch or order,Style,First left record,First right record,Code,Original left,Trial left,Right,Trial matched,Left to check,Right to check,Trial alias for this code"
      ).split(","),
    );
    evaluate(ctx, indexes, mode, w.push);
  } else fail("badBook");
  return w.download();
}
