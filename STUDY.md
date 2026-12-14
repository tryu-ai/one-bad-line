# What can a line report certify?

The [local analysis plan](study/plan.md) documents prior exposure to aggregate counts in the same archive. The digest identifies a version only. This is a finite feasibility calculation with hypothetical errors. Nothing here estimates the frequency of a real mistake.

## Why separate the units

A [2001 distribution agreement](https://contracts.justia.com/companies/netgear-inc-940/contract/1139100/) describes a target of 99.9% correct picked order lines conditional on correct contents in stocked cartons. Appendix A of a [Shenzhen overseas warehousing standard](https://www.sz.gov.cn/attachment/1/1555/1555740/12057238.pdf) uses an order count for outbound accuracy. Those references have different tasks, parties and jurisdictions. Neither establishes this tool's threshold or a claim about current vendor performance.

The example assumes every order has at least one checked line. An order is clean exactly when all its checked lines are clean. Substitutions, allowances, late shipments, missing orders, serial numbers and partial inspections need explicit handling. Aggregate per the contract's unit, time, exclusions and site before using the tool. Keep only the final status of each distinct expected line. If the checked population is incomplete, the result applies at most to that population.

## Sharp bounds

Let `n` be orders, `L` the number of lines, `k` distinct bad lines and `s[1..n]` positive sizes sorted from largest to smallest.

- The smallest feasible number affected is the least `r` with `sum(s[1..r]) >= k`, using zero when `k = 0`. Any smaller set has insufficient capacity. Filling large orders first attains it.
- The largest feasible number is `min(n,k)`. Put one bad line in each of that many orders. Additional errors fit because `k <= L`.
- For an intermediate count, put one error in each of the chosen largest orders, then distribute remaining errors within them. This explains both the optional input check and the two compressed allocations in the CSV.
- In displayed-rate mode let `t` be the clean-line percentage in tenths, e.g. 999. Half-up display means `t - 0.5 <= 1000 (L - k) / L < t + 0.5`. The first permissible `k` is `floor(L (1999 - 2t) / 2000) + 1` and the last is `floor(L (2001 - 2t) / 2000)`. Intersect with `[0,L]`. Empty intervals are rejected. Use the first count for the smallest placement and the last for the largest. Adding one bad line changes the number affected by at most one, so there is no hole across successive counts.
- For a clean-order target `T` expressed as a fraction, the allowance is `floor(n (1 - T))`. The check passes for every feasible placement if the upper endpoint is within this allowance. It fails for every placement if the lower endpoint exceeds it. Otherwise ask for the distinct affected orders. The verdict uses integers. Display percentages are for reading only.

For 10,000 lines, 99.9% shown permits 6–15 bad lines. Exactly 5 would show 100.0% because the true value is 99.95%. Other rounding methods need different intervals. A single known exact count remains stronger evidence.

## Example shapes and stress tests

[D. Chen, Online Retail, UCI (2015)](https://doi.org/10.24432/C5BW33) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A UK retailer with wholesale buyers. A transaction row can represent several items. Repeated product rows remain separate.

[Extraction](study/extract.py) requires a six-digit invoice, a product code with five digits and up to two trailing ASCII letters, a positive integer quantity and a positive price. Among 541,909 rows, 9,291 lacked a standard invoice and 4,893 more failed other tests. The remaining 527,725 rows came from 19,773 invoices. None of the retained invoices crossed dates. Removing the partial December 2011 discarded 25,030 rows across 816 invoices. The study spans December 2010 through November 2011. We do not impute missing days.

Each month, choose `round_half_up(L/d)` synthetic errors, then replace that exact count with the displayed rate for the second run. The following sums of per-month endpoints use `d=1000`. Each month has a separate error budget.

| Filter | Orders | Lines | Simulated bad lines | Affected with exact counts | Affected using displayed rates |
|---|---:|---:|---:|---:|---:|
| All eligible | 18,957 | 502,695 | 502 | 12–502 | 12–747 |
| No rejected line on the invoice | 16,908 | 352,510 | 352 | 12–352 | 12–524 |
| 1–5 retained rows | 4,161 | 10,750 | 12 | 12 | 12–13 |

At a 99.5% threshold the all-size and no-rejected-line filters both leave all twelve months unresolved at each of `d=2000,1000,200`, for both representations. Short orders always pass at `d=2000,1000` and leave every month unresolved at `d=200`. These are overlapping views of the same baskets. The 108 rows in [bounds.csv](study/bounds.csv) are scenarios, not independent observations.

November 2011 has 2,751 invoices and 83,091 eligible rows. Exactly 83 simulated errors can affect 1–83 invoices. The allowance is 13. At 99.9% shown, 42–124 error lines and 1–124 affected orders are possible. No allocation provides a probability. The [saved witnesses](study/witness.json) list only affected baskets as `[lines,errors,count]`. The browser and CLI include the remaining clean orders as well.

## The value of one count

A [2007 agreement, Exhibit B section 4 and B-1](https://www.sec.gov/Archives/edgar/data/1030896/000113379607000130/bi70816ex991.txt) gives a structure for an unexcused performance shortfall. The actual factors and thresholds are redacted. Our independent illustration uses one metric and assumes a complete common population. Apply `fees × weight × max(0, target − clean_share)` at each feasible endpoint or the supplied distinct count. Round once to cents, half up. With $100,000 eligible fees and 30% weight, crossing from 5 to 6 errors on **different orders** out of 1,000 changes this fictional amount from $0 to $30. This does not establish a deduction for any real invoice. Test exceptions, caps, aggregation and interactions with other measures separately.

## A separate cost question

Do not propagate line errors from the example into a shipment forecast. A [six-case study](https://doi.org/10.1080/00207543.2023.2251060) discusses customer claims involving events beyond the warehouse. In a [public logistics discussion](https://www.reddit.com/r/logistics/comments/1rzrb1v/building_a_business_case_for_warehouse_automation/) a poster described a peak day of 8,000 orders and 1.2% dispatch errors. These are unverified. No vendor relationship, capacity or outcome is inferred.

The lease example uses the [Brightpick pricing page](https://brightpick.ai/pricing/) and [FAQ](https://brightpick.ai/faq/) as US reference fragments checked on 2026-12-14 UTC. Starting rent of $2,190 per robot per month, 15 robots, 36 months and implementation of $1,000 per robot subject to a $70,000 minimum give **$1,252,600** before racking, totes, site-specific costs and potential discounts. Editable implementation is the whole amount. Increasing the count does not change that field. No throughput is inferred and custom scenarios do not enforce the vendor's conditions.

All other inputs are hypothetical. Let `M` denote months. Count recurring changes relative to doing nothing.

```text
orders = average daily dispatches × working days per month × M
pool   = orders × actual dispatch error fraction × in-scope fraction
saved  = pool × prevention fraction for this option
net    = saved × net marginal cost per error
         + M × cash labor actually released
         − all setup and recurring costs for this option
gap    = lease net − max(0, process net)
```

Counts are expectations. Fractions of orders can arise. Compare undiscounted US dollars assuming equal delivered volume and service, mutually exclusive interventions, a common preventable pool and stable effects from month one. Do not count saved minutes if no payment disappears, include rework twice, or count returned product value as a full loss when it is resalable. Measure implementation time, ramp, uptime, financial terms and any extra capacity value separately.

At 4,000 orders per day, 26 days per month, 1.2% misdispatch, 50% in scope, 36 months and $40 per avoided error, the pool is 22,464 orders. Process A prevents half, costs $12,000 upfront plus $2,300 per month and saves no labor. Its net is $354,480. B prevents 80%, saves $12,000 per month in labor, and assumes zero other charges beyond the listed reference. Its net is −$101,752. The gap is −$456,232.

- At 100% prevention of in-scope errors B nets $77,960, still below A.
- At 80% prevention B needs at least **$24,673.12 monthly cash labor savings** to match the better alternative, $12,673.12 above the example. At $26,000 it leads by $47,768.
- Ignoring labor and alternative value entirely, covering B's gross spend using only 17,971.2 expected avoided errors requires at least **$69.71** per error. Under the intentionally optimistic 8,000/day, all in scope, full prevention case, the minimum is **$13.95** for 89,856 expected avoided errors. At one cent less each example falls short by $7.36. No finite error-only threshold covers positive costs when expected prevention is zero.

The calculator uses BigInt cents and an exact denominator for rates. Thresholds round up to cents. Net display rounds half away from zero. Ranking uses unrounded values. The volume input counts orders per day, with 1–31 operating days per month. Rates allow up to four decimal places of percent.

## Reproduce

Python 3.14 and Node 26 were used. The core calculation requires no package install. From the checkout root, run the commands in the [README](README.md). To check extraction separately, obtain the [UCI zip](https://archive.ics.uci.edu/static/public/352/online+retail.zip). Its SHA-256 is in [the plan](study/plan.md).

```sh
python3 study/extract.py /path/to/online.zip
python3 study/bounds.py
python3 -m pip install python-calamine==0.10.0
python3 tests/alternative.py /path/to/online.zip
python3 -m pip install playwright==1.66.0
python3 -m playwright install chromium
python3 tests/browser.py
```

The extraction and bounds scripts verify saved data by default. Only `--write` regenerates it. A second reader uses Calamine, SQLite and exhaustive integer search for compatible rounded counts. [JavaScript checks](tests/bounds.js) enumerate 11,184,810 placements over all 4,095 ordered compositions of one through twelve lines, compare all study records and check decimal ties. [Rational cross-checks](tests/economics.py) cover 811 financial scenarios. Browser tests include local-only operation, layout downloads, changing verdicts and threshold inputs across seven widths in two languages. Pass `--channel chrome` to the browser test or optional [cover renderer](tests/cover.py) to use installed Chrome instead.
