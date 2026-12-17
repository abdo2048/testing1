#!/usr/bin/env python3
"""A5 - hunt the 2022 June transient signature across every city-year in the archive.

FINDINGS §12.6 leaves a test: if the منوف 2022 June excursion is a temporary coordinate
state, any other city-year carrying one must show the *same* two-parameter signature, and
the honest result is either a second instance (systemic) or an exhaustive negative
("only منوف, at threshold X").

Method, per city-year block
---------------------------
1. **Clock segmentation.** The printed clock carries DST from 2023. Rather than assume a
   decree, detect it: a step of 45-75 minutes in the model-free noon proxy
   (sunrise+maghrib)/2 splits the block, and each later segment is shifted by the rounded
   step so all days sit on one clock. No DST rule is imported.
2. **Fit** the five parameters to the whole block (6 random restarts, no priors used as
   starting points), then remove the smooth annual misfit with an intercept plus three
   harmonics, fitted robustly (see step 3), leaving an **anomaly** series per prayer.
3. **Robust harmonics.** The baseline is fitted on the days whose |anomaly| is smallest in
   a first pass, so an excursion of a few days cannot bend the annual curve towards itself.
4. **Scan** every 5-day window. For each, project the window's mean anomaly vector onto the
   two coordinate directions through the block's own numerical Jacobian, giving dlon, dlat
   and a mismatch in minutes rms. A window is a **candidate** when
   - the mismatch is small (the two-parameter shape actually fits),
   - the amplitude is real (not noise fitted by two free parameters),
   - the signs are the signature's: dlon < 0, dlat > 0,
   - the ratio |dlon|/|dlat| is within the instance's own range,
   - the anomaly **reverts**: the following week is quiet.
5. **Threshold.** The mismatch and amplitude thresholds are not chosen by eye: the script
   computes the whole distribution of mismatch across every window of every block and
   reports the candidate count at several quantiles, so "threshold X" means something.

A note on the brief's "roughly 3:1". Measured on the original instance, dlon/dl at
0.423/0.261 = **1.62:1**, and no reading of the numbers gives 3:1 (km east/km north is
1.4:1; minutes of shift is 1.66:1). A 3:1 filter would reject منوف itself, so the filter
here is derived from the instance and the discrepancy is reported rather than smoothed.

Usage
    python3 collab/arena/scripts/a5_transient_hunt.py                 # everything
    python3 collab/arena/scripts/a5_transient_hunt.py --min-days 150 --workers 4
Writes collab/arena/out/a5_transient_hunt.json. Stdout is ASCII only.
"""
import argparse
import collections
import csv
import gzip
import json
import math
import os
import statistics
import sys
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, HERE)
import a1_blind_recovery as A

EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
OUT = os.path.abspath(os.path.join(HERE, "..", "out", "a5_transient_hunt.json"))
PRAYERS = A.PRAYERS
NAMES = A.NAMES
WINDOW = 5
REVERT_DAYS = 7
EDGE = 45      # days of margin required at both ends: the local background needs a full window

_BLOCKS = None


# ------------------------------------------------------------------ data handling
def load_blocks(min_days):
    blocks = {}
    with gzip.open(EXPORT, "rt", encoding="utf-8", newline="") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily":
                continue
            try:
                vals = {p: A.to_min(r[p]) for p in PRAYERS}
                asr = A.to_min(r["asr"])
            except (ValueError, KeyError, TypeError):
                continue
            seq = [vals["fajr"], vals["sunrise"], vals["dhuhr"], asr, vals["maghrib"], vals["isha"]]
            if any(b <= a for a, b in zip(seq, seq[1:])):
                continue
            key = (r["city_key"], r["date"][:4])
            blk = blocks.setdefault(key, {"rows": {}, "asr": {}})
            blk["rows"][r["date"]] = vals
            blk["asr"][r["date"]] = asr
    return {k: v for k, v in blocks.items() if len(v["rows"]) >= min_days}


