#!/usr/bin/env python3
"""A8 - boundary, scope and mechanism of the كاترين == الطور Q4 copy.

ARENA-007 established the copy exists. A8 asks four narrower questions and one of them
cannot be answered from this repository, which is itself part of the answer:

1. **Equality profile, month by month and column by column**, 2023-2026. A row copy and a
   coordinate collision both print identical minutes, so the *shape* of the onset matters:
   a hard switch on all six columns at one date is a substitution; a column that runs ahead
   of the others is a different mechanism.
2. **Scope.** Longest-identical-run over *every* city pair with the threshold lowered from 5
   days to 1, then each long run classified by the model rather than by eye: if the two
   cities' own positions predict times ≥1 min rms apart, no amount of rounding can make ten
   consecutive days identical, so the run is a copy; if the predicted gap is small, the run
   is the rounding grid and not a defect. This is what stops the card from reporting
   geometry as duplication.
3. **Batch generation.** Whether the Authority's regeneration is visible in the archive at
   all, by scanning every date for a simultaneous ±1 min discontinuity in all cities'
   sunrise. If a quarter-batch rebuild happened, other cities should move on that date too.
4. **Dating.** `data/raw/esa/`, which the assignment assumes, does not exist in the repo;
   the per-row `fetched_at` records the harvest, and the per-row `hijri` field is frozen.
   Each of those is measured here rather than asserted.

Usage
    python3 collab/arena/scripts/a8_q4_copy.py
Writes collab/arena/out/a8_q4_copy.json. Stdout is ASCII only.
"""
import argparse
import collections
import csv
import datetime
import gzip
import json
import math
import os
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, HERE)
import a1_blind_recovery as A
import a5_transient_hunt as H

EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
DAYS = os.path.join(ROOT, "data", "export", "days.csv.gz")
RUNS = os.path.join(ROOT, "data", "export", "runs.csv.gz")
FIT = os.path.join(ROOT, "data", "city_fit.json")
OUT = os.path.abspath(os.path.join(HERE, "..", "out", "a8_q4_copy.json"))
COLS = ("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")
PAIR = ("الطور", "كاترين")


