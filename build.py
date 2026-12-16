"""Build two local-first pages with no runtime libraries or network requests."""

from html import escape
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent
SITE = "https://tryu-ai.github.io/one-bad-line/"
CODE = "https://github.com/tryu-ai/one-bad-line"


def read(k):
    return (ROOT / k).read_text(encoding="utf8")


BASKETS = json.loads(read("study/baskets.json"))["baskets"]
RAW = json.dumps(BASKETS, separators=(",", ":"), sort_keys=True)


def options(labels):
    return "".join(f'<option value="{k}">{label}</option>' for k, label in labels)


def link(url, label):
    return f'<a href="{escape(url, quote=True)}">{escape(label)}</a>'


def button(id, label, cls="quiet"):
    return f'<button id="{id}" type="button" class="{cls}">{label}</button>'


def page(zh):
    def t(c, e):
        return c if zh else e

    u = "../" if zh else ""
    lng = t("zh-Hans", "en")
    title = t("错一行，算几单？", "One Bad Line")
    desc = t(
        "99.9% 的行都对，订单能过 99.5% 吗？拖动十个错误，验证自己的汇总数，再比较改流程和租机器人的成本。",
        "Can 99.9% accurate lines clear a 99.5% order target? Move ten errors, test a real basket shape, then compare a process change with a robot lease.",
    )
    url = SITE + t("zh/", "")
    card = SITE + t("preview-zh.png", "preview.png")
    grid = "".join(
        f'<div class="invoice"><span>{j + 1:02d}</span>'
        + "".join("<i></i>" for _ in range(10))
        + "</div>"
        for j in range(10)
    )
    months = options((m, m) for m in reversed(sorted(BASKETS["all"])))
    cuts = options(
        [
            ("all", t("全部合格行", "All eligible lines")),
            ("short", t("只看 1–5 行的单", "1–5 lines only")),
            ("intact", t("仅保留没有剔除行的单", "No excluded rows")),
        ]
    )
    t0 = t("订单复核", "Order check")
    t1 = t("成本对照", "Cost check")
    step = t("改变错行分布", "Move the bad lines")
    headings = t(
        "同样十个错行，<br>能差几单？", "Ten bad lines.<br>How many bad orders?"
    )
    markup = f'''<!doctype html>
<html lang="{lng}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'">
<title>{title} · {t("验收与自动化成本", "Order accuracy & automation cost")}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}"><link rel="alternate" hreflang="zh-Hans" href="{SITE}zh/"><link rel="alternate" hreflang="en" href="{SITE}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:image" content="{card}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='8' fill='%23132b31'/%3E%3Cpath stroke='%23fbfcf6' stroke-width='5' d='M7 10h26M7 20h14M7 30h26'/%3E%3Ccircle cx='30' cy='20' r='4' fill='%23ff8253'/%3E%3C/svg%3E">
<style>{read("src/style.css")}</style></head>
<body><a class="skip" href="#main">{t("跳到内容", "Skip to content")}</a>
<header><div class="shell top"><a class="logo" href="#main"><span class="mark" aria-hidden="true"><b></b></span>{title}</a>
<nav aria-label="{t("目录", "Sections")}"><a href="#check">{t0}</a><a href="#cost">{t1}</a><a href="{u}boxes/{t("zh/", "")}index.html">{t("箱型筛查", "Cartons")}</a><a href="{u + t("", "zh/")}index.html" lang="{t("en", "zh-Hans")}" id="locale">{t("English", "中文")}</a></nav></div></header>
<main id="main" class="shell">
<noscript>{t("互动需开启 JavaScript。示例中，十处错行可影响 1 到 10 单，5 单以内达标。下方研究和代码说明可直接读。", "JavaScript is needed for the controls. In this example, 1 to 10 orders can be affected. Up to 5 passes. The study and notes below remain readable.")}</noscript>
<section class="intro" id="demo">
<div class="hero">
<p class="kicker"><span>01</span> {t("验收前的小实验", "A test before sign-off")}</p>
<h1>{headings}</h1>
<p class="lede">{t("1,000 张订单，每单 10 行。10 行出错，行准确率仍有 <strong>99.9%</strong>。只要错一行，这一单就不合格。订单准确率能到 <strong>99.5%</strong> 吗？", "1,000 orders with 10 lines each. Ten errors leave <strong>99.9%</strong> of lines clean. One bad line fails its whole order. Can <strong>99.5%</strong> of orders still pass?")}</p>
<div class="demo-result" aria-live="polite" aria-atomic="true"><div><div class="small">{t("受影响订单", "Affected orders")}</div><strong id="demoCount">1 / 1,000</strong></div><div><div class="small">{t("合格订单占比", "Clean orders")}</div><strong id="demoPercent">99.9%</strong></div><span id="demoState" class="badge pass">{t("达标", "Pass")}</span></div>
<p id="demoHint">{t("最多允许 5 单出错。把错误分给第 6 单，结论就变了。", "Five affected orders are allowed. Give a sixth order one bad line and the verdict flips.")}</p>
<div class="actions"><a href="#check" class="button">{t("用我的汇总数", "Check my totals")} <span>↓</span></a><a href="#cost">{t("算两种改造的成本", "Compare two fixes")} ↓</a></div>
</div>
<article class="ticket" aria-labelledby="ticketLabel">
<div class="tickethead"><span id="ticketLabel">{t("订单", "Order")}</span><span>10 {t("个错行", "bad lines")}</span><span>{t('行','Lines')}</span></div>
<div class="grid" aria-hidden="true">{grid}</div>
<p class="legend"><span><i></i> {t("正确", "Clean")}</span><span><i class="bad"></i> {t("错误", "Bad")}</span><span>{t("另 990 单全对", "990 more orders clean")}</span></p>
<div class="slide"><div class="rowFeedback"><label for="separate">{step}</label><span aria-hidden="true" id="rollup"></span></div><input type="range" value="1" min="1" max="10" id="separate"><div class="linebuttons">{button("stack", t("集中在 1 单", "Stack in 1"))}{button("flip", t("到第 6 单", "Hit 6"))}{button("spread", t("分给 10 单", "Spread to 10"))}</div></div>
</article></section>
<section id="check" class="panel">
<div class="chapter"><div><p class="kicker"><span>02</span> {t0}</p><h2>{t("光看报表，够签字吗？", "Enough to sign off?")}</h2></div>
<p>{t("每单至少一行，错行数按不同的行计。这里的合格只检查这些行是否全对。你只需要每种行数对应的订单量。", "Each order has at least one line. Count distinct bad lines. This check only asks whether all lines in an order are clean. Use counts by order size.")}</p></div>
<div class="pair">
<div class="formcard">
<label for="sample">{t("订单构成", "Order mix")}</label>
<select id="sample">{options([("archive", t("历史订单构成 + 假设错误", "Historical mix + simulated errors")), ("tiny", t("上面的 1,000 单", "1,000 orders from above")), ("own", t("粘贴两列汇总数", "Paste two aggregate columns"))])}</select>
<div class="inputs" id="preset">
<label>{t("月份", "Month")}<select id="month">{months}</select></label>
<label>{t("筛选", "Basket filter")}<select id="cut">{cuts}</select></label>
</div>
<div id="private" hidden>
<label for="hist">{t("每单行数，订单数", "Lines per order, orders")}</label>
<textarea id="hist" rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="limits">lines_per_order,orders
1,500
4,300
12,200</textarea>
<p class="muted" id="limits">{t("只粘贴汇总，不含 ID、姓名、商品或地址。用半角逗号或制表符分隔。最多 5,000 项，1 亿行商品。", "Aggregates only. No IDs, names, products or addresses. Use a comma or tab. Up to 5,000 rows and 100M underlying lines.")}</p></div>
<p class="muted" id="mixNote"></p>
<label for="mode">{t("报表提供什么", "Available evidence")}</label>
<select id="mode"><option value="count">{t("准确的错行数", "Exact bad lines")}</option><option value="shown">{t("行准确率，四舍五入至 0.1%", "Clean lines, rounded to 0.1%")}</option></select>
<div class="inputs">
<label><span id="errname">{t("错行数", "Bad lines")}</span><input id="errors" value="83" inputmode="numeric" autocomplete="off"></label>
<label>{t("订单达标线 %", "Order target %")}<input id="target" value="99.5" inputmode="decimal" autocomplete="off"></label>
</div>
<p class="muted">{t("比较时包含等号。历史与等长示例按每千行错一行，取最近的整数，半数向上。粘贴时请另填本期错行数或行准确率。", "The target includes equality. Presets use one error per 1,000 lines, rounded half up. Enter your own error count or rate after pasting.")}</p>
<div class="optional">
<label for="dedup">{t("若已知，填受影响的不同订单数", "Distinct affected orders, if known")}</label>
<input id="dedup" placeholder="{t("选填", "Optional")}" inputmode="numeric" autocomplete="off">
<p class="muted">{t("同一张订单无论错几行只算一次。更改其他输入会清除此数。", "Count each affected order once. Changing other inputs clears this field.")}</p>
</div>
</div>
<article id="boundsCard" class="result">
<div role="alert" class="error" id="error" hidden></div>
<div id="result">
<div class="resulttop"><span id="caseLabel"></span><span id="decision" class="badge"></span></div>
<h3>{t("可能受影响的订单", "Possible affected orders")}</h3>
<div class="big" id="affected"></div>
<p id="effective"></p>
<dl id="lineStats"></dl>
<div class="note" id="ask" aria-live="polite" aria-atomic="true"></div>
<details id="credits"><summary>{t("这一个数会让结算差多少？", "How much could the invoice change?")}</summary>
<div class="inner">
<p>{t("假设只有一种扣减，所有订单都有完整记录，已排除免责情形。扣减额等于可计费总额乘权重，再乘订单准确率低于目标的部分。", "Illustration with one credit, complete order data and no exceptions. Multiply eligible gross fees by the weight and the order accuracy shortfall, floored at zero.")}</p>
<div class="inputs"><label>{t("计费总额 USD", "Eligible fees USD")}<input id="invoice" inputmode="decimal" autocomplete="off" value="100000"></label><label>{t("权重 %", "Weight %")}<input id="weight" inputmode="decimal" autocomplete="off" value="30"></label></div>
<p id="creditResult" aria-live="polite"></p>
<p class="muted">{t("金额、权重与目标是假设，按分四舍五入。参考", "Fictional fees, weight and target, rounded to cents. Adapted from")} {link("https://www.sec.gov/Archives/edgar/data/1030896/000113379607000130/bi70816ex991.txt", t("2007 年合同的附表 B-1", "a 2007 exhibit B-1"))}{t(" 的结构，原参数未公开。实际结算需核对期间、范围、免责和其他条款。", ". Its parameters are redacted. Check the period, scope, exemptions and other terms separately.")}</p>
</div></details>
<p class="muted">{t("两端都能构造。区间只表达输入允许什么，不说明哪种更常见。", "Both extremes are attainable. The interval gives possibilities, with no likelihood attached.")}</p>
<div class="actions">{button("save", t("下载两种分布 CSV", "Get both layouts · CSV"), "button")}{button("printCheck", t("打印复核单", "Print check"))}</div>
<p class="muted">{t("下载内容是根据行数与报表构造的两个极端，不加入选填的实测订单数。", "The download shows extremes before the optional observed count. Both are constructed.")}</p>
</div></article>
</div>'''

    examples = []
    for month, hist in sorted(BASKETS["all"].items()):
        orders = sum(n for k, n in hist)
        lines = sum(k * n for k, n in hist)
        errors = (lines + 500) // 1000
        assert (
            errors <= max(k for k, n in hist)
            and errors <= orders
            and 1 <= orders // 200 < errors
        )
        examples.append(
            f'<tr><th scope="row">{month}</th><td>{orders:,}</td><td>{lines:,}</td><td>{errors}</td><td>1–{errors}</td><td>{orders // 200}</td></tr>'
        )
    markup += f'''
<details id="evidence"><summary>{t("在 18,957 张历史发票上，为什么 12 个月都无法确定？", "Why were all 12 months undecidable on 18,957 historical invoices?")}</summary>
<div class="explainer">
<p>{t("用一个英国零售数据集中的发票表示订单。按月，每千个合格行假设错一行，错行数四舍五入。每月最大的单独一张发票都装得下全部假设错误。每个错行也都可以落到不同订单上。两端刚好分处 99.5% 目标两侧。", "Take invoices from a UK retailer as baskets. Simulate one bad line per thousand eligible rows, rounding each month's count half up. Each month's largest basket can hold all of its errors. Each error could also hit a separate order. These possibilities fall on opposite sides of the 99.5% target.")}</p>
<p><strong>{t("只换订单构成，结论就变。", "Switch the basket mix.")}</strong> {t("只看每单 1 到 5 行的子集，同样的模拟规则下，12 个月都一定达标。保留全部订单，改用一位小数的行准确率后，按月加总的可行范围从 12–502 单扩大到 12–747 单。", "Restrict the sample to orders of 1–5 lines. All twelve months necessarily pass under the same simulation rule. With all sizes, using one decimal of line accuracy widens the sum of monthly ranges from 12–502 to 12–747 orders.")}</p>
<div class="scroll" tabindex="0" role="region" aria-label="{t("各月数据", "Monthly data")}"><table>
<caption>{t("全部订单构成，精确错行数，每月单独计算", "All sizes, exact hypothetical errors, monthly checks")}</caption>
<thead><tr>{"".join(f'<th scope="col">{c}</th>' for c in t(["月份", "订单", "合格行", "假设错行", "影响订单", "最多允许"], ["Month", "Orders", "Lines", "Bad lines", "Affected", "Allowed"]))}</tr></thead>
<tbody>{"".join(examples)}</tbody></table></div>
<p>{t("数据只有交易记录，含批发客户。没有测得仓库差错、发货结果或机器人表现。每行可含多件商品。舍弃 2011 年 12 月的不完整月份。", "The transactions include wholesale buyers. There are no measured warehouse failures, shipping outcomes or robot results. A row can contain multiple items. The incomplete December 2011 is excluded.")}</p>
<p>{link("https://contracts.justia.com/companies/netgear-inc-940/contract/1139100/", t("一份 2001 年物流协议", "A 2001 logistics agreement"))}{t("在库存箱内物品正确的条件下，用拣选行描述 99.9% 的准确性。", " expresses 99.9% accuracy in picked lines conditional on correct stock carton contents. ")}{link("https://www.sz.gov.cn/attachment/1/1555/1555740/12057238.pdf", t("深圳一份海外仓地方标准", "A Shenzhen overseas warehousing standard"))}{t("附录 A 用订单数衡量出库准确率。这两份资料的适用场合不同，不能互换。", " uses orders for outbound accuracy in Appendix A. They concern different settings and are not interchangeable.")}</p>
<p>D. Chen, {link("https://doi.org/10.24432/C5BW33", "Online Retail")}, UCI (2015) · {link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0")} · {link(CODE + "/tree/main/study", t("过滤、汇总与 108 组结果", "Filtering, aggregation & 108 results"))}.</p></div></details>
<details><summary>{t("报表为什么不能直接相乘？怎样得到复核数字？", "Why not multiply rates? How do I obtain the extra count?")}</summary><div class="explainer">
<p>{t("错误可能成批出现，不能默认各行独立。要找最小值，先把错行放进最大的订单，放满再放下一单。要找最大值，先给每单放一个错行，直到错行或订单用完。若只显示行准确率 99.9%，真实值可以从 99.85% 到不足 99.95%，这里按四舍五入处理。", "Errors can cluster. Independence is an assumption. Minimize affected orders by filling the largest baskets first. Maximize by assigning one error to each order until there are no more errors or orders. A clean-line rate shown as 99.9% can mean at least 99.85% and less than 99.95% with half-up rounding.")}</p>
<p>{t("按同一个仓、周期和交付标准，先在自己的系统内将每单每行去重，再按订单号分组。对至少有一处错误的组计数。缺失行、未检查和部分交付都要先约定规则。下面的查询只适用于每个应查行已有最终标记、订单键唯一且没有空值的表。", "Use the same site, period and acceptance rule. Deduplicate expected lines locally and group by order. Count groups containing at least one failed line. Resolve missing rows, uninspected items and partial deliveries first. This example requires a final 0/1 flag on every expected line, unique order keys and no nulls.")}</p>
<pre tabindex="0" role="region" aria-label="{t('本地汇总查询','Local aggregation query')}"><code>WITH per_order AS (
  SELECT order_key, COUNT(*) AS n, SUM(is_bad) AS e
  FROM checked_lines
  GROUP BY order_key
)
SELECT n AS lines_per_order, COUNT(*) AS orders,
       SUM(e) AS bad_lines,
       SUM(CASE WHEN e &gt; 0 THEN 1 ELSE 0 END) AS affected
FROM per_order
GROUP BY n ORDER BY n;</code></pre>
<p>{t("只复制前两列。第 3 和第 4 列分别求和后再填入。请勿提供任何订单明细。", "Paste only the first two columns. Sum columns 3 and 4 separately to get the other inputs. Keep transaction details private.")}</p>
</div></details>
</section>'''

    def amount(k, c, e):
        suffix = (
            "%"
            if k in ["wrong", "scope", "pEffect", "rEffect"]
            else ""
            if k in ["daily", "days", "months", "robots"]
            else "USD"
        )
        mode = "decimal" if suffix else "numeric"
        return f'<label><span>{t(c, e)} <small>{suffix}</small></span><input data-cash id="d-{k}" autocomplete="off" inputmode="{mode}"></label>'

    markup += f"""
<section id="cost" class="panel">
<div class="chapter"><div><p class="kicker"><span>03</span> {t1} · USD</p><h2>{t("改流程还是租机器人？", "Change the process or lease robots?")}</h2></div>
<p>{t("另起一笔假设账，和上面完全独立。只计已发出的错单。把没有真省下来的工时填 0。金额不折现，不含税费、融资、爬坡与残值。", "A separate hypothetical exercise. Use errors on dispatched orders. Count released hours as zero unless they cut cash payments. No discounting, taxes, financing, ramp or residuals.")}</p></div>
<div class="presets">{button("reset", t("示例 · 日均 4,000", "Example · 4,000/day"), "chip")}{button("cashHigh", t("每月少付 26,000", "Save $26,000/mo"), "chip")}{button("allPeak", t("把每天当旺季", "Peak every day"), "chip")}</div>
<p class="muted" id="scenario"></p>
<div class="pair">
<div class="formcard">
<fieldset><legend>{t("实际错发及成本", "Dispatched errors & cost")}</legend>
<div class="inputs">
{amount("daily", "日均发单", "Orders per day")}{amount("days", "月工作天", "Days per month")}
{amount("months", "比较月数", "Term in months")}{amount("wrong", "实际错发率", "Dispatch error rate")}
{amount("scope", "两者可干预的比例", "Share in scope")}{amount("unit", "每少错一单省下", "Savings per avoided error")}
</div>
<p class="muted">{t("先排除仓外、系统或其他不在范围的原因。单位成本只计可避免的净支出，不重复计人工。", "Exclude causes outside the change, including downstream issues. Count marginal net costs you can actually avoid. Do not count the same labor twice.")}</p></fieldset>
<fieldset><legend>A · {t("现有流程加复核", "Add a process check")}</legend>
<div class="inputs">
{amount("pEffect", "范围内能消除", "In-scope errors prevented")}{amount("pSetup", "一次投入", "Setup")}
{amount("pMonthly", "每月费用", "Monthly cost")}{amount("pLabor", "每月少付人工", "Monthly labor saved")}
</div></fieldset>
<fieldset><legend>B · {t("租用机器人", "Lease robots")}</legend>
<div class="inputs">
{amount("rEffect", "范围内能消除", "In-scope errors prevented")}{amount("rLabor", "每月少付人工", "Monthly labor saved")}
{amount("robots", "台数", "Robots")}{amount("rent", "每台月租", "Rent per robot/mo")}
{amount("install", "实施费总计", "Total implementation")}{amount("rSetup", "货架等其他一次投入", "Racks & other setup")}
{amount("rMonthly", "其他每月费用", "Other monthly costs")}
</div>
<p class="muted" id="priceNote"></p></fieldset>
</div>
<article class="result">
<div role="alert" class="error" hidden id="cashError"></div>
<div id="cashResult">
<div class="resulttop"><span id="term"></span><span class="badge caution" id="who"></span></div>
<h3>{t("租机器人相比更好的备选方案", "Lease vs. the better alternative")}</h3>
<div id="gap" class="big"></div>
<p id="vs"></p>
<div class="compare" id="compare"></div>
<div class="note" id="lever" aria-live="polite" aria-atomic="true"></div>
<dl id="outcomes"></dl>
<p id="possible"></p>
<p class="muted">{t("仅靠减少错单保本时，不计人工节约，用租赁方案总支出除以预计减少的错单。门槛按美分向上取整，其余金额显示到分。", "Error-only break-even divides total lease-option costs by expected errors prevented, without labor savings. Minimums round up to a cent. Other cash figures display to the nearest cent.")}</p>
<div class="actions">{button("cashFile", t("下载假设和结果 CSV", "Export inputs & results"), "button")}{button("printCost", t("打印对照单", "Print comparison"))}</div>
</div></article>
</div>"""

    markup += f"""
<div class="sources">
<h3>{t("这些数从哪里来", "What is measured here?")}</h3>
<p>{t("仅租赁示例的台数、时长、单价和实施费参考", "Only the lease count, term, starting rent and implementation in this example use the")} {link("https://brightpick.ai/pricing/", t("Brightpick 美国公开起价", "published Brightpick US pricing"))} · {link("https://brightpick.ai/faq/", "FAQ")}{t("。按 15 台、每台每月 2,190 美元、36 个月和 70,000 美元实施费计算，合计 1,252,600 美元。未计货架、料箱等。", ". The arithmetic is 15 robots × $2,190/month × 36 months + $70,000 implementation = $1,252,600 before racking, totes and other costs.")}</p>
<p>{t("旺季按钮借用了", "The peak preset borrows figures from")} {link("https://www.reddit.com/r/logistics/comments/1rzrb1v/building_a_business_case_for_warehouse_automation/", t("一篇未经验证的从业者帖子", "an unverified practitioner thread"))}{t("中的 8,000 单和 1.2% 错发率。我们故意让每天都一样忙，并假设错发都能被租赁方案消除，以检验过度乐观的影响。", " mentioning 8,000 peak orders and a 1.2% dispatch error rate. We deliberately treat every working day as peak and make every error preventable by the lease to test optimism.")}</p>
<p><strong>{t("其他用量、费用、效果和人工节省均为假设。", "All other volumes, costs, effects and labor savings are assumptions.")}</strong> {t("帖子、数据集和厂商互不关联。没有测算每小时处理能力、可用率或实际报价。先核对班次容量、停机、退租和扩容条款，测试同一批任务。", "The poster, data and vendor are unrelated. No capacity, availability or quote is inferred. Check shift capacity, downtime, exit terms and expansion separately, then test the same workload.")}</p>
<p>{t("复测时可参考", "For a paired capacity test see")} {link("https://tryu-ai.github.io/robot-queue-replay/fleet/" + t("#zh", "#en"), t("车队对照", "Fleet comparison"))} · {link("https://doi.org/10.1080/00207543.2023.2251060", t("有关仓库错因的六个案例", "Six case studies on warehouse error attribution"))}.</p>
</div></section>
</main>
<footer class="shell"><div><strong>{title}</strong><p>{t("输入只在本页内存里计算。页面没有跟踪脚本。在线版本托管方可能保留访问日志，下载页面后可离线使用。打印和下载文件含你填写的数字。", "All inputs stay in the page. No analytics scripts. The web host may log visits. Save the HTML for offline use. Printed and exported files include your figures.")}</p></div>
<div><a href="{u}codes/{t("zh/", "")}index.html">{t("查两张表的编码差异", "Check codes across two exports")} ↗</a><p>{link(CODE, t("代码与验证", "Code & checks"))} · {link(CODE + "/blob/main/NOTICE", t("数据许可", "Data notices"))}</p><p>tryu-ai · 2026-12-16</p></div></footer>
<script>{read("src/bounds.js")}\n{read("src/economics.js")}\nconst ARCHIVE={RAW};\n{read("src/ui.js")}</script></body></html>"""
    return markup


if __name__ == "__main__":
    for zh, name in [(False, "index.html"), (True, "zh/index.html")]:
        path = ROOT / name
        path.parent.mkdir(exist_ok=True)
        path.write_text(page(zh), encoding="utf8")
        print(name, path.stat().st_size)
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"<url><loc>{SITE}{p}</loc></url>\n" for p in ("", "zh/", "boxes/", "boxes/zh/", "codes/", "codes/zh/"))
        + "</urlset>\n",
        encoding="utf8",
    )
