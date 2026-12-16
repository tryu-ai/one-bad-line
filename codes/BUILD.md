# Build One Decimal

Serve this directory as static files or open `index.html` directly. The two pages each include a script, a worker, styles, illustrations, sample tables, aggregate results and dependency notices. Keep the notices with redistributed copies. No database or web service is required. Use the root of this directory (`codes/`) for the following commands.

## Regenerate the two pages

Use Node.js 22 or later with npm, and Python 3.11 or later. Only the installation step needs to fetch third-party packages. esbuild is a build tool. The lockfile pins its version and the parser dependencies.

```sh
npm ci --ignore-scripts --no-audit --no-fund
./node_modules/.bin/esbuild src/worker.js --platform=browser --target=es2020 --bundle --format=iife --minify --outfile=lib/worker.min.js
python3 build.py
node --test tests/*.test.mjs
```

`src/engine.js` contains the matching and scoring rules. `src/data.js` handles tabular input, validation and output. `src/books.js` reads spreadsheets. `src/worker.js` manages file operations and the in-memory session. `src/ui.js` handles the interactive receipt and checker. `build.py` inserts the generated worker and computes the content security hashes. Editing only the generated pages will leave those hashes stale. The two PNG covers are static preview art.

## Recompute the warehouse example

Follow [the study instructions](study/README.md) for the two original CSV files. All the Python code uses only the standard library. The independent SQL check requires SQLite 3.39 or later. Use the directory containing both CSV files as the argument in this example.

```sh
raw=/path/to/the/two/files
python3 study/replay.py "$raw" | cmp - study/totals.json
python3 study/story.py "$raw" | cmp - study/story.json
python3 study/months.py "$raw" | cmp - study/months.json
python3 study/check.py "$raw"
node tests/warehouse.mjs "$raw"
```

To change the example intentionally, first inspect the diff in the three JSON outputs and update the surrounding text and tests. Rebuild both pages and check them locally. The included example CSV files and unit tests work without the original data.

## Browser check

1. Open both pages offline. Toggle each of the three switches. With just the first and third on, expect 75,944 matches and 2,725 balanced batches.
2. Try the sample files in the checker. Enable the 85 pair. Filter for fewer matches and locate A03. Download the detail file, then change the filter and download again.
3. Remove that pair and save the other rule. Reuse the saved file in the all-batches mode. Changing inputs should clear previous results until you run again.
4. Clear the page. No row or pair should survive. Downloads are separate files.
