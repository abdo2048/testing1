#!/usr/bin/env python3
"""A7 - is whole-row substitution a recurring defect, or a 2027 accident?

ARENA-006 found two digit-identical city rows, one on each side of the same document
(الحمام == الفيوم on the daily 2027 pages, مرسي مطروح == الاسكندرية in the Ramadan 1448
grid). Both were found by looking at three cities. A7 asks the archive-wide question: run
the detector over every city-year in `data/export/observations.csv.gz` for 2022-2027 and
say whether this happens anywhere else, or nowhere else.

Method
------
For each year, take every city with a full year of published values and test every city
pair on the dates they share:

* **exact**  - all six values identical on *every* common date. This is a row copy: two
  positions on the globe do not round to the same minute 365 times running.
* **near1**  - maximum difference 1 minute on every common date, not exact. The signature of
  a row computed for a *different* point that happens to be close, or of a copy with one
  field edited. Kept separate because it is a different claim.
* **sorted-only** - the weaker test the assignment suggests: compare the *sorted* multiset of
  values, ignoring which day each value belongs to. Reported separately, because sorting
  without date alignment is capable of inventing duplicates (two cities whose values are a
  permutation of each other), and the size of that false-positive set is worth knowing
  before anyone quotes a sort-and-compare number.

Pairs are only tested when they share at least --min-common dates, so a city that appears
for two months cannot match anything by having almost no data.

Usage
    python3 collab/arena/scripts/a7_row_duplicates.py
Writes collab/arena/out/a7_row_duplicates.json. Stdout is ASCII only.
"""
import argparse
import collections
import csv
import gzip
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, HERE)
import a1_blind_recovery as A
import a5_transient_hunt as H

EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
FIT = os.path.join(ROOT, "data", "city_fit.json")
OUT = os.path.abspath(os.path.join(HERE, "..", "out", "a7_row_duplicates.json"))
COLS = ("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")


