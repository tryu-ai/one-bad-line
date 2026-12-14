/* All cash values use integer cents and an explicit scale for expected counts.
   This screen does not take an accuracy bound as a dispatch error rate. */
"use strict";
const Alternatives = (() => {
  const defaults = Object.freeze({
    daily: "4000",
    days: "26",
    months: "36",
    wrong: "1.2",
    scope: "50",
    unit: "40",
    pEffect: "50",
    pSetup: "12000",
    pMonthly: "2300",
    pLabor: "0",
    rEffect: "80",
    robots: "15",
    rent: "2190",
    install: "70000",
    rSetup: "0",
    rMonthly: "0",
    rLabor: "12000",
  });
  const usd = [
    "unit",
    "pSetup",
    "pMonthly",
    "pLabor",
    "rent",
    "install",
    "rSetup",
    "rMonthly",
    "rLabor",
  ];
  const rates = ["wrong", "scope", "pEffect", "rEffect"];
  const max = { daily: 100000000, days: 31, months: 1200, robots: 1000000 };
  const scale = 1000000n; // four decimal places of percent
  const den = scale ** 3n;
  const ceil = (n, d) => (n <= 0n ? 0n : d === 0n ? null : (n + d - 1n) / d);
  const nearest = (n, d) => (n < 0n ? -nearest(-n, d) : (n + d / 2n) / d);
  function read(name, raw) {
    const num = String(raw).trim();
    const prec = usd.includes(name) ? 2 : rates.includes(name) ? 4 : 0;
    if (!/^\d+(?:\.\d+)?$/.test(num) || num.length > 24) throw new RangeError(name);
    const [a, b = ""] = num.split(".");
    if (b.length > prec || (!prec && num.includes("."))) throw new RangeError(name);
    const n = BigInt(a + b.padEnd(prec, "0"));
    const limit = prec === 2 ? 10000000000000n : prec === 4 ? scale : BigInt(max[name]);
    if (n > limit || (!prec && name !== "daily" && n < 1n)) throw new RangeError(name);
    return n;
  }
  function evaluate(inputs) {
    const v = Object.fromEntries(Object.keys(defaults).map((k) => [k, read(k, inputs[k])]));
    const orders = v.daily * v.days * v.months;
    const wrong = orders * v.wrong * scale ** 2n,
      pool = orders * v.wrong * v.scope * scale;
    const pCost = v.pSetup + v.pMonthly * v.months;
    const rBase = v.robots * v.rent * v.months + v.install;
    const rCost = rBase + v.rSetup + v.rMonthly * v.months;
    function option(effect, cost, monthly) {
      const avoided = (pool * effect) / scale;
      const gross = avoided * v.unit;
      const wages = monthly * v.months;
      const net = gross + (wages - cost) * den;
      return { cost, gross, avoided, wages, net, only: ceil(cost * den, avoided) };
    }
    const p = option(v.pEffect, pCost, v.pLabor);
    const r = option(v.rEffect, rCost, v.rLabor);
    const bestAlt = p.net > 0n ? p.net : 0n;
    const gap = r.net - bestAlt;
    const bestPossible = pool * v.unit + (r.wages - r.cost) * den;
    const extra = ceil(-gap, v.months * den);
    const labor = ceil(bestAlt + r.cost * den - r.gross, v.months * den);
    const canSpend = r.gross + r.wages * den - bestAlt; // full term, all charges including implementation
    const frontRunner = [
      ["stay", 0n],
      ["process", p.net],
      ["robot", r.net],
    ]
      .filter(([, n]) => n >= 0n && n >= p.net && n >= r.net)
      .map(([k]) => k);
    return {
      v,
      orders,
      wrong,
      pool,
      p,
      r,
      rBase,
      bestAlt,
      gap,
      bestPossible,
      extra,
      labor,
      canSpend,
      frontRunner,
    };
  }
  function credit(result, observed, fees, weight) {
    const f = read("unit", fees),
      w = read("scope", weight),
      total = BigInt(result.orders);
    if (
      observed !== null &&
      (!Number.isSafeInteger(observed) || observed < result.min || observed > result.max)
    )
      throw new RangeError("observed");
    const one = (k) => {
      const loss = BigInt(result.targetMicro) * total - (total - BigInt(k)) * scale;
      return loss > 0n ? nearest(f * w * loss, scale * scale * total) : 0n;
    };
    return [one(observed ?? result.min), one(observed ?? result.max)];
  }
  return { evaluate, defaults, usd, rates, max, den, scale, nearest, credit };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Alternatives;
