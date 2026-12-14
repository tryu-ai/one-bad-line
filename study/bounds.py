"""Checks with integer arithmetic. No independence or random error assumption."""

import argparse
from collections import Counter
from pathlib import Path
import json
import csv
import io

HERE = Path(__file__).resolve().parent


def roundup(p, q):
    """Nearest integer, half up, used on nonnegative fractions."""
    return (2 * p + q) // (2 * q)


def feasible(lines, shown):
    """Bounds on error count given displayed clean percentage, in tenths."""
    assert 0 <= shown <= 1000 and lines >= 1
    return max(0, lines * (1999 - 2 * shown) // 2000 + 1), min(
        lines, lines * (2001 - 2 * shown) // 2000
    )


def low(hist, k):
    affected = 0
    for size, count in reversed(hist):
        if not k:
            return affected
        take = min(count, (k + size - 1) // size)
        affected += take
        k -= min(take * size, k)
    assert k == 0
    return affected


def witness(hist, k, spread):
    """Return a sparse witness, each row [basket size, errors per basket, count]."""
    sizes = [size for size, count in reversed(hist) for _ in range(count)]
    initial = int(spread and k > 0)
    bad = [initial] * min(k, len(sizes)) if spread else []
    k -= sum(bad)
    bad.extend([0] * (len(sizes) - len(bad)))
    for j, size in enumerate(sizes):
        use = min(k, size - bad[j])
        bad[j] += use
        k -= use
    assert k == 0
    return [[n, e, w] for (n, e), w in sorted(Counter(zip(sizes, bad)).items()) if e]


def grade(orders, few, many):
    # At least 99.5% clean is equivalent to at most one in 200 affected.
    return (
        "meets"
        if many * 200 <= orders
        else "misses"
        if few * 200 > orders
        else "unresolved"
    )


def row(hist, m, cut, d):
    orders = sum(n for k, n in hist)
    lines = sum(k * n for k, n in hist)
    out = dict(cut=cut, month=m, denominator=d, orders=orders, lines=lines)
    if not orders:
        return dict(**out, exact="empty", display="empty")
    k = roundup(lines, d)
    shown = roundup(1000 * (lines - k), lines)
    first, last = feasible(lines, shown)
    assert first <= k <= last
    lo = low(hist, k)
    hi = min(orders, k)
    rlo = low(hist, first)
    rhi = min(orders, last)
    assert 0 <= rlo <= lo <= hi <= rhi <= orders
    return dict(
        **out,
        errors=k,
        min_affected=lo,
        max_affected=hi,
        exact=grade(orders, lo, hi),
        clean_tenths=shown,
        min_errors=first,
        max_errors=last,
        min_display_affected=rlo,
        max_display_affected=rhi,
        display=grade(orders, rlo, rhi),
    )


def make():
    h = json.loads((HERE / "baskets.json").read_text())["baskets"]
    records = []
    examples = {}
    for cut, months in h.items():
        for d in (1000, 2000, 200):
            for m, hist in months.items():
                result = row(hist, m, cut, d)
                records.append(result)
                if cut == "all" and d == 1000:
                    t = result["errors"]
                    for flag in (False, True):
                        placement = witness(hist, t, flag)
                        assert sum(k * w for _, k, w in placement) == t and all(
                            k <= n for n, k, w in placement
                        )
                        assert (
                            sum(w for _, _, w in placement)
                            == result["max_affected" if flag else "min_affected"]
                        )
                        examples.setdefault(m, {})["spread" if flag else "stack"] = (
                            placement
                        )
    return records, examples


def verify(write=False):
    records, examples = make()
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=records[0], lineterminator="\n")
    writer.writeheader()
    writer.writerows(records)
    for target, text in [
        ("bounds.csv", buffer.getvalue()),
        (
            "witness.json",
            json.dumps(examples, separators=(",", ":"), sort_keys=True) + "\n",
        ),
    ]:
        path = HERE / target
        if write:
            path.write_text(text, encoding="utf8")
        assert path.read_text(encoding="utf8") == text
    assert len(records) == 108
    for cut in ("all", "intact", "short"):
        for denom in (1000, 2000, 200):
            sub = [x for x in records if x["cut"] == cut and x["denominator"] == denom]
            print(
                cut,
                denom,
                *[dict(Counter(x[p] for x in sub)) for p in ("exact", "display")],
            )


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--write", action="store_true")
    verify(cli.parse_args().write)