def load():
    """city -> year -> date -> tuple of six minutes."""
    out = collections.defaultdict(lambda: collections.defaultdict(dict))
    with gzip.open(EXPORT, "rt", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily":
                continue
            try:
                vals = tuple(A.to_min(r[c]) for c in COLS)
            except (ValueError, KeyError, TypeError):
                continue
            out[r["city_key"]][r["date"][:4]][r["date"]] = vals
    return out


def longest_run(a, b, min_common):
    """Longest run of consecutive shared dates on which the two cities agree exactly.

    A whole-year test cannot see a substitution that lasts a month, which is exactly the
    span of the Ramadan grid in ARENA-006. This measures the run, so a short-period row
    copy inside an otherwise normal year is not invisible.
    """
    common = sorted(a.keys() & b.keys())
    if len(common) < min_common:
        return None
    best = run = 0
    best_start = run_start = common[0]
    for d in common:
        if a[d] == b[d]:
            if run == 0:
                run_start = d
            run += 1
            if run > best:
                best, best_start = run, run_start
        else:
            run = 0
    return best, best_start


def compare(a, b, min_common):
    """Return (n_common, max_abs_diff, n_diff) over the shared dates, or None."""
    common = a.keys() & b.keys()
    if len(common) < min_common:
        return None
    worst, ndiff = 0, 0
    for d in common:
        va, vb = a[d], b[d]
        if va != vb:
            ndiff += 1
            if worst <= 1:                      # only refine once it can still be 'near1'
                m = max(abs(x - y) for x, y in zip(va, vb))
                if m > worst:
                    worst = m
    if ndiff == 0:
        return len(common), 0, 0
    if worst <= 1:
        return len(common), worst, ndiff
    return len(common), worst, ndiff


def km(lat1, lon1, lat2, lon2):
    p = math.pi / 180.0
    return 6371.0 * 2 * math.asin(math.sqrt(
        math.sin((lat2 - lat1) * p / 2) ** 2 +
        math.cos(lat1 * p) * math.cos(lat2 * p) * math.sin((lon2 - lon1) * p / 2) ** 2))


def sorted_multiset(rows):
    return tuple(sorted(rows.values()))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--min-common", type=int, default=300)
    args = ap.parse_args()

    data = load()
    years = sorted({y for c in data.values() for y in c})
    report = {"generated_by": "collab/arena/scripts/a7_row_duplicates.py",
              "source": "data/export/observations.csv.gz (esa_daily)",
              "min_common_days": args.min_common, "years": {}}

    print("A7  whole-row substitution across the live archive")
    print("    source: observations.csv.gz, provider esa_daily")
    print("    a pair is tested when it shares >= %d dates\n" % args.min_common)
    print("    year  cities  pairs  exact  near1(+/-1min)  sorted-only-extra")

    total_pairs = total_exact = 0
    all_exact, all_near = [], []
    for y in years:
        cities = {c: v[y] for c, v in data.items() if y in v and len(v[y]) >= args.min_common}
        keys = sorted(cities)
        pairs = exact = 0
        near = []
        sort_extra = []
        runs = []
        for i, x in enumerate(keys):
            for z in keys[i + 1:]:
                res = compare(cities[x], cities[z], args.min_common)
                if res is None:
                    continue
                pairs += 1
                n_common, worst, ndiff = res
                if ndiff == 0:
                    exact += 1
                    all_exact.append({"year": y, "a": x, "b": z, "days": n_common})
                elif worst <= 1:
                    near.append({"year": y, "a": x, "b": z, "days": n_common,
                                 "days_differ": ndiff})
                    all_near.append(near[-1])
                elif sorted_multiset(cities[x]) == sorted_multiset(cities[z]):
                    sort_extra.append({"year": y, "a": x, "b": z, "days": n_common})
                r = longest_run(cities[x], cities[z], args.min_common)
                if r and r[0] >= 5 and ndiff:      # a run inside a year that is not a full copy
                    runs.append({"year": y, "a": x, "b": z, "run": r[0], "start": r[1]})
        total_pairs += pairs
        total_exact += exact
        print("    %-5s %6d %6d %6d %14d %14d"
              % (y, len(keys), pairs, exact, len(near), len(sort_extra)))
        runs.sort(key=lambda z: -z["run"])
        report["years"][y] = {"cities": len(keys), "pairs_tested": pairs,
                              "longest_identical_run": runs[:10],
                              "exact": [e for e in all_exact if e["year"] == y],
                              "near1": near, "sorted_only_false_positives": sort_extra}

    print("\n    TOTAL pairs tested: %d, exact duplicates: %d" % (total_pairs, total_exact))

    print("\n    LONGEST RUN of consecutive identical days, per year (a row swap lasting a month"
          "\n    would hide in a full-year test; this is the test that would catch it):")
    for y in years:
        rs = report["years"][y]["longest_identical_run"]
        if rs:
            top = rs[0]
            print("      %s  %3d-day run  %-16s / %-16s from %s"
                  % (y, top["run"], top["a"][:16], top["b"][:16], top["start"]))
        else:
            print("      %s  no run of 5 or more identical days between any two cities" % y)

    if all_exact:
        print("\n    EXACT DUPLICATES (all six values identical on every shared date):")
        for e in sorted(all_exact, key=lambda z: (z["year"], z["a"])):
            print("      %s  %-16s == %-16s  %d shared dates"
                  % (e["year"], e["a"][:16], e["b"][:16], e["days"]))
    else:
        print("\n    EXACT DUPLICATES: none in any year")

    if all_near:
        print("\n    NEAR-DUPLICATES (<=1 minute apart on every shared date, not identical):")
        for e in sorted(all_near, key=lambda z: (z["year"], z["a"]))[:20]:
            print("      %s  %-16s ~  %-16s  %d dates, %d differ"
                  % (e["year"], e["a"][:16], e["b"][:16], e["days"], e["days_differ"]))
        if len(all_near) > 20:
            print("      ... %d more in the JSON" % (len(all_near) - 20))
    else:
        print("\n    NEAR-DUPLICATES: none in any year")

    fp = [e for y in report["years"].values() for e in y["sorted_only_false_positives"]]
    print("\n    The sort-and-compare variant the assignment suggests would ALSO report:")
    if fp:
        for e in fp[:10]:
            print("      %s  %s / %s  - same multiset of values, aligned on dates they differ"
                  % (e["year"], e["a"][:14], e["b"][:14]))
    else:
        print("      nothing extra")

    # how far apart are the +/-1 min pairs? a resolution limit, or a defect?
    ref = {c["city"]: (c["lon"], c["lat"]) for c in
           json.load(open(FIT, encoding="utf-8"))["cities"]}
    dists = []
    for e in all_near:
        a, b = ref.get(e["a"]), ref.get(e["b"])
        if a and b:
            e["km"] = round(km(a[1], a[0], b[1], b[0]), 1)
            dists.append(e["km"])
    if dists:
        print("\n    separation of the +/-1 min pairs: min %.1f km, median %.1f km, max %.1f km"
              % (min(dists), sorted(dists)[len(dists) // 2], max(dists)))
        print("    (a 1-minute rounding grid cannot separate two cities closer than about 17 km"
              " of clock time: 4 min per degree of longitude)")

    # deep dive on any long partial run: which city's own position does the shared strip match?
    long_runs = [(y, e) for y in years for e in report["years"][y]["longest_identical_run"]
                 if e["run"] >= 30]
    if long_runs:
        print("\n    LONG RUNS (>=30 days): is the strip one city's computation shown twice?")
        import datetime
        for y, e in long_runs:
            start = datetime.date.fromisoformat(e["start"])
            end = start + datetime.timedelta(days=e["run"] - 1)
            print("      %s %s / %s  %d days  %s .. %s"
                  % (y, e["a"], e["b"], e["run"], start, end))
            for city in (e["a"], e["b"]):
                own = ref.get(city)
                d0 = {d: {p: v[i] for i, p in enumerate(COLS)}
                      for d, v in data[city][y].items()}
                rows, dates, steps = H.remove_clock_steps(d0, sorted(d0))
                win = {d: rows[d] for d in rows if start.isoformat() <= d <= end.isoformat()}
                days = A.build_days(sorted(win))
                rms_own = A.sse([own[1], own[0], 19.5, 17.5, -0.833], days, win) ** 0.5
                other = ref.get(e["b"] if city == e["a"] else e["a"])
                rms_other = A.sse([other[1], other[0], 19.5, 17.5, -0.833], days, win) ** 0.5
                print("         %-14s rms at its own position %6.3f min, at the other city's %6.3f"
                      % (city[:14], rms_own, rms_other))
                e.setdefault("deep", []).append({"city": city, "rms_own": round(rms_own, 3),
                                                 "rms_other": round(rms_other, 3)})

    # when did the one exact pair diverge? per-year history of that pair
    print("\n    the exact pair, year by year (max difference over shared dates):")
    hist = []
    for y in years:
        a, b = data["الحمام"].get(y), data["الفيوم"].get(y)
        if not a or not b:
            continue
        common = a.keys() & b.keys()
        if not common:
            continue
        worst = max(max(abs(x - z) for x, z in zip(a[d], b[d])) for d in common)
        ndiff = sum(1 for d in common if a[d] != b[d])
        hist.append({"year": y, "dates": len(common), "max_diff_min": worst,
                     "dates_differing": ndiff})
        print("      %s  %3d shared dates, %3d differing, max difference %2d min"
              % (y, len(common), ndiff, worst))
    report["pair_history_Hammam_Fayoum"] = hist

    report["summary"] = {"pairs_tested": total_pairs, "exact_duplicates": len(all_exact),
                         "near1_duplicates": len(all_near),
                         "sorted_only_false_positives": len(fp)}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=1)
    print("\n    written: out/a7_row_duplicates.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
