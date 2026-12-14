"""Build English and Chinese offline parcel screen pages."""

from pathlib import Path
import json

HERE = Path(__file__).resolve().parent
WEB = "https://tryu-ai.github.io/one-bad-line/boxes/"
SOURCE = "https://github.com/tryu-ai/one-bad-line/tree/main/boxes"


def read(p):
    return (HERE / p).read_text(encoding="utf8")


data = json.loads(read("study/shapes.json"))


def make(zh):
    def t(c, e):
        return c if zh else e

    title = t("这箱货多算几磅？", "Will your box gain 10 lb?")
    desc = t(
        "试试 49 英寸的长箱。单件或批量筛查最低计费重量变化，按自己的报价算差额。",
        "Try a 49-inch carton. Screen a batch locally for a minimum weight change, then compare your own quotes.",
    )
    lang = t("zh-Hans", "en")

    def field(id, label, v, mode="decimal", ph=""):
        return f'<label>{label}<input type="text" inputmode="{mode}" id="{id}" value="{v}" autocomplete="off" placeholder="{ph}"></label>'

    def button(id, label, sty="quiet"):
        return f'<button type="button" id="{id}" class="{sty}">{label}</button>'

    stats = "".join(
        f'<tr><th scope="row">{d["divisor"]}</th><td>{d["affected"]:,}</td><td>{d["maxima"]["all"]["min_side"]}″</td><td>{d["maxima"]["shorter"]["min_side"]}″</td><td>{" × ".join(map(str, d["maxima"]["all"]["example"]))}</td></tr>'
        for d in data
    )
    home = t("../../", "../")
    visual = t(
        "重新设计包装前，先核算哪些箱子确实受影响",
        "Check exposure before redesigning a carton",
    )
    return (
        f'''<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'">
<title>{title} · {t("单箱与批量复核", "Carton check & batch screen")}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{WEB + t("zh/", "")}"><link rel="alternate" hreflang="zh-Hans" href="{WEB}zh/"><link rel="alternate" hreflang="en" href="{WEB}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:type" content="website"><meta property="og:url" content="{WEB + t("zh/", "")}">
<meta property="og:image" content="{WEB + t("preview-zh.png", "preview.png")}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath fill='%23132b31' d='M0 0H40V40H0Z'/%3E%3Cpath fill='%23f5b25f' d='M6 12L20 5L34 12V29L20 36L6 29Z'/%3E%3Cpath fill='none' stroke='%23132b31' stroke-width='2' d='M6 12L20 19L34 12 M20 19V36'/%3E%3C/svg%3E">
<style>{read("../src/style.css")}
{read("src/style.css")}</style></head><body>
<a class="skip" href="#main">{t("跳到内容", "Skip to content")}</a>
<header><div class="shell top"><a class="logo" href="{home + t("zh/", "")}index.html"><span class="mark" aria-hidden="true"><b></b></span>One Bad Line</a>
<nav aria-label="{t("目录", "Sections")}"><a href="#batch">{t("批量筛查", "Batch check")}</a><a href="#sweep">{t("箱型实验", "Shape study")}</a><a href="#scope">{t("范围", "Scope")}</a><a id="locale" lang="{t("en", "zh-Hans")}" href="{t("../", "zh/")}index.html">{t("English", "中文")}</a></nav></div></header>
<main id="main" class="shell">
<noscript>{t("计算需开启 JavaScript。下方箱型实验与规则可以直接读。", "Enable JavaScript to calculate. The study and scope below are available without it.")}</noscript>
<div class="lead"><div><p class="kicker"><span>40 → 50 LB</span> {t("2026.12.21 · 情景测试", "Dec 21, 2026 · Scenario")}</p>
<h1>{title}</h1><p class="lede">{t("实际只有 12 磅，一只长箱也可能多计 10 磅。再分别点选下面 11 英寸和 12 英寸的两种箱型。", "A 12-pound carton could be billed for ten more pounds. Compare the 11- and 12-inch presets below.")}</p>
<p class="muted">{t("模拟一项尺寸附加处理的最低计费重量变化。美国本土单件普通瓦楞箱，按每日费率常用的 139 起算。仅供复核。", "One hypothetical dimension-based handling minimum for ordinary single corrugated cartons in the contiguous US. Start with a daily-style divisor of 139.")} <a href="#scope">{t("先核对范围", "Check scope")}</a></p></div>
<article class="showcase" aria-label="{visual}">
<div class="boxTop"><span id="inchLabel"></span><b id="delta"></b></div>
<svg id="shape" aria-hidden="true" viewBox="0 0 520 230"></svg>
<div class="numbers"><div>{t("调整前计费", "Billed before")}<b id="before"></b></div><span aria-hidden="true">→</span><div>{t("调整后计费", "Billed after")}<b id="after"></b></div></div>
</article></div>
<section class="boxcheck" id="single">
<div class="presets">{button("long", t("轻长箱", "Long & light"), "chip")}{button("thin", t("49 × 11 × 11", "49 × 11 × 11"), "chip")}{button("thick", t("49 × 12 × 12", "49 × 12 × 12"), "chip")}{button("flat", t("短而扁", "Flat & short"), "chip")}{button("big", t("需另核", "Out of scope"), "chip")}</div>
<div class="pair">
<div class="formcard"><h2>{t("换自己的箱子", "Try your carton")}</h2>
<p class="muted">{t("三个方向按真实外廓量，顺序不限。请选择正确的单位，切换单位会重新解释原值。", "Use actual exterior dimensions in any order. Changing units reinterprets the entered numbers.")}</p>
<div class="inputs">
<label>{t("本箱单位", "Single-box units")}<select id="units"><option value="us">{t("英寸 / 磅", "in / lb")}</option><option value="metric">{t("厘米 / 千克", "cm / kg")}</option></select></label>
{field("divisor", t("体积重除数 in³/lb", "Divisor in³/lb"), "139", "numeric")}</div>
<div class="inputs">
{field("len", t("第一边", "Side A"), "49")}{field("wid", t("第二边", "Side B"), "10")}{field("hgt", t("第三边", "Side C"), "8")}{field("mass", t("实重", "Actual weight"), "12")}
</div>
<p class="muted">{t("示例按钮会切回英寸、磅和除数 139。除数按合同填，例子可试 166 或 200。批量区单独设置。", "Presets reset to inches, pounds and 139. Try 166 or 200 for sensitivity. Batch settings are independent.")}</p>
<a class="button" href="#batch">{t("筛查一批货", "Screen a batch")} ↓</a>
</div>
<article class="result">
<div id="singleError" class="error" role="alert" hidden></div>
<div id="singleContent">
<h3 id="outcome" aria-live="polite" aria-atomic="true"></h3>
<dl id="math"></dl><p class="note" id="cap"></p>
<p class="muted">{t("外箱建议只表示尺寸分界，不能证明商品放得下。需验证真实外廓、装箱内径、填充及防护。请如实申报测量值。", "A size boundary cannot establish fit. Verify exterior measurements, interior space, padding and protection. Always declare the actual dimensions.")}</p>
</div>
</article></div>
</section>
<section class="panel" id="batch">
<div class="chapter"><div><p class="kicker"><span>CSV</span> {t("只在本页计算", "Local calculations")}</p>
<h2>{t("先找值得重报的货", "Which cartons need a fresh quote?")}</h2></div>
<p>{t("多计磅数最多的货，未必多花最多钱。试着用同一张表按金额排序，再看哪些行还缺报价。", "The most extra pounds may not cost the most. Switch the same list to dollars and see which rows still lack quotes.")}</p>
</div>
<div class="pair">
<div class="formcard"><div class="inputs">
<label>{t("本批单位", "Batch units")}<select id="bulkUnit"><option value="us">{t("英寸 / 磅", "in / lb")}</option><option value="metric">{t("厘米 / 千克", "cm / kg")}</option></select></label>
{field("bulkDiv", t("本批除数 in³/lb", "Batch divisor in³/lb"), "139", "numeric")}</div>
<label for="sheet">{t("三边、实重、件数，可选单件美元报价", "Three sides, weight, quantity, optional USD quotes per unit")}</label>
<textarea id="sheet" spellcheck="false" autocomplete="off" autocapitalize="off" aria-describedby="tip" rows="9">{read("example.csv").strip()}</textarea>
<p class="muted" id="tip">{t("以逗号或制表符分隔，可无表头。前 5 列必填。可加前后两价，再加新价表下按旧重量的单价。示例价格虚构。不填姓名、地址或运单号。最多 10,000 行。", "CSV or TSV, optional header. The first 5 columns are required. Add two prices, then optionally the new rate at the old weight. Sample prices are invented. No names, addresses or tracking IDs. Up to 10,000 rows.")}</p>
<details class="brief"><summary>{t("怎样分清多计的重量和其他涨价？", "How can I isolate the cost of the new floor?")}</summary>
<p>{t("第 6 列填旧账单价。第 7 列填新账单价。第 8 列假设其他条件都和第 7 列相同，只有计费磅数换回旧下限对应的磅数。三者均按每件美元计算。没有可靠的第 8 列就留空。", "Column 6 is the old price. Column 7 is the new price. For column 8 use the same terms as column 7 but substitute the old billed pounds. Use USD per unit throughout. Leave the last column blank if unknown.")}</p>
<p>{t("下限影响 =（第 7 列 − 第 8 列）× 件数。其余变化 =（第 8 列 − 第 6 列）× 件数。只拆分受这项下限影响的件。改尺寸、除数、服务或单位后，三列报价都要重新核实。", "Floor effect = (7 − 8) × quantity. Other changes = (8 − 6) × quantity. Only rows with extra billed pounds qualify. Recheck all three prices after any change in measurements, divisor, service or units.")}</p></details>
<div class="actions">{button("choose", t("本地导入 CSV / TSV", "Open CSV or TSV"), "button")}{button("example", t("重载示例", "Reset sample"))}{button("clear", t("清空", "Clear"))}</div>
<input id="local" type="file" hidden accept=".csv,.tsv,.txt,text/plain,text/csv,text/tab-separated-values" aria-label="{t("选择本地表格", "Select local file")}">
<p class="muted" id="importInfo" role="status">{t("仅在本机读取，UTF-8 纯文本，最多 1.5 MB。导入会替换上方内容。", "Read locally as UTF-8 text, up to 1.5 MB. Import replaces the text above.")}</p>
</div>
<article class="result"><div id="bulkError" role="alert" class="error" hidden></div>
<div id="bulkContent"><div class="resulttop"><span id="nrows"></span><span class="badge caution" id="origin"></span></div>
<h3>{t("需重新报价", "Requote these units")}</h3>
<div class="big" id="reprice" aria-live="polite"></div><p class="muted" id="summed"></p>
<dl id="totals"></dl><p class="note" id="diff"></p>
<p class="muted">{t("无变化只说明这项重量下限。费率、燃油、旺季、区域和其他费用都可能改变。", "Unchanged means this weight floor alone. Rates, fuel, demand, zone and other charges can still change.")}</p>
</div></article></div>
<div id="tableBlock">
<article class="breakout" id="money">
<h3>{t("多计的重量，单独多花多少钱？", "How much is due to the new floor alone?")}</h3>
<p id="coverage"></p>
<div class="costs" id="bridgeStats">
<div><span>{t("下限影响 USD", "Floor effect USD")}</span><b id="effect"></b></div>
<div><span>{t("其余变化 USD", "Other changes USD")}</span><b id="rest"></b></div>
<div><span>{t("三份价格齐全的行合计 USD", "Total for complete triples USD")}</span><b id="net"></b></div>
</div>
<p id="priority" role="status"></p></article>
<div class="sortbar">
<label>{t("查看顺序", "Preview order")}<select id="ranking">
<option value="weight">{t("多计总磅数 · 全部", "Extra pounds · all")}</option>
<option value="money">{t("下限影响 · 三价齐全", "Floor cost · all three prices")}</option>
<option value="missing">{t("先补价格 · 受影响件", "Missing prices · affected")}</option>
</select></label>
{button("export", t("下载全部结果 CSV", "Download full CSV"), "button")}</div><p id="sort" role="status" class="muted"></p>
<div class="scroll" tabindex="0" role="region" aria-label="{t("逐行结果", "Line results")}">
<table><thead><tr>{"".join(f'<th scope="col">{k}</th>' for k in t(["输入行", "件数", "外箱 in", "判断", "旧 lb", "新 lb", "每件多计 lb", "下限影响 USD", "报价差额 USD"], ["Row", "Units", "Carton in", "Check", "Old lb", "New lb", "Extra lb/unit", "Floor Δ USD", "Quote Δ USD"]))}</tr></thead><tbody id="lines"></tbody></table>
</div></div></section>'''
        + study(t, stats)
        + foot(t)
    )


