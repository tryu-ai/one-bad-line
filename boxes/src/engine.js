/* A carrier-neutral scenario for single ordinary corrugated parcels. No rate table. */
"use strict";
const Cartons = (() => {
  const insist = (ok, key) => {
    if (!ok) throw new RangeError(key);
  };
  const scale = 100000000n;
  function fixed(x, places = 8, max = 1000000, allowZero = false) {
    const s = String(x).trim();
    insist(s.length < 25 && /^\d+(\.\d+)?$/.test(s), "number");
    const [a, b = ""] = s.split(".");
    insist(b.length <= places, "precision");
    const n = BigInt(a + b.padEnd(places, "0"));
    insist(n <= BigInt(max) * 10n ** BigInt(places) && (allowZero || n > 0n), "range");
    return n;
  }
  function rounded(x, d) {
    return Number((x + d - 1n) / d);
  }
  function measure(dims, weight, metric = false) {
    insist(Array.isArray(dims) && dims.length === 3, "dimensions");
    const raw = dims.map((x) => fixed(x, 8, 50000)).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
    const scaleL = metric ? 254000000n : scale,
      scaleW = metric ? 45359237n : scale;
    const sides = raw.map((x) => rounded(x, scaleL));
    const pounds = rounded(fixed(weight, 8, 50000), scaleW);
    return { sides, pounds };
  }
  function flags(l, w, h) {
    const girth = l + 2 * (w + h),
      volume = l * w * h;
    return {
      girth,
      volume,
      beyond: l > 96 || girth > 130 || volume > 17280,
      tags:
        (girth > 105 ? "G" : "") +
        (l > 48 ? "L" : "") +
        (w > 30 ? "W" : "") +
        (volume > 10368 ? "C" : ""),
    };
  }
  // Positive integer inches in descending order, physical pounds rounded up.
  function scenario(l, w, h, pounds, divisor) {
    const f = flags(l, w, h);
    const shape = Math.ceil(f.volume / divisor);
    const base = Math.max(shape, pounds);
    let status =
      f.beyond || pounds > 110
        ? "outside"
        : pounds > 50
          ? "weight"
          : !f.tags
            ? "ordinary"
            : base >= 50
              ? "covered"
              : "change";
    const eligible = status === "covered" || status === "change";
    const low = eligible ? Math.max(base, 40) : null;
    const high = eligible ? Math.max(base, 50) : null;
    return {
      l,
      w,
      h,
      pounds,
      ...f,
      shape,
      base,
      status,
      low,
      high,
      delta: eligible ? high - low : 0,
    };
  }
  function evaluate(dims, weight, metric, divisor) {
    const { sides, pounds } = measure(dims, weight, metric);
    return scenario(...sides, pounds, Number(fixed(divisor, 0, 1000)));
  }
  // Candidate exterior caps for design review only. Re-sort if axes cross.
  function fit(v) {
    if (v.status !== "change") return [];
    const sides = [v.l, v.w, v.h];
    const changes = [];
    for (const [i, initial] of sides.entries()) {
      for (let cap = initial - 1; cap > 0; cap--) {
        const other = sides.slice();
        other[i] = cap;
        other.sort((a, b) => b - a);
        const next = flags(...other);
        if (!next.tags && !next.beyond) {
          changes.push({ i, initial, cap, reduction: initial - cap });
          break;
        }
      }
    }
    return changes.sort((a, b) => a.reduction - b.reduction || a.i - b.i);
  }
  const header = "length,width,height,weight,qty";
  const headerWithPrices = header + ",quote_before,quote_after";
  const headerWithBridge = headerWithPrices + ",new_at_old_lb";
  function parse(text, metric, divisor) {
    insist(typeof text === "string" && text.length <= 1500000, "limit");
    const rows = text.replace(/^\ufeff/, "").split(/\r\n?|\n/);
    const result = [];
    const d = Number(fixed(divisor, 0, 1000));
    let first = true;
    for (let j = 0; j < rows.length; j++) {
      const raw = rows[j];
      if (raw.trim() === "") continue;
      const col = raw.split(/[,\t]/).map((x) => x.trim());
      if (
        first &&
        [header, headerWithPrices, headerWithBridge].includes(col.join(",").toLowerCase())
      ) {
        first = false;
        continue;
      }
      first = false;
      insist(result.length < 10000, "limit");
      try {
        insist([5, 7, 8].includes(col.length), "columns");
        const m = measure(col.slice(0, 3), col[3], metric);
        const r = scenario(...m.sides, m.pounds, d);
        const qty = Number(fixed(col[4], 0, 1000000));
        const prices = col.length >= 7 && (col[5] !== "" || col[6] !== "");
        const before = prices ? fixed(col[5], 2, 1000000, true) : null;
        const after = prices ? fixed(col[6], 2, 1000000, true) : null;
        const diff = prices ? (after - before) * BigInt(qty) : null;
        const bridge = col[7] ? fixed(col[7], 2, 1000000, true) : null;
        insist(bridge === null || prices, "bridge");
        const complete = r.status === "change" && bridge !== null;
        const floorCost = complete ? (after - bridge) * BigInt(qty) : null;
        const otherCost = complete ? (bridge - before) * BigInt(qty) : null;
        result.push({ ...r, row: j + 1, qty, before, after, diff, bridge, floorCost, otherCost });
      } catch (e) {
        const err = new RangeError(e.message);
        err.line = j + 1;
        throw err;
      }
    }
    insist(result.length > 0, "empty");
    return result;
  }
  function total(rows) {
    const x = {
      count: 0,
      change: 0,
      ordinary: 0,
      covered: 0,
      weight: 0,
      outside: 0,
      priced: 0,
      difference: 0n,
      summedPounds: 0,
    };
    for (const r of rows) {
      x.count += r.qty;
      x[r.status] += r.qty;
      if (r.status !== "change") continue;
      x.summedPounds += r.delta * r.qty;
      if (r.diff !== null) {
        x.priced += r.qty;
        x.difference += r.diff;
      }
    }
    return x;
  }
  function dollars(v) {
    if (v === null) return "";
    const n = v < 0n ? -v : v;
    return (v < 0n ? "-" : "") + n / 100n + "." + String(n % 100n).padStart(2, "0");
  }
  // Bridge quotes use the new price schedule with the old billable pounds.
  // Summarize only complete triples. Do not impute missing prices.
  function separate(rows) {
    const report = { known: 0, need: 0, negative: 0, floor: 0n, other: 0n, net: 0n };
    for (const r of rows) {
      if (r.status !== "change") continue;
      if (r.floorCost === null) {
        report.need += r.qty;
        continue;
      }
      report.known += r.qty;
      report.floor += r.floorCost;
      report.other += r.otherCost;
      report.net += r.diff;
      if (r.floorCost < 0n) report.negative += r.qty;
    }
    return report;
  }
  function ranked(rows, mode = "weight") {
    const byWeight = (a, b) => b.delta * b.qty - a.delta * a.qty || a.row - b.row;
    if (mode === "weight") return rows.slice().sort(byWeight);
    const current = rows.filter((r) => r.status === "change");
    if (mode === "missing") return current.filter((r) => r.floorCost === null).sort(byWeight);
    insist(mode === "money", "mode");
    return current
      .filter((r) => r.floorCost !== null)
      .sort((a, b) =>
        a.floorCost === b.floorCost ? byWeight(a, b) : a.floorCost > b.floorCost ? -1 : 1,
      );
  }
  function output(rows, divisor) {
    const d = Number(fixed(divisor, 0, 1000));
    return (
      [
        "input_line,quantity,length_in,width_in,height_in,physical_lb,divisor,volume_in3,length_plus_girth_in,dimension_flags,dim_lb,base_lb,status,before_floor_lb,after_floor_lb,extra_lb_each,extra_lb_total,quote_before_usd,quote_after_usd,change_rows_delta_usd,new_at_old_lb_usd,floor_delta_usd,other_delta_usd",
        ...rows.map((r) =>
          [
            r.row,
            r.qty,
            r.l,
            r.w,
            r.h,
            r.pounds,
            d,
            r.volume,
            r.girth,
            r.tags,
            r.shape,
            r.base,
            r.status,
            r.low,
            r.high,
            r.status === "outside" ? null : r.delta,
            r.status === "outside" ? null : r.delta * r.qty,
            dollars(r.before),
            dollars(r.after),
            r.status === "change" ? dollars(r.diff) : "",
            dollars(r.bridge),
            dollars(r.floorCost),
            dollars(r.otherCost),
          ].join(","),
        ),
      ].join("\r\n") + "\r\n"
    );
  }
  return {
    evaluate,
    fit,
    parse,
    total,
    output,
    dollars,
    header,
    headerWithPrices,
    headerWithBridge,
    scenario,
    separate,
    ranked,
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Cartons;
