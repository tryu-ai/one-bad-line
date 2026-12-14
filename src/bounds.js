/* Fixed-precision bounds. Both extreme placements are constructible. */
"use strict";
const OrderBounds = (() => {
  const MAX = 100000000;
  const checked = (ok, flag) => {
    if (!ok) throw new RangeError(flag);
  };
  function integer(v, lo = 0, hi = MAX) {
    const raw = String(v).trim();
    checked(/^\d{1,10}$/.test(raw), "integer");
    const i = Number(raw);
    checked(Number.isSafeInteger(i) && i >= lo && i <= hi, "range");
    return i;
  }
  function fixed(v, d, limit = 100) {
    const s = String(v).trim();
    checked(/^\d+(?:\.\d+)?$/.test(s) && s.length < 18, "decimal");
    const [a, b = ""] = s.split(".");
    checked(b.length <= d, d === 1 ? "oneDecimal" : "precision");
    const x = Number(a + b.padEnd(d, "0"));
    checked(Number.isSafeInteger(x) && x <= limit * 10 ** d, "range");
    return x;
  }
  function normalize(hist) {
    checked(Array.isArray(hist) && hist.length > 0 && hist.length <= 5000, "histogram");
    let m = new Map(),
      orders = 0,
      lines = 0;
    for (const row of hist) {
      checked(Array.isArray(row) && row.length === 2, "histogram");
      const a = integer(row[0], 1),
        b = integer(row[1], 1);
      checked(b <= Math.floor((MAX - lines) / a), "limit");
      m.set(a, (m.get(a) || 0) + b);
      lines += a * b;
      orders += b;
    }
    return { hist: [...m].sort((a, b) => b[0] - a[0]), orders, lines };
  }
  function parse(s) {
    checked(typeof s === "string" && s.length < 125000, "histogram");
    let records = s
      .replace(/^\ufeff/, "")
      .trim()
      .split(/\r\n|\r|\n/)
      .map((r) => r.trim())
      .filter(Boolean);
    if (/^lines_per_order[,\t]orders$/.test(records[0] || "")) records.shift();
    checked(records.length > 0 && records.length <= 5000, "histogram");
    return normalize(records.map((r) => r.split(/[,\t]/))).hist;
  }
  function display(lines, n) {
    return Math.floor((2000 * (lines - n) + lines) / (2 * lines));
  }
  function possible(lines, shown) {
    // shown - 0.5 <= 1000 * (1 - k / lines) < shown + 0.5.
    const a = Math.max(0, Math.floor((lines * (1999 - 2 * shown)) / 2000) + 1);
    const b = Math.min(lines, Math.floor((lines * (2001 - 2 * shown)) / 2000));
    checked(a <= b, "impossible");
    return [a, b];
  }
  function fewest(hist, n) {
    let total = 0;
    for (const [size, count] of hist) {
      if (n <= 0) break;
      total += Math.min(count, Math.ceil(n / size));
      n -= size * count;
    }
    checked(n <= 0, "range");
    return total;
  }
  function evaluate({ hist, mode = "count", value, target = "99.5" }) {
    const data = normalize(hist),
      { lines, orders } = data;
    const want = fixed(target, 4);
    checked(mode === "shown" || mode === "count", "mode");
    const input = mode === "shown" ? fixed(value, 1) : integer(value, 0, lines);
    const [e0, e1] = mode === "shown" ? possible(lines, input) : [input, input];
    const min = fewest(data.hist, e0),
      max = Math.min(orders, e1);
    const allow = Math.floor(((1000000 - want) * orders) / 1000000);
    return {
      ...data,
      mode,
      displayTenths: mode === "shown" ? input : display(lines, input),
      targetMicro: want,
      e0,
      e1,
      min,
      max,
      allow,
      status: max <= allow ? "meets" : min > allow ? "misses" : "unresolved",
    };
  }
  // Place one bad line in each of 'affected' baskets, then spend remaining bad lines
  // on these same baskets. Identical sizes are compressed so large totals stay small.
  function place(hist, errors, affected) {
    const norm = normalize(hist);
    const e = integer(errors, 0, norm.lines),
      k = integer(affected, 0, norm.orders);
    checked(k >= fewest(norm.hist, e) && k <= e, "placement");
    let touched = k,
      remaining = e - k;
    const rows = [];
    function row(size, bad, n) {
      if (n > 0) rows.push([size, bad, n]);
    }
    for (const [size, count] of norm.hist) {
      const taken = Math.min(touched, count);
      touched -= taken;
      const full = size === 1 ? taken : Math.min(taken, Math.floor(remaining / (size - 1)));
      row(size, size, full);
      remaining -= full * (size - 1);
      const partial = Number(remaining > 0 && taken > full);
      if (partial) {
        row(size, remaining + 1, 1);
        remaining = 0;
      }
      row(size, 1, taken - full - partial);
      row(size, 0, count - taken);
    }
    checked(!touched && !remaining, "placement");
    return rows;
  }
  function csv(result) {
    const output = ["pattern,lines_per_order,bad_lines_per_order,orders"];
    for (const [s, k, n] of [
      ["concentrated", result.e0, result.min],
      ["dispersed", result.e1, result.max],
    ]) {
      for (const entry of place(result.hist, k, n)) output.push([s, ...entry].join(","));
    }
    return output.join("\r\n") + "\r\n";
  }
  return { parse, normalize, integer, fixed, display, possible, evaluate, place, csv };
})();
if (typeof module !== "undefined" && module.exports) module.exports = OrderBounds;
