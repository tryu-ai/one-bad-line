"""Independent workbook aggregation with Calamine and a query, no shared filters or arithmetic."""

import sys
import json
import hashlib
import sqlite3
import csv
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from decimal import Decimal, ROUND_HALF_UP
from bisect import bisect_left
from itertools import accumulate
from python_calamine import CalamineWorkbook

HOME = Path(__file__).resolve().parents[1] / "study"


def val(x):
    return str(int(x)) if type(x) is float and x.is_integer() else str(x).strip()


def check(path):
    src = path.read_bytes()
    assert (
        hashlib.sha256(src).hexdigest()
        == "f5385cbb54bbebf7196389109c6b0621faab0c304e3702548165e71c84aede8b"
    )
    with ZipFile(BytesIO(src)) as z:
        book = CalamineWorkbook.from_filelike(BytesIO(z.read("Online Retail.xlsx")))
    rows = book.get_sheet_by_index(0).iter_rows()
    next(rows)
    d = sqlite3.connect(":memory:")
    d.execute(
        "create table input(invoice text,stock text,units real,stamp text,price real)"
    )
    d.executemany(
        "insert into input values(?,?,?,?,?)",
        ((val(r[0]), val(r[1]), r[3], r[4].date().isoformat(), r[5]) for r in rows),
    )
    d.executescript("""
      create table counts as
      with x as (
       select invoice,stamp,
        case when length(stock) between 5 and 7 and substr(stock,1,5) not glob '*[^0-9]*'
        and substr(stock,6) not glob '*[^a-zA-Z]*' and units>0 and cast(units as integer)=units and price>0
        then 1 else 0 end ok
        from input where length(invoice)=6 and invoice not glob '*[^0-9]*')
       select invoice, sum(ok) n, count(*) as raw,
         substr(min(case when ok=1 then stamp end),1,7) month,
         count(distinct case when ok=1 then stamp end) as days
       from x group by invoice having sum(ok)>0;
    """)
    assert d.execute("select sum(n),count(*),max(days) from counts").fetchone() == (
        527725,
        19773,
        1,
    )
    original = json.loads((HOME / "baskets.json").read_text())["baskets"]
    for cut, where in {"all": "1", "intact": "n=raw", "short": "n<=5"}.items():
        freq = {}
        for m, k, a in d.execute(
            f"select month,n,count(*) from counts where month<'2011-12' and {where} group by month,n order by month,n"
        ):
            freq.setdefault(m, []).append([k, a])
        assert original[cut] == freq
    print("Independent date, row and invoice counts agree.")


def rounded(n, m):
    return int((Decimal(n) / m).to_integral_value(rounding=ROUND_HALF_UP))


def check_ranges():
    original = json.loads((HOME / "baskets.json").read_text())["baskets"]
    with (HOME / "bounds.csv").open() as f:
        rows = list(csv.DictReader(f))
    for case in rows:
        hist = original[case["cut"]][case["month"]]
        sizes = sorted([s for s, c in hist for _ in range(c)], reverse=True)
        sums = list(accumulate(sizes, initial=0))
        n = len(sizes)
        total = sums[-1]
        e = rounded(total, int(case["denominator"]))
        display = rounded((total - e) * 1000, total)
        candidates = [
            k for k in range(total + 1) if rounded((total - k) * 1000, total) == display
        ]
        assert e == int(case["errors"])
        assert [display, candidates[0], candidates[-1]] == [
            int(case[k]) for k in ("clean_tenths", "min_errors", "max_errors")
        ]
        for point, first, last in [
            ("exact", e, e),
            ("display", min(candidates), max(candidates)),
        ]:
            least = bisect_left(sums, first)
            most = min(n, last)
            decision = (
                "meets"
                if Decimal(n - most) / n >= Decimal("0.995")
                else "misses"
                if Decimal(n - least) / n < Decimal("0.995")
                else "unresolved"
            )
            assert decision == case[point]
            prefix = "" if point == "exact" else "display_"
            assert [least, most] == [
                int(case[p + "_" + prefix + "affected"]) for p in ("min", "max")
            ]
    print(len(rows), "monthly bounds, rounding intervals and threshold checks agree.")


if __name__ == "__main__":
    check(Path(sys.argv[1]))
    check_ranges()