def study(t, stats):
    return f'''
<section class="panel" id="sweep">
<div class="chapter"><div><p class="kicker"><span>23,131</span> {t("箱型穷举", "Shapes enumerated")}</p><h2>{t("只量最短边，能排除哪些箱？", "Can the shortest side rule it out?")}</h2></div>
<p>{t("限本页的 139 情景。最短边向上取整后至少 12 英寸，最低计费重量这一项就不会增加。如果最长边也不超过 48 英寸，最短边至少 8 英寸就够。", "Only for the 139 scenario below. At 12 rounded inches on the shortest side, this minimum cannot increase billed pounds. When the longest side is at most 48 inches, even 8 rounded inches on the shortest side rules out an increase.")}</p></div>
<div class="pair"><div>
<h3>{t("一英寸改变结果", "One inch changes the answer")}</h3>
<p>{t("49 × 11 × 11 英寸，体积重 43 磅，轻箱可能增加 7 磅。把两条短边都换成 12 英寸，体积重已经是 51 磅，新旧下限都不起作用。箱子变大时，最终价格仍可能更高。", "At 49 × 11 × 11 in the dimensional weight is 43 lb. A light carton can gain 7 lb. Make both shorter sides 12 in and the dimensional weight reaches 51 lb, above both floors. A larger box may still cost more.")}</p>
<p>{t("除数 139 时，多计重量要求最初不超过 49 磅，即体积最多 6,811 立方英寸、实重最多 49 磅。因此仅靠超过 10,368 立方英寸触发的箱子也不会增加。", "At 139, an increase needs at most 49 natural pounds, so volume cannot exceed 6,811 in³ and actual weight cannot exceed 49 lb. A carton that triggers on volume above 10,368 in³ alone cannot gain weight here.")}</p></div>
<div>
<h3>{t("换除数，捷径就失效", "The shortcut can fail")}</h3>
<p>{t("同一只 49 × 12 × 12 的轻箱，除数 166 时体积重只有 43 磅。仅凭最短边 12 英寸放过它会漏查。", "At 166 the same 49 × 12 × 12 light carton has a dimensional weight of just 43 lb. A 12-inch shortcut would miss it.")}</p>
<p>{t("只按最长边筛也会漏。32 × 30 × 7 时，长度加围长为 106，体积重按 139 算是 49 磅，可能多计 1 磅。", "Length alone misses another case. At 32 × 30 × 7, length plus girth reaches 106 and dimensional weight at 139 is 49 lb. One extra pound is possible.")}</p></div></div>
<div class="scroll" tabindex="0" role="region" aria-label="{t("各除数敏感性", "Divisor sensitivity")}">
<table><caption>{t("受影响箱型中最大的最短边，单位英寸", "Largest shortest side among affected shapes, in inches")}</caption>
<thead><tr>{"".join(f'<th scope="col">{k}</th>' for k in t(["除数", "变化箱型", "全部", "最长边 ≤ 48″", "全体边界示例"], ["Divisor", "Shapes changed", "All", "Longest ≤ 48″", "Boundary example, all"]))}</tr></thead>
<tbody>{stats}</tbody></table></div>
<p class="muted">{t("固定 1 磅实重。枚举范围内所有正整数边长，旋转不重复计。14,022 种触发至少一个尺寸条件。箱型个数没有按真实发货量加权，不能当成市场占比。", "One pound of actual weight. All positive integer dimensions in scope, ignoring rotations. 14,022 shapes hit a dimension test. Counts of shapes do not estimate shipment frequency.")} <a href="{SOURCE}/study">{t("枚举与复核", "Enumeration & checks")}</a></p>
</section>'''


