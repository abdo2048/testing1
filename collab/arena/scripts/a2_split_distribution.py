#!/usr/bin/env python3
"""ARENA-002 - is 2022-06-01 a regime change, or just the best knot on a spline?

The judge's objection to ARENA-001: splitting a year always buys a free knot, so
"the two halves fit better" is not evidence of anything. That is correct, and this
script tests it properly instead of arguing.

For every candidate split day it computes four statistics:

  S1  level-offset gain   - SSE reduction from giving each side its own constant
                            offset, i.e. the cheapest possible "knot". No refitting.
  S2  refit gain          - SSE reduction from refitting all five parameters on each
                            side (local refinement from the whole-block optimum, plus
                            a fresh-restart check on the top candidates).
  S3  local step          - |mean(noon, t-7..t-1) - mean(noon, t..t+6)| on the
                            MODEL-FREE noon proxy (sunrise+maghrib)/2. A knot gains
                            SSE anywhere; a genuine step is a discontinuity in the
                            series itself, and this statistic cannot be produced by
                            a smooth curve however it is split.
  S4  persistence         - the offset 30-90 days after the split. A regime change
                            keeps its new level; a transient returns to zero.

Then it ranks 2022-06-01 inside each distribution and reports the same S3 statistic
at 1 June of every other year available for the same city, which is the recurrence
test the judge named.

Usage
    python3 collab/arena/scripts/a2_split_distribution.py
    python3 collab/arena/scripts/a2_split_distribution.py --verify-top 8

Writes collab/arena/out/a2_split_distribution.json. Stdout is ASCII only.
"""
import argparse
import json
import math
import os
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import a1_blind_recovery as A

OUT = os.path.abspath(os.path.join(HERE, "..", "out", "a2_split_distribution.json"))
PRAYERS = A.PRAYERS


def flatten(resid_by_date, dates):
    """One residual list per value, in date order."""
    return [r for d in dates for r in resid_by_date[d]]


def offsets_sse(flat, t):
    """SSE after giving each side its own mean (the free knot)."""
    left, right = flat[:t], flat[t:]
    if not left or not right:
        return None
    ml, mr = statistics.mean(left), statistics.mean(right)
    s = sum((x - ml) ** 2 for x in left) + sum((x - mr) ** 2 for x in right)
    return s, ml, mr


