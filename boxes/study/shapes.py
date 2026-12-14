"""Deterministic enumeration of sorted dimensions. No order data or rate tables."""

from collections import Counter
from itertools import combinations_with_replacement
from pathlib import Path
from math import ceil
from fractions import Fraction as F
import json
import argparse

HERE = Path(__file__).resolve().parent


def sweep(divisor):
    total = trigger = floor = no_long = 0
    change = Counter()
    shape = Counter()
    extrema = {}
    for h, w, length in combinations_with_replacement(range(1, 97), 3):
        g = length + 2 * w + 2 * h
        v = length * w * h
        if g > 130 or v > 17280:
            continue
        total += 1
        cause = "".join(
            label
            for label, hit in zip("GLWC", [g > 105, length > 48, w > 30, v > 10368])
            if hit
        )
        if not cause:
            continue
        trigger += 1
        dim = ceil(F(v, divisor))
        delta = max(50, dim) - max(40, dim)
        change[delta] += 1
        if not delta:
            continue
        floor += 1
        no_long += int(length <= 48)
        shape[cause] += 1
        for tag, condition in [
            ("all", True),
            ("shorter", length <= 48),
            ("girth_only", cause == "G"),
            ("width_only", cause == "W"),
            ("length_only", cause == "L"),
            ("cubic", "C" in cause),
        ]:
            if not condition:
                continue
            record = extrema.setdefault(
                tag, dict(min_side=0, example=None, weight=None, delta=None)
            )
            if h > record["min_side"]:
                record.update(
                    dict(min_side=h, example=[length, w, h], weight=dim, delta=delta)
                )
    assert total >= trigger == sum(change.values()) >= floor == sum(shape.values())
    return dict(
        divisor=divisor,
        total=total,
        trigger=trigger,
        affected=floor,
        without_length=no_long,
        delta_counts={str(k): change[k] for k in range(11)},
        trigger_mix=dict(sorted(shape.items())),
        maxima=extrema,
    )


def make():
    return [sweep(n) for n in [139, 166, 200]]


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--write", action="store_true")
    params = p.parse_args()
    text = json.dumps(make(), indent=2) + "\n"
    saved = HERE / "shapes.json"
    if params.write:
        saved.write_text(text, encoding="utf-8")
    assert text == saved.read_text(encoding="utf-8")
    for data in json.loads(text):
        print(
            [
                data[k]
                for k in ("divisor", "total", "trigger", "affected", "without_length")
            ],
            data["delta_counts"],
        )
        print(data["maxima"])
