"""Create an invented teaching pair with a tempting rule and a later counterexample."""

import csv
import io
from pathlib import Path


def files():
    left = [["batch", "style", "size", "qty", "day"]]
    right = [["batch", "style", "size", "qty"]]

    def row(b, ref, k, q, u, v, d):
        if q:
            left.append([b, ref, k, q, d])
        if v:
            right.append([b, ref, u, v])

    for n in range(1, 10):
        b = f"P{n:02}"
        day = f"2026-05-{n:02}"
        ref = f"R{n % 3}"
        row(b, ref, "105", 1 + n % 2, "10.5", 1 + n % 2, day)
        row(b, "S" + str(n % 4), "85", 1, "8.5", 1, day)
        row(b, ref, "215", 1, "215", 1, day)
    row("P10", "R2", "95", 1, "9.5", 1, "2026-05-10")
    row("P11", "R1", "105", 1, "10.5", 1, "2026-05-11")
    row("P12", "R1", "105", 1, "10.5", 1, "2026-05-12")
    row("A01", "R0", "105", 2, "10.5", 2, "2026-06-01")
    row("A02", "S1", "85", 3, "8.5", 3, "2026-06-01")
    row("A02", "R2", "105", 2, "10.5", 2, "2026-06-01")
    row("A02", "R2", "215", 2, "215", 2, "2026-06-01")
    row("A03", "S2", "85", 1, "85", 1, "2026-06-02")
    row("A04", "R1", "105", 3, "10.5", 2, "2026-06-03")
    row("A05", "S3", "85", 2, "8.5", 2, "2026-06-04")
    row("A06", "U1", "", 1, "7", 1, "2026-06-04")
    row("A07", "T1", "00918", 2, "918", 2, "2026-06-05")
    for name, t in [("orders", left), ("picks", right)]:
        f = io.StringIO()
        csv.writer(f, lineterminator="\n").writerows(t)
        yield name, f.getvalue()


if __name__ == "__main__":
    for name, s in files():
        (Path(__file__).parent / (name + ".csv")).write_bytes(s.encode("utf-8"))