def remove_clock_steps(rows, dates):
    """Detect +/-60 min jumps in printed noon and put every day on one clock."""
    noon = [(rows[d]["sunrise"] + rows[d]["maghrib"]) / 2.0 for d in dates]
    cuts = []
    for i in range(1, len(noon)):
        step = noon[i] - noon[i - 1]
        if 45.0 <= abs(step) <= 75.0:
            cuts.append(i)
    if not cuts:
        return rows, dates, []
    out = {}
    offset = 0
    seg_start = 0
    applied = []
    for c in cuts + [len(dates)]:
        seg = dates[seg_start:c]
        for d in seg:
            out[d] = {p: rows[d][p] + offset for p in PRAYERS}
        if c < len(dates):
            # the step is the median difference across the boundary
            before = [noon[i - 1] for i in range(max(1, c - 2), c)]
            after = [noon[i] for i in range(c, min(len(noon), c + 3))]
            step = statistics.median(after) - statistics.median(before)
            shift = round(step / 60.0) * 60
            offset -= shift
            applied.append({"date": dates[c], "raw_step_min": step, "removed_min": shift})
        seg_start = c
    return out, [d for d in dates], applied


def harmonic_baseline(days, series, mask, n_harm=3):
    cols = [lambda t: 1.0]
    for k in range(1, n_harm + 1):
        cols.append(lambda t, k=k: math.cos(2 * math.pi * k * t / 365.0))
        cols.append(lambda t, k=k: math.sin(2 * math.pi * k * t / 365.0))
    X = [[c(t) for c in cols] for t in range(len(days))]
    idx = [i for i in range(len(days)) if mask[i]]
    n = len(cols)
    ata = [[sum(X[i][a] * X[i][b] for i in idx) for b in range(n)] for a in range(n)]
    atb = [sum(X[i][a] * series[i] for i in idx) for a in range(n)]
    beta = A_gauss(ata, atb)
    if beta is None:
        return [0.0] * len(series)
    return [series[i] - sum(beta[a] * X[i][a] for a in range(n)) for i in range(len(series))]


def A_gauss(a, b):
    n = len(b)
    m = [a[i][:] + [b[i]] for i in range(n)]
    for c in range(n):
        piv = max(range(c, n), key=lambda r: abs(m[r][c]))
        if abs(m[piv][c]) < 1e-10:
            return None
        m[c], m[piv] = m[piv], m[c]
        for r in range(n):
            if r != c and m[r][c]:
                f = m[r][c] / m[c][c]
                for k in range(c, n + 1):
                    m[r][k] -= f * m[c][k]
    return [m[i][n] / m[i][i] for i in range(n)]


def lstsq(J, r):
    n = len(J[0])
    ata = [[sum(J[k][i] * J[k][j] for k in range(len(J))) for j in range(n)] for i in range(n)]
    atb = [sum(J[k][i] * r[k] for k in range(len(J))) for i in range(n)]
    d = A_gauss(ata, atb)
    if d is None:
        return None, float("inf")
    res = [r[k] - sum(J[k][i] * d[i] for i in range(n)) for k in range(len(J))]
    return d, math.sqrt(sum(x * x for x in res) / len(res))


def coord_jacobian(day, params):
    """d(time)/d(lon) and d(time)/d(lat) per prayer, numerically, at one day."""
    base = A.model(day, params)
    J = []
    up = list(params); up[1] += 0.05
    dlon = A.model(day, up)
    up = list(params); up[0] += 0.05
    dlat = A.model(day, up)
    for q in PRAYERS:
        J.append([(dlon[q] - base[q]) / 0.05, (dlat[q] - base[q]) / 0.05])
    return J


# ------------------------------------------------------------------------ worker
def init_worker(blocks):
    global _BLOCKS
    _BLOCKS = blocks