def load():
    """city -> year -> date -> {prayer: minutes}; plus per-row metadata."""
    ser, meta = collections.defaultdict(lambda: collections.defaultdict(dict)), {}
    with gzip.open(EXPORT, "rt", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily":
                continue
            try:
                v = {c: A.to_min(r[c]) for c in COLS}
            except (ValueError, KeyError, TypeError):
                continue
            ser[r["city_key"]][r["date"][:4]][r["date"]] = v
            meta[(r["city_key"], r["date"])] = r
    return ser, meta


def baselined(year_rows):
    """Put a year on one clock, so a later slice is not measured against a wrong UTC offset."""
    rows = {d: dict(v) for d, v in year_rows.items()}
    fixed, dates, steps = H.remove_clock_steps(rows, sorted(rows))
    return fixed, steps


def model_rms_between(win, lat1, lon1, lat2, lon2):
    """rms of (model at position 2 - model at position 1) over a window of days."""
    days = A.build_days(sorted(win))
    p1 = [lat1, lon1, 19.5, 17.5, -0.833]
    p2 = [lat2, lon2, 19.5, 17.5, -0.833]
    tot, n = 0.0, 0
    for d in days:
        m1, m2 = A.model(d, p1), A.model(d, p2)
        if not (m1 and m2):
            continue
        for q in A.PRAYERS:
            tot += (m2[q] - m1[q]) ** 2
            n += 1
    return math.sqrt(tot / n) if n else float("nan")


def all_runs(a, b):
    """Every run of consecutive identical days, not just the longest: a pair can carry a
    short copy in one season and a long one in another."""
    common = sorted(a.keys() & b.keys())
    out = []
    for d in common:
        if a[d] == b[d]:
            if out and (datetime.date.fromisoformat(d)
                        - datetime.date.fromisoformat(out[-1][-1])).days == 1:
                out[-1].append(d)
            else:
                out.append([d])
    return out


def longest_run(a, b):
    common = sorted(a.keys() & b.keys())
    best = run = 0
    best_start = run_start = None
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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--min-run", type=int, default=10)
    args = ap.parse_args()

    ser, meta = load()
    ref = {c["city"]: (c["lon"], c["lat"]) for c in
           json.load(open(FIT, encoding="utf-8"))["cities"]}
    report = {"generated_by": "collab/arena/scripts/a8_q4_copy.py", "pair": list(PAIR)}

    # ---------------------------------------------------------------- 1. equality profile
    print("A8  boundary, scope and mechanism of the Q4 copy\n")
    print("1. EQUALITY PROFILE, %s / %s, median |difference| in minutes by month"
          % PAIR)
    print("   (0.0 on all six columns means the rows are the same computation)")
    prof = {}
    for y in sorted({y for c in PAIR for y in ser[c]}):
        if y < "2022" or y > "2026":
            continue
        a, b = ser[PAIR[0]].get(y), ser[PAIR[1]].get(y)
        if not a or not b:
            continue
        per = collections.defaultdict(lambda: collections.defaultdict(list))
        for d in sorted(a.keys() & b.keys()):
            for c in COLS:
                per[d[:7]][c].append(abs(a[d][c] - b[d][c]))
        print("   %s   %s" % (y, "  ".join("%4s" % c[:4] for c in COLS)))
        for mo in sorted(per):
            row = [statistics.median(per[mo][c]) for c in COLS]
            prof.setdefault(y, {})[mo] = row
            flag = "  <<< identical" if max(row) == 0 else ""
            print("      %-7s " % mo[5:] + "  ".join("%4.1f" % x for x in row) + flag)
    report["monthly_median_abs_diff"] = prof

    # ---------------------------------------------------------------- 2. exact boundaries
    print("\n2. EXACT BOUNDARY, and whether one column runs ahead of the others")
    bounds = {}
    for y in ("2023", "2024"):
        a, b = ser[PAIR[0]][y], ser[PAIR[1]][y]
        same = [d for d in sorted(a.keys() & b.keys()) if a[d] == b[d]]
        runs = []
        for d in same:
            if runs and (datetime.date.fromisoformat(d)
                         - datetime.date.fromisoformat(runs[-1][-1])).days == 1:
                runs[-1].append(d)
            else:
                runs.append([d])
        print("   %s  %d identical days in %d runs: %s"
              % (y, len(same), len(runs),
                 ", ".join("%s..%s (%d d)" % (r[0], r[-1], len(r)) for r in runs)))
        big = max(runs, key=len)
        d0 = datetime.date.fromisoformat(big[0])
        # is a 5-of-6-columns day rare for this pair, or ordinary rounding?
        cab, cbb = ser[PAIR[0]][y], ser[PAIR[1]][y]
        before = [d for d in sorted(cab.keys() & cbb.keys()) if d < big[0]]
        counts = collections.Counter(sum(1 for c in COLS if cab[d][c] == cbb[d][c]) for d in before)
        print("      column-match baseline before the copy (%d days): %s"
              % (len(before), ", ".join("%d/6 on %d days" % (k, v) for k, v in sorted(counts.items()))))
        for i in range(-3, 2):
            d = (d0 + datetime.timedelta(days=i)).isoformat()
            if d not in a or d not in b:
                continue
            cols = [c[:3] for c in COLS if a[d][c] == b[d][c]]
            print("      %s  %d/6 columns identical %s" % (d, len(cols), cols))
        bounds[y] = {"runs": [[r[0], r[-1], len(r)] for r in runs],
                     "q4": {"start": big[0], "end": big[-1], "days": len(big)}}
    report["boundaries"] = bounds

    # which columns are the *noisy* ones outside the copy? (rules the ramp in/out in)
    a, b = baselined(ser[PAIR[1]]["2025"])[0], None
    print("   control: in 2025 the same months are not identical, so the switch is not seasonal"
          if prof.get("2025", {}).get("2025-10", [9])[0] != 0 else
          "   control FAILED: 2025-10 also shows identity")

    # ---------------------------------------------------------------- 3. scope
    print("\n3. SCOPE - every city pair, every year. A run is only a copy when that pair is")
    print("   otherwise *never* identical: base_rate = share of comparable days outside the run")
    print("   on which the two rows also match exactly. This is data-only, so it survives the")
    print("   era-shifted cities of §12.2 for which a clean-era model gap is the wrong ruler.")
    rows = []
    hist = collections.Counter()
    tested = 0
    ever_py, ever_pairs, ever_distinct = 0, set(), set()
    for y in sorted({y for c in ser for y in ser[c]}):
        cities = {c: ser[c][y] for c in ser if y in ser[c] and len(ser[c][y]) >= 300}
        keys = sorted(cities)
        base = {c: baselined(cities[c])[0] for c in keys}
        for i, x in enumerate(keys):
            for z in keys[i + 1:]:
                common = sorted(cities[x].keys() & cities[z].keys())
                if len(common) < 300:
                    continue
                tested += 1
                same = [d for d in common if cities[x][d] == cities[z][d]]
                if same:
                    ever_py += 1
                    ever_pairs.add((y, x, z))
                    ever_distinct.add((x, z))
                hist[min(len(same), 50) if len(same) == len(common) else 0] += 0  # placeholder
                n0, start0 = longest_run(cities[x], cities[z])
                if n0 < 1:
                    continue
                hist[min(n0, 50)] += 1
                runs_pair = [r for r in all_runs(cities[x], cities[z]) if len(r) >= 5]
                in_long = set(d for r in runs_pair for d in r)
                outside = [d for d in common if d not in in_long]
                base_ident = len([d for d in outside if cities[x][d] == cities[z][d]])
                for run in runs_pair:
                    n, start = len(run), run[0]
                    rate = base_ident / len(outside) if outside else 0.0
                    end = (datetime.date.fromisoformat(start)
                           + datetime.timedelta(days=n - 1)).isoformat()
                    win = {d: base[x][d] for d in base[x] if start <= d <= end}
                    gap = model_rms_between(win, ref[x][1], ref[x][0], ref[z][1], ref[z][0])
                    # what the pair actually does in the 10 days either side, no model involved:
                    # a copy stands out against a large local gap and vanishes into a small one
                    s0 = datetime.date.fromisoformat(start)
                    e0 = datetime.date.fromisoformat(end)
                    near = [(s0 - datetime.timedelta(days=k)).isoformat() for k in range(1, 11)]
                    near += [(e0 + datetime.timedelta(days=k)).isoformat() for k in range(1, 11)]
                    local = [max(abs(cities[x][d][c] - cities[z][d][c]) for c in COLS)
                             for d in near if d in cities[x] and d in cities[z]]
                    local_gap = statistics.median(local) if local else float("nan")
                    if rate <= 0.05 and gap >= 1.0:
                        verdict = "COPY"
                    elif rate > 0.05:
                        verdict = "collision"     # the pair is identical elsewhere too
                    else:
                        verdict = "close-pair"    # the two positions are <1 min apart anyway
                    rows.append({"year": y, "a": x, "b": z, "run": n, "start": start,
                                 "end": end, "base_rate": round(rate, 4),
                                 "base_identical_days": base_ident,
                                 "base_denominator": len(outside),
                                 "model_gap_rms": round(gap, 3),
                                 "local_gap_min": round(local_gap, 2), "verdict": verdict})
    rows.sort(key=lambda r: -r["run"])
    print("   COPY = base rate <= 5%% AND the two positions are >=1 min apart; neither alone is")
    print("   enough, and one real pair fails each criterion (see below).")
    print("   pair-years tested: %d   ever identical: %d pair-years over %d distinct pairs"
          % (tested, ever_py, len(ever_distinct)))
    print("   %d runs of >= 5 days; %d COPY, %d collision, %d close-pair"
          % (len(rows), sum(1 for r in rows if r["verdict"] == "COPY"),
             sum(1 for r in rows if r["verdict"] == "collision"),
             sum(1 for r in rows if r["verdict"] == "close-pair")))
    print("   %-6s %-16s %-16s %5s %-11s %10s %8s %9s  %s"
          % ("year", "a", "b", "run", "start", "base_rate", "local", "gap_rms", "verdict"))
    for r in rows:
        print("   %-6s %-16s %-16s %5d %-11s %4d/%-4d %8.1f %9.2f  %s"
              % (r["year"], r["a"][:16], r["b"][:16], r["run"], r["start"],
                 r["base_identical_days"], r["base_denominator"],
                 r["local_gap_min"], r["model_gap_rms"], r["verdict"]))
    copies = [r for r in rows if r["verdict"] == "COPY"]
    print("\n   COPY-class runs: %d; non-copy long runs: %d (D-011: quote both)"
          % (len(copies), len(rows) - len(copies)))
    for r in copies:
        print("      %s  %-16s == %-16s  %3d days from %s   base rate %.1f%%"
              % (r["year"], r["a"][:16], r["b"][:16], r["run"], r["start"],
                 100 * r["base_rate"]))
    report["pair_years_tested"] = tested
    report["ever_identical_pair_years"] = ever_py
    report["ever_identical_distinct_pairs"] = len(ever_distinct)
    report["runs"] = rows
    report["run_length_histogram"] = dict(hist)
    print("   run-length histogram over every pair-year, capped at 50: %s"
          % ", ".join("%d d: %d" % (k, v) for k, v in sorted(hist.items())))
    print("   runs of 1-4 days: %d. A one-day identity cannot be classified: a one-day copy"
          % sum(v for k, v in hist.items() if k <= 4))
    print("   and a one-day rounding coincidence are indistinguishable without the raw page.")

    # ---------------------------------------------------------------- 4. batch generation
    print("\n4. IS A REGENERATION VISIBLE AT ALL? every date, share of cities whose sunrise"
          "\n   departs >=1 min from a local second difference (a table-wide rebuild should")
    print("   move many cities at once)")
    spike, ndate = collections.Counter(), collections.Counter()
    for c in ser:
        for y, s in ser[c].items():
            ds = sorted(s)
            for i in range(1, len(ds) - 1):
                p, q, r = ds[i - 1], ds[i], ds[i + 1]
                if abs(s[q]["sunrise"] - s[p]["sunrise"]) > 45 or \
                   abs(s[r]["sunrise"] - s[q]["sunrise"]) > 45:
                    continue                      # a DST step, not a discontinuity
                ndate[q] += 1
                if abs(s[q]["sunrise"] - (s[p]["sunrise"] + s[r]["sunrise"]) / 2.0) >= 1.0:
                    spike[q] += 1
    top = sorted(spike.items(), key=lambda z: -z[1])[:10]
    for d, v in top:
        print("      %s  %3d of %3d cities (%.0f%%)" % (d, v, ndate[d], 100.0 * v / ndate[d]))
    for d in ("2023-10-01", "2024-10-02", "2023-06-07"):
        print("      the copy boundary %s : %d of %d cities" % (d, spike.get(d, 0), ndate.get(d, 0)))
    report["discontinuity_top"] = [{"date": d, "cities": v, "of": ndate[d]} for d, v in top]
    report["discontinuity_at_boundaries"] = {
        d: {"cities": spike.get(d, 0), "of": ndate.get(d, 0)}
        for d in ("2023-10-01", "2024-10-02", "2023-06-07")}

    # ---------------------------------------------------------------- 5. dating
    print("\n5. CAN THE AUTHORITY'S GENERATION BE DATED FROM THIS REPO?")
    raw_dir = os.path.join(ROOT, "data", "raw", "esa")
    raw_present = os.path.isdir(raw_dir)
    raw_entries = sorted(os.listdir(raw_dir))[:5] if raw_present else []
    print("   data/raw/esa/ present: %s%s" % (raw_present,
          ("  first entries: %s" % raw_entries) if raw_present else ""))
    with gzip.open(RUNS, "rt", encoding="utf-8") as fh:
        runs = list(csv.DictReader(fh))
    print("   harvest runs recorded: %d" % len(runs))
    for r in runs:
        print("      run %s  %s -> %s  %s" % (r["id"], r["started_at"][:16],
                                             r["finished_at"][:16], r["note"]))
    keys = [k for k in meta if k[0] in PAIR and k[1].startswith(("2023", "2024"))]
    fa = sorted({meta[k]["fetched_at"] for k in keys})
    print("   distinct fetched_at over the two cities in 2023-2024: %d  (earliest %s, latest %s)"
          % (len(fa), fa[0], fa[-1]))
    with gzip.open(DAYS, "rt", encoding="utf-8") as fh:
        days = {r["date"]: r for r in csv.DictReader(fh)}
    for d in ("2023-09-30", "2023-10-01", "2024-10-01", "2024-10-02"):
        if d in days:
            print("   page for %s: %s rows, %s bytes, http %s  (one page carries every city)"
                  % (d, days[d]["rows"], days[d]["bytes"], days[d]["http"]))
    print("   raw Arabic strings identical on the copied rows: %s"
          % (meta[(PAIR[0], "2024-10-02")]["raw_times"] == meta[(PAIR[1], "2024-10-02")]["raw_times"]))
    hij = collections.Counter(m["hijri"] for m in meta.values())
    print("   distinct hijri strings in the export: %d; the commonest covers %d rows (%.0f%%):"
          % (len(hij), hij.most_common(1)[0][1], 100.0 * hij.most_common(1)[0][1] / len(meta)))
    print("      %r" % hij.most_common(1)[0][0])
    same_h = meta[(PAIR[1], "2024-10-02")]["hijri"] == meta[(PAIR[1], "2023-01-02")]["hijri"]
    print("   identical hijri on 2023-01-02 and 2024-10-02: %s" % same_h)
    print("   city_label on the copied rows: %r (الطور) vs %r (كاترين)"
          % (meta[(PAIR[0], "2024-10-02")]["city_label"],
             meta[(PAIR[1], "2024-10-02")]["city_label"]))
    report["dating"] = {"raw_dir_present": raw_present,
                        "raw_dir_entries": raw_entries, "runs": len(runs),
                        "fetched_at_distinct": len(fa), "fetched_at_first": fa[0],
                        "fetched_at_last": fa[-1],
                        "distinct_fetched_at_2023_2024": len(fa),
                        "hijri_distinct": len(hij),
                        "hijri_commonest_rows": hij.most_common(1)[0][1],
                        "hijri_commonest": hij.most_common(1)[0][0],
                        "hijri_frozen": same_h}

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=1)
    print("\n   written: out/a8_q4_copy.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