def foot(t):
    return f'''
<section id="scope" class="panel">
<h2>{t("适用范围与待核事项", "Scope and open questions")}</h2>
<div class="pair">
<div><h3>{t("本页按什么算", "This scenario")}</h3>
<ul>
<li>{t("单件普通瓦楞纸箱，按最外点测量。厘米除以 2.54 换成英寸，千克除以 0.45359237 换成磅。各边和实重分别向上取整。", "Single ordinary corrugated cartons measured at the exterior. Divide cm by 2.54 and kg by 0.45359237. Round each side up to whole inches and actual weight up to whole pounds.")}</li>
<li>{t("三边从大到小排为 L、W、H。按立方英寸除以除数，再向上取整，和实重取大值。只改变符合尺寸条件时的下限，从 40 磅改为 50 磅。", "Sort L ≥ W ≥ H. Divide volume in cubic inches by the divisor, round up, and take the larger of that and actual pounds. Change only the dimension-based minimum from 40 to 50 lb.")}</li>
<li>{t("尺寸标记 G 代表 L + 2W + 2H > 105，L 代表最长边 > 48，W 代表第二边 > 30，C 代表体积 > 10,368。多个标记也只算一次。", "Dimension flags use G for L + 2W + 2H > 105, L for length > 48, W for second side > 30 and C for volume > 10,368. Multiple flags are counted once.")}</li>
</ul></div>
<div><h3>{t("哪些先单独核对", "Check separately")}</h3>
<ul>
<li>{t("最长边超过 96 英寸、长度加围长超过 130 英寸、体积超过 17,280 立方英寸或实重超过 110 磅，转人工核对。其余实重超过 50 磅的走重量优先分支。两种都不报此项前后重量。", "Set aside length over 96 in, length plus girth over 130 in, volume over 17,280 in³, or actual weight above 110 lb. Other actual weights over 50 lb follow the weight-first branch. Neither gets a minimum comparison.")}</li>
<li>{t("包装类、运费一口价、按货运计价、零售、特殊协议、跨境、多件合并和非美国本土服务需另核。工具不会识别这些情况。", "Check packaging classifications, flat-rate, freight pricing, retail, negotiated exceptions, international, multi-piece and non-contiguous services independently. The tool cannot identify them.")}</li>
<li>{t("按 2026 年 12 月 14 日看到的预告做情景测试，假设其他规则不变。以生效日的完整条款、实际测量和账户报价为准。", "Scenario based on the announcement reviewed December 14, 2026. Other rules are held fixed. Verify final terms on the effective date, measurements and your own account quotes.")}</li>
</ul></div></div>
<h3 id="dates">{t("两次调整，分开发货日核对", "Two dates to check before shipping")}</h3>
<p>{t("美国当地。仅对符合尺寸附加处理条件的普通单件瓦楞箱，比较这一项下限。两家收费和合同仍需分别询价。", "US local dates. Compare this minimum only for eligible ordinary single cartons subject to dimension-based handling. Check services and quotes separately.")}</p>
<ul><li><strong>2026-12-21</strong> · <a href="https://www.ups.com/">UPS</a> {t("美国站的 2027 UPS Daily Rates Information。量取与分类先按 2026 年美国 Daily Rates 指南，待核实生效版。","US, 2027 UPS Daily Rates Information. Measurement and classification held at the 2026 US Daily Rates rules pending the final guide.")}</li>
<li><strong>2027-01-18</strong> · <a href="https://www.fedex.com/en-us/shipping/rate-changes.html">FedEx</a> {t("美国站的尺寸附加处理下限。2027 预览指南第 129 页脚注 4，另见第 130、137 页。基础价调整日 1 月 4 日与本项不同。", "US dimension-based handling minimum. 2027 preview guide p. 129, note 4 and pp. 130, 137. Base rate changes have a separate January 4 date.")}</li></ul>
<p class="muted">{t("本站独立开发，无承运商背书、价表或报价服务。按实际发货日、适用条款与合同复核。","Independent project. No carrier affiliation, rate tables or live quotes. Check the ship date, applicable terms and contract.")}</p>
</section></main><footer class="shell"><div><strong>One Bad Line · {t("单箱与批量复核", "Carton screen")}</strong>
<p>{t("页面本地计算，未嵌入统计。网站托管方可能记录访问。可下载 HTML 后离线使用。导出的 CSV 可能含你的数量和价格。", "No embedded analytics. The host may log visits. Save this HTML file for offline calculations. Exported CSV files can contain quantities and prices.")}</p></div>
<div><a href="{SOURCE}">{t("源码与验证", "Source & tests")}</a><p>tryu-ai · 2026-12-14</p></div></footer>
<script>{read("src/engine.js")}
const EXAMPLE={json.dumps(read("example.csv").strip())};
{read("src/ui.js")}</script></body></html>'''


if __name__ == "__main__":
    for zh, name in [(True, "zh/index.html"), (False, "index.html")]:
        target = HERE / name
        target.parent.mkdir(exist_ok=True, parents=True)
        target.write_text(make(zh).strip() + "\n", encoding="utf8")
        print(name, target.stat().st_size)
