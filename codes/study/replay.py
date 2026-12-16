"""Explore code spelling in two public shoe warehouse tables. Standard Python only."""

import csv
import hashlib
import json
import random
import sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

SOURCE = {
    "Customer_Order.csv": "e28ae8ac9b368b9496b153fafb5af685bd94ba1530ffcb308dfcd5403601f325",
    "Picking_Wave.csv": "4065a8a94f68c402ef4543245373ac91f6835ecdf34a1e4674cb6981b394b88c",
}
JULY = date(2023, 7, 1)


def norm(s):
    head, _, tail = s.partition(".")
    if head.isdecimal() and tail and not tail.strip("0"):
        return head
    return s


def load(path):
    left, right = defaultdict(Counter), defaultdict(Counter)
    when, orders, tally = {}, defaultdict(set), {"zero_qty": 0}
    for name, digest in SOURCE.items():
        f = path / name
        if hashlib.sha256(f.read_bytes()).hexdigest() != digest:
            raise ValueError("Expected unchanged v1 file " + name)
        with f.open("r", encoding="utf-8-sig", newline="") as handle:
            rows = csv.reader(handle, delimiter=";")
            next(rows)
            for n, row in enumerate(rows, 1):
                if name.startswith("Customer"):
                    _, oid, _, ref, size, qty, stamp, wave, _ = (x.strip() for x in row)
                    dd, mm, yy = map(int, stamp.split(" ")[0].split("/"))
                    day = date(yy, mm, dd)
                    if when.setdefault(wave, day) != day:
                        raise ValueError("wave date conflict")
                    orders[oid].add(wave)
                    target = left
                else:
                    wave, ref, size, qty, _, _ = (x.strip() for x in row)
                    target = right
                if not wave or not ref or int(qty) < 0:
                    raise ValueError("unexpected key or quantity")
                if not int(qty):
                    tally["zero_qty"] += 1
                    continue
                target[(wave, ref)][norm(size)] += int(qty)
            tally[name] = n
    tally.update(
        orders=len(orders),
        several_waves=sum(len(k) > 1 for k in orders.values()),
        both_periods=sum(len({when[w] < JULY for w in k}) > 1 for k in orders.values()),
    )
    return left, right, when, tally


def vote(left, right):
    by_wave, products = defaultdict(set), defaultdict(set)
    before, after, n = set(), set(), 0
    for (w, ref), a in left.items():
        before.update(a)
        b = right.get((w, ref))
        if not b:
            continue
        x, y = a - b, b - a
        if len(x) == len(y) == 1 and sum(x.values()) == sum(y.values()):
            old, new = next(iter(x)), next(iter(y))
            if not old or not new:
                continue
            by_wave[old, new].add(w)
            products[old, new].add(ref)
            n += 1
    for q in right.values():
        after.update(q)
    total_left, total_right = Counter(), Counter()
    for (u, v), ws in by_wave.items():
        total_left[u] += len(ws)
        total_right[v] += len(ws)
    choices = {}
    info = []
    for (u, v), ws in sorted(by_wave.items()):
        c = len(ws)
        if (
            u in after
            or v in before
            or c < 5
            or len(products[u, v]) < 3
            or 100 * c < 95 * max(total_left[u], total_right[v])
        ):
            continue
        choices[u] = v
        info.append(
            dict(
                old=u,
                new=v,
                batches=c,
                products=len(products[u, v]),
                from_votes=total_left[u],
                to_votes=total_right[v],
            )
        )
    return choices, dict(isolated=n, distinct_pairs=len(by_wave), choices=info)


