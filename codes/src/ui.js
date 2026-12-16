(() => {
  "use strict";
  const zh = document.documentElement.lang.startsWith("zh"),
    t = (a, b) => (zh ? a : b);
  const $ = (s) => document.getElementById(s);
  const n = (s) => Number(s).toLocaleString("en-US");
  const story = $STORY,
    seed = $DEMO,
    engine = $WORKER;
  const cleanCopy = "<!DOCTYPE html>\n" + document.documentElement.outerHTML;
  function el(tag, text, cls) {
    const x = document.createElement(tag);
    if (text != null) x.textContent = text;
    if (cls) x.className = cls;
    return x;
  }
  function linkButton(text, task, cls = "under") {
    const b = el("button", text, cls);
    b.type = "button";
    b.onclick = task;
    return b;
  }
  function opt(v, label) {
    const o = el("option", label);
    o.value = v;
    return o;
  }
  function table(headers, rows) {
    const content = el("table"),
      head = el("thead"),
      h = el("tr"),
      body = el("tbody");
    for (const title of headers) {
      const th = el("th", title);
      th.scope = "col";
      h.append(th);
    }
    head.append(h);
    for (const row of rows) {
      const tr = el("tr");
      for (const [i, item] of row.entries()) {
        const td = el("td");
        td.dataset.name = headers[i];
        td.append(item ?? "");
        tr.append(td);
      }
      body.append(tr);
    }
    content.append(head, body);
    return content;
  }
  function list(host, name, cols, rows) {
    const wrap = el("div", null, "tableScroll");
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-label", name);
    wrap.tabIndex = 0;
    wrap.append(table(cols, rows));
    host.replaceChildren(wrap);
  }
  list(
    $("months"),
    t("按月核对", "Monthly check"),
    t(
      ["月份", "订单件数", "拣货件数", "可匹配件数", "整批对上", "总批次"],
      ["Month", "Orders · units", "Picks · units", "Units matched", "Whole batches", "Batches"],
    ),
    $MONTHS.map((r) => [
      zh ? r.month + " 月" : ["July", "August", "September", "October"][r.month - 7],
      n(r.left),
      n(r.right),
      n(r.initial) + " → " + n(r.after),
      n(r.full_before) + " → " + n(r.full_after),
      n(r.union_batches),
    ]),
  );
  function trial() {
    const mask = [1, 2, 4].reduce((m, k) => m + ($("s" + k).checked ? k : 0), 0);
    const [hit, whole, plus, minus, more, lost] = story.states[mask];
    $("shoeCode").textContent = mask & 2 ? (mask & 1 ? "10.5" : "21.5") : mask & 1 ? "10.5" : "105";
    for (const [id, q] of Object.entries({ hit, whole, plus, minus })) $(id).textContent = n(q);
    const percent = (k) => (100 * k) / story.b + "%";
    $("base").setAttribute("width", percent(story.states[0][0] - minus));
    $("more").setAttribute("x", percent(story.states[0][0] - minus));
    $("more").setAttribute("width", percent(plus));
    $("loss").setAttribute("x", percent(hit));
    $("loss").setAttribute("width", percent(minus));
    let msg =
      mask === 0
        ? t(
            "试试第一条。两边同批、同款、同码的件数，能多对上多少？",
            "Try the first switch. How many more units will match within a batch and style?",
          )
        : mask & 2
          ? t(
              "215 原本就能对上 215.0。多改这一条，丢了 40 件，拆散了 3 个原本对上的批次。",
              "215 already matched 215.0. Adding this guess loses 40 units and breaks 3 batches.",
            )
          : mask === 5
            ? t(
                "拣货侧全部对上，订单侧仍多 3,427 件。还有 645 批需要核对。",
                "Every pick unit matches. Orders still have 3,427 extra units across 645 batches.",
              )
            : mask === 1
              ? t(
                  "新对上 8,287 件，整批对齐的多了 260 批。把第二条也打开试试。",
                  "8,287 more units and 260 more complete batches. Try adding the second switch.",
                )
              : t(
                  "另 8 组多对上 16,350 件。再加 105 这一组，能一起补齐许多批次。",
                  "These eight recover 16,350 matches. Try adding 105 to complete more batches.",
                );
    $("storyNote").textContent = msg;
    $("storyNote").classList.toggle("warn", !!(mask & 2));
  }
  for (const k of [1, 2, 4]) $("s" + k).onchange = trial;
  $("storyReset").onclick = () => {
    for (const k of [1, 2, 4]) $("s" + k).checked = false;
    trial();
  };
  trial();
  list(
    $("votes"),
    t("训练样本", "Training evidence"),
    t(["左码", "右码", "批次", "款号数"], ["From", "To", "Batches", "Styles"]),
    story.pairs.map((p) => [p[0], p[1], n(p[2]), n(p[3])]),
  );
  function download(blob, name) {
    const a = el("a"),
      url = URL.createObjectURL(blob);
    a.download = name;
    a.href = url;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  $("offline").onclick = () =>
    download(
      new Blob([cleanCopy], { type: "text/html;charset=utf-8" }),
      "one-decimal-" + t("zh", "en") + ".html",
    );
  for (const [btn, k] of [
    ["sampleA", "orders"],
    ["sampleB", "picks"],
  ]) {
    $(btn).onclick = () =>
      download(
        new Blob(["\ufeff", seed[k]], { type: "text/csv;charset=utf-8" }),
        "sample-" + k + ".csv",
      );
  }
  const aliases = {
    batch: [
      "batch",
      "batchid",
      "batchnumber",
      "wavenumber",
      "wave",
      "waveid",
      "batchno",
      "order",
      "orderid",
      "ordernumber",
      "orderno",
      "shipmentid",
      "批号",
      "批次号",
      "批次",
      "波次号",
      "订单编号",
      "订单号",
      "订单",
      "出库单号",
      "单号",
    ],
    code: [
      "sizeus",
      "size",
      "sku",
      "productsku",
      "prodsku",
      "productcode",
      "skuid",
      "idcode",
      "itemsku",
      "code",
      "编码",
      "商品编号",
      "货号编码",
      "货品编码",
      "商家编码",
      "商品编码",
      "尺码",
      "规格",
      "规格编码",
      "仓库sku",
      "商品sku",
      "平台sku",
    ],
    style: [
      "style",
      "styleid",
      "referencenumber",
      "reference",
      "parent",
      "parentcode",
      "stylecode",
      "ref",
      "model",
      "family",
      "styleno",
      "款号",
      "款式",
      "货号",
      "型号",
      "款式编码",
      "父sku",
      "商品款号",
    ],
    qty: [
      "qty",
      "prodqty",
      "quantity",
      "units",
      "count",
      "quantityunits",
      "quantitytopickunits",
      "orderqty",
      "pickqty",
      "数量",
      "件数",
      "数量件",
      "实发数量",
      "商品数量",
      "拣货数量",
      "应拣数量",
      "需求数量",
      "下单数量",
    ],
    date: [
      "day",
      "date",
      "created",
      "orderdate",
      "creationdate",
      "createdat",
      "timestamp",
      "日期",
      "创建时间",
      "下单时间",
      "订单日期",
      "创建日期",
      "时间",
    ],
  };
  const fields = {
    batch: t("订单或批次", "Order or batch"),
    code: t("对照编码", "Code"),
    style: t("款号（可选）", "Style (optional)"),
    qty: t("件数", "Quantity"),
    date: t("日期", "Date"),
  };
  function guess(header, k) {
    const h = header.map((s) => s.toLowerCase().replace(/[\s_.\-()（）]/gu, ""));
    for (const key of aliases[k]) {
      const i = h.indexOf(key);
      if (i >= 0 && i === h.lastIndexOf(key)) return i;
    }
    return -1;
  }
  const state = {
    file: {},
    panel: {},
    book: null,
    worker: null,
    data: null,
    active: [],
    page: 0,
    busy: false,
    sample: false,
  };
  const names = { L: t("左表", "Left"), R: t("右表", "Right") };
  const problems = {
    localRead: t(
      "未能读取这份文件。确认已保存到本机，然后重新选择。",
      "Could not read this file. Save a local copy and select it again.",
    ),
    type: t("请选择 CSV、TSV、TXT 或 XLSX。", "Choose a CSV, TSV, TXT or XLSX file."),
    size: t(
      "文件为空或超过 32 MiB，请分成成对的完整批次。",
      "Empty file or more than 32 MiB. Split by whole batches on both sides.",
    ),
    extent: t(
      "表格太宽、行数或展开体积过大。只保留核对列，按整批拆分再试。",
      "The table is too large or wide. Keep the necessary columns and split by whole batches.",
    ),
    empty: t("至少需要一行表头和一行数据。", "Include headers and at least one data row."),
    header: t(
      "请让首行直接列出每列名称，不要空白列名或公式。",
      "Use a header row with a name for each column, without blanks or formulas.",
    ),
    width: t("记录比表头多出字段。", "A record has more fields than the header."),
    csv: t("引号不成对或分隔符有误。", "Check quotes and separators."),
    encoding: t(
      "无法读取字符。试选 GB18030、Windows-1252，或导出 UTF-8。",
      "Try GB18030, Windows-1252 or export as UTF-8.",
    ),
    xlsx: t(
      "请用普通 XLSX 值表或导出 CSV。不支持加密或特殊工作簿。",
      "Use a plain XLSX file with values or export a CSV. Protected and specialized books are unsupported.",
    ),
    base1904: t(
      "请把 1904 日期系统的工作簿导出为 CSV。",
      "Use CSV for a workbook with the 1904 date system.",
    ),
    merged: t(
      "包含合并单元格，请另存一张干净的值表。",
      "Unmerge cells and save a clean table of values.",
    ),
    number: t(
      "标识过长或以科学计数法保存。请从原系统按文本导出。",
      "Long numeric ID or exponent format. Export IDs as text from the original system.",
    ),
    formula: t(
      "所选列有公式，请核对后粘贴为值。",
      "A selected cell contains a formula. Verify and paste values before checking.",
    ),
    badCell: t(
      "所选列含无效单元格，请核对原表。",
      "A selected cell contains an error. Check the source file.",
    ),
    map: t("请为每项选一个不同的列。", "Choose a distinct column for each required field."),
    style: t("款号应两边都选，或两边都留空。", "Choose style on both sides or neither."),
    badId: t(
      "检查空白标识、控制符或超过 160 个字符的标识。",
      "Look for missing IDs, control characters or IDs over 160 characters.",
    ),
    quantity: t(
      "件数须为 0 至 10 亿的整数，不带千分位符号。",
      "Use whole quantities between zero and one billion without thousands separators.",
    ),
    emptyQty: t("没有正件数可供核对。", "No positive quantities to compare."),
    date: t(
      "请核对左表日期格式。Excel 数字日期需选择序号。",
      "Check the left date format. Use serial mode for numeric dates in Excel.",
    ),
    days: t(
      "一个批次包含不同日期。请用唯一批次号与单一日期，或切换到按编号分组。",
      "An ID spans dates. Use one date per batch or switch to the ID split.",
    ),
    cut: t("请选择检查开始日期。", "Choose a start date."),
    noTrain: t(
      "没有可用于找规律的早期批次，请调整日期或加入更多记录。",
      "No batches to learn from. Adjust the date or include more records.",
    ),
    noTest: t(
      "没有检查批次。请调整日期、加入更多记录或载入规则检查全部。",
      "No batches to test. Adjust the date, include more records or load saved rules.",
    ),
    choose: t("请先放入左右两份文件。", "Choose both files first."),
    badBook: t(
      "规则文件与当前设置不符。请使用本页保存的原始 JSON，并核对款号选项。",
      "Use a rules JSON saved here. Check that the style mapping matches its settings.",
    ),
    nothing: t("请先选择要保存的候选。", "Choose at least one pair to save."),
    many: t(
      "候选超过 3,000 对，请先按独立仓库或商品线拆分。",
      "Over 3,000 pairs. Split by independent warehouse or product line.",
    ),
    hugeExport: t("明细过大，请缩小导出范围。", "Too many details. Narrow the filter."),
    problem: t(
      "核对未完成。请清空，再尝试较小的值表。",
      "Could not complete the check. Clear and try a smaller table of values.",
    ),
  };
  function alertBox(detail, side) {
    const [kind, a, b, c] = detail || [];
    const where = names[a] || names[side] || "";
    const rec = names[a] ? b : typeof a === "number" ? a : null;
    const prefix = [where, rec ? t("记录 " + n(rec), "Record " + n(rec)) : "", fields[c] || ""]
      .filter(Boolean)
      .join(" · ");
    $("failure").textContent = (prefix ? prefix + " — " : "") + (problems[kind] || problems.problem);
    $("failure").hidden = false;
    $("status").textContent = "";
    $("failure").focus();
  }
  function invalidate() {
    $("status").textContent = "";
    $("failure").hidden = true;
    $("report").hidden = true;
    state.data = null;
    state.active = [];
    state.page = 0;
    for (const id of [
      "cases",
      "proposals",
      "balance",
      "processing",
      "trace",
      "pairPages",
      "caseHint",
      "split",
      "choiceNote",
    ])
      $(id).replaceChildren();
  }
  function lock(v) {
    state.busy = v;
    document.body.classList.toggle("busy", v);
    for (const host of [
      $("tables"),
      $("report"),
      document.querySelector(".settings"),
      $("run"),
      $("demo"),
      $("demoTop"),
    ])
      host.inert = v;
  }
  async function request(m, done) {
    if (state.busy) return;
    lock(true);
    $("failure").hidden = true;
    $("status").textContent = t("在本机核对中…", "Checking locally…");
    try {
      if (!state.worker) {
        const url = URL.createObjectURL(new Blob([engine], { type: "text/javascript" }));
        state.worker = new Worker(url);
        URL.revokeObjectURL(url);
      }
      const worker = state.worker;
      const send = [];
      if (m.file) {
        const file = m.file;
        if (!file.size || file.size > (m.op === "book" ? 1000000 : 33554432)) {
          lock(false);
          alertBox([m.op === "book" ? "badBook" : "size"], m.side);
          return;
        }
        try {
          const bytes = await file.arrayBuffer();
          if (state.worker !== worker) return;
          send.push(bytes);
          m.file = { size: file.size, name: file.name, bytes };
        } catch {
          if (state.worker === worker) {
            lock(false);
            alertBox(["localRead"], m.side);
          }
          return;
        }
      }
      worker.onmessage = ({ data }) => {
        if (state.worker !== worker) return;
        lock(false);
        $("status").textContent = "";
        if (data.error) {
          if (data.sheets && m.side) {
            const panel = $("page" + m.side);
            panel.replaceChildren(...data.sheets.map((v, i) => opt(i, v)));
            panel.value = String(data.sheet);
            $("pageBox" + m.side).hidden = false;
          }
          alertBox(data.error, m.side);
        } else {
          if (data.download) data.blob = new Blob([data.download], { type: data.type });
          done(data);
        }
      };
      worker.onerror = () => {
        if (state.worker !== worker) return;
        clear();
        alertBox(["problem"]);
      };
      worker.postMessage(m, send);
    } catch {
      clear();
      alertBox(["problem"]);
    }
  }
  function optionMode() {
    const mode = $("mode").value;
    $("dayOpts").hidden = mode !== "date";
    $("bookOpts").hidden = mode !== "book";
    for (const k of ["trim", "dot"]) $(k).disabled = mode === "book";
    if (mode === "book" && state.book) for (const k of ["trim", "dot"]) $(k).checked = state.book[k];
    $("modeNote").textContent =
      mode === "date"
        ? t(
            "日期取左表当日。整批放在同一侧。找不到左表日期的纯右批次会单列，不参加检查。",
            "Date comes from the left. Each batch must have one day. Right-only IDs with no left date are counted separately.",
          )
        : mode === "hash"
          ? t(
              "同一编号只在一组。按编号稳定分组，检查组只用来模拟规则效果，不代表更晚的订单。",
              "An ID always stays in one group. The held-out IDs test the trial pairs, regardless of time.",
            )
          : t(
              "规则文件只在本机读取。沿用保存时的款号与格式设置，新数据出现旧码冲突时默认不选。",
              "Saved rules remain local. Match the saved style and format settings. Conflicted pairs start unchecked.",
            );
    const dt = $("mapLdate");
    if (dt) dt.parentElement.hidden = mode !== "date";
  }
  function resetSide(s) {
    state.file[s] = null;
    state.panel[s] = null;
    $("file" + s).value = "";
    $("page" + s).replaceChildren();
    $("enc" + s).value = "auto";
    $("zone" + s).classList.remove("loaded");
    $("who" + s).textContent = t("放入文件，或点此选择", "Drop a file or browse");
    $("format" + s).textContent = "XLSX · CSV · TSV / 32 MiB";
    $("map" + s).hidden = true;
    $("map" + s).replaceChildren();
    $("pageBox" + s).hidden = true;
    $("encBox" + s).hidden = false;
  }
  function clear() {
    state.worker?.terminate();
    state.worker = null;
    lock(false);
    invalidate();
    for (const s of ["L", "R"]) resetSide(s);
    state.sample = false;
    $("sampleAlert").hidden = true;
    state.book = null;
    $("book").value = "";
    $("bookState").textContent = "";
    $("mode").value = "hash";
    $("cut").value = "";
    $("format").value = "ymd";
    for (const k of ["dot", "trim"]) $(k).checked = false;
    optionMode();
  }
  function fill(s, info, name) {
    state.panel[s] = info;
    $("who" + s).textContent = name;
    $("zone" + s).classList.add("loaded");
    const note = [n(info.n) + t(" 行", " rows"), info.header.length + t(" 列", " columns"), info.enc];
    if (info.hidden) note.push(n(info.hidden) + t(" 隐藏行", " hidden rows"));
    if (info.formulas) note.push(n(info.formulas) + t(" 公式或错误单元格", " formula or error cells"));
    $("format" + s).textContent = note.filter(Boolean).join(" · ");
    $("encBox" + s).hidden = state.sample || info.sheets.length > 0;
    $("pageBox" + s).hidden = info.sheets.length < 2;
    $("page" + s).replaceChildren(...info.sheets.map((v, i) => opt(i, v)));
    $("page" + s).value = String(info.sheet);
    const target = $("map" + s);
    target.replaceChildren();
    target.hidden = false;
    for (const field of ["batch", "code", "qty", "style", ...(s === "L" ? ["date"] : [])]) {
      const label = el("label"),
        sel = el("select"),
        example = el("small");
      sel.id = "map" + s + field;
      label.htmlFor = sel.id;
      sel.setAttribute("aria-label", names[s] + " · " + fields[field]);
      sel.append(opt(-1, field === "style" ? t("不使用", "None") : t("请选择", "Choose column")));
      info.header.forEach((title, j) => sel.append(opt(j, j + 1 + " · " + title)));
      sel.value = String(guess(info.header, field));
      function sample() {
        const c = Number(sel.value);
        example.textContent = c < 0 ? "" : info.examples.map((r) => r[c] || "—").join("  ·  ");
        example.hidden = c < 0;
      }
      sel.onchange = () => {
        invalidate();
        sample();
      };
      sample();
      label.append(el("span", fields[field]), sel, example);
      target.append(label);
    }
    optionMode();
  }
  function upload(s, file, sheet = 0) {
    if (!file || state.busy) return;
    if (state.sample) clear();
    invalidate();
    state.file[s] = file;
    state.panel[s] = null;
    $("who" + s).textContent = file.name;
    $("format" + s).textContent = t("等待读取", "Waiting for input");
    $("map" + s).hidden = true;
    $("map" + s).replaceChildren();
    $("zone" + s).classList.remove("loaded");
    $("encBox" + s).hidden = /\.xlsx$/i.test(file.name);
    $("pageBox" + s).hidden = true;
    request({ op: "load", side: s, file, sheet, enc: $("enc" + s).value }, (r) => {
      fill(s, r.table, file.name);
      $("status").textContent =
        names[s] +
        " · " +
        n(r.table.n) +
        t(" 行已读取。请核对列名与样本。", " rows loaded. Check headings and samples.");
    });
  }
  for (const s of ["L", "R"]) {
    const input = $("file" + s),
      zone = $("zone" + s);
    input.onchange = () => {
      const f = input.files[0];
      input.value = "";
      upload(s, f);
    };
    $("enc" + s).onchange = () => upload(s, state.file[s]);
    $("page" + s).onchange = () => upload(s, state.file[s], Number($("page" + s).value));
    zone.ondragover = (e) => {
      e.preventDefault();
      zone.classList.add("drag");
    };
    zone.ondragleave = () => zone.classList.remove("drag");
    zone.ondrop = (e) => {
      e.preventDefault();
      zone.classList.remove("drag");
      if (e.dataTransfer.files.length !== 1) {
        alertBox(["choose"], s);
        return;
      }
      upload(s, e.dataTransfer.files[0]);
    };
  }
  for (const action of ["dragover", "drop"])
    document.addEventListener(action, (e) => e.preventDefault());
  function columns(s) {
    const result = {};
    for (const k of Object.keys(fields)) result[k] = Number($("map" + s + k)?.value ?? -1);
    return result;
  }
  $("book").onchange = () => {
    const file = $("book").files[0];
    state.book = null;
    invalidate();
    $("bookState").textContent = "";
    if (!file) return;
    request({ op: "book", file }, (info) => {
      state.book = info;
      $("bookState").textContent =
        n(info.n) +
        t(" 对 · ", " pairs · ") +
        (info.style ? t("须选择款号", "Use style") : t("不选款号", "No style"));
      optionMode();
    });
  };
  for (const k of ["mode", "cut", "format", "trim", "dot"])
    $(k).onchange = () => {
      invalidate();
      optionMode();
    };
  $("clear").onclick = () => {
    clear();
    $("status").textContent = t("已清空两张表和规则。", "Cleared files and rules.");
  };
  function act() {
    invalidate();
    if (!state.panel.L || !state.panel.R) return alertBox(["choose"]);
    const ca = columns("L"),
      cb = columns("R");
    if (ca.style < 0 !== cb.style < 0) return alertBox(["style"]);
    const mode = $("mode").value;
    if (mode === "book" && !state.book) return alertBox(["badBook"]);
    const opt = {
      style: ca.style >= 0,
      mode,
      cut: $("cut").value,
      format: $("format").value,
      trim: $("trim").checked,
      dot: $("dot").checked,
    };
    request({ op: "run", ca, cb, opt }, (reply) => {
      state.data = { ...reply, opt };
      state.active = reply.selected.slice();
      render();
      $("reportTitle").focus({ preventScroll: true });
      $("report").scrollIntoView();
    });
  }
  $("run").onclick = act;
  function demo() {
    clear();
    state.sample = true;
    $("sampleAlert").hidden = false;
    $("mode").value = "date";
    $("cut").value = "2026-06-01";
    request({ op: "demo", a: seed.orders, b: seed.picks }, (r) => {
      fill("L", r.a, t("示例 · 订单", "Sample orders"));
      fill("R", r.b, t("示例 · 拣货", "Sample picks"));
      act();
    });
  }
  $("demo").onclick = demo;
  $("demoTop").onclick = demo;
  function detail(main, small, cls) {
    const a = el("div", main, cls);
    if (small) a.append(el("small", small));
    return a;
  }
  function labels(g) {
    const bits = [];
    if (g.trimmed) bits.push(n(g.trimmed) + t(" 个字段去过空格", " trimmed fields"));
    if (g.stripped) bits.push(n(g.stripped) + t(" 行去掉 .0", " rows stripped of .0"));
    if (g.numeric)
      bits.push(t("数字标识按底层值读取，检查前导零", "numeric ID values used, check leading zeros"));
    return (
      n(g.rows) +
      t(" 行，", " rows, ") +
      n(g.units) +
      t(" 件", " units") +
      " · " +
      n(g.zero) +
      t(" 行零件数已略过", " zero rows skipped") +
      " · " +
      n(g.blank) +
      t(" 件缺码", " units missing codes") +
      (bits.length ? " · " + bits.join(" · ") : "")
    );
  }
  function render() {
    const {
      data: { opt, pairs, facts: f },
    } = state;
    $("report").hidden = false;
    const book = opt.mode === "book";
    $("reportTitle").textContent = state.sample
      ? t("示例里有一组陷阱。", "A tempting pair fails the sample.")
      : !f.held
        ? t("检查集没有共同编号。", "No shared IDs in the check set.")
        : book
          ? t("旧规则到了新一批。", "How the saved pairs held up.")
          : pairs.length
            ? t(
                "找到 " + n(pairs.length) + " 组待核候选。",
                "Found " + n(pairs.length) + " possible pairs.",
              )
            : t("没有足够依据建议换码。", "Too little evidence to suggest a change.");
    const split = book
      ? t("载入规则，检查所有有正件数的批次。", "Using saved pairs on all positive-quantity batches. ")
      : t(
          "用 " + n(f.learn) + " 批找规律，另取 " + n(f.trial) + " 批检查。",
          "Learned from " + n(f.learn) + " batches. Checked " + n(f.trial) + " other batches. ",
        );
    $("split").textContent =
      (state.sample
        ? t(
            "虚构练习。A03 原来两边都是 85，试勾 85 → 8.5。 ",
            "Invented sample. A03 uses 85 on both sides. Try 85 → 8.5. ",
          )
        : "") +
      split +
      (opt.mode === "date"
        ? t("检查自 " + opt.cut + " 起的批次。", "Checking since " + opt.cut + ". ")
        : "") +
      (f.unknown
        ? t(
            "另有 " + n(f.unknown) + " 件只在右表，没有日期，未计入。",
            n(f.unknown) + " undated right units excluded. ",
          )
        : "") +
      (f.a.numeric || f.b.numeric
        ? t(" 标识中有数字单元格，请查前导零。", " Numeric ID cells found. Verify leading zeros.")
        : "");
    $("choiceNote").textContent = pairs.length
      ? t(
          "默认勾选参考了本次检查结果，排除没增加匹配和编码冲突的候选。点“全选试算”看原建议的表现。投票和件数都可能被捆绑销售或稳定错发误导，改码前对照商品主档。",
          "The default selection uses check results to skip conflicts and pairs with no gains. Use “Try all” for the original set. Verify the item master. Bundles and repeated errors can produce convincing votes.",
        )
      : t(
          "查看共同的批次和款号是否足够。同一组只能各剩一个编码，且件数相同才能投票。仍可检查原始差额。",
          "Check for shared IDs and styles. One equal-quantity residual code on each side is needed for a vote. The original differences remain available.",
        );
    $("processing").replaceChildren(
      el("p", names.L + " · " + labels(f.a)),
      el("p", names.R + " · " + labels(f.b)),
      el(
        "p",
        t(
          "有共同编号的检查组 " + n(f.held) + "。所有整批都要逐码、逐款相等，才计入整批对齐。",
          "Shared check groups " + n(f.held) + ". A complete batch matches on every code and style.",
        ),
      ),
    );
    if (!book)
      $("processing").append(
        el(
          "p",
          t(
            "训练中 " +
              n(f.lr) +
              " 组两边都有记录。" +
              n(f.isolated) +
              " 组可投票，候选去重后 " +
              n(f.distinct) +
              " 对。排除已有占用 " +
              n(f.shared) +
              " 对、支持不足 " +
              n(f.weak) +
              " 对和意见分散 " +
              n(f.divided) +
              " 对。",
            n(f.lr) +
              " shared training groups. " +
              n(f.isolated) +
              " isolated votes for " +
              n(f.distinct) +
              " distinct pairs. Excluded " +
              n(f.shared) +
              " occupied, " +
              n(f.weak) +
              " sparse and " +
              n(f.divided) +
              " divided pairs.",
          ),
        ),
      );
    if (opt.trim || opt.dot)
      $("processing").append(
        el(
          "p",
          t(
            "已选择格式清理。如果原表有意义不同、写法相近的编码，去空格或去小数尾可能把它们混在一起。可取消选项重算。",
            "Formatting options are on. Trimming spaces or dropping .0 can combine distinct codes. Run once without these options to compare.",
          ),
        ),
      );
    $("audit").open = !pairs.length;
    $("trace").replaceChildren(
      optNode("open", t("仍待查", "Still open")),
      optNode("changed", t("受选项影响", "Affected")),
      optNode("lost", t("匹配件数减少", "Fewer matches")),
      optNode("all", t("全部检查组", "All check groups")),
    );
    for (const [i, p] of pairs.entries()) $("trace").append(optNode(i, p.a + " → " + p.b));
    for (const k of ["none", "all", "restore", "pickReview", "saveBook"]) $(k).hidden = !pairs.length;
    showPairs();
    summarize();
  }
  const optNode = opt;

  function filter() {
    const v = $("trace").value;
    return /^\d+$/.test(v) ? Number(v) : v;
  }
  function refresh(focus) {
    request({ op: "refresh", active: state.active, trace: filter() }, (r) => {
      state.data.stats = r.stats;
      summarize();
      if (focus && document.contains(focus)) focus.focus({ preventScroll: true });
    });
  }
  function showPairs() {
    const { pairs, opt } = state.data,
      start = state.page * 10;
    const box = $("proposals");
    box.replaceChildren();
    $("pairPages").replaceChildren();
    if (!pairs.length) return;
    const rows = pairs.slice(start, start + 10).map((q, k) => {
      const i = k + start;
      const lab = el("label", null, "pairCheck"),
        check = el("input");
      check.type = "checkbox";
      check.checked = state.active.includes(i);
      check.dataset.index = i;
      lab.append(check, el("span", q.a + " → " + q.b));
      check.onchange = () => {
        state.active = check.checked
          ? [...state.active, i].sort((a, b) => a - b)
          : state.active.filter((v) => v !== i);
        refresh(check);
      };
      const evidence = q.book
        ? t("已载入", "Saved")
        : detail(
            n(q.n) + t(" 批", " batches"),
            (opt.style ? n(q.refs) + t(" 款", " styles") + " · " : "") +
              t("双向 ≥ ", "Both ≥ ") +
              ((100 * q.n) / Math.max(q.left, q.right)).toFixed(1) +
              "%",
          );
      const risk = q.lossRisk || q.blocks;
      const reason = risk
        ? t("同码已占用", "Code occupied")
        : q.need === 0
          ? t("未出现", "Unseen")
          : q.miss
            ? t("部分待查", "Check balance")
            : t("查商品主档", "Verify master");
      const example = q.counter || q.sample;
      const note = detail(
        reason,
        example ? t("如 ", "e.g. ") + example.batch + (example.style ? " / " + example.style : "") : "",
        risk ? "problem" : "",
      );
      const button = linkButton(t("看批次", "Inspect"), () => {
        $("trace").value = String(i);
        refresh($("trace"));
        $("trace").scrollIntoView({ block: "center" });
      });
      return [
        lab,
        evidence,
        detail("+" + n(q.fit) + " / −" + n(q.oldMatch), n(q.miss) + t(" 件仍待查", " still open")),
        note,
        button,
      ];
    });
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", t("编码建议", "Pairs"));
    box.tabIndex = 0;
    box.append(
      table(
        t(
          ["试算", "早期依据", "增加 / 失去", "复核", "明细"],
          ["Try", "Training", "New / lost", "Review", "Details"],
        ),
        rows,
      ),
    );
    if (pairs.length > 10) {
      const prev = linkButton(
        t("上一页", "Previous"),
        () => {
          state.page--;
          showPairs();
          box.focus();
        },
        "",
      );
      const next = linkButton(
        t("下一页", "Next"),
        () => {
          state.page++;
          showPairs();
          box.focus();
        },
        "",
      );
      prev.disabled = state.page === 0;
      next.disabled = start + 10 >= pairs.length;
      $("pairPages").append(
        prev,
        el("span", start + 1 + "–" + Math.min(start + 10, pairs.length) + " / " + n(pairs.length)),
        next,
      );
    }
  }
  function summarize() {
    const {
      data: { stats: r, pairs, facts: f },
    } = state;
    const host = $("balance"),
      cards = el("div", null, "figures");
    for (const [label, val, sub] of [
      [t("匹配件数", "Matched units"), n(r.after), t("原有 ", "Was ") + n(r.initial)],
      [
        t("整批对齐", "Whole batches"),
        n(r.newBatches) + " / " + n(f.trial),
        t("新增 ", "New ") + n(r.plus) + t(" · 失去 ", " · Lost ") + n(r.minus),
      ],
      [t("左侧仍待查", "Left open"), n(r.left - r.after), t("共 ", "Of ") + n(r.left)],
      [t("右侧仍待查", "Right open"), n(r.right - r.after), t("共 ", "Of ") + n(r.right)],
    ]) {
      const card = el("div");
      card.append(el("span", label), el("b", val), el("small", sub));
      cards.append(card);
    }
    const risk = state.active.some((i) => pairs[i].blocks || pairs[i].lossRisk);
    const line = el(
      "p",
      t(
        "勾选 " +
          n(state.active.length) +
          " 组。新增 " +
          n(r.added) +
          " 件匹配，失去 " +
          n(r.lost) +
          " 件。",
        "Testing " +
          n(state.active.length) +
          (state.active.length === 1 ? " pair. " : " pairs. ") +
          n(r.added) +
          (r.added === 1 ? " new match, " : " new matches, ") +
          n(r.lost) +
          " lost.",
      ) +
        (risk
          ? t(" 有同码冲突，不能由净增量判断。", " Existing codes conflict. Check what was lost.")
          : "") +
        (r.overlap
          ? t(" 有 " + n(r.overlap) + " 组发生同码合并。", " " + n(r.overlap) + " groups combine codes.")
          : ""),
      "banner" + (risk ? " warn" : ""),
    );
    host.replaceChildren(cards, line);
    $("saveBook").disabled = state.active.length === 0;
    const cases = $("cases"),
      trace = filter();
    $("caseHint").textContent =
      t(
        "按订单或批次及款号汇总，显示前 " +
          n(r.shown.length) +
          " / " +
          n(r.hits) +
          " 组，每格最多四种编码。导出含筛选后的所有组。",
        "Grouped by ID and style. Showing " +
          n(r.shown.length) +
          " of " +
          n(r.hits) +
          " groups and up to four codes per cell. Export includes every filtered group.",
      ) +
      (typeof trace === "number"
        ? t(" 包含原码或目标码所在组。", " Includes groups with either code.")
        : "");
    $("downloadRows").disabled = !r.hits;
    if (!r.shown.length) {
      cases.replaceChildren(el("p", t("这一筛选没有记录。", "No rows for this filter.")));
      return;
    }
    function codes(data, total) {
      const target = el("div");
      for (const [k, v] of data) {
        const r = el("div");
        r.append(el("code", k || t("缺码", "(blank)")), el("span", " × " + n(v)));
        target.append(r);
      }
      if (total > data.length) target.append(el("small", "+" + n(total - data.length)));
      if (!total) target.textContent = "—";
      return target;
    }
    const rows = r.shown.map((o) => [
      detail(o.batch, o.style),
      codes(o.a, o.alen),
      codes(o.x, o.xlen),
      codes(o.b, o.blen),
      detail(
        n(o.was) + " → " + n(o.now),
        t("左 ", "L ") + n(o.left - o.now) + t(" · 右 ", " · R ") + n(o.right - o.now),
        o.now < o.was ? "problem" : "",
      ),
    ]);
    list(
      cases,
      t("检查明细", "Check details"),
      t(
        ["编号 / 款号", "原左侧", "试算左侧", "右侧", "对上 / 余量"],
        ["ID / style", "Original left", "Trial left", "Right", "Match / open"],
      ),
      rows,
    );
  }
  $("restore").onclick = () => {
    state.active = state.data.selected.slice();
    showPairs();
    refresh($("restore"));
  };
  $("all").onclick = () => {
    state.active = state.data.pairs.map((_, i) => i);
    showPairs();
    refresh($("all"));
  };
  $("none").onclick = () => {
    state.active = [];
    showPairs();
    refresh($("none"));
  };
  $("trace").onchange = () => refresh($("trace"));
  for (const [id, kind, ext] of [
    ["pickReview", "review", "csv"],
    ["saveBook", "book", "json"],
    ["downloadRows", "trace", "csv"],
  ]) {
    $(id).onclick = () =>
      request({ op: "export", kind, active: state.active, trace: filter(), zh }, (r) => {
        download(r.blob, "one-decimal-" + kind + "." + ext);
        $(id).focus({ preventScroll: true });
      });
  }
  $("print").onclick = () => window.print();
  clear();
})();