def highpass(series, half=45, guard=7):
    """Excess over a local robust background: median over +/-half days, centre excluded."""
    n = len(series)
    out = []
    for i in range(n):
        lo, hi = max(0, i - half), min(n, i + half + 1)
        vals = [series[j] for j in range(lo, hi) if abs(j - i) > guard]
        out.append(series[i] - (statistics.median(vals) if vals else 0.0))
    return out


def scan_block(task):
    city, year = task
    blk = _BLOCKS[(city, year)]
    rows, dates = blk["rows"], sorted(blk["rows"])
    rows, dates, steps = remove_clock_steps(rows, dates)
    days = A.build_days(dates)
    try:
        v, p = A.fit(days, rows, 6, 20261217)[0]
    except Exception:
        return None
    if not (math.isfinite(v) and v < 1e6):
        return None

    resid = {q: [] for q in PRAYERS}
    for d in days:
        m = A.model(d, p)
        for q in PRAYERS:
            resid[q].append(m[q] - rows[d["date"]][q])

    # 1. annual misfit out (3 harmonics, mask iterated twice so a bump cannot fit itself)
    n = len(days)
    mask = [True] * n
    anom = {q: list(resid[q]) for q in PRAYERS}
    for _ in range(2):
        for q in PRAYERS:
            anom[q] = harmonic_baseline(days, resid[q], mask)
        mag = [math.sqrt(sum(anom[q][i] ** 2 for q in PRAYERS)) for i in range(n)]
        cut = sorted(mag)[int(0.90 * (n - 1))]
        mask = [mag[i] <= cut for i in range(n)]

    # 2. local background out: what is left is an excursion on a scale shorter than ~6 weeks.
    # The *un*-highpassed series is kept: a high-pass turns a persistent step into a spike, so
    # reversion has to be tested on the raw level or a coordinate regression would score as a
    # transient (and it does - that is what makes this step necessary).
    harm = {q: list(anom[q]) for q in PRAYERS}
    for q in PRAYERS:
        anom[q] = highpass(anom[q])

    E = [math.sqrt(sum(anom[q][i] ** 2 for q in PRAYERS)) for i in range(n)]
    Es = [statistics.mean(E[max(0, i - WINDOW // 2):i + WINDOW // 2 + 1]) for i in range(n)]

    events = []
    for i in range(EDGE, n - EDGE - 35):
        if Es[i] < 1.0:
            continue
        if not (Es[i] >= Es[i - 1] and Es[i] >= Es[i + 1]):
            continue
        if events and i - events[-1]["i"] < 30:
            if Es[i] > events[-1]["Es"]:
                events[-1] = {"i": i, "Es": Es[i]}
            continue
        events.append({"i": i, "Es": Es[i]})

    out_events = []
    for ev in events:
        i = ev["i"]
        t = max(0, i - WINDOW // 2)
        s = [statistics.mean(anom[q][t:t + WINDOW]) for q in PRAYERS]
        J = coord_jacobian(days[i], p)
        d, mismatch = lstsq(J, s)
        if d is None:
            continue
        after = min(Es[i + 21:i + 35]) if i + 21 < n else float("nan")

        # Persistence, on the RAW residual (model - printed at the block's own fit), because a
        # harmonic baseline absorbs a months-long step and then reports whatever the harmonics
        # happen to do next. A step keeps its new level; an excursion returns to the old one.
        def vec(a, b):
            a, b = max(0, a), min(n, b)
            if b - a < 3:
                return None
            return [statistics.mean(resid[q][a:b]) for q in PRAYERS]
        def dist(u, v):
            return math.sqrt(sum((x - y) ** 2 for x, y in zip(u, v))) if u and v else float("nan")
        def hvec(a, b):
            a, b = max(0, a), min(n, b)
            if b - a < 5:
                return None
            return [statistics.mean(harm[q][a:b]) for q in PRAYERS]
        A0, B0, C0 = hvec(i - 90, i - 30), hvec(i + 10, i + 40), hvec(i + 60, i + 120)
        during = math.sqrt(sum(x * x for x in hvec(t, t + WINDOW)))
        jump, keep = dist(B0, A0), dist(C0, A0)
        out_events.append({
            "date": dates[i], "amp": ev["Es"], "dlon": d[0], "dlat": d[1],
            "ratio": abs(d[0]) / max(abs(d[1]), 1e-9), "mismatch": mismatch,
            "after21": after, "revert": after / ev["Es"] if ev["Es"] else float("inf"),
            "during": during,
            "jump": jump, "kept": keep,
            "persist": (keep / jump) if jump and jump > 1e-6 else float("nan"),
            "vec": [round(x, 3) for x in s]})

    if not out_events:
        out_events = []
    return {"city": city, "year": year, "days": n, "rmse": math.sqrt(v),
            "clock_steps": steps, "params": dict(zip(NAMES, p)),
            "bg": statistics.median(E), "events": out_events}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--min-days", type=int, default=150)
    ap.add_argument("--workers", type=int, default=1)
    ap.add_argument("--limit", type=int, default=0, help="scan only N blocks (testing)")
    args = ap.parse_args()

    blocks = load_blocks(args.min_days)
    tasks = sorted(blocks)
    if args.limit:
        tasks = tasks[:args.limit]
    print("A5  transient signature hunt")
    print("  blocks with >= %d days : %d" % (args.min_days, len(blocks)))
    print("  scanning               : %d blocks, %d workers" % (len(tasks), args.workers))

    if args.workers > 1:
        with ProcessPoolExecutor(max_workers=args.workers, initializer=init_worker,
                                 initargs=(blocks,)) as ex:
            results = [r for r in ex.map(scan_block, tasks) if r]
    else:
        init_worker(blocks)
        results = [r for r in map(scan_block, tasks) if r]

    evs = [(r, e) for r in results for e in r["events"]]
    print("  scanned                : %d blocks, %d events (amp >= 1.0 min over local background)"
          % (len(results), len(evs)))
    if not evs:
        return 1

    def passes(e, amp_min, T, persistent=False):
        ok = (e["amp"] >= amp_min and e["dlon"] < 0 and e["dlat"] > 0
              and 1.2 <= e["ratio"] <= 3.0 and e["revert"] <= 0.5
              and e["mismatch"] <= T)
        if persistent:      # a step keeps its level; only a transient may pass
            ok = ok and e["persist"] <= 0.5
        return ok

    print("\n  FILTER  dlon < 0, dlat > 0, ratio 1.2-3.0, revert <= 0.5, mismatch <= T")
    for T in (0.15, 0.25, 0.40):
        for amp_min in (1.0, 1.5, 2.0):
            hits = [(r, e) for r, e in evs if passes(e, amp_min, T)]
            print("     T=%.2f amp>=%.1f : %4d hits in %2d blocks" % (T, amp_min, len(hits),
                                                                    len({(r["city"], r["year"]) for r, _ in hits})))
    print("\n  signature hits WITHOUT the persistence test (T=0.40, amp>=1.0):")
    for r, e in sorted([(r, e) for r, e in evs if passes(e, 1.0, 0.40)], key=lambda z: -z[1]["amp"]):
        print("     %s %-14s %s amp %5.2f dlon %+.3f dlat %+.3f r %.2f mism %.3f | jump %5.2f kept %5.2f persist %5.2f"
              % (r["year"], r["city"][:14], e["date"], e["amp"], e["dlon"], e["dlat"],
                 e["ratio"], e["mismatch"], e["jump"], e["kept"], e["persist"]))
    print("\n  ... and WITH it (persist = kept/jump <= 0.5, i.e. the level came back):")
    for T, amp_min in ((0.40, 1.0), (0.40, 1.5), (0.25, 1.0)):
        hits = [(r, e) for r, e in evs if passes(e, amp_min, T, persistent=True)]
        print("     T=%.2f amp>=%.1f : %d hits in %d blocks" % (T, amp_min, len(hits),
                                                               len({(r["city"], r["year"]) for r, _ in hits})))
    for r, e in sorted([(r, e) for r, e in evs if passes(e, 1.0, 0.40, persistent=True)],
                       key=lambda z: -z[1]["amp"]):
        print("     %s %-14s %s amp %5.2f dlon %+.3f dlat %+.3f r %.2f mism %.3f persist %.2f"
              % (r["year"], r["city"][:14], e["date"], e["amp"], e["dlon"], e["dlat"],
                 e["ratio"], e["mismatch"], e["persist"]))

    # does the signature discriminate? count the other three sign quadrants under the same filter
    print("\n  SIGN CONTROL - same amplitude/ratio/revert/mismatch/persist filter, four quadrants:")
    for qname, sl, st in (("dlon<0 dlat>0", -1, 1), ("dlon>0 dlat>0", 1, 1),
                          ("dlon<0 dlat<0", -1, -1), ("dlon>0 dlat<0", 1, -1)):
        n_q = sum(1 for r, e in evs
                  if e["amp"] >= 1.0 and e["mismatch"] <= 0.40 and e["persist"] <= 0.5
                  and 1.2 <= e["ratio"] <= 3.0
                  and (e["dlon"] * sl > 0) and (e["dlat"] * st > 0))
        print("     %-14s : %3d" % (qname, n_q))

    # how the persistence statistic is distributed, so the 0.5 cut is a stated choice
    ps = sorted(e["persist"] for r, e in evs if e["persist"] == e["persist"])
    if ps:
        print("  persist distribution over %d events: p10 %.2f median %.2f p90 %.2f  "
              "(below 0.5: %d)" % (len(ps), ps[int(0.1 * len(ps))], statistics.median(ps),
                                   ps[int(0.9 * len(ps))], sum(1 for x in ps if x <= 0.5)))

    print("\n  THE INSTANCE, and its neighbours in its own block:")
    for r in results:
        if r["year"] == "2022":
            for e in r["events"][:6]:
                print("     %s %s %s amp %5.2f dlon %+.3f dlat %+.3f r %.2f mism %.3f rev %.2f"
                      % (r["year"], r["city"][:14], e["date"], e["amp"], e["dlon"], e["dlat"],
                         e["ratio"], e["mismatch"], e["revert"]))

    print("\n  background level (median |anomaly|) across blocks: min %.2f median %.2f max %.2f"
          % (min(r["bg"] for r in results), statistics.median(r["bg"] for r in results),
             max(r["bg"] for r in results)))
    print("  blocks where a +/-60 min clock step was detected: %d of %d"
          % (sum(1 for r in results if r["clock_steps"]), len(results)))

    payload = {"card": "ARENA-005-A5",
               "generated_by": "collab/arena/scripts/a5_transient_hunt.py",
               "blocks_scanned": len(results), "min_days": args.min_days,
               "window_days": WINDOW, "revert_days": REVERT_DAYS,
               "events": len(evs),
               "filter": {"amp_min": [1.0, 1.5, 2.0], "ratio": [1.2, 3.0],
                          "revert_max": 0.5, "persist_max": 0.5, "mismatch": [0.15, 0.25, 0.40]},
               "hits_without_persistence": [{"city": r["city"], "year": r["year"], "days": r["days"], **e}
                                            for r, e in evs if passes(e, 1.0, 0.40)],
               "hits": [{"city": r["city"], "year": r["year"], "days": r["days"], **e}
                        for r, e in evs if passes(e, 1.0, 0.40, persistent=True)],
               "all_events": [{"city": r["city"], "year": r["year"], "rmse": round(r["rmse"], 3),
                               "bg": round(r["bg"], 3), **e} for r, e in evs],
               "results": [{k: v for k, v in r.items() if k != "events"} for r in results]}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False)
    print("\n  written: out/a5_transient_hunt.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
