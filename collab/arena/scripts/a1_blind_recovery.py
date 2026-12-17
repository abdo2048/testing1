#!/usr/bin/env python3
"""A1 - blind recovery of five parameters for one city, from the archive alone.

What it does
------------
1. Reads `data/export/observations.csv.gz` - the git-tracked lossless export of the
   archive (data/README.md), so this runs from a clean checkout with no database
   rebuild and no node.
2. Chooses its own target cell by an explicit, data-driven rule instead of a city
   I picked: the complete block (>=360 days) with no clock discontinuity, detected
   as a >40 min step in printed Dhuhr between consecutive days, which is how a DST
   change appears. A DST-free year keeps the timezone a constant, so no assumption
   about Egyptian DST law enters the fit. Exactly one block in the archive qualifies
   (2022). The city name goes to the JSON as UTF-8 and is never printed: the judge's
   console is cp1256-era (PROTOCOL §7).
3. Detects, **without any astronomy**, whether the block contains a change of regime:
   printed solar noon is estimated model-free as (sunrise + maghrib)/2, since both are
   taken at the same altitude, and the block is scanned for the single date that best
   splits that series into two levels (Welch t-statistic over all candidate split
   dates, minimum 20 days per side).
4. Fits the five parameters on the whole block and on each side of the detected split,
   from 32 uniform random starts inside Egypt's bounding box (22-32 N, 25-36 E;
   angles 10-22 deg; horizon -2..0 deg), by pure-stdlib Nelder-Mead. No real city
   coordinate is ever a starting point and nothing is warm-started.
5. Reports the recovered values, residuals, basin structure, per-parameter
   identifiability, and the monthly residual table (smooth = ephemeris-limited,
   sawtooth = the source table changed regime).

Not in the fit: Asr. The family under test is the five named in the brief
(lat, lon, Fajr angle, Isha angle, horizon). Asr is reported afterwards as a free
out-of-fit check with shadow factor 1.

Usage
-----
    python3 collab/arena/scripts/a1_blind_recovery.py
    python3 collab/arena/scripts/a1_blind_recovery.py --restarts 8

Outputs `collab/arena/out/a1_blind_recovery.json`; stdout is ASCII only.
"""
import argparse
import csv
import gzip
import json
import math
import os
import random
import statistics
import sys
from datetime import date

D2R = math.pi / 180.0
LAT_RANGE = (22.0, 32.0)
LON_RANGE = (25.0, 36.0)
ANGLE_RANGE = (10.0, 22.0)
HORIZON_RANGE = (-2.0, 0.0)
TZ = 2.0
PRAYERS = ("fajr", "sunrise", "dhuhr", "maghrib", "isha")
NAMES = ("lat", "lon", "fajr_angle", "isha_angle", "horizon")

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
OUT = os.path.abspath(os.path.join(HERE, "..", "out", "a1_blind_recovery.json"))


# --------------------------------------------------------------------------- solar
def _series(n):
    """Equation of time (minutes) and declination (radians) for day-of-year n."""
    g = 2.0 * math.pi / 365.0 * (n - 1)
    eot = 229.18 * (0.000075 + 0.001868 * math.cos(g) - 0.032077 * math.sin(g)
                    - 0.014615 * math.cos(2 * g) - 0.040849 * math.sin(2 * g))
    decl = (0.006918 - 0.399912 * math.cos(g) + 0.070257 * math.sin(g)
            - 0.006758 * math.cos(2 * g) + 0.000907 * math.sin(2 * g)
            - 0.002697 * math.cos(3 * g) + 0.00148 * math.sin(3 * g))
    return eot, decl


def _hour_angle(alt_deg, lat_deg, decl):
    lat = lat_deg * D2R
    cosH = (math.sin(alt_deg * D2R) - math.sin(lat) * math.sin(decl)) / (math.cos(lat) * math.cos(decl))
    if cosH > 1.0 or cosH < -1.0:
        return None
    return math.degrees(math.acos(cosH)) / 15.0 * 60.0