def refit_sse(days, rows, sub_days, warm, restarts=1, jitter=0.4):
    """Local refinement from a jittered whole-block optimum."""
    best = None
    for k in range(restarts):
        start = list(warm)
        if k:
            import random
            rng = random.Random(1000 + k)
            start = [p + rng.uniform(-jitter, jitter) * (1 if i < 2 else 0.2) for i, p in enumerate(warm)]
        x, v = A.nelder_mead(lambda p: A.sse(p, sub_days, rows), start, step=0.15)
        if best is None or v < best:
            best = v
    return best


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--restarts", type=int, default=16, help="restarts for the whole-block fit")
    ap.add_argument("--verify-top", type=int, default=6, help="re-fit top candidates with fresh restarts")
    ap.add_argument("--min-side", type=int, default=20)
    ap.add_argument("--seed", type=int, default=20261217)
    args = ap.parse_args()

    blocks = A.load_blocks()
    key, dates, diag = A.choose_cell(blocks)
    rows = blocks[key]["rows"]
    asr_map = blocks[key]["asr"]
    days = A.build_days(dates)
    n = len(dates)

    print("ARENA-002  split-distribution test")
    print("  block            : %s, %d days (city name in the JSON only)" % (key[1], n))
    v0, p0 = A.fit(days, rows, args.restarts, args.seed)[0]
    sse0 = v0 * len(dates) * 5
    print("  whole-block fit  : fajr %.3f isha %.3f horizon %.3f  RMSE %.3f min (SSE %.1f)"
          % (p0[2], p0[3], p0[4], math.sqrt(v0), sse0))

    per, asr = A.residuals(p0, days, rows, asr_map)
    resid = {d: [per[p][i] for p in PRAYERS] for i, d in enumerate(dates)}
    flat = flatten(resid, dates)
    noon = A.noon_proxy(rows, dates)

    cands = list(range(args.min_side, n - args.min_side))
    print("  candidate days   : %d (each side >= %d days)" % (len(cands), args.min_side))

    rec = []
    for t in cands:
        off = offsets_sse(flat, t)
        if off is None:
            continue
        s_off, ml, mr = off
        left_days, right_days = days[:t], days[t:]
        s_ref = (refit_sse(days, rows, left_days, p0) * len(left_days) * 5
                 + refit_sse(days, rows, right_days, p0) * len(right_days) * 5)
        step = abs(statistics.mean(noon[t - 7:t]) - statistics.mean(noon[t:t + 7]))
        far = flat[t + 30:t + 90]
        near = flat[t:t + 30]
        persist = statistics.mean(far) if far else float("nan")
        rec.append({
            "index": t, "date": dates[t],
            "gain_offset_pct": 100.0 * (1.0 - s_off / sse0),
            "gain_refit_pct": 100.0 * (1.0 - s_ref / sse0),
            "local_step_min": step,
            "offset_near30_min": statistics.mean(near),
            "offset_far_min": persist,
        })

    def rank_of(date_str, field):
        vals = sorted((r[field] for r in rec), reverse=True)
        target = next(r[field] for r in rec if r["date"] == date_str)
        rank = sum(1 for v in vals if v > target) + 1
        return rank, len(vals), target, statistics.median(vals), vals[0]

    print("\n  DISTRIBUTIONS over %d candidate days" % len(rec))
    header = "    %-14s %9s %9s" % ("statistic", "2022-06-01", "median")
    print(header + " %9s %6s" % ("max", "rank"))
    for field, label in (("gain_offset_pct", "S1 offset gain %"),
                         ("gain_refit_pct", "S2 refit gain %"),
                         ("local_step_min", "S3 local step, min")):
        rank, tot, val, med, mx = rank_of("2022-06-01", field)
        print("    %-14s %9.2f %9.2f %9.2f  %d/%d" % (label, val, med, mx, rank, tot))

    top_step = sorted(rec, key=lambda r: -r["local_step_min"])[:8]
    print("\n  S3 top days (a step is a discontinuity in the series, not a free parameter)")
    print("     date        step_min  S1_gain%  S2_gain%  offset +1..30d  +31..90d")
    for r in top_step:
        print("     %s %8.2f %9.1f %9.1f %13.2f %9.2f"
              % (r["date"], r["local_step_min"], r["gain_offset_pct"],
                 r["gain_refit_pct"], r["offset_near30_min"], r["offset_far_min"]))

    top_gain = sorted(rec, key=lambda r: -r["gain_refit_pct"])[:8]
    print("\n  S2 top days (the judge's statistic - this is where a knot pays most)")
    for r in top_gain:
        print("     %s S2 %6.1f%%  S3 step %5.2f  offset +1..30d %+6.2f  +31..90d %+6.2f"
              % (r["date"], r["gain_refit_pct"], r["local_step_min"],
                 r["offset_near30_min"], r["offset_far_min"]))

    # recurrence: the same model-free step statistic at 1 June of every other year
    print("\n  RECURRENCE - S3 model-free noon step at 1 June, same city, each year")
    print("     year   days_before  days_after   step_min")
    rec_year = {}
    for year in sorted({k[1] for k in blocks}):
        blk = blocks.get((key[0], year))
        if not blk:
            continue
        d2 = sorted(blk["rows"])
        if len(d2) < 40:
            continue
        n2 = A.noon_proxy(blk["rows"], d2)
        hit = [i for i, d in enumerate(d2) if d[5:] == "06-01"]
        if not hit:
            continue
        i = hit[0]
        if i < 7 or i + 7 > len(d2):
            continue
        step = statistics.mean(n2[i:i + 7]) - statistics.mean(n2[i - 7:i])
        rec_year[year] = {"step_min": step, "days": len(d2)}
        print("     %s %12d %11d %10.2f" % (year, 7, 7, step))

    verify = {}
    if args.verify_top:
        print("\n  S2 VERIFICATION - top candidates re-fitted with 8 fresh restarts each side")
        for r in top_gain[:args.verify_top]:
            t = r["index"]
            ld, rd = days[:t], days[t:]
            fresh = (A.fit(ld, rows, 8, args.seed)[0][0] * len(ld) * 5
                     + A.fit(rd, rows, 8, args.seed)[0][0] * len(rd) * 5)
            verify[r["date"]] = 100.0 * (1.0 - fresh / sse0)
            print("     %s fresh-restart S2 gain %6.1f%%   (local refinement said %5.1f%%)"
                  % (r["date"], verify[r["date"]], r["gain_refit_pct"]))

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    payload = {
        "card": "ARENA-002",
        "generated_by": "collab/arena/scripts/a2_split_distribution.py",
        "target": {"city_key": key[0], "year": key[1], "days": n},
        "whole_block": {"params": dict(zip(A.NAMES, p0)), "rmse_min": math.sqrt(v0), "sse": sse0},
        "candidates": len(rec),
        "statistics": {
            "S1_offset_gain_pct": {"median": statistics.median(r["gain_offset_pct"] for r in rec),
                                   "max": max(r["gain_offset_pct"] for r in rec)},
            "S2_refit_gain_pct": {"median": statistics.median(r["gain_refit_pct"] for r in rec),
                                  "max": max(r["gain_refit_pct"] for r in rec)},
            "S3_local_step_min": {"median": statistics.median(r["local_step_min"] for r in rec),
                                  "max": max(r["local_step_min"] for r in rec)},
        },
        "june_1": next(r for r in rec if r["date"] == "2022-06-01"),
        "top_s3": top_step, "top_s2": top_gain,
        "recurrence_june_1": rec_year,
        "verify_top_fresh_restarts": verify,
        "all_candidates": rec,
    }
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=1)
    print("\n  written: %s" % os.path.relpath(OUT, os.path.dirname(HERE)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
