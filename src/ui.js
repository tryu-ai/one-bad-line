"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const zh = document.documentElement.lang === "zh-Hans";
  const t = (a, b) => (zh ? a : b);
  const fmt = (n) => n.toLocaleString("en-US");
  const hide = (id, flag) => ($(id).hidden = flag);
  const put = (id, s) => ($(id).textContent = s);
  const list = (id, rows) => {
    const part = document.createDocumentFragment();
    for (const [title, number] of rows)
      for (const [name, value] of [
        ["dt", title],
        ["dd", number],
      ]) {
        const node = document.createElement(name);
        node.textContent = value;
        part.append(node);
      }
    $(id).replaceChildren(part);
  };
  const read = (id) => $(id).value.trim();
  const range = (a, b, render = fmt) => (a === b ? render(a) : render(a) + " – " + render(b));
  const csv = (name, s) => {
    const a = document.createElement("a"),
      blob = new Blob([s], { type: "text/csv;charset=utf-8" });
    a.download = name + ".csv";
    a.href = URL.createObjectURL(blob);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  function badge(id, code, obs = false) {
    const status = {
      meets: t("达标", "Pass"),
      misses: t("未达标", "Fail"),
      unresolved: t("待补证", "Need evidence"),
    };
    put(id, (obs ? t("实测 · ", "Observed · ") : "") + status[code]);
    $(id).className = "badge " + { meets: "pass", misses: "fail", unresolved: "caution" }[code];
  }
  function showDemo() {
    const k = Number($("separate").value);
    const pc = (100 - k / 10).toFixed(1) + "%";
    put("demoCount", k + " / 1,000");
    put("demoPercent", pc);
    badge("demoState", k <= 5 ? "meets" : "misses");
    badge("rollup", k <= 5 ? "meets" : "misses");
    put("rollup", k + t(" 单 · ", " / 1,000 · ") + pc + " · " + $("rollup").textContent);
    const hint =
      k < 5
        ? t(
            "最多允许 5 单出错。把错误分给第 6 单，结论就变了。",
            "Five affected orders are allowed. Give a sixth order a bad line and the verdict flips.",
          )
        : k === 5
          ? t(
              "正好 99.5%，等于达标线。如果再波及一单呢？",
              "Exactly 99.5% passes. What if one more order is affected?",
            )
          : t(
              "已经超过 5 单。行准确率还是 99.9%，订单却没过。",
              "Over five orders affected. Line accuracy is still 99.9%, but orders fail the check.",
            );
    put("demoHint", hint);
    $("separate").setAttribute(
      "aria-valuetext",
      t(k + " 单有错", k + " affected order" + (k === 1 ? "" : "s")),
    );
    document.querySelectorAll(".invoice").forEach((row, i) => {
      row
        .querySelectorAll("i")
        .forEach((node, j) =>
          node.classList.toggle("bad", i === 0 ? j < 11 - k : i < k && j === 10 - i),
        );
      row.classList.toggle("hit", i < k);
    });
  }
  $("separate").oninput = showDemo;
  for (const [k, n] of [
    ["stack", 1],
    ["flip", 6],
    ["spread", 10],
  ])
    $(k).onclick = () => {
      $("separate").value = n;
      showDemo();
    };
  showDemo();
  const B = OrderBounds,
    C = Alternatives;
  const sign = (c) => (c < 0n ? "−" : ""),
    abs = (c) => (c < 0n ? -c : c);
  const raw = (v, places) => {
    const n = abs(v),
      u = 10n ** BigInt(places);
    return (
      (v < 0n ? "-" : "") +
      String(n / u) +
      (places ? "." + String(n % u).padStart(places, "0") : "")
    );
  };
  const usd = (c) =>
    c === null
      ? t("无法仅靠错单保本", "Unreachable on errors alone")
      : sign(c) + "$" + fmt(abs(c) / 100n) + "." + String(abs(c) % 100n).padStart(2, "0");
  const cash = (n) => usd(C.nearest(n, C.den));
  const count = (n) => {
    const rounded = C.nearest(n * 100n, C.den);
    if (rounded === 0n && n > 0n) return "<0.01";
    return (
      fmt(rounded / 100n) +
      (rounded % 100n === 0n
        ? ""
        : ("." + String(rounded % 100n).padStart(2, "0")).replace(/0$/, ""))
    );
  };
  function source() {
    switch (read("sample")) {
      case "own":
        return B.parse(read("hist"));
      case "tiny":
        return [[10, 1000]];
      default:
        return ARCHIVE[read("cut")][read("month")];
    }
  }
  let output = null,
    observed = null;
  const catchText = {
    missing: t(
      "已加载订单构成。请补填同一批订单的错行数或行准确率。",
      "Mix loaded. Enter the bad lines or clean-line rate from the same orders.",
    ),
    range: t("请检查数量和百分比范围。", "Check counts and percentage ranges."),
    integer: t("行数和订单数请填写整数。", "Use integers for lines and orders."),
    decimal: t("填入完整数字，小数用英文句号。", "Enter numbers with a dot for decimals."),
    precision: t("目标最多保留四位小数。", "Use up to four decimals for the target."),
    oneDecimal: t("报表行准确率最多一位小数。", "Use one decimal at most for the line rate."),
    histogram: t(
      "请按每行两个正整数输入，以半角逗号或制表符分隔。最多 5,000 项。",
      "Use two positive integers per row with a comma or tab. Limit 5,000 rows.",
    ),
    limit: t("总行数最多一亿。", "Limit 100 million underlying lines."),
    impossible: t(
      "这个行数下，任何整数错行数都无法显示该百分比。请核对分母和舍入规则。",
      "No integer error count produces that displayed rate. Check the denominator and rounding rule.",
    ),
    outside: t(
      "实测受影响订单数和报表冲突。请核对去重、时间和统计范围。",
      "Observed orders are incompatible with this report. Check deduplication, period and scope.",
    ),
  };
  function credits() {
    if (!output) return;
    try {
      const [lo, hi] = C.credit(output, observed, read("invoice"), read("weight"));
      put("creditResult", t("示例扣减额 ", "Illustrative credit · ") + range(lo, hi, usd));
    } catch {
      put(
        "creditResult",
        t(
          "请检查金额与权重。金额保留到分，权重 0–100，最多四位小数。",
          "Check fees to cents and weight from 0–100 with up to four decimals.",
        ),
      );
    }
  }
  $("invoice").oninput = credits;
  $("weight").oninput = credits;
  function refresh(reset = false, convert = false) {
    observed = null;
    const sample = read("sample"),
      mode = read("mode"),
      isCount = mode === "count";
    hide("private", sample !== "own");
    hide("preset", sample !== "archive");
    put("errname", isCount ? t("错行数", "Bad lines") : t("行准确率 %", "Clean lines %"));
    $("errors").inputMode = isCount ? "numeric" : "decimal";
    try {
      const hist = source(),
        d = B.normalize(hist);
      put(
        "mixNote",
        t("共 ", "") + fmt(d.orders) + t(" 单，", " orders · ") + fmt(d.lines) + t(" 行", " lines"),
      );
      const ex = Math.floor((d.lines + 500) / 1000);
      if (reset) {
        lastExact = sample === "own" ? null : ex;
        $("errors").value = isCount ? ex : (B.display(d.lines, ex) / 10).toFixed(1);
      }
      if (convert) {
        const last = output;
        if (isCount) {
          const ok = last && last.e0 === last.e1;
          $("errors").value = ok ? last.e0 : "";
          // Restore a previously supplied count only for the same displayed rate.
          if (
            last &&
            last.mode === "shown" &&
            lastExact !== null &&
            B.display(d.lines, lastExact) === last.displayTenths
          )
            $("errors").value = lastExact;
          $("errors").placeholder = ok ? "" : t("需整数", "Exact count");
        } else {
          $("errors").placeholder = "";
          $("errors").value = last ? (last.displayTenths / 10).toFixed(1) : "";
        }
      }
      if (sample === "own" && (reset || read("errors") === "")) {
        $("errors").value = "";
        throw new RangeError("missing");
      }
      const a = B.evaluate({ hist, mode, value: read("errors"), target: read("target") });
      if (isCount) lastExact = a.e0;
      if (read("dedup") !== "") {
        try {
          observed = B.integer(read("dedup"), a.min, a.max);
        } catch {
          throw new RangeError("outside");
        }
      }
      const pct = (n) => {
        const pc = C.nearest(BigInt(a.orders - n) * 1000000n, BigInt(a.orders));
        const val = raw(pc, 4).replace(/0+$/, "").replace(/\.$/, "");
        return val + "%";
      };
      const yes = observed !== null,
        current = yes ? (observed <= a.allow ? "meets" : "misses") : a.status;
      put(
        "caseLabel",
        sample === "archive"
          ? read("month") + " · " + t("假设错行", "Scenario")
          : sample === "tiny"
            ? t("等长示例", "Equal baskets")
            : t("本地汇总", "Local totals"),
      );
      badge("decision", current, yes);
      put("affected", range(a.min, a.max));
      put("effective", t("对应合格率约 ", "Clean orders ≈ ") + range(a.max, a.min, pct));
      list("lineStats", [
        [t("订单数", "Orders"), fmt(a.orders)],
        [t("总行数", "Total lines"), fmt(a.lines)],
        [t("可能错行数", "Possible bad lines"), range(a.e0, a.e1)],
        [t("显示行准确率", "Displayed line rate"), (a.displayTenths / 10).toFixed(1) + "%"],
        [t("目标", "Target"), read("target") + "%"],
        [t("最多允许错单", "Allowed affected orders"), fmt(a.allow)],
        ...(yes
          ? [[t("已知受影响订单", "Observed affected"), fmt(observed) + " · ≈ " + pct(observed)]]
          : []),
      ]);
      const allowed = fmt(a.allow),
        first = fmt(a.allow + 1);
      const advice = yes
        ? t(
            "按你提供的去重计数判断。上面保留了只用报表时的范围。",
            "Verdict uses your distinct count. The range above shows what the report alone could establish.",
          )
        : current === "unresolved"
          ? t(
              "只需补一个数。错行涉及多少张不同订单？最多 " +
                allowed +
                " 单就达标，从 " +
                first +
                " 单起不达标。",
              "Ask for one count. How many distinct orders contain errors? Up to " +
                allowed +
                " pass. Starting at " +
                first +
                ", the check fails.",
            )
          : current === "meets"
            ? t(
                "即使尽量分散错误，也不会超过允许单数。",
                "Even the most dispersed placement is within the allowance.",
              )
            : t(
                "即使把错误都挤在最大的订单里，也会超过允许单数。",
                "Even packing errors into the largest orders exceeds the allowance.",
              );
      put("ask", advice);
      output = a;
      credits();
      hide("error", true);
      hide("result", false);
    } catch (e) {
      output = null;
      hide("result", true);
      hide("error", false);
      if (sample === "own" && e.message !== "missing")
        put(
          "mixNote",
          t("请检查两列订单构成和下方数值。", "Check the order mix and values below."),
        );
      put(
        "error",
        catchText[e.message] || t("输入无法计算。", "Could not calculate these inputs."),
      );
    }
  }
  let lastExact = null;
  for (const key of ["mode", "sample", "month", "cut", "hist", "errors", "target", "dedup"]) {
    $(key).addEventListener($(key).tagName === "SELECT" ? "change" : "input", () => {
      if (key === "hist") $("errors").value = "";
      if (key !== "dedup") $("dedup").value = "";
      if (["month", "sample", "cut", "hist", "errors"].includes(key)) lastExact = null;
      refresh(["sample", "month", "cut"].includes(key), key === "mode");
    });
  }
  $("save").onclick = () => {
    if (output) csv("order-layouts", B.csv(output));
  };
  refresh(true);

  const inputs = [...document.querySelectorAll("[data-cash]")];
  let snapshot = null;
  const label = {
    stay: t("不改", "No change"),
    process: t("改流程", "Process"),
    robot: t("租机器人", "Lease"),
  };
  function fillPresets(k) {
    const numbers = {
      ...C.defaults,
      ...(k === "allPeak"
        ? { daily: "8000", scope: "100", rEffect: "100" }
        : k === "cashHigh"
          ? { rLabor: "26000" }
          : {}),
    };
    for (const [field, value] of Object.entries(numbers)) $("d-" + field).value = value;
    document
      .querySelectorAll(".chip")
      .forEach((x) => x.setAttribute("aria-pressed", x.id === k ? "true" : "false"));
    put(
      "scenario",
      k === "allPeak"
        ? t(
            "极乐观压力测试。假设每天发 8,000 单，错单全在范围内且租机器人能消除全部。",
            "Optimism test. Assume 8,000 orders every day and let the lease prevent every dispatch error.",
          )
        : k === "cashHigh"
          ? t(
              "只把机器人每月实际节约的人工从 12,000 改为 26,000 美元。",
              "Only the lease's monthly labor savings change, from $12,000 to $26,000.",
            )
          : t(
              "假设比较两种可独立替代的改造和维持现状。三个按钮都会重置所有成本输入。",
              "Compare two mutually exclusive changes with doing nothing. Each preset resets all cost inputs.",
            ),
    );
    recalc();
  }
  function compare(x) {
    const fragment = document.createDocumentFragment();
    const max = [1n, abs(x.p.net), abs(x.r.net)].reduce((a, b) => (a > b ? a : b));
    for (const [k, n] of [
      ["stay", 0n],
      ["process", x.p.net],
      ["robot", x.r.net],
    ]) {
      const wrap = document.createElement("div");
      const line = document.createElement("p"),
        title = document.createElement("span"),
        money = document.createElement("strong");
      title.textContent = label[k];
      money.textContent = cash(n);
      line.append(title, money);
      const track = document.createElement("div"),
        bar = document.createElement("i");
      track.className = "track";
      track.setAttribute("aria-hidden", "true");
      bar.className = n >= 0n ? "gain" : "loss";
      bar.style.width = Number((abs(n) * 5000n) / max) / 100 + "%";
      track.append(bar);
      wrap.append(line, track);
      fragment.append(wrap);
    }
    $("compare").replaceChildren(fragment);
  }
  function recalc() {
    const params = Object.fromEntries(
      inputs.map((field) => [field.id.slice(2), field.value.trim()]),
    );
    for (const f of inputs) f.removeAttribute("aria-invalid");
    let x;
    try {
      x = C.evaluate(params);
    } catch (e) {
      snapshot = null;
      const key = e.message;
      const problem = $("d-" + key);
      if (problem) problem.setAttribute("aria-invalid", "true");
      hide("cashResult", true);
      hide("cashError", false);
      const reason = C.usd.includes(key)
        ? t(
            "填写非负美元金额，最多两位小数，最高 1,000 亿。",
            "Use non-negative USD with up to two decimals, maximum 100 billion.",
          )
        : C.rates.includes(key)
          ? t("填写 0 至 100 之间的数字，最多四位小数。", "Use 0 to 100 and at most four decimals.")
          : t("请填范围内的整数 ", "Use an integer in ") +
            (key === "daily" ? "0" : "1") +
            "–" +
            fmt(C.max[key] || 0);
      put("cashError", (problem ? problem.parentElement.textContent.trim() + " · " : "") + reason);
      put("priceNote", t("请先检查输入。", "Check inputs first."));
      return;
    }
    const { p, r, v } = x;
    snapshot = x;
    hide("cashError", true);
    hide("cashResult", false);
    const priceSample =
      v.robots === 15n && v.install === 7000000n && v.rent === 219000n && v.months === 36n;
    put(
      "priceNote",
      priceSample
        ? t(
            "当前租金与实施费沿用下方美国起价示例。货架、料箱等额外费用请另填，示例默认为零。",
            "Rent and implementation use the US reference below. Add racks, totes and other costs. Extras start at zero.",
          )
        : t(
            "自填合同。实施费填总额，改台数不自动改变该金额。未核对厂商起租数量、期限与报价。",
            "Custom contract. Enter the full implementation fee separately. It does not change with robot count. Vendor minimums and prices are not enforced.",
          ),
    );
    put("term", fmt(v.months) + t(" 个月净额", " months · net"));
    put("who", t("净额最高 · ", "Highest net · ") + x.frontRunner.map((k) => label[k]).join(" / "));
    put("gap", (x.gap > 0n ? "+" : "") + cash(x.gap));
    put(
      "vs",
      t("对照为", "Compared with ") +
        (x.bestAlt > 0n ? label.process : label.stay) +
        t(
          "。下方金额为各自相对维持现状的净节约。",
          ". Each bar shows net savings vs. doing nothing.",
        ),
    );
    compare(x);
    const more =
      x.extra === 0n
        ? t("目前的假设已经满足。", "Current inputs meet this threshold.")
        : t("还差 ", "Another ") + usd(x.extra) + t(" / 月。", " per month needed.");
    put(
      "lever",
      t(
        "想追平更好的备选方案，机器人每月至少要真省下 ",
        "To match the better alternative, monthly cash labor savings from the lease must reach ",
      ) +
        usd(x.labor) +
        t(" 人工费。", " ") +
        more,
    );
    list("outcomes", [
      [t("共发出订单", "Orders dispatched"), fmt(x.orders)],
      [t("预计错单", "Expected errors"), count(x.wrong)],
      [t("在处理范围内", "Errors in scope"), count(x.pool)],
      [t("A / B 预计减少", "A / B prevented"), count(p.avoided) + " / " + count(r.avoided)],
      [t("A 总支出", "A · total costs"), usd(p.cost)],
      [t("B 租金和实施费", "B · rent & implementation"), usd(x.rBase)],
      [t("B 总支出", "B · total costs"), usd(r.cost)],
      [
        t("B 仅靠减少错单保本，每单需省", "B · per avoided error to cover costs alone"),
        usd(r.only),
      ],
    ]);
    put(
      "possible",
      t(
        "假设 B 消除全部范围内的错单，其他输入不动。B 的净节约为 ",
        "If B eliminated every in-scope error with other inputs unchanged, its net would be ",
      ) +
        cash(x.bestPossible) +
        (x.bestPossible < x.bestAlt
          ? t("，仍低于更好的备选方案。", " and still below the better alternative.")
          : t("。", ". ")),
    );
  }
  function costCsv() {
    const x = snapshot;
    if (!x) return;
    const rows = [["section", "metric", "value", "unit"]];
    for (const [key, n] of Object.entries(x.v)) {
      const money = C.usd.includes(key),
        rate = C.rates.includes(key);
      rows.push([
        "assumption",
        key,
        raw(n, money ? 2 : rate ? 4 : 0),
        money ? "USD" : rate ? "percent" : "count",
      ]);
    }
    const money = (n) => raw(C.nearest(n, C.den), 2);
    for (const [name, n] of [
      ["orders", x.orders * C.den],
      ["expected_wrong", x.wrong],
      ["in_scope", x.pool],
    ]) {
      rows.push(["term", name, raw(n, 18), "orders"]);
    }
    for (const [name, item] of [
      ["process", x.p],
      ["lease", x.r],
    ]) {
      rows.push([name, "expected_prevented", raw(item.avoided, 18), "orders"]);
      rows.push([name, "gross_error_savings", money(item.gross), "USD"]);
      rows.push([name, "labor_saved", raw(item.wages, 2), "USD"]);
      rows.push([name, "cost", raw(item.cost, 2), "USD"]);
      rows.push([name, "net", money(item.net), "USD"]);
      rows.push([
        name,
        "per_prevented_error_alone",
        item.only === null ? "unreachable" : raw(item.only, 2),
        "USD",
      ]);
    }
    rows.push(["comparison", "lease_minus_best_alternative", money(x.gap), "USD"]);
    rows.push(["comparison", "lease_net_all_in_scope_prevented", money(x.bestPossible), "USD"]);
    rows.push(["comparison", "lease_total_labor_threshold", raw(x.labor, 2), "USD_per_month"]);
    rows.push(["comparison", "lease_extra_labor_required", raw(x.extra, 2), "USD_per_month"]);
    return rows.map((row) => row.join(",")).join("\r\n") + "\r\n";
  }
  $("cashFile").onclick = () => {
    if (snapshot) csv("assumptions-and-comparison", costCsv());
  };
  for (const input of inputs)
    input.addEventListener("input", () => {
      document.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", "false"));
      put(
        "scenario",
        t(
          "已修改假设。选择任一预设会重置此处所有字段。",
          "Edited assumptions. Choosing a preset resets all cost fields.",
        ),
      );
      recalc();
    });
  for (const button of document.querySelectorAll(".chip"))
    button.onclick = () => fillPresets(button.id);
  fillPresets("reset");
  for (const [id, section] of [
    ["printCheck", "check"],
    ["printCost", "cost"],
  ]) {
    $(id).onclick = () => {
      document.body.dataset.print = section;
      window.print();
    };
  }
  window.addEventListener("afterprint", () => delete document.body.dataset.print);
  if (location.protocol === "https:")
    $("locale").href = $("locale").href.replace(/index\.html$/, "");
})();