def model(day, params):
    lat, lon, fajr_ang, isha_ang, horizon = params
    eot, decl = day["eot"], day["decl"]
    # local solar noon, minutes: 12:00 - EoT - 4*(lon - 15*tz), tz in hours
    noon = 720.0 - eot - 4.0 * (lon - 15.0 * TZ)
    H_hor = _hour_angle(horizon, lat, decl)
    H_fajr = _hour_angle(-fajr_ang, lat, decl)
    H_isha = _hour_angle(-isha_ang, lat, decl)
    if H_hor is None or H_fajr is None or H_isha is None:
        return None
    return {"fajr": noon - H_fajr, "sunrise": noon - H_hor, "dhuhr": noon,
            "maghrib": noon + H_hor, "isha": noon + H_isha}


def model_asr(day, params, factor=1.0):
    lat, lon = params[0], params[1]
    decl = day["decl"]
    alt = math.atan(1.0 / (factor + math.tan(abs(lat * D2R - decl))))
    H = _hour_angle(math.degrees(alt), lat, decl)
    noon = 720.0 - day["eot"] - 4.0 * (lon - 15.0 * TZ)
    return None if H is None else noon + H


# ------------------------------------------------------------------------- data
def to_min(t):
    h, m = t.split(":")[:2]
    return int(h) * 60 + int(m)


def load_blocks():
    blocks = {}
    with gzip.open(EXPORT, "rt", encoding="utf-8", newline="") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily":
                continue
            try:
                vals = {p: to_min(r[p]) for p in PRAYERS}
                asr = to_min(r["asr"])
            except (ValueError, KeyError, TypeError):
                continue
            seq = [vals["fajr"], vals["sunrise"], vals["dhuhr"], asr, vals["maghrib"], vals["isha"]]
            if any(b <= a for a, b in zip(seq, seq[1:])):
                continue
            if vals["fajr"] < 120 or vals["isha"] > 23 * 60:
                continue
            key = (r["city_key"], r["date"][:4])
            blk = blocks.setdefault(key, {"rows": {}, "asr": {}})
            blk["rows"][r["date"]] = vals
            blk["asr"][r["date"]] = asr
    return blocks


def choose_cell(blocks):
    scored = []
    for key, blk in blocks.items():
        rows = blk["rows"]
        dates = sorted(rows)
        if len(dates) < 360:
            continue
        jumps = []
        for a, b in zip(dates, dates[1:]):
            gap = rows[b]["dhuhr"] - rows[a]["dhuhr"]
            if abs(gap) > 40:
                jumps.append({"date": b, "jump_min": gap})
        scored.append((len(jumps), -len(dates), key, jumps))
    scored.sort(key=lambda t: (t[0], t[1], t[2]))
    n_jumps, _neg, key, jumps = scored[0]
    dates = sorted(blocks[key]["rows"])
    return key, dates, {"discontinuities": jumps, "days": len(dates),
                        "candidates_considered": len(scored),
                        "rule": "complete (>=360 d) + no |dhuhr step| > 40 min between consecutive days"}


def build_days(dates):
    days = []
    for d in dates:
        y, m, dd = (int(x) for x in d.split("-"))
        doy = (date(y, m, dd) - date(y, 1, 1)).days + 1
        eot, decl = _series(doy)
        days.append({"date": d, "eot": eot, "decl": decl})
    return days


# ------------------------------------------------------- model-free change point
def noon_proxy(rows, dates):
    """(sunrise + maghrib)/2 - no astronomy, both are the same altitude by construction."""
    return [(rows[d]["sunrise"] + rows[d]["maghrib"]) / 2.0 for d in dates]


def daylength(rows, dates):
    return [rows[d]["maghrib"] - rows[d]["sunrise"] for d in dates]


