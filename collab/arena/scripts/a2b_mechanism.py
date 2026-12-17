#!/usr/bin/env python3
"""A2b - what causes the early-June knot, and does any parameter change reproduce it?

ARENA-002 withdraws my "two tables" reading: on the two statistics that a free knot
cannot forge - a level offset with no refitting (S1) and a model-free local step in
printed noon (S3) - 2022-06-01 ranks 194th and 215th of 325 candidate days. The knot
is real only on the statistic that refits everything, which is exactly the statistic
that buys flexibility.

So what is the perturbation? This script asks whether a SMOOTH, physically meaningful
extra term absorbs it. Five nested models, one extra parameter each:

    M0  the five parameters of ARENA-001
    M1  M0 + an epoch shift s: declination and equation of time are evaluated at
           day-of-year + s. A non-zero s means my solar ephemeris is a day or two out
           of step with the table's, which is a property of my model, not of ESA.
    M2  M0 + a linear drift in latitude across the year
    M3  M0 + a linear drift in horizon altitude across the year
    M4  M0 + a linear drift in the Fajr and Isha angles (one shared slope)

For each model it reports the whole-year RMSE and re-runs the split statistic at every
fifth candidate day. The decisive number is the EXCESS of the 1 June refit gain over
the median: if a smooth term collapses that excess, the knot was a smooth misfit being
approximated by two pieces, and no regime change exists. If it survives every model,
then something abrupt happened in the source on that date whether or not I can name it.

Usage
    python3 collab/arena/scripts/a2b_mechanism.py
Writes collab/arena/out/a2b_mechanism.json. Stdout is ASCII only.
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

OUT = os.path.abspath(os.path.join(HERE, "..", "out", "a2b_mechanism.json"))
PRAYERS = A.PRAYERS
D2R = math.pi / 180.0
TZ = A.TZ


# ------------------------------------------------------------------ nested models
def _sun(day, shift):
    """declination and EoT at day-of-year + shift, wrapped into the year."""
    eot, decl = A._series(day["doy"] + shift)
    return eot, decl


def make_model(kind):
    """Return (n_params, names, fn(day, p) -> dict of times)."""

    def base(day, p):
        lat, lon, fa, ia, hor = p[0], p[1], p[2], p[3], p[4]
        shift = p[5] if kind == "M1" else 0.0
        if kind == "M1":
            eot, decl = _sun(day, shift)
        else:
            eot, decl = day["eot"], day["decl"]
        t = day["t"]                       # -1 .. +1 across the year
        if kind == "M2":
            lat = lat + p[5] * t
        if kind == "M3":
            hor = hor + p[5] * t
        fa2, ia2 = (fa + p[5] * t, ia + p[5] * t) if kind == "M4" else (fa, ia)
        noon = 720.0 - eot - 4.0 * (lon - 15.0 * TZ)
        H0 = A._hour_angle(hor, lat, decl)
        Hf = A._hour_angle(-fa2, lat, decl)
        Hi = A._hour_angle(-ia2, lat, decl)
        if H0 is None or Hf is None or Hi is None:
            return None
        return {"fajr": noon - Hf, "sunrise": noon - H0, "dhuhr": noon,
                "maghrib": noon + H0, "isha": noon + Hi}
    n = 6 if kind != "M0" else 5
    return n, base


BOUNDS = {
    "M0": [(22, 32), (25, 36), (10, 22), (10, 22), (-2, 0)],
    "M1": [(22, 32), (25, 36), (10, 22), (10, 22), (-2, 0), (-6, 6)],
    "M2": [(22, 32), (25, 36), (10, 22), (10, 22), (-2, 0), (-3, 3)],
    "M3": [(22, 32), (25, 36), (10, 22), (10, 22), (-2, 0), (-1.5, 1.5)],
    "M4": [(22, 32), (25, 36), (10, 22), (10, 22), (-2, 0), (-1.5, 1.5)],
}


def sse(kind, p, days, rows):
    fn = _MODELS[kind]
    for b, x in zip(BOUNDS[kind], p):
        if not (b[0] <= x <= b[1]):
            return 1e9 + 1e6 * abs(x)
    total, n = 0.0, 0
    for day in days:
        m = fn(day, p)
        if m is None:
            return 1e9
        obs = rows[day["date"]]
        for q in PRAYERS:
            r = m[q] - obs[q]
            total += r * r
            n += 1
    return total / n


def fit(kind, days, rows, restarts, seed):
    import random
    rng = random.Random(seed)
    best = None
    for _ in range(restarts):
        x0 = [rng.uniform(*b) for b in BOUNDS[kind]]
        if kind == "M1":
            x0[5] = rng.uniform(-3, 3)
        elif kind in ("M2", "M3", "M4"):
            x0[5] = 0.0 + rng.uniform(-0.3, 0.3)
        x, v = A.nelder_mead(lambda p: sse(kind, p, days, rows), x0, step=0.2)
        if best is None or v < best[0]:
            best = (v, x)
    return best


def residuals(kind, p, days, rows):
    per = {q: [] for q in PRAYERS}
    for day in days:
        m = _MODELS[kind](day, p)
        obs = rows[day["date"]]
        for q in PRAYERS:
            per[q].append(m[q] - obs[q])
    out = {}
    for i, d in enumerate(days):
        out[d["date"]] = [per[q][i] for q in PRAYERS]
    return out


def split_gains(kind, p, days, rows, stride=5, min_side=20):
    """Refit gain (local refinement) at every stride-th candidate day."""
    resid = residuals(kind, p, days, rows)
    flat = [r for d in days for r in resid[d["date"]]]
    sse0 = sum(r * r for r in flat)
    out = []
    n = len(days)
    for t in range(min_side, n - min_side, stride):
        s = 0.0
        for sub in (days[:t], days[t:]):
            x, v = A.nelder_mead(lambda q: sse(kind, q, sub, rows), list(p), step=0.1)
            s += v * len(sub) * 5
        out.append({"index": t, "date": days[t]["date"], "gain_pct": 100.0 * (1.0 - s / sse0)})
    return out


_MODELS = {}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--restarts", type=int, default=10)
    ap.add_argument("--seed", type=int, default=20261217)
    ap.add_argument("--stride", type=int, default=5)
    args = ap.parse_args()

    blocks = A.load_blocks()
    key, dates, diag = A.choose_cell(blocks)
    rows = blocks[key]["rows"]
    days = A.build_days(dates)
    for i, day in enumerate(days):
        day["doy"] = (A.date(int(day["date"][:4]), int(day["date"][5:7]), int(day["date"][8:]))
                      - A.date(int(day["date"][:4]), 1, 1)).days + 1
        day["t"] = (i - (len(days) - 1) / 2.0) / ((len(days) - 1) / 2.0)
    for kind in ("M0", "M1", "M2", "M3", "M4"):
        _MODELS[kind] = make_model(kind)[1]

    print("A2b  mechanism of the early-June knot")
    print("  block: %s %d days | candidates every %d days" % (key[1], len(days), args.stride))
    print("\n  MODEL COMPARISON (one extra parameter each)")
    print("     model  extra parameter              RMSE   params")
    results = {}
    for kind, label in (("M0", "none"), ("M1", "epoch shift, days"),
                        ("M2", "latitude drift, deg/yr"), ("M3", "horizon drift, deg/yr"),
                        ("M4", "angle drift, deg/yr")):
        v, p = fit(kind, days, rows, args.restarts, args.seed)
        results[kind] = {"rmse_min": math.sqrt(v), "params": p, "n_params": len(p)}
        extra = "" if kind == "M0" else "%+7.3f" % p[5]
        print("     %-5s  %-24s %7.3f  %d  %s" % (kind, label, math.sqrt(v), len(p), extra))

    print("\n  DOES THE KNOT SURVIVE? (refit gain at 1 June vs the distribution of all candidates)")
    print("     model  RMSE   median gain%   gain at 1 Jun%   excess pp   rank of 1 Jun")
    verdict = {}
    for kind in ("M0", "M1", "M2", "M3", "M4"):
        v, p = results[kind]["params"], results[kind]["params"]
        gains = split_gains(kind, results[kind]["params"], days, rows, stride=args.stride)
        vals = [g["gain_pct"] for g in gains]
        june = [g for g in gains if abs(g["index"] - 152) <= 2]
        g_j = june[0]["gain_pct"] if june else float("nan")
        med = statistics.median(vals)
        rank = sum(1 for x in vals if x > g_j) + 1
        verdict[kind] = {"rmse_min": results[kind]["rmse_min"], "median_gain_pct": med,
                         "june_gain_pct": g_j, "excess_pp": g_j - med,
                         "rank": rank, "n_candidates": len(vals)}
        print("     %-5s %7.3f %13.1f %16.1f %11.1f   %d/%d"
              % (kind, results[kind]["rmse_min"], med, g_j, g_j - med, rank, len(vals)))

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    payload = {"card": "A2b",
               "generated_by": "collab/arena/scripts/a2b_mechanism.py",
               "target": {"city_key": key[0], "year": key[1], "days": len(days)},
               "models": results, "knot_test": verdict, "stride": args.stride}
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=1)
    print("\n  written: %s" % os.path.relpath(OUT, os.path.dirname(HERE)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
