"""Use the exact same early-period pairs each month. These are descriptive slices."""

import json
from pathlib import Path
import sys
from replay import filter_by, pairscore, load, vote, JULY


def details(path):
    a, b, when, _ = load(path)

    def before(w, g):
        return when[w] < JULY

    learned, _ = vote(filter_by(a, before), filter_by(b, before))
    result = []
    for month in range(7, 11):

        def use(w, g):
            return when[w].month == month

        x, y = filter_by(a, use), filter_by(b, use)
        r = pairscore(x, y, learned, True)
        result.append(
            dict(
                month=month,
                paired_codes=sum(
                    int(s["supported"] > 0) for s in r["by_alias"].values()
                ),
                **{
                    k: r[k]
                    for k in (
                        "left",
                        "right",
                        "initial",
                        "after",
                        "union_batches",
                        "full_before",
                        "full_after",
                        "lost",
                    )
                },
            )
        )
    return result


if __name__ == "__main__":
    print(json.dumps(details(Path(sys.argv[1])), indent=2))
