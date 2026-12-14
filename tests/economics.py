"""Independent break-even tests. Uses exact rationals with USD as the base unit."""

from fractions import Fraction as F
from pathlib import Path
from math import ceil
from random import Random
import subprocess
import json

root = Path(__file__).resolve().parents[1]
rng = Random(41)
inputs = [
    {},
    dict(rLabor="26000"),
    dict(daily="8000", scope="100", rEffect="100"),
    dict(daily="0"),
    dict(wrong="0"),
    dict(scope="0"),
    dict(rEffect="0"),
    dict(rent="0", install="0", unit="0", rLabor="0", pSetup="0", pMonthly="0"),
    dict(
        robots="1000000",
        daily="100000000",
        months="1200",
        unit="100000000000",
        days="31",
        rent="100000000000",
        rEffect="100",
        wrong="100",
        scope="100",
    ),
    dict(rLabor="24673.11"),
    dict(rLabor="24673.12"),
]
for _ in range(800):
    x = {
        "daily": str(rng.randint(0, 50000)),
        "days": str(rng.randint(1, 31)),
        "months": str(rng.randint(1, 61)),
        "robots": str(rng.randint(1, 100)),
    }
    for key in [
        "unit",
        "rent",
        "install",
        "rSetup",
        "rMonthly",
        "rLabor",
        "pSetup",
        "pMonthly",
        "pLabor",
    ]:
        x[key] = "%d.%02d" % divmod(
            rng.randint(0, 100000 if key == "unit" else 5000000), 100
        )
    for key in ["wrong", "scope", "rEffect", "pEffect"]:
        x[key] = "%d.%04d" % divmod(
            rng.randint(0, 1000000 if key != "wrong" else 20000), 10000
        )
    inputs.append(x)
js = """
const E=require('./src/economics.js');
const assert=require('node:assert/strict');
const input=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
const run=x=>E.evaluate({...E.defaults,...x});
for (const row of [{unit:'1.000'}, {unit:'1e4'}, {scope:'100.0001'}, {wrong:'0.00233'},
  {pEffect:'-1'}, {rEffect:''}, {rSetup:'100000000001'}, {robots:'0'}, {months:'0'},
  {days:'32'}, {daily:'1.2'},{days:'0'}, {rLabor:'0/0'},{pMonthly:'#REF!'}])
    assert.throws(()=>run(row),RangeError);
console.log(JSON.stringify([E.defaults,E.den,input.map(run)],(_,n)=>typeof n==='bigint'?String(n):n));
"""
base, den, results = json.loads(
    subprocess.check_output(
        ["node", "-e", js], cwd=root, input=json.dumps(inputs), text=True
    )
)
den = int(den)
assert len(results) == len(inputs)
for index, (changes, item) in enumerate(zip(inputs, results)):
    v = {k: F(n) for k, n in (base | changes).items()}
    m = v["months"]
    units = v["daily"] * m * v["days"]
    wrong = units * v["wrong"] / 100
    pool = wrong * v["scope"] / 100
    assert (
        int(item["orders"]) == units
        and F(item["wrong"]) / den == wrong
        and F(item["pool"]) / den == pool
    )
    fixed = v["robots"] * m * v["rent"] + v["install"]
    assert int(item["rBase"]) == fixed * 100
    scores = {"stay": F(0)}
    for tag, opt, cost in [("p", "process", 0), ("r", "robot", fixed)]:
        cost += v[tag + "Setup"] + m * v[tag + "Monthly"]
        benefit = pool * v[tag + "Effect"] / 100
        revenue = benefit * v["unit"]
        wages = v[tag + "Labor"] * m
        net = revenue + wages - cost
        scores[opt] = net
        data = item[tag]
        assert int(data["cost"]) == 100 * cost and int(data["wages"]) == 100 * wages
        assert F(data["avoided"]) / den == benefit
        assert (
            F(data["gross"]) / (den * 100) == revenue
            and F(data["net"]) / (den * 100) == net
        )
        if not benefit and cost:
            assert data["only"] is None
        else:
            n = int(data["only"])
            assert (
                n >= 0
                and n * benefit >= 100 * cost
                and (n == 0 or (n - 1) * benefit < 100 * cost)
            )
    assert item["frontRunner"] == [
        k for k, vv in scores.items() if vv == max(scores.values())
    ]
    gap = net - max(scores["stay"], scores["process"])
    assert F(item["gap"]) / (den * 100) == gap
    assert F(item["canSpend"]) / (den * 100) == gap + cost
    assert F(item["bestPossible"]) / (den * 100) == pool * v["unit"] + wages - cost
    assert int(item["extra"]) == max(0, ceil(-gap * 100 / m))
    assert int(item["labor"]) == max(0, ceil((wages - gap) * 100 / m))
    if index in [0, 2]:
        assert (F(int(data["only"]) - 1, 100) * benefit - cost) == F("-7.36")
assert results[0]["r"]["only"] == "6971" and results[2]["r"]["only"] == "1395"
assert results[0]["extra"] == "1267312"
assert int(results[9]["gap"]) < 0 <= int(results[10]["gap"])
print(
    f"{len(results)} cash-flow comparisons verified against Python Fraction, including cents and impossible cases"
)
