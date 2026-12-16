# One Bad Line

**A warehouse report says 99.9% of lines were correct. Can you sign off on 99.5% of orders?**

[Move ten errors](https://tryu-ai.github.io/one-bad-line/) · [Check a report](https://tryu-ai.github.io/one-bad-line/#check) · [Compare a process change with a lease](https://tryu-ai.github.io/one-bad-line/#cost) · [中文](README.zh.md)

[![Ten orders are highlighted in a grid of ten errors. The same ten errors could also fit on a single order.](preview.png)](https://tryu-ai.github.io/one-bad-line/)

Take 1,000 orders with ten lines each. If ten errors land on one order, 99.9% of orders are clean. If they land on ten separate orders, 99.0% are clean. **Both line reports are identical.** With a 99.5% threshold, the sixth affected order changes the verdict.

## Do 105 and 10.5 match?

[Try One Decimal](https://tryu-ai.github.io/one-bad-line/codes/) · [Check your own CSV or XLSX files](https://tryu-ai.github.io/one-bad-line/codes/#desk) · [Reproduce](codes/study/README.md). On 3,370 later batches from a public shoe warehouse dataset, one change adds 8,287 unit matches. Doing the same to 215 would undo 40. Find recurring differences between two exports, then check what each proposed pair breaks before changing a catalog.

## Does a heavier minimum affect your cartons?

[Check a batch locally](https://tryu-ai.github.io/one-bad-line/boxes/) · [How it works](boxes/README.md). In a 40 → 50 lb scenario, one inch can change the answer. Compare 49 × 11 × 11 with 49 × 12 × 12, then try a different dimensional divisor. No carrier login or rate table.

## A five-minute review

1. Use a single site, period and definition of an eligible line. Count one row per checked line, even when the quantity exceeds one.
2. Paste two aggregate columns, `lines_per_order,orders`. Enter either the exact number of bad lines or a half-up rounded line accuracy with one decimal. Specify the target percentage of orders with no bad lines.
3. If both passing and failing are possible, ask for one number. **How many distinct orders contained a bad line?** Try 5 and 6 on the equal-basket example. A built-in query shows how to compute the aggregates locally. Download both extreme allocations or print a one-page review.
4. For capital planning, start again with audited dispatch errors and avoidable cash cost. The separate cost tab compares two alternatives with keeping the current process. Test if the lease could beat both even with perfect prevention inside its scope.

Use a modern browser. Open [index.html](index.html) locally, or use the [Chinese page](zh/index.html). Each page is a self-contained file. No login, build, cookies, trackers or network calls are needed for calculations. Hosting providers can log web visits. A downloaded CSV or printout can contain your figures. Use synthetic examples in public issues.

## A result worth checking against your own mix

We used 18,957 historical invoices from [UCI Online Retail](https://doi.org/10.24432/C5BW33) as basket shapes only. We assigned **hypothetical** errors at one per 1,000 rows, rounding each month.

| Basket filter | Months that necessarily pass | Unresolved months |
|---|---:|---:|
| All qualifying rows | 0 | 12 |
| Only invoices with no rejected rows | 0 | 12 |
| Only invoices with 1–5 qualifying rows | 12 | 0 |

The simulated errors are not observed failures. No independence, picking performance or causal savings are assumed. These [108 calculations](study/bounds.csv), [sparse witnesses](study/witness.json) and [methods](STUDY.md) can be checked offline. Other definitions of accuracy, incomplete inspections and missed orders require separate evidence.

## Use in a local workflow

Node.js with BigInt supports the small CLI. A TSV works too. A report with many compatible answers stays unresolved.

```sh
node audit.cjs count 10 99.5 < example.csv
node audit.cjs shown 99.9 99.5 < example.csv
node audit.cjs count 10 99.5 --layouts < example.csv > layouts.csv
```

Input is UTF-8 with an optional header. The numbers are positive integers, with at most 5,000 rows and 100 million underlying lines. Repeated sizes are merged. The CLI returns JSON or a CSV with complete compressed layouts, including clean orders. In the rounded mode the two endpoints may have different numbers of bad lines.

```sh
python3 build.py
python3 study/bounds.py
node tests/bounds.js
python3 tests/economics.py
```

The core checks use standard libraries. [Study notes](STUDY.md) include an independent workbook reader, browser checks and limitations. The optional financial illustration uses fictional values and published price fragments. Check actual terms, eligibility, wages, coverage and capacity before any decision.

## Contribute a counterexample

A useful report has a tiny invented histogram, expected result, exact or rounded input, and the rule that makes the difference. A repeated use case or a reason why a spreadsheet already solves it is also valuable. Keep client names, invoices, workplace details and identifying data private.

Code under [Apache 2.0](LICENSE). Transaction-derived counts under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [NOTICE](NOTICE) for attribution and changes. Created with AI assistance.
