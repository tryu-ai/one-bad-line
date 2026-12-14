# When can a line-level report decide an order-level check?

Local plan, 2026-12-14 UTC. A previous basket-count project saw totals and some size cutoffs in this archive, including 527,725 eligible rows across 19,773 invoices. This note precedes calculating the new monthly bounds. A local digest identifies a version and does not establish an external registration time.

## Setting and limits

D. Chen (2015), Online Retail, UCI Machine Learning Repository. https://doi.org/10.24432/C5BW33 · CC BY 4.0. File SHA-256 f5385cbb54bbebf7196389109c6b0621faab0c304e3702548165e71c84aede8b. An invoice serves only as a basket, an included row only as an accounting line. The archive has no observed picking failures, shipment outcomes, robot use, returns attributable to picking, or savings labels. There are wholesale customers and possible gaps in trading days. Do not infer a current e-commerce mix.

Select six-digit numeric invoice IDs. Keep rows with a stock code of five digits and zero to two trailing ASCII letters, a positive integer quantity and a strictly positive unit price. Count rows exactly once, without collapsing repeated product codes. If an invoice spans dates, group by its earliest qualifying date and report how many cross dates. Do not include raw IDs, text or customer fields in outputs. Publish only frequency counts by month and size plus aggregates.

## Main comparison

Use the twelve calendar months from December 2010 to November 2011. Omit the partial December 2011. Use all sizes in the primary analysis. Also show the sensitivity to filtering invoices with any rejected line and to restricting to baskets of 1–5 included lines. These are separate cuts. Within each calendar month and cut, assign exactly one hypothetical bad line per 1,000 eligible lines, rounding the count half up to the nearest integer. These are distinct rows, with no stochastic independence assumption.

An order is affected if at least one of its lines is bad. No further causes count in this check. The illustrative rule accepts at least 99.5% unaffected orders including equality. Find the fewest and most affected orders consistent with the multiset of basket sizes. A concentrated allocation exhausts large baskets first. A dispersed allocation hits at most one line per basket until all baskets are affected. Mark the result as always meets, always misses or unresolved. Count unresolved months, report both endpoint values and show feasible witnesses for the primary analysis. Do not discard empty, all-pass or all-fail groups.

## Losing precision

Replace the exact number of bad lines by the resulting clean-line percentage displayed to one decimal place with round-half-up. Recover the feasible interval of integer error counts at that precision and repeat the threshold comparison. Verify the new lower bound is no larger, the upper bound no smaller and that the exact count remains feasible. For context repeat the primary exact/rounded comparison with target error counts at 1 per 2,000 and 1 per 200. Report all cuts. There is no hypothesis test, no independence across months and no claim that a threshold is a standard.

## Independent checks

Use a second reader and SQLite to recompute basket counts and time buckets. For small synthetic baskets enumerate every error placement and compare against the bounds, including visible rounding. Check each public example in another language implementation. Keep the financial exercise separate. Actual post-dispatch error rates, fixable fractions and unit costs cannot be inferred by combining hypothetical line errors with these baskets.
