#!/usr/bin/env python3
"""X2 - the question this project has not asked: is each row internally consistent?

Every card so far compares the archive to something else - a model (A4), another
product (A3, A6, A7), another city (A5), another date (Q2). None asks whether a
row contradicts *itself*, which needs no astronomy, no coordinates and no
tolerance: sunrise is at a fixed altitude and so is sunset, so printed noon must be
the midpoint of sunrise and maghrib; the day must be between the length Egypt
actually has; the six columns must be in order; twilight must occupy a plausible
interval.

A row that fails these cannot be right under any parameter choice, so this is the
one test whose verdicts are absolute rather than "within tolerance".

Checks per row, all in minutes:
  ORDER      fajr < sunrise < dhuhr < asr < maghrib < isha
  NOON       |dhuhr - (sunrise + maghrib)/2| <= 2       (both at the same altitude)
  DAYLEN     8h30 <= maghrib - sunrise <= 15h30
  TWILIGHT   fajr -> sunrise >= 45 and maghrib -> isha >= 45
  SPAN       isha - fajr <= 19h
  ASR        dhuhr < asr <= maghrib, and asr - dhuhr <= maghrib - dhuhr
Every failure is reported with its city, date and the offending values, because a
count alone cannot be checked.
"""
import argparse, collections, csv, gzip, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
OUT = os.path.abspath(os.path.join(HERE, "..", "out", "x2_invariants.json"))
COLS = ("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")


def mins(t):
    try:
        return int(t[:2]) * 60 + int(t[3:5])
    except (ValueError, TypeError, IndexError):
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--show", type=int, default=12)
    args = ap.parse_args()

    rows, n = [], 0
    with gzip.open(EXPORT, "rt", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily":
                continue
            n += 1
            v = [mins(r[k]) for k in COLS]
            if any(x is None for x in v):
                rows.append((r, v, ["UNPARSEABLE"]))
                continue
            f, s, d, a, m, i = v
            fails = []
            if not (f < s < d and d < a < m and m < i):
                fails.append("ORDER")
            if abs(d - (s + m) / 2.0) > 2:
                fails.append("NOON")
            if not (510 <= m - s <= 930):
                fails.append("DAYLEN")
            if not (s - f >= 45 and i - m >= 45):
                fails.append("TWILIGHT")
            if i - f > 19 * 60:
                fails.append("SPAN")
            if not (d < a <= m):
                fails.append("ASR")
            if fails:
                rows.append((r, v, fails))

    print("X2  internal consistency of every row, no model and no tolerance\n")
    print("   rows scanned: %d      rows failing at least one check: %d (%.3f %%)"
          % (n, len(rows), 100.0 * len(rows) / max(n, 1)))
    by = collections.Counter()
    for _, _, fails in rows:
        for x in fails:
            by[x] += 1
    print("   failures by check: %s" % dict(by.most_common()))
    city = collections.Counter(r["city_key"] for r, _, _ in rows)
    print("   cities involved: %d   worst: %s" % (len(city), [(c[:14], k) for c, k in city.most_common(5)]))
    year = collections.Counter(r["date"][:4] for r, _, _ in rows)
    print("   by year: %s" % dict(sorted(year.items())))
    print("\n   examples (city, date, six values in minutes, checks):")
    for r, v, fails in rows[:args.show]:
        print("      %-16s %s  %s  %s" % (r["city_key"][:16], r["date"], v, ",".join(fails)))

    out = {"rows": n, "failing": len(rows), "by_check": dict(by),
           "by_year": dict(sorted(year.items())),
           "by_city": dict(city.most_common()),
           "cases": [{"city": r["city_key"], "date": r["date"], "values": v, "fails": f}
                     for r, v, f in rows]}
    json.dump(out, open(OUT, "w"), indent=1, ensure_ascii=True)
    print("   written: out/x2_invariants.json")


if __name__ == "__main__":
    main()