def pairscore(left, right, table=None, audit=False):
    table = table or {}
    out = Counter(
        initial=0,
        after=0,
        left=0,
        right=0,
        extra=0,
        lost=0,
        groups=0,
        exact_before=0,
        exact_after=0,
        union_batches=0,
        full_before=0,
        full_after=0,
        matched_groups=0,
        collisions=0,
        filled=0,
        unfilled=0,
    )
    mistakes = set()
    remainder = set()
    waves = set()
    focus = defaultdict(Counter)
    empty = Counter()
    for anchor in left.keys() | right.keys():
        w, ref = anchor
        a = left.get(anchor, empty)
        b = right.get(anchor, empty)
        out["groups"] += 1
        out["matched_groups"] += bool(a and b)
        out["left"] += sum(a.values())
        out["right"] += sum(b.values())
        initial = sum(min(b[k], v) for k, v in a.items() if k)
        exact = a == b and "" not in a
        if not exact:
            mistakes.add(w)
        out["exact_before"] += exact
        waves.add(w)
        changed = Counter()
        for k, q in a.items():
            changed[table.get(k, k)] += q
        out["collisions"] += len(changed) < len(a)
        covered = sum(min(b[k], v) for k, v in changed.items() if k)
        done = changed == b and "" not in changed
        if not done:
            remainder.add(w)
        out["exact_after"] += done
        out["initial"] += initial
        out["after"] += covered
        out["extra"] += max(0, covered - initial)
        out["lost"] += max(0, initial - covered)
        out["filled"] += done and not exact
        out["unfilled"] += exact and not done
        if audit:
            for k, q in a.items():
                if k not in table:
                    continue
                dest = table[k]
                counts = focus[k]
                counts["groups"] += 1
                counts["qty"] += q
                counts["supported"] += min(max(0, b[dest] - a[dest]), q)
                counts["old_on_right"] += min(b[k], q)
                counts["new_on_left"] += int(dest in a)
                counts["conflict"] += int(b[k] > 0 or dest in a)
                counts["no_counterpart"] += int(not b[dest])
    out["union_batches"] = len(waves)
    out["full_before"] = len(waves) - len(mistakes)
    out["full_after"] = len(waves) - len(remainder)
    out["batch_gained"] = len(mistakes - remainder)
    out["batch_lost"] = len(remainder - mistakes)
    return dict(out, by_alias=dict(sorted(focus.items())))


def filter_by(d, keep):
    return {k: v for k, v in d.items() if keep(*k)}


def hash_out(ref):
    return hashlib.sha256(ref.encode("utf-8")).digest()[0] % 4 == 0


def statistics(root):
    a, b, when, tally = load(root)
    left_u = set(w for w, _ in a)
    right_u = set(w for w, _ in b)
    info = {
        "rows": tally,
        "min": min(when.values()).isoformat(),
        "max": max(when.values()).isoformat(),
        "left_waves": len(left_u),
        "right_waves": len(right_u),
        "common_waves": len(left_u & right_u),
        "unknown_day_right_units": sum(
            sum(q.values()) for (w, g), q in b.items() if w not in when
        ),
        "no_size": sum(x[""] for x in a.values()),
    }
    full = {}
    for tag, last in [("all_tens", 9999), ("half_sizes", 125)]:
        manual = {
            str(n): f"{n // 10}.5"
            for n in range(15 if tag == "all_tens" else 35, last + 1, 10)
        }
        full[tag] = pairscore(a, b, manual)
    for split in ("later", "later_and_disjoint"):

        def train(w, g):
            return (
                w in when and when[w] < JULY and (split == "later" or not hash_out(g))
            )

        def test(w, g):
            return w in when and when[w] >= JULY and (split == "later" or hash_out(g))

        ca, cb, ta, tb = (
            filter_by(a, train),
            filter_by(b, train),
            filter_by(a, test),
            filter_by(b, test),
        )
        choices, votes = vote(ca, cb)
        full[split] = dict(
            ntrain=len(ca),
            train_refs=len({g for w, g in ca}),
            train_waves=len({w for w, g in ca}),
            ntest=len(ta),
            test_refs=len({g for w, g in ta}),
            overlap_refs=len({g for w, g in ca} & {g for w, g in ta}),
            test_waves=len({w for w, g in ta}),
            votes=votes,
            trial=pairscore(ta, tb, choices, True),
            vs_manual=pairscore(ta, tb, manual),
        )
        if split == "later":
            full["earlier_rules_full"] = pairscore(a, b, choices, True)
            keys = sorted({w for w, g in tb})
            alt = keys.copy()
            random.Random(347).shuffle(alt)
            transform = dict(zip(keys, alt))
            moved = {(transform[w], g): v for (w, g), v in tb.items()}
            full["shuffle"] = {
                "unchanged_waves": sum(w == v for w, v in transform.items()),
                "score": pairscore(ta, moved, choices),
            }
    return {"info": info, "scores": full}


if __name__ == "__main__":
    result = statistics(Path(sys.argv[1]) if len(sys.argv) > 1 else Path("refs"))
    print(json.dumps(result, indent=2, sort_keys=True))
