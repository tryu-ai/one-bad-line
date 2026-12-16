"""Independent reconciliation via SQLite, without calling the reference implementation."""

import csv
import hashlib
import json
import sqlite3
import sys
from pathlib import Path

QUERY = """
WITH tally AS (
 SELECT w,p,s,sum(q) AS qty FROM demand
 WHERE stamp < '2023-07-01' AND (NOT :disjoint OR held(p)=0) GROUP BY w,p,s
 UNION ALL
 SELECT w,p,s,-sum(q) AS qty FROM pick
 WHERE w IN (SELECT w FROM demand WHERE stamp < '2023-07-01')
 AND (NOT :disjoint OR held(p)=0) GROUP BY w,p,s
),
balance AS (SELECT w,p,s,sum(qty) AS qty FROM tally GROUP BY w,p,s HAVING sum(qty)<>0),
ballot AS (
 SELECT w,p,max(CASE WHEN qty>0 THEN s END) a,max(CASE WHEN qty<0 THEN s END) b
 FROM balance GROUP BY w,p HAVING count(*)=2 AND sum(qty)=0
),
rates AS (SELECT a,b,count(distinct w) n,count(distinct p) f
          FROM ballot WHERE a<>'' AND b<>'' GROUP BY a,b),
scores AS (SELECT a,b,n,f,sum(n) OVER(PARTITION BY a) l,sum(n) OVER(PARTITION BY b) r FROM rates)
SELECT * FROM scores WHERE n>=5 AND f>=3 AND 100*n>=95*l AND 100*n>=95*r
 AND NOT EXISTS (SELECT 1 FROM tally WHERE qty>0 AND s=b)
 AND NOT EXISTS (SELECT 1 FROM tally WHERE qty<0 AND s=a)
 ORDER BY a,b
"""


def verify(path, stats):
    db = sqlite3.connect(":memory:")
    db.create_function(
        "held",
        1,
        lambda p: int(hashlib.sha256(p.encode()).hexdigest()[:2], 16) % 4 == 0,
        deterministic=True,
    )
    db.executescript("""
    PRAGMA temp_store=MEMORY;
    CREATE TABLE demand (w TEXT, p TEXT, s TEXT, q INT, stamp TEXT);
    CREATE TABLE pick (w TEXT, p TEXT, s TEXT, q INT);
    CREATE TABLE map (a TEXT PRIMARY KEY, b TEXT UNIQUE);
    """)
    with open(path / "Customer_Order.csv", encoding="utf-8-sig", newline="") as f:

        def lines():
            for r in csv.DictReader(f, delimiter=";"):
                if int(r["quantity (units)"]) == 0:
                    continue
                d, m, y = r["creationDate"].split()[0].split("/")
                yield (
                    r["waveNumber"].strip(),
                    r["Reference"].strip(),
                    r["Size (US)"].strip(),
                    int(r["quantity (units)"]),
                    f"{y}-{m}-{d}",
                )

        db.executemany("INSERT INTO demand VALUES (?,?,?,?,?)", lines())
    with open(path / "Picking_Wave.csv", encoding="utf-8-sig", newline="") as f:
        db.executemany(
            "INSERT INTO pick VALUES (?,?,?,?)",
            (
                (
                    r["waveNumber"].strip(),
                    r["reference"].strip(),
                    r["Size (US)"].strip().removesuffix(".0"),
                    int(r["quantityToPick (units)"]),
                )
                for r in csv.DictReader(f, delimiter=";")
            ),
        )
    db.executescript("""
    CREATE INDEX di ON demand(w,p,s);
    CREATE INDEX pi ON pick(w,p,s);
    """)
    # Audit the pair below both support thresholds.
    all_votes = (
        QUERY.split("SELECT * FROM scores WHERE")[0]
        + "SELECT * FROM scores WHERE a='35' AND b='3.5'"
    )
    miss = db.execute(all_votes, {"disjoint": 0}).fetchall()
    assert miss == [("35", "3.5", 2, 2, 2, 2)], miss
    check = db.execute("""
        SELECT SUM(q),COUNT(DISTINCT w),
        SUM(CASE WHEN w IN (SELECT w FROM demand WHERE stamp>='2023-07-01') THEN q ELSE 0 END)
        FROM pick WHERE s='3.5'
    """).fetchone()
    print("3.5 on pick list, units, waves, later units", check)
    assert check == (24, 6, 0), check
    key = stats["scores"]
    for disjoint, name in [(1, "later_and_disjoint"), (0, "later")]:
        votes = db.execute(QUERY, {"disjoint": disjoint}).fetchall()
        expected = key[name]
        assert votes == [
            (
                p["old"],
                p["new"],
                p["batches"],
                p["products"],
                p["from_votes"],
                p["to_votes"],
            )
            for p in expected["votes"]["choices"]
        ]
        db.execute("DELETE FROM map")
        db.executemany("INSERT INTO map VALUES (?,?)", [r[:2] for r in votes])
        db.executescript("DROP TABLE IF EXISTS d; DROP TABLE IF EXISTS r;")
        db.execute(
            """CREATE TABLE d AS SELECT w,p,s,sum(q) q FROM demand
           WHERE stamp>='2023-07-01' AND (?=0 OR held(p)=1) GROUP BY w,p,s""",
            (disjoint,),
        )
        db.execute(
            """CREATE TABLE r AS SELECT w,p,s,sum(q) q FROM pick
           WHERE w IN (SELECT w FROM demand WHERE stamp>='2023-07-01')
           AND (?=0 OR held(p)=1) GROUP BY w,p,s""",
            (disjoint,),
        )
        db.executescript("CREATE INDEX dx ON d(w,p,s);CREATE INDEX rx ON r(w,p,s);")
        assert (
            db.execute("SELECT sum(q) FROM d").fetchone()[0]
            == expected["trial"]["left"]
        )
        assert (
            db.execute("SELECT sum(q) FROM r").fetchone()[0]
            == expected["trial"]["right"]
        )
        for rule, status, whole in [
            ("d.s", "initial", "full_before"),
            ("coalesce(map.b,d.s)", "after", "full_after"),
        ]:
            db.execute("DROP TABLE IF EXISTS trace")
            db.execute(f"""CREATE TABLE trace AS
              WITH x AS (SELECT w,p,{rule} s,sum(q) leftq FROM d LEFT JOIN map ON map.a=d.s GROUP BY w,p,{rule})
              SELECT coalesce(x.w,r.w) wave, max(ifnull(leftq,0),ifnull(q,0)) more,
                  min(ifnull(leftq,0),ifnull(q,0)) less
              FROM x FULL OUTER JOIN r ON r.w=x.w AND r.p=x.p AND r.s=x.s AND x.s<>''""")
            covered, batches, partial = (
                db.execute("""SELECT sum(less),count(distinct wave),
               count(distinct CASE WHEN less<>more THEN wave END) FROM trace""").fetchone()
            )
            assert (
                covered == expected["trial"][status]
                and batches - partial == expected["trial"][whole]
            )
            print(name, status, covered, batches - partial, flush=True)
    db.close()


if __name__ == "__main__":
    verify(
        Path(sys.argv[1]),
        json.loads(Path(__file__).with_name("totals.json").read_text()),
    )