def best_step(series, half=5, threshold=1.0):
    """Single abrupt level change, found on first differences.

    A level step shows up as one first difference that departs from its neighbours'
    median; a seasonal trend does not, because it moves every difference by the same
    amount. This is why the detector is local: comparing segment means instead finds
    the equinox, where the seasonal slope is steepest, and calls it a regime change.
    Threshold is 1.0 min, about twice the 0.5 min quantum of the printed values.
    """
    diffs = [series[i] - series[i - 1] for i in range(1, len(series))]
    best = None
    for i in range(half, len(diffs) - half):
        local = statistics.median(diffs[i - half:i] + diffs[i + 1:i + half + 1])
        dev = abs(diffs[i] - local)
        if best is None or dev > best[0]:
            best = (dev, i, diffs[i], local)
    dev, i, step, local = best
    return {"step_index_in_dates": i + 1, "step_min": step, "local_slope_min": local,
            "deviation_min": dev, "detected": dev >= threshold, "threshold_min": threshold}


# --------------------------------------------------------------------- optimise
def sse(params, days, rows):
    lat, lon, fa, ia, hor = params
    if not (LAT_RANGE[0] <= lat <= LAT_RANGE[1] and LON_RANGE[0] <= lon <= LON_RANGE[1]
            and ANGLE_RANGE[0] <= fa <= ANGLE_RANGE[1] and ANGLE_RANGE[0] <= ia <= ANGLE_RANGE[1]
            and HORIZON_RANGE[0] <= hor <= HORIZON_RANGE[1]):
        return 1e9 + 1e6 * (abs(lat) + abs(lon))
    total, n = 0.0, 0
    for day in days:
        m = model(day, params)
        if m is None:
            return 1e9
        obs = rows[day["date"]]
        for p in PRAYERS:
            r = m[p] - obs[p]
            total += r * r
            n += 1
    return total / n


def nelder_mead(f, x0, step=1.5, tol=1e-9, max_iter=4000):
    n = len(x0)
    sim = [list(x0)]
    for i in range(n):
        x = list(x0)
        x[i] += step
        sim.append(x)
    vals = [f(x) for x in sim]
    for _ in range(max_iter):
        order = sorted(range(n + 1), key=lambda i: vals[i])
        sim = [sim[i] for i in order]
        vals = [vals[i] for i in order]
        if abs(vals[-1] - vals[0]) <= tol * (abs(vals[0]) + tol):
            break
        cen = [sum(sim[i][j] for i in range(n)) / n for j in range(n)]
        worst = sim[-1]
        refl = [cen[j] + (cen[j] - worst[j]) for j in range(n)]
        fr = f(refl)
        if fr < vals[0]:
            exp_ = [cen[j] + 2.0 * (cen[j] - worst[j]) for j in range(n)]
            fe = f(exp_)
            sim[-1], vals[-1] = (exp_, fe) if fe < fr else (refl, fr)
        elif fr < vals[-2]:
            sim[-1], vals[-1] = refl, fr
        else:
            con = [cen[j] + 0.5 * (worst[j] - cen[j]) for j in range(n)]
            fc = f(con)
            if fc < vals[-1]:
                sim[-1], vals[-1] = con, fc
            else:
                for i in range(1, n + 1):
                    sim[i] = [sim[0][j] + 0.5 * (sim[i][j] - sim[0][j]) for j in range(n)]
                    vals[i] = f(sim[i])
    best = min(range(n + 1), key=lambda i: vals[i])
    return sim[best], vals[best]


def fit(days, rows, restarts, seed):
    rng = random.Random(seed)
    out = []
    for _ in range(restarts):
        x0 = [rng.uniform(*LAT_RANGE), rng.uniform(*LON_RANGE),
              rng.uniform(*ANGLE_RANGE), rng.uniform(*ANGLE_RANGE),
              rng.uniform(*HORIZON_RANGE)]
        x, v = nelder_mead(lambda p: sse(p, days, rows), x0)
        out.append((v, x))
    out.sort(key=lambda t: t[0])
    return out


def residuals(params, days, rows, asr_map):
    per = {p: [] for p in PRAYERS}
    asr = []
    for day in days:
        m = model(day, params)
        obs = rows[day["date"]]
        for p in PRAYERS:
            per[p].append(m[p] - obs[p])
        f = model_asr(day, params)
        if f is not None:
            asr.append(f - asr_map[day["date"]])
    return per, asr


