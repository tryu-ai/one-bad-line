# A size that looks ten times too big

A pick wave groups work in the warehouse. Several orders may share a wave. One order can span several waves. A match here counts units with compatible labels and quantities. A shipment, correct delivery, or verified product identity would need other evidence.

[Try the comparison](https://tryu-ai.github.io/one-bad-line/codes/) · [All counts](totals.json) · [Eight switch combinations](story.json) · [Monthly checks](months.json)

## Reproduce

Download version 1 of [Order Picking Dataset from a Warehouse of a Footwear Manufacturing Company](https://data.mendeley.com/datasets/pf2w725pw3/1) by Rodrigo Furlan de Assis (2024), Mendeley Data, [DOI](https://doi.org/10.17632/pf2w725pw3.1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The publisher describes a real warehouse with anonymized and randomized data. Our aggregates combine and transform its records. Keep both semicolon-separated files unchanged. `replay.py` checks the original SHA-256 values. [Command lines](../BUILD.md) cover the reference implementation, an independent SQL calculation and the browser engine in Node.

To use the browser directly, select these columns, enable trimming and removal of zero-only decimal tails from codes, and use a date split at 2023-07-01. The dates use day/month/year. Test all nine suggestions. Save the nine pairs to check all dates in a second run.

|Field|Customer_Order.csv|Picking_Wave.csv|
|---|---|---|
|Batch|waveNumber|waveNumber|
|Style|Reference|reference|
|Code|Size (US)|Size (US)|
|Units|quantity (units)|quantityToPick (units)|
|Day|creationDate|Use the order day|

The source has 122,370 order rows and 215,192 pick rows. Skip 33 zero-quantity rows. Count 20 order units with a blank size as unresolved. Each of 9,784 order waves has one creation day. All 9,707 pick waves have a corresponding order wave. Of 32,634 orders, 4,024 span waves. No order crosses the date split.

## How a pair gets a vote

1. Trim field edges. Drop an all-zero decimal suffix from a size, so 215.0 becomes 215 and 10.5 stays 10.5. Keep leading zeros.
2. Sum units by wave, style and size. Cancel exact sizes at the smaller of the two quantities in each group. Blank sizes never earn a match.
3. When a wave and style have just one residual size on each side, both present and with equal quantities, count support for that pair. Each wave contributes at most once per pair. A style can count toward coverage even when its wave supported that pair for another style too.
4. Require five supporting waves and three styles. The pair must account for at least 95% of the votes involving its source and at least 95% involving its destination. Reject an old code already on the right or a proposed destination already on the left. Fit only on the early period.
5. On later waves, translate selected sizes on the left once. Recompute the sum of per-size minima. Report positive and negative changes separately across wave-and-style groups. A whole wave balances only when all its groups have identical, complete counts. No quantity can be borrowed from another wave or style.

This is an exploratory replay. We saw date coverage, size vocabularies, sample rows and some full-table aggregates before specifying the comparison. The automatic rule takes its votes from the earlier period. The manual size ranges were informed by the full vocabulary. The checker also uses check-set results to choose a cautious starting selection. The study applies **all** pairs that passed the early rule.

## What changed

The earlier 6,414 waves run from January 5 through June 30, 2023. They include 39,491 wave-and-style groups on the order side, 37,004 present on both sides. There are 13,843 isolated residual groups and ten distinct pairs. Nine qualify, from 45 → 4.5 through 125 → 12.5 in steps of ten on the left.

The later 3,370 waves run from July 1 through October 19, with 79,371 order units and 75,944 planned pick units. Of the 193 later styles, 184 also appear in the earlier period.

|Trial on later waves|Matched units|Balanced waves|New matches|Lost matches|
|---|---:|---:|---:|---:|
|Trim and remove .0|51,307|411|0|0|
|Only 105 → 10.5|59,594|671|8,287|0|
|Other eight suggestions|67,657|1,149|16,350|0|
|All nine|75,944|2,725|24,637|0|
|Only 215 → 21.5|51,267|408|0|40|
|Nine plus 215 → 21.5|75,904|2,722|24,637|40|

The first pair alone balances 260 additional waves. The other eight alone balance 738 more. A further 1,316 waves need both sets. Even after all nine, 645 waves remain open with 3,427 order units unmatched. Among the 8,411 order units marked 105, 124 remain unmatched.

## What could fool us

- **Rare sizes.** Applying the nine to the entire period matches 215,168 of 215,192 pick units. The remaining 24 say 3.5, all before July, across six waves. Only two waves offer isolated votes for 35 → 3.5, covering two styles. Both support thresholds fail. Adding the pair in hindsight matches the 24. There is no later 3.5 example to check that decision. The order side still has 13,003 unmatched units even with this extra pair.
- **An easy rule can destroy matches.** Moving the decimal in all sizes from 15 through 9,995 ending in 5 yields 207,854 matches across the full period, up from 149,514. Under that increase are 7,251 lost matches at group level and 325 previously balanced waves that now fail.
- **Repeated products.** Reserve styles whose first SHA-256 byte (UTF-8 reference) is divisible by four. Train on the other styles in January–June, then check only the reserved styles in July–October. Eight pairs change 12,632 to 19,800 of 19,803 pick units for 52 unseen styles. Balanced slices rise from 722 to 2,199 of 2,489. Each slice includes only the reserved styles, so it cannot certify an entire original wave.
- **Corrupted IDs.** Shuffle whole pick waves once in the later period with Python seed 347. No wave keeps its original ID. The nine pairs still add 438 apparent matches, from 1,069 to 1,507. Just one wave balances before and after. One shuffle is a diagnostic, with no significance claim.
- **No independent truth labels.** Two items always sold together, routine substitutions, changes of pack size or repeated bad labels can all align counts. Confirm the catalog and item label before editing any system. All months and product slices come from one warehouse.

The switch index in `story.json` is the sum of 1 for the 105 pair, 2 for the 215 guess and 4 for the other eight. Each row gives matched units, balanced waves, gained units, lost units, newly balanced waves, newly unbalanced waves and unmatched units for the selected source codes. The teaching switches and the two small example files are separate from the real-file checker.
