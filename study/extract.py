"""Reduce the source workbook to anonymous month × retained line-count frequencies."""

from collections import Counter
from datetime import date, timedelta
from decimal import Decimal
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
HEX = "f5385cbb54bbebf7196389109c6b0621faab0c304e3702548165e71c84aede8b"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
MONTHS = ["2010-12"] + [f"2011-{n:02d}" for n in range(1, 12)]
FIELDS = ("A", "B", "D", "E", "F")
CUTS = ("all", "intact", "short")


def scan(file):
    payload = file.read_bytes()
    if hashlib.sha256(payload).hexdigest() != HEX:
        raise ValueError("This is not the expected UCI Online Retail archive")
    with ZipFile(io.BytesIO(payload)) as z:
        book = z.read("Online Retail.xlsx")
    with ZipFile(io.BytesIO(book)) as z:
        ss = [
            "".join(r.text or "" for r in el.iter(NS + "t"))
            for el in ET.fromstring(z.read("xl/sharedStrings.xml"))
        ]
        with z.open("xl/worksheets/sheet1.xml") as f:
            stack = []
            for event, e in ET.iterparse(f, events=("start", "end")):
                if event == "start":
                    stack.append(e)
                    continue
                stack.pop()
                if e.tag != NS + "row":
                    continue
                row = {}
                for cell in e.findall(NS + "c"):
                    col = cell.attrib["r"].rstrip("0123456789")
                    if col not in FIELDS:
                        continue
                    value = cell.findtext(NS + "v", "")
                    row[col] = ss[int(value)] if cell.get("t") == "s" else value
                vals = tuple(row.get(k, "").strip() for k in FIELDS)
                if e.attrib["r"] == "1":
                    assert vals == (
                        "InvoiceNo",
                        "StockCode",
                        "Quantity",
                        "InvoiceDate",
                        "UnitPrice",
                    )
                else:
                    yield vals
                stack[-1].remove(e)
                e.clear()


def frequency(file):
    lines = Counter()
    first = {}
    latest = {}
    excluded = set()
    report = Counter()
    sku = re.compile("[0-9]{5}[a-zA-Z]{0,2}")
    inv = re.compile("[0-9]{6}")
    for receipt, k, q, d, p in scan(file):
        report["rows"] += 1
        if not inv.fullmatch(receipt):
            report["nonstandard"] += 1
            continue
        qty = Decimal(q)
        if not sku.fullmatch(k) or not qty > 0 or qty != int(qty) or Decimal(p) <= 0:
            excluded.add(receipt)
            report["excluded"] += 1
            continue
        day = date(1899, 12, 30) + timedelta(days=int(Decimal(d)))
        lines[receipt] += 1
        first[receipt] = min(day, first.get(receipt, day))
        latest[receipt] = max(day, latest.get(receipt, day))
    report.update(
        dict(
            qualifying=sum(lines.values()),
            invoices=len(lines),
            cross_day=sum(first[t] != latest[t] for t in lines),
            cross_month=sum(first[t].month != latest[t].month for t in lines),
        )
    )
    assert (
        report["rows"] == 541909
        and report["qualifying"] == 527725
        and len(lines) == 19773
    )
    assert min(first.values()) == date(2010, 12, 1) and max(latest.values()) == date(
        2011, 12, 9
    )
    raw = {cut: {key: Counter() for key in MONTHS} for cut in CUTS}
    for invoice, size in lines.items():
        key = first[invoice].isoformat()[:7]
        if key not in MONTHS:
            assert key == "2011-12"
            report["omitted_invoices"] += 1
            report["omitted_lines"] += size
            continue
        raw["all"][key][size] += 1
        if invoice not in excluded:
            raw["intact"][key][size] += 1
        if size <= 5:
            raw["short"][key][size] += 1
    return dict(
        report=dict(report),
        baskets={
            cut: {month: sorted(counts.items()) for month, counts in table.items()}
            for cut, table in raw.items()
        },
    )


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("archive", type=Path)
    cli.add_argument("--write", action="store_true")
    args = cli.parse_args()
    result = frequency(args.archive)
    data = json.dumps(result, sort_keys=True, separators=(",", ":")) + "\n"
    path = HERE / "baskets.json"
    if args.write:
        path.write_text(data, encoding="utf8")
    assert path.read_text(encoding="utf8") == data
    print(result["report"])