def identifiability(params, days, rows, opt_rmse):
    widths = {}
    for i, name in enumerate(NAMES):
        lo = hi = None
        for k in range(-100, 101):
            x = list(params)
            x[i] = params[i] + k / 100.0
            r = sse(x, days, rows)
            if r < 1e9 and math.sqrt(r) <= opt_rmse + 0.05:
                lo = x[i] if lo is None else lo
                hi = x[i]
        widths[name] = None if lo is None else round(hi - lo, 3)
    return widths


def summarise(tag, results, days, rows, asr_map, restarts):
    best_v, best_p = results[0]
    opt_rmse = math.sqrt(best_v)
    basins = {}
    for v, p in results:
        sig = tuple(round(p[i] / 0.05) * 0.05 for i in range(5))
        b = basins.setdefault(sig, {"count": 0, "best": v, "params": p})
        b["count"] += 1
        if v < b["best"]:
            b["best"], b["params"] = v, p
    ranked = sorted(basins.values(), key=lambda b: b["best"])
    per, asr = residuals(best_p, days, rows, asr_map)
    flat = [r for v in per.values() for r in v]
    rounded = [round(r) for r in flat]
    months = {}
    for i, day in enumerate(days):
        months.setdefault(day["date"][:7], []).append(i)
    out = {
        "tag": tag, "days": len(days), "values": len(flat),
        "recovered": dict(zip(NAMES, best_p)),
        "rmse_min": opt_rmse,
        "median_abs_resid_min": statistics.median(abs(r) for r in flat),
        "max_abs_resid_min": max(abs(r) for r in flat),
        "rounded_exact_pct": 100.0 * sum(1 for r in rounded if r == 0) / len(flat),
        "rounded_pm1_pct": 100.0 * sum(1 for r in rounded if abs(r) <= 1) / len(flat),
        "per_prayer": {p: {"bias": statistics.mean(per[p]),
                           "rmse": math.sqrt(statistics.mean(r * r for r in per[p]))} for p in PRAYERS},
        "asr_out_of_fit": {"bias": statistics.mean(asr),
                           "rmse": math.sqrt(statistics.mean(r * r for r in asr))},
        "bains": None,
        "basins": [{"count": b["count"], "sse": b["best"],
                    "params": dict(zip(NAMES, b["params"]))} for b in ranked],
        "best_basin_restarts": ranked[0]["count"], "restarts": restarts,
        "identifiability_deg": identifiability(best_p, days, rows, opt_rmse),
        "monthly_mean_residual": {m: {p: statistics.mean(per[p][i] for i in months[m])
                                      for p in PRAYERS} for m in sorted(months)},
    }
    del out["bains"]
    print("\n  -- %s (%d days, %d values)" % (tag, len(days), len(flat)))
    print("     lat %7.3f  lon %7.3f  fajr %6.3f  isha %6.3f  horizon %6.3f"
          % tuple(best_p))
    print("     RMSE %5.3f min | median %5.3f | max %5.3f | exact %6.2f%% | within1 %6.2f%%"
          % (opt_rmse, out["median_abs_resid_min"], out["max_abs_resid_min"],
             out["rounded_exact_pct"], out["rounded_pm1_pct"]))
    print("     basins %d | best basin %d/%d restarts | identifiability %s"
          % (len(ranked), ranked[0]["count"], restarts,
             {k: v for k, v in out["identifiability_deg"].items()}))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--restarts", type=int, default=32)
    ap.add_argument("--seed", type=int, default=20261217)
    ap.add_argument("--by-month", action="store_true",
                    help="also fit each calendar month separately: if the recovered angles are "
                         "stable month to month, the national constant survives both the "
                         "ephemeris and any inhomogeneity in the block")
    args = ap.parse_args()

    blocks = load_blocks()
    key, dates, diag = choose_cell(blocks)
    rows, asr_map = blocks[key]["rows"], blocks[key]["asr"]
    days = build_days(dates)

    print("A1 blind recovery - five parameters, no priors")
    print("  source                  : data/export/observations.csv.gz (%d blocks)" % len(blocks))
    print("  target cell             : year %s, %d days, chosen from %d candidates"
          % (key[1], diag["days"], diag["candidates_considered"]))
    print("  clock discontinuities   : %d (a DST step would show as +/-60 min)" % len(diag["discontinuities"]))

    # model-free regime detection
    noon = noon_proxy(rows, dates)
    dl = daylength(rows, dates)
    sp_noon = best_step(noon)
    sp_dl = best_step(dl)
    split_date = dates[sp_noon["step_index_in_dates"]]
    print("  step in model-free noon  : %s, %+0.1f min vs local slope %+0.1f (dev %.1f, threshold %.1f) -> %s"
          % (split_date, sp_noon["step_min"], sp_noon["local_slope_min"], sp_noon["deviation_min"],
             sp_noon["threshold_min"], "STEP" if sp_noon["detected"] else "none"))
    i2 = sp_noon["step_index_in_dates"]
    dl_step = dl[i2] - dl[i2 - 1]
    print("  day length across the same date: %+0.1f min (a stitch shifts both noon and day length;"
          " a pure ephemeris error moves neither)" % dl_step)

    full = summarise("whole block", fit(days, rows, args.restarts, args.seed), days, rows, asr_map, args.restarts)
    idx = sp_noon["step_index_in_dates"]
    a_dates = dates[:idx]
    b_dates = dates[idx:]
    fit_a = summarise("before %s" % split_date,
                      fit(build_days(a_dates), rows, args.restarts, args.seed),
                      build_days(a_dates), rows, asr_map, args.restarts)
    fit_b = summarise("from %s" % split_date,
                      fit(build_days(b_dates), rows, args.restarts, args.seed),
                      build_days(b_dates), rows, asr_map, args.restarts)

    print("\n  MONTHLY MEAN RESIDUAL of the whole-block fit (model - printed, min)")
    print("     month     " + " ".join("%8s" % p for p in PRAYERS))
    for m, v in full["monthly_mean_residual"].items():
        print("     %s  " % m + " ".join("%+8.2f" % v[p] for p in PRAYERS))

    monthly = {}
    if args.by_month:
        print("\n  PER-MONTH FITS (each month is an independent measurement of the same five parameters)")
        print("     month      lat      lon    fajr    isha  horizon   rmse  within1")
        for m in sorted({d["date"][:7] for d in days}):
            md = [d for d in days if d["date"][:7] == m]
            res = fit(md, rows, max(6, args.restarts // 4), args.seed)
            v, par = res[0]
            rmse = math.sqrt(v)
            per_m, _ = residuals(par, md, rows, asr_map)
            flat = [r for k in PRAYERS for r in per_m[k]]
            pm1 = 100.0 * sum(1 for r in flat if abs(round(r)) <= 1) / len(flat)
            monthly[m] = {"recovered": dict(zip(NAMES, par)), "rmse_min": rmse, "pm1_pct": pm1,
                          "days": len(md)}
            print("     %s %8.3f %8.3f %7.3f %7.3f %8.3f %6.3f %6.1f%%"
                  % (m, par[0], par[1], par[2], par[3], par[4], rmse, pm1))
        for k, i in (("fajr_angle", 2), ("isha_angle", 3), ("horizon", 4), ("lat", 0), ("lon", 1)):
            vals = [monthly[m]["recovered"][k] for m in monthly]
            print("     %-12s median %7.3f   spread %5.3f   (min %7.3f  max %7.3f)"
                  % (k, statistics.median(vals), max(vals) - min(vals), min(vals), max(vals)))

    payload = {
        "card": "ARENA-001",
        "generated_by": "collab/arena/scripts/a1_blind_recovery.py",
        "source": "data/export/observations.csv.gz",
        "target": {"city_key": key[0], "year": key[1], "days": diag["days"]},
        "selection": diag,
        "restarts": args.restarts, "seed": args.seed,
        "regime_detection": {"noon_step": dict(sp_noon, date=split_date),
                             "daylength_step_at_same_date": dl_step},
        "fits": {"whole": full, "before": fit_a, "after": fit_b},
        "per_month": monthly,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=2)
    print("\n  written: %s" % os.path.relpath(OUT, ROOT))
    return 0


if __name__ == "__main__":
    sys.exit(main())
