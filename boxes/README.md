# Will your carton gain ten billed pounds?

[Try one carton](https://tryu-ai.github.io/one-bad-line/boxes/) · [Check a local CSV](https://tryu-ai.github.io/one-bad-line/boxes/#batch) · [中文](README.zh.md)

[![Two equally light cartons. One goes from 43 to 50 billed pounds. The other stays at 51.](preview.png)](https://tryu-ai.github.io/one-bad-line/boxes/)

A dimension-based minimum shifts from 40 to 50 lb. A **49 × 11 × 11** inch carton at 12 lb could gain seven billed pounds. A slightly larger **49 × 12 × 12** starts at 51 billed pounds using a divisor of 139, so the floor change adds zero. It can still cost more to ship the larger carton.

## Quick screen

- If each side **rounds up to at least 12 inches**, the 139 scenario cannot add billed pounds through this floor. If the longest rounded side is at most 48, a shortest rounded side of 8 or more also rules out this increase.
- A different divisor can invalidate the shortcut. At **166**, the larger carton in the illustration goes from 43 to 50 billed pounds.
- Looking at length alone misses a 32 × 30 × 7 carton. Length plus girth reaches 106 inches. Under 139 it may gain one billed pound.

These statements apply only under the explicit assumptions below. A positive result is a reason to get matched quotes. Verify the actual service, rounded dimensions, classification, date and agreement before any changes.

## Work locally

Open [index.html](index.html) in a modern browser. It contains the complete calculator. No logins, remote prices, external scripts or analytics. The web host can log visits. Do not provide customer names or tracking data.

Paste a table or open a UTF-8 comma- or tab-separated file, up to 1.5 MB, 10,000 data rows. Select inches and pounds, or centimeters and kilograms, then a divisor in cubic inches per pound. Enter measurements at the exterior, in any order. Changing units reinterprets the raw numbers. The single and batch settings are independent.

```csv
length,width,height,weight,qty,quote_before,quote_after
49,11,11,12,20,65.00,75.00
49,12,12,12,11,66.00,69.50
32,30,7,9,16,,
```

These prices are **invented**. You can omit the header or last two columns. Use plain numbers with a decimal point and no currency symbols, thousands separators, quotes or formulas. Positive measurements accept up to eight decimals. Quantities are integers between 1 and 1,000,000. USD quotes use at most two decimals, either both present or both blank. Avoid including private prices in shared exports.

In this excerpt, 36 of 47 parcels need another look. The first 20 have an illustrative combined difference of $200. The remaining 16 are unpriced. The larger 11 also have a price change that is **excluded** because the minimum adds no weight to them. This is intentionally a narrow screen. An estimate of the total tariff increase would have to include every fee and every parcel.

Compare before and after quotes on otherwise identical packages, destinations, packaging and discounts. To isolate this minimum alone, keep a single tariff and compare the two billed weights under that schedule. The example file uses synthetic quotes. Entering two different dates' quotes also captures unrelated changes.

The CSV export is in original row order. By default the on-screen preview ranks up to 60 rows by total additional billed pounds. The exported `dimension_flags` column records all size conditions, including when another classification takes priority.

| Status | What to do |
|---|---|
| `change` | Reprice the affected size using your own rates. The example comparison applies to this group. |
| `covered` | Natural weight is at least 50 lb already. Check fee changes separately. |
| `ordinary` | No dimensional flag. Other fees may apply. |
| `weight` | Actual weight exceeds 50 lb. Evaluate that classification separately. |
| `outside` | Check large-package or service limits separately. No floor estimate. |

## What to requote first

[Separate the effects](https://tryu-ai.github.io/one-bad-line/boxes/#money) · [Full fictional list](example.csv) · [Dates](https://tryu-ai.github.io/one-bad-line/boxes/#dates)

Columns 6 and 7 hold the old and new prices per parcel. Optional column 8, `new_at_old_lb`, prices the very same parcel under the terms of column 7 but at the billed pounds under the old minimum. Use a defensible tariff calculation or leave it blank. Never misstate measurements to obtain a quote. Recheck all prices when changing units, size, divisor, destination, service or pricing terms.

- Floor effect = (column 7 − column 8) × quantity. Other changes = (column 8 − column 6) × quantity. Arithmetic uses integer cents.
- Both components are computed for affected rows with all three prices. Two-price subtotals can cover more units. This convention values the floor under the new rates. Using old rates could assign interactions differently. Check negative values. A quote difference alone does not establish attainable savings.
- In the full sample, line 2 adds 350 billed pounds and line 3 adds 140. The latter ranks ahead on the cost of the floor alone, $180 against $70. The 60 units with three prices have a $745 increase, made up of $265 from the floor and $480 from other changes. Prices for 16 affected units are missing. Ranks can change.
- Switch between total extra pounds, known floor effect in descending order of signed dollars, and affected rows with missing prices. Each view shows up to 60 rows. The CSV preserves every row with appended `new_at_old_lb_usd`, `floor_delta_usd` and `other_delta_usd` fields.

### Why zones matter

On December 14, 2026 we checked one illustrative public rate schedule. See the [2027 FedEx US preview](https://www.fedex.com/content/dam/fedex/us-united-states/services/Service_Guide_2027_preview.pdf) printed page 119 for Ground. For each of zones 2–8, subtract each of the 40 through 49 lb base prices from the 50 lb price. Compare two different gains in pounds, choosing a zone for each. That gives 45 × 7 × 7 = 2,205 comparisons at equal quantities. Fewer extra pounds cost more in 436 comparisons. Five tied. There was no strict reversal within a zone. This enumeration does not reflect actual shipment frequencies. It excludes discounts, fuel, zone changes and other fees.

The [US notice](https://www.fedex.com/en-us/shipping/rate-changes.html) and printed page 129, note 4 place the FedEx dimension-based handling minimum change on January 18, 2027, after the base price change on January 4. See also printed pages 130 and 137. The separate announcement below has a different effective date. Test only eligible single cartons and price each service independently.

## Stated scenario and limits

This is an independent stress test built on December 14, 2026. For the reference announcement, visit [UPS](https://www.ups.com/) in the US and look for **2027 UPS Daily Rates Information**, effective December 21, 2026. For prior measurement and classification context see the 2026 US Daily Rates guide updated September 7, PDF pages 21, 181 and 183. This exercise holds earlier classifications fixed and changes only a dimension-based weight floor. The complete effective guide and a shipper's own agreement take precedence. This project does not reproduce the carrier's rates, supply live quotes or claim affiliation.

For an ordinary single corrugated parcel in the contiguous US, convert cm by 2.54 and kg by 0.45359237. Round each side and weight up separately, sort L ≥ W ≥ H, and compute `v = L × W × H` and `g = L + 2W + 2H`. Set aside L > 96, g > 130, v > 17,280, or actual weight above 110. Otherwise weight above 50 takes priority. The size tests for remaining parcels are G (g > 105), L (L > 48), W (W > 30) and C (v > 10,368).

If at least one size test applies, take `b = max(rounded actual pounds, ceil(v / divisor))`. Compare `max(40,b)` with `max(50,b)`. Each parcel can contribute at most ten extra pounds to the sum. A size flag alone does not imply a change. At 139 you need volume at most 6,811 cubic inches and actual weight at most 49 lb. A volume-only trigger cannot qualify.

Check nonstandard packaging, mixed or multi-piece loads, negotiated exceptions, freight pricing, international, retail, flat-rate and non-contiguous services separately. The input cannot infer these. Use a real redesign only after confirming product fit, interior clearances and protection. The suggested one-side cap is a geometric boundary, never a value to report without remeasuring. Declare the actual exterior measurements and weight.

## Enumeration

The [local plan](study/plan.md) records the conjectures and earlier exploratory checks. The [Python enumeration](study/shapes.py) sorts all positive integer side triples up to 96 inches and filters the scope above. At one pound actual weight, 14,022 of 23,131 in-scope shapes trigger a size test. The [counts](study/shapes.json) are mathematical, without any claim about real shipment frequency.

| Divisor in³/lb | Shapes with an increase | Max shortest side | Max shortest side if L ≤ 48 |
|---|---:|---:|---:|
| 139 | 7,368 | 11″ | 7″ |
| 166 | 8,387 | 12″ | 9″ |
| 200 | 9,600 | 21″ | 21″ |

The one-pound sweep also establishes the upper limits for heavier shipments. Raising actual weight can only shrink this incremental effect before another branch takes precedence. Divisors other than 139 are sensitivity exercises.

From this directory, Python with the standard library and Node support the first three commands. For the last, install Playwright and Chromium or add `--channel chrome` for installed Chrome.

```sh
python3 study/shapes.py
node tests/shapes.js
python3 build.py
python3 tests/browser.py
```

The JS cross-check repeats the sweep in a different order and tests 3,747,222 combinations of actual pounds, dimensions and divisors, plus fractions, boundaries, conversions and optional quotes. The browser check includes a local 9,811-row file. For a correction, use only a small synthetic example and the applicable public rule. Software under the [parent license](../LICENSE). Original illustrative data and drawings, developed with AI assistance. See [NOTICE](../NOTICE).
