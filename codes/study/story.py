"""Compute eight switch outcomes shown on the front page, from public data."""

from pathlib import Path
import sys, json
from replay import JULY, load, vote, filter_by, pairscore


def story(root):
    a, b, when, _ = load(root)

    def split(x, k):
        return filter_by(x, lambda w, g: w in when and (when[w] < JULY) == k)

    proposals, votes = vote(split(a, True), split(b, True))
    x, y = split(a, False), split(b, False)
    base = pairscore(x, y)

    def group(p):
        return 1 if p == "105" else (2 if p == "215" else 4)

    changes = {**proposals, "215": "21.5"}
    result = []
    for m in range(8):
        pairs = {k: v for k, v in changes.items() if m & group(k)}
        p = pairscore(x, y, pairs, True)
        no_match = sum(
            (q["qty"] - q["supported"]) for k, q in p["by_alias"].items() if k != "215"
        )
        result.append(
            [
                p["after"],
                p["full_after"],
                p["extra"],
                p["lost"],
                p["batch_gained"],
                p["batch_lost"],
                no_match,
            ]
        )
    assert len(proposals) == 9 and result[5][0] == base["right"]
    assert result[1][2] == 8287 and result[2][3] > 0
    return {
        "a": base["left"],
        "b": base["right"],
        "batches": base["union_batches"],
        "states": result,
        "pairs": [
            [v["old"], v["new"], v["batches"], v["products"]]
            for v in sorted(votes["choices"], key=lambda v: int(v["old"]))
        ],
    }


if __name__ == "__main__":
    print(json.dumps(story(Path(sys.argv[1])), indent=2))
