"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const zh = document.documentElement.lang === "zh-Hans";
  const t = (a, b) => (zh ? a : b);
  const fmt = (n) => n.toLocaleString("en-US");
  const value = (id) => $(id).value.trim();
  const hide = (id, state = true) => ($(id).hidden = state);
  const put = (id, text) => ($(id).textContent = text);
  const E = Cartons;
  function entries(id, pairs) {
    const fragment = document.createDocumentFragment();
    for (const [title, x] of pairs) {
      const dt = document.createElement("dt"),
        dd = document.createElement("dd");
      dt.textContent = title;
      dd.textContent = x;
      fragment.append(dt, dd);
    }
    $(id).replaceChildren(fragment);
  }
  function carton(x, y, z) {
    // Axonometric projection of a cuboid with its true side ratios.
    const p = 0.86,
      q = 0.37;
    const s = Math.min(415 / ((x + y) * p), 188 / ((x + y) * q + z));
    const orig = [260 + ((y - x) * s * p) / 2, 115 - ((z - (x + y) * q) * s) / 2 - (x + y) * q * s];
    const path = (...points) =>
      points
        .map(([i, j, k]) =>
          [orig[0] + (x * i - y * j) * s * p, orig[1] + ((x * i + y * j) * q + k * z) * s]
            .map((a) => a.toFixed(3))
            .join(","),
        )
        .join(" ");
    const face = (color, ...points) =>
      '<polygon fill="' + color + '" points="' + path(...points) + '"/>';
    const a = [0, 0, 0],
      b = [1, 0, 0],
      c = [1, 1, 0],
      d = [0, 1, 0],
      e = [1, 0, 1],
      f = [1, 1, 1],
      g = [0, 1, 1];
    const t1 = [0, 0.428, 0],
      t2 = [1, 0.428, 0],
      t3 = [1, 0.572, 0],
      t4 = [0, 0.572, 0];
    const t5 = [1, 0.428, 0.5],
      t6 = [1, 0.572, 0.5];
    $("shape").innerHTML =
      '<g stroke="#493623" stroke-width="1.8" stroke-linejoin="round">' +
      face("#d88c4d", d, c, f, g) +
      face("#bf6c3b", b, c, f, e) +
      face("#f2bc78", a, b, c, d) +
      '<g stroke-width=".8" stroke="#885032">' +
      face("#ffe4a5", t1, t2, t3, t4) +
      face("#edb56c", t2, t3, t6, t5) +
      "</g>" +
      face("#fffbec", [0.09, 0.65, 0], [0.26, 0.65, 0], [0.26, 0.94, 0], [0.09, 0.94, 0]) +
      "</g>";
  }
  const statuses = {
    ordinary: t("未触发尺寸条件", "No size trigger"),
    covered: t("原本已达到 50 磅", "Already at least 50 lb"),
    outside: t("超出范围，需另核", "Out of scope"),
    weight: t("实重优先，另核", "Weight first"),
    change: t("需复核", "Requote"),
  };
  const causes = {
    G: t("长度加围长", "Length + girth"),
    L: t("长度", "Length"),
    W: t("宽度", "Width"),
    C: t("体积", "Volume"),
  };
  const presets = {
    long: [49, 10, 8, 12],
    thin: [49, 11, 11, 12],
    thick: [49, 12, 12, 12],
    flat: [32, 30, 7, 9],
    big: [60, 30, 20, 8],
  };
  const fields = ["len", "wid", "hgt", "mass"];
  const problem = {
    number: t(
      "用正数，小数点用英文句号。件数为整数。",
      "Use positive numbers and a dot for decimals. Quantity is a whole number.",
    ),
    precision: t(
      "数量、除数用整数。报价最多两位小数，测量最多八位。",
      "Use integers for units and divisor, up to two decimals for USD, eight for measurements.",
    ),
    range: t(
      "除数 1–1,000，测量值大于 0 且不超过 50,000。每行件数 1–1,000,000，报价 0–1,000,000。",
      "Divisor 1–1,000. Measurements above zero through 50,000. Quantity 1–1,000,000. Quotes 0–1,000,000.",
    ),
    columns: t(
      "只接受 5、7 或 8 列。不包含标识、引号或单位。",
      "Use 5, 7 or 8 columns. No identifiers, quotation marks or unit labels.",
    ),
    bridge: t("填第 8 列时需要同时提供第 6、7 列。", "Column 8 requires both columns 6 and 7."),
    limit: t("最多 10,000 行，1,500,000 字符。", "Limit 10,000 rows and 1,500,000 characters."),
    empty: t("请粘贴一批汇总数据，或重新加载示例。", "Paste carton counts or reload the sample."),
  };
  function refresh() {
    let v;
    try {
      v = E.evaluate(
        fields.slice(0, 3).map(value),
        value("mass"),
        value("units") === "metric",
        value("divisor"),
      );
    } catch (e) {
      hide("singleError", false);
      hide("singleContent");
      put("singleError", problem[e.message] || problem.number);
      put("inchLabel", t("检查输入", "Check inputs"));
      for (const k of ["before", "after", "delta"]) put(k, "—");
      $("shape").replaceChildren();
      return;
    }
    hide("singleError");
    hide("singleContent", false);
    const { l, w, h, pounds, status, tags, low, high, delta } = v;
    carton(l, w, h);
    put("inchLabel", [l, w, h].join(" × ") + " in");
    put("before", low === null ? "—" : low + " lb");
    put("after", high === null ? "—" : high + " lb");
    put("delta", low === null ? statuses[status] : (delta > 0 ? "+" : "") + delta + " lb");
    put(
      "outcome",
      statuses[status] + (delta ? t(" · 每件多计 ", " · Extra ") + delta + " lb" : ""),
    );
    entries("math", [
      [t("长度加围长", "Length + girth"), fmt(v.girth) + " in"],
      [t("体积", "Volume"), fmt(v.volume) + " in³"],
      [
        t("尺寸条件", "Dimension tests"),
        [...tags].map((k) => causes[k]).join(" / ") || t("无", "None"),
      ],
      [t("实重进位", "Rounded weight"), fmt(pounds) + " lb"],
      [t("体积重", "Dimensional weight"), fmt(v.shape) + " lb"],
      [t("两者取大", "Larger value"), fmt(v.base) + " lb"],
      [t("下限变化的影响", "Floor impact"), low === null ? "—" : low + " → " + high + " lb"],
    ]);
    let message;
    if (status === "outside")
      message = t(
        "该箱超出本模型的尺寸或重量范围。另核大件规则、承运限制和服务。",
        "This parcel exceeds an assumed size or weight bound. Check large-package rules, maximums and service.",
      );
    if (status === "ordinary")
      message = t(
        "四项尺寸测试均未触发。请另查包装、特殊服务和其他费用。",
        "No dimension flag here. Check packaging, service exceptions and separate charges.",
      );
    if (status === "weight")
      message = t(
        "实重超过 50 磅。这个情景将重量分支优先，费用需另核。",
        "Actual weight exceeds 50 lb. This scenario gives weight precedence. Check charges separately.",
      );
    if (status === "covered")
      message = t(
        "即使触发尺寸条件，原本用于计价的重量也已达到或超过 50 磅。基础价或附加费仍可能变化。",
        "Size tests apply, but natural weight already reaches 50 lb. Base prices and fees can still change.",
      );
    if (status === "change") {
      const edits = E.fit(v);
      const best = edits[0];
      if (!best)
        message = t(
          "无法仅改一边消除所有尺寸标记。",
          "No single-side change clears every dimension test.",
        );
      else {
        const axis = t(["最长边", "第二边", "最短边"], ["longest", "middle", "shortest"])[best.i];
        const cm = ((best.cap * 254) / 100).toFixed(2);
        message = t(
          "如果能重新设计外箱，试验把目前的" +
            axis +
            "从进位后的 " +
            best.initial +
            " 英寸改到实际不超过 " +
            best.cap +
            " 英寸（" +
            cm +
            " 厘米），其他两边不动。这能让本例不再触发四项尺寸条件。",
          "One redesign to test. Reduce the current " +
            axis +
            " side from " +
            best.initial +
            " rounded inches to an actual maximum of " +
            best.cap +
            " in (" +
            cm +
            " cm), keeping the other sides fixed. This clears all four size tests in this scenario.",
        );
      }
    }
    put("cap", message);
  }
  function reset(id) {
    $("units").value = "us";
    $("divisor").value = "139";
    fields.forEach((k, j) => ($(k).value = presets[id][j]));
    for (const k of Object.keys(presets)) $(k).setAttribute("aria-pressed", String(k === id));
    refresh();
  }
  for (const key of [...fields, "units", "divisor"])
    $(key).oninput = () => {
      for (const k of Object.keys(presets)) $(k).setAttribute("aria-pressed", "false");
      refresh();
    };
  for (const k of Object.keys(presets)) $(k).onclick = () => reset(k);
  reset("long");

  let file = null;
  function batch() {
    file = null;
    let rows;
    try {
      rows = E.parse($("sheet").value, value("bulkUnit") === "metric", value("bulkDiv"));
    } catch (e) {
      hide("bulkError", false);
      hide("bulkContent");
      hide("tableBlock");
      $("lines").replaceChildren();
      put(
        "bulkError",
        (e.line ? t("第 " + e.line + " 行 · ", "Row " + e.line + " · ") : "") +
          (problem[e.message] || problem.number),
      );
      return;
    }
    hide("bulkError");
    hide("bulkContent", false);
    hide("tableBlock", false);
    const x = E.total(rows);
    file = E.output(rows, value("bulkDiv"));
    const sample = value("sheet") === EXAMPLE;
    put("origin", sample ? t("示例 · 虚构金额", "Sample quotes") : t("本地输入", "Local data"));
    put("nrows", fmt(rows.length) + t(" 行 · ", " rows · ") + fmt(x.count) + t(" 件", " units"));
    put("reprice", fmt(x.change) + " / " + fmt(x.count));
    put(
      "summed",
      t("逐件合计多计 ", "Extra pounds summed per parcel · ") + fmt(x.summedPounds) + " lb",
    );
    entries(
      "totals",
      [
        ["covered", x.covered],
        ["ordinary", x.ordinary],
        ["outside", x.outside],
        ["weight", x.weight],
      ].map(([k, n]) => [statuses[k], fmt(n)]),
    );
    const dollars = E.dollars(x.difference);
    const msg = x.priced
      ? t(
          "有两份报价的受影响件共 " + fmt(x.priced) + " 件，差额合计 " + dollars + " 美元。",
          "Quote difference for " +
            fmt(x.priced) +
            " affected units with both prices · $" +
            dollars +
            ". ",
        )
      : t("没有受影响且同时提供两份报价的件。", "No affected unit has a pair of quotes. ");
    put(
      "diff",
      msg +
        (x.change > x.priced
          ? t(
              "另有 " + fmt(x.change - x.priced) + " 件待询价，未计入差额。",
              fmt(x.change - x.priced) +
                " more affected units need quotes and are excluded from the subtotal.",
            )
          : t("只统计重量发生变化的行。", "Only affected rows count.")),
    );
    const view = value("ranking");
    const split = E.separate(rows);
    const poundsFirst = E.ranked(rows),
      cash = E.ranked(rows, "money");
    const sorted =
      view === "money" ? cash : view === "weight" ? poundsFirst : E.ranked(rows, "missing");
    hide("bridgeStats", !split.known);
    put(
      "coverage",
      t(
        "受影响的 " +
          fmt(x.change) +
          " 件中，" +
          fmt(split.known) +
          " 件三价齐全，" +
          fmt(split.need) +
          " 件缺价，未参与拆分。只在第 7、8 列仅计费重量不同的前提下成立。",
        fmt(split.known) +
          " of " +
          fmt(x.change) +
          " affected units have all three prices. " +
          fmt(split.need) +
          " excluded for missing prices. Columns 7 and 8 must differ only in billed weight.",
      ),
    );
    put("effect", E.dollars(split.floor));
    put("rest", E.dollars(split.other));
    put("net", E.dollars(split.net));
    const biggest = cash[0],
      most = poundsFirst[0];
    let guide = t(
      "可先按多计总磅数补齐三价，缺价不会被当作零。",
      "Use extra pounds to request missing quotes. Missing costs never count as zero.",
    );
    if (!x.change)
      guide = t(
        "没有因这项下限多计磅数的行。仍需查看需单核的货。",
        "No row gains billed pounds from this floor. Check out-of-scope units separately.",
      );
    else if (biggest) {
      guide = t(
        "按总磅数，先看第 " +
          most.row +
          " 行。三价齐全的行中，按下限影响从大到小排，首行是第 " +
          biggest.row +
          " 行，差额 " +
          E.dollars(biggest.floorCost) +
          " 美元。",
        "Most added pounds at row " +
          most.row +
          ". Among complete rows, the largest signed floor effect is at row " +
          biggest.row +
          " ($" +
          E.dollars(biggest.floorCost) +
          "). ",
      );
      if (split.negative)
        guide += t(
          "有 " + fmt(split.negative) + " 件下限影响为负，先核实价格、折扣和服务是否一致。",
          fmt(split.negative) +
            " units have a negative effect. Verify rates, discounts and service.",
        );
      if (split.need)
        guide += t("补齐缺价后排名可能改变。", "Missing prices could change the ranking.");
    }
    put("priority", guide);
    const preview = sorted.slice(0, 60);
    put(
      "sort",
      t(
        "当前视图显示 " +
          preview.length +
          " / " +
          sorted.length +
          " 行。下载仍包含全部输入行，保留原顺序。",
        "Showing " +
          preview.length +
          " / " +
          sorted.length +
          " rows in this view. CSV keeps all rows in original order.",
      ),
    );
    const fragment = document.createDocumentFragment();
    for (const r of preview) {
      const tr = document.createElement("tr");
      const data = [
        r.row,
        fmt(r.qty),
        [r.l, r.w, r.h].join(" × "),
        statuses[r.status] + (r.tags ? " · " + r.tags : ""),
        r.low ?? "—",
        r.high ?? "—",
        r.status === "outside" ? "—" : r.delta,
        r.floorCost === null ? "—" : E.dollars(r.floorCost),
        r.status === "change" && r.diff !== null ? E.dollars(r.diff) : "—",
      ];
      for (const [i, cell] of data.entries()) {
        const c = document.createElement(i === 0 ? "th" : "td");
        if (i === 0) c.scope = "row";
        c.textContent = cell;
        tr.append(c);
      }
      tr.className = r.status;
      fragment.append(tr);
    }
    $("lines").replaceChildren(fragment);
  }
  let request = 0;
  const help = $("importInfo").textContent;
  function edit() {
    request++;
    put("importInfo", help);
    batch();
  }
  for (const key of ["sheet", "bulkUnit", "bulkDiv"]) $(key).oninput = edit;
  $("ranking").onchange = batch;
  $("choose").onclick = () => $("local").click();
  $("local").onchange = async () => {
    const data = $("local").files[0];
    $("local").value = "";
    if (!data) return;
    const version = ++request;
    file = null;
    hide("tableBlock");
    hide("bulkContent");
    hide("bulkError");
    put("importInfo", t("正在本地读取…", "Reading locally…"));
    try {
      if (data.size > 1500000) throw new Error();
      const content = new TextDecoder("utf-8", { fatal: true }).decode(await data.arrayBuffer());
      if (version !== request) return;
      if (content.includes("\0")) throw new Error();
      $("sheet").value = content;
      batch();
      put(
        "importInfo",
        t("已在本机读取，请核对单位和除数。", "Read locally. Check units and divisor."),
      );
    } catch {
      if (version !== request) return;
      $("sheet").value = "";
      $("lines").replaceChildren();
      put(
        "importInfo",
        t(
          "文件未导入。请检查 UTF-8 编码和 1.5 MB 大小限制。",
          "Import failed. Check UTF-8 and the 1.5 MB size limit.",
        ),
      );
      put(
        "bulkError",
        t("请重新选择文件或粘贴汇总数。", "Select a file or paste the counts again."),
      );
      hide("bulkError", false);
    }
  };
  $("example").onclick = () => {
    $("sheet").value = EXAMPLE;
    $("bulkUnit").value = "us";
    $("bulkDiv").value = 139;
    $("ranking").value = "weight";
    edit();
  };
  $("clear").onclick = () => {
    $("sheet").value = "";
    edit();
    $("sheet").focus();
  };
  $("export").onclick = () => {
    if (!file) return;
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([file], { type: "text/csv;charset=utf-8" }));
    link.href = url;
    link.download = "carton-screen.csv";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  batch();
  if (location.protocol === "https:")
    for (const a of [$("locale"), document.querySelector(".logo")])
      a.href = a.href.replace(/index\.html$/, "");
})();
