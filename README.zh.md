# 错一行，算几单？

**报表上有 99.9% 的行正确，可以签字确认 99.5% 的订单合格吗？**

[挪动十个错误](https://tryu-ai.github.io/one-bad-line/zh/) · [复核汇总数据](https://tryu-ai.github.io/one-bad-line/zh/#check) · [改流程还是租机器人](https://tryu-ai.github.io/one-bad-line/zh/#cost) · [English](README.md)

[![把十个错误分给十单，订单合格率从 99.9% 降到 99.0%。](preview-zh.png)](https://tryu-ai.github.io/one-bad-line/zh/)

1,000 单，每单十行。十处错误集中在一单，订单合格率为 99.9%。每单各错一行，波及十单，合格率降到 99.0%。两份报表的行准确率完全相同，按 99.5% 的订单目标，第六张错单就能改变结论。

## 105 和 10.5 算同一码吗？

[试试《一个小数点》](https://tryu-ai.github.io/one-bad-line/codes/zh/) · [核对自己的两份表](https://tryu-ai.github.io/one-bad-line/codes/zh/#desk) · [复算方法](codes/study/README.md)。一座鞋仓后期的 3,370 批记录里，给 105 加上小数点能多对上 8,287 件。215 照做会拆散原本一致的 40 件。用同一批交易的两份 CSV 或 Excel 找出候选，先查哪些记录会被改坏。

## 哪些箱子值得重报？

[单箱与批量筛查](https://tryu-ai.github.io/one-bad-line/boxes/zh/) · [适用范围与复算](boxes/README.zh.md)。最低计费重量从 40 调至 50 磅的情景下，比较 49 × 11 × 11 与 49 × 12 × 12 英寸，再换体积重除数。支持厘米、千克和批量表格。无需登录或向外部上传。

## 开会时怎样用

1. 选定同一地点、周期和验收规则。每个应检查的订单行只算一次。一行里有多件商品，仍然算一行。
2. 在自己系统里按每单行数分组。只粘贴两列正整数 `lines_per_order,orders`，填入准确错行数，或四舍五入保留一位小数的行准确率。目标按合格订单百分比填，等于目标也算合格。
3. 若仍有两种可能，只需追问 **这些错行涉及几张不同的订单？** 在等长示例里填 5 和 6 试试。网页提供了本地汇总查询，还能下载两端的完整构造、打印复核单、按假设权重核算潜在扣减。
4. 比较采购时另起一笔账，填已发货订单中实际错发的比例、可处理原因和真正可避免的现金成本。用同一批工作量比较维持现状、加复核和租机器人，再测如果范围内的错单全消失，租赁是否有优势。

[中文 HTML](zh/index.html) 和 [英文 HTML](index.html) 均可单文件离线使用。页面不需要登录、不主动上传、不嵌入统计。托管方可能记录网页访问。打印件和下载文件会含你填写的数字。公开交流请用虚构例子。

## 哪种订单可以省掉追问

把 [UCI Online Retail](https://doi.org/10.24432/C5BW33) 的 18,957 张历史发票当成订单构成，每月假设每千行错一行，错行数四舍五入。

| 取哪些订单 | 一定达标 | 无法判断 |
|---|---:|---:|
| 全部合格行 | 0 个月 | 12 个月 |
| 仅没有任何行被剔除的发票 | 0 个月 | 12 个月 |
| 只看每单 1 至 5 行 | 12 个月 | 0 个月 |

档案里没有仓库实测错误。结论限于输入允许的数学范围，没有假设每一行独立出错，也没有从订单推断机器人表现。漏单、抽检、拆分发货或另有扣减定义时需要补证。[108 项计算](study/bounds.csv) · [两端可行例子](study/witness.json) · [过滤和公式](STUDY.md)

## 本地批处理

```sh
node audit.cjs count 10 99.5 < example.csv
node audit.cjs shown 99.9 99.5 < example.csv
node audit.cjs count 10 99.5 --layouts < example.csv > layouts.csv
```

前两条输出 JSON。第三条导出完整分布，每行按订单大小、错行数、订单数合并，含无错误订单。仅提供一位小数时，两端错行总数可能不同。输入文件可用逗号或制表符，最多 5,000 条汇总记录，合计不超过一亿行商品。

```sh
python3 build.py
python3 study/bounds.py
node tests/bounds.js
python3 tests/economics.py
```

主要计算只用标准库。金额示例采用公开起价片段和虚构假设。应用时应单独核实合同、范围、人员、产能和实际价格。欢迎提供最小虚构反例或说明哪种表格已能解决问题。请勿提交真实订单、客户与单位信息。

代码采用 [Apache 2.0](LICENSE)，交易衍生统计采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。[署名与修改](NOTICE)。开发与分析使用了 AI。
