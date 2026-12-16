# One Decimal

**The order says 105. The pick list says 10.5. Should 215 change to 21.5 too?**

[Play with 3,370 batches](https://tryu-ai.github.io/one-bad-line/codes/) · [Check two files](https://tryu-ai.github.io/one-bad-line/codes/#desk) · [中文](README.zh.md) · [Study and reproduction](study/README.md)

[![A shoe with a 105 tag and a pick list marked 10.5.](cover.png)](https://tryu-ai.github.io/one-bad-line/codes/)

In one public warehouse dataset, pairing 105 with 10.5 matches **8,287** more units in later records. Changing 215 as well breaks **40** existing matches. The pick list already uses 215.0.

Take two exports covering the same orders. Find recurring code differences and check the suggested pairs on other batches. The checker shows which old matches you lose, points back to the rows and saves only the trial rules you choose. No account, server, credentials or installation.

## A one-minute check

1. Open [the demo](https://tryu-ai.github.io/one-bad-line/codes/) and click **Try sample files**. Or download [orders](examples/orders.csv) and [picks](examples/picks.csv). The sample is invented.
2. Nine early batches suggest 85 and 8.5 go together. Both sides of **A03** already say 85. Try the second pair, then filter by **Fewer matches**. The change adds five matches elsewhere but loses one here.
3. Remove the second pair. Download the review CSV to record a decision. Choose **Save selected pairs**. On a new batch, choose **Use saved pairs on every batch** and load that JSON. Recheck the evidence each time.

## What goes in

|Field|What to use|
|---|---|
|Order or batch|An ID shared across both systems. Use an immutable order ID to check individual orders. When checking a batch, different orders inside it can offset one another.|
|Code|A size, a SKU or another label whose spelling differs between exports. Case matters. Preserve leading zeros as text.|
|Quantity|A whole count in the same unit on both sides, up to one billion per row. Split rows are summed. Zero rows are skipped. Blank codes count toward totals but never match.|
|Style, optional|A stable product family when the code is a variant such as a size. Map the field on both sides. Leave both blank for full SKUs that identify products directly.|
|Date, optional|On the left table. All positive rows for an ID must have the same day. Dates before the chosen day supply votes. The rest form the check set. Right-only IDs with no day are reported outside this check.|

Use a visible value sheet in an ordinary XLSX file, or a delimited table with a named header row. The browser reads hidden rows and raw cell values. It skips formatting and refuses formulas or cell errors in selected columns. Export merged or unusual sheets as values. Use text for IDs, especially formatted numbers. Maximum per table is 32 MiB, 360,000 records, 256 columns and 3.9 million cells. Additional expansion and text limits apply. Use recent desktop browsers for large files.

**No common transaction ID?** A shared catalog or supplier crosswalk is a better starting point. Two independent stock snapshots cannot establish aliases here. Separate warehouses and periods before comparing. Verify pack sizes and returns separately.

## What comes out

- **Review CSV** lists suggestions, training votes, potential gains and losses, and space for a decision. An occupied code means the proposed target already exists on the left or the original appears on the right. The default preview uses check results to leave conflicts and pairs with no gains unchecked. **Try all** tests the full original set.
- **Filtered rows CSV** shows original left, trial left and right quantities for each code in each selected group. First record numbers point to the start of the group in each source. For text files these count logical records, including the header. For worksheets they use sheet row numbers. The CSV includes every group in the current filter, even where the screen shows a preview.
- **Rules JSON** stores the selected code pairs and formatting choices. It carries no transaction rows. Keep it private if the codes are sensitive.

Import CSV identifiers as text. A leading apostrophe protects values beginning with formula characters. Review the source files before changing any product mapping. Frequent substitutions or items always sold together can produce unanimous votes. A balanced batch only establishes count agreement. It cannot prove what was physically picked or which customer received it.

## Privacy and reuse

Save an offline copy with **Save offline**. Parsing and comparisons run locally in a worker. The checker makes no upload or analytics requests. Visiting the hosted page or following an external link can create ordinary server logs. Exports and printouts contain identifiers. **Clear** discards the current inputs and worker. Downloaded copies stay on your device.

[Build and tests](BUILD.md) · [Apache 2.0 source license](LICENSE) · [Dependencies and data](NOTICE) · [Back to One Bad Line](../README.md)
