"use strict";
const fs = require("node:fs");
const B = require("./src/bounds.js");
try {
  const args = process.argv.slice(2);
  if (
    args.length < 2 ||
    args.length > 4 ||
    !["count", "shown"].includes(args[0]) ||
    (args.length === 4 && args[3] !== "--layouts")
  ) {
    throw new RangeError(
      "usage: node audit.cjs count|shown VALUE [TARGET_PERCENT [--layouts]] < basket-counts.csv",
    );
  }
  const [mode, value, target = "99.5", layouts] = args;
  const hist = B.parse(fs.readFileSync(0, "utf8"));
  const result = B.evaluate({ hist, mode, value, target });
  if (layouts) process.stdout.write(B.csv(result));
  else {
    const { orders, lines, e0, e1, allow, min, max, status, displayTenths } = result;
    process.stdout.write(
      JSON.stringify(
        {
          orders,
          lines,
          targetPercent: target,
          allowedAffected: allow,
          shownCleanLinePercent: (displayTenths / 10).toFixed(1),
          badLines: [e0, e1],
          affectedOrders: [min, max],
          status,
        },
        null,
        2,
      ) + "\n",
    );
  }
} catch (error) {
  console.error(error instanceof RangeError ? error.message : "Could not read aggregate inputs.");
  process.exitCode = 2;
}
