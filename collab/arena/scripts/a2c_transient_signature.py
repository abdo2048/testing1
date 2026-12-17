#!/usr/bin/env python3
"""A2c - which parameter, if any, could produce the 2022 June transient?

The judge's decision on ARENA-001 establishes that a ~1-minute perturbation exists in
the Authority's own 2022 June values for one city, in both directions, and does not
recur. This script asks the only question left: could any *parameter* change produce
that shape, and if so which.

Method. A change in longitude shifts every prayer by the same number of minutes. A
change in latitude barely moves Dhuhr but lengthens or shortens the day symmetrically,
so it pushes Fajr and Isha one way and Sunrise and Maghrib the other. A change in
horizon altitude moves only Sunrise and Maghrib. A change in a depression angle moves
only its own prayer. Each parameter therefore has a distinct six-prayer fingerprint,
and the observed fingerprint can be projected onto them.

  1. Fit the five parameters on CLEAN days only (2022-05-10 .. 06-20 excluded), so the
     fit cannot absorb the transient.
  2. Measure the mean residual per prayer in four windows: baseline before, ramp,
     perturbed, and six weeks after.
  3. Build the six-by-five Jacobian of prayer time with respect to each parameter,
     numerically, over the perturbed window.
  4. Least-squares solve J.d = r for the full model and for each single-parameter
     model, and report the residual mismatch. A parameter change that reproduces the
     fingerprint leaves a small mismatch; one that does not leaves a large one.

Usage
    python3 collab/arena/scripts/a2c_transient_signature.py
Writes collab/arena/out/a2c_transient_signature.json. Stdout is ASCII only.
"""
import json
import math
import os
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import a1_blind_recovery as A

OUT = os.path.abspath(os.path.join(HERE, "..", "out", "a2c_transient_signature.json"))
PRAYERS = A.PRAYERS
EXCLUDE = ("2022-05-10", "2022-06-20")
WINDOWS = [
    ("baseline 05-01..05-26", "2022-05-01", "2022-05-26"),
    ("ramp     05-27..05-31", "2022-05-27", "2022-05-31"),
    ("perturbed 06-01..06-05", "2022-06-01", "2022-06-05"),
    ("after    06-06..07-15", "2022-06-06", "2022-07-15"),
    ("late     07-16..09-30", "2022-07-16", "2022-09-30"),
]
NAMES = A.NAMES


def solve(a, b):
    """Tiny Gaussian elimination for the 5x5 normal equations."""
    n = len(b)
    m = [row[:] + [b[i]] for i, row in enumerate(a)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(m[r][c]))
        m[c], m[p] = m[p], m[c]
        if abs(m[c][c]) < 1e-12:
            return None
        for r in range(n):
            if r != c:
                f = m[r][c] / m[c][c]
                for k in range(c, n + 1):
                    m[r][k] -= f * m[c][k]
    return [m[i][n] / m[i][i] for i in range(n)]


def gauss(a, b):
    """Gaussian elimination with partial pivoting on a square system (no normal eqs)."""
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


def harmonic_baseline(days, series, clean, n_harm=3):
    """Fit a smooth annual curve (an intercept plus n_harm harmonics) on clean days only."""
    cols = [lambda t: 1.0]
    for k in range(1, n_harm + 1):
        cols.append(lambda t, k=k: math.cos(2 * math.pi * k * t / 365.0))
        cols.append(lambda t, k=k: math.sin(2 * math.pi * k * t / 365.0))
    X = [[c(t) for c in cols] for t in range(len(days))]
    idx = [i for i, d in enumerate(days) if d["date"] in clean]
    n = len(cols)
    ata = [[sum(X[i][a] * X[i][bb] for i in idx) for bb in range(n)] for a in range(n)]
    atb = [sum(X[i][a] * series[i] for i in idx) for a in range(n)]
    beta = gauss(ata, atb)
    return [series[i] - sum(beta[a] * X[i][a] for a in range(n)) for i in range(len(days))]


def lstsq(J, r):
    """Return (delta, mismatch_rms) for J.d = r."""
    n = len(J[0])
    if len(J) == n:
        d = gauss(J, r)
    else:
        ata = [[sum(J[k][i] * J[k][j] for k in range(len(J))) for j in range(n)] for i in range(n)]
        atb = [sum(J[k][i] * r[k] for k in range(len(J))) for i in range(n)]
        d = gauss(ata, atb)
    if d is None:
        return None, float("inf")
    res = [r[k] - sum(J[k][i] * d[i] for i in range(n)) for k in range(len(J))]
    return d, math.sqrt(sum(x * x for x in res) / len(res))


def main():
    blocks = A.load_blocks()
    key, dates, diag = A.choose_cell(blocks)
    rows = blocks[key]["rows"]
    days = A.build_days(dates)

    def window(a, b):
        return [d for d in days if a <= d["date"] <= b]

    clean = [d for d in days if not (EXCLUDE[0] <= d["date"] <= EXCLUDE[1])]
    v, p = A.fit(clean, rows, 16, 20261217)[0]
    print("A2c  parameter fingerprint of the June transient")
    print("  fit on clean days only: %d days, RMSE %.3f min" % (len(clean), math.sqrt(v)))
    print("  fajr %.3f  isha %.3f  horizon %.3f  lat %.3f  lon %.3f" % (p[2], p[3], p[4], p[0], p[1]))

    # detrend: a smooth annual curve fitted on clean days only, then the anomaly
    clean_ids = {d["date"] for d in clean}
    anom = {}
    for q in PRAYERS:
        series = []
        for d in days:
            series.append(A.model(d, p)[q] - rows[d["date"]][q])
        anom[q] = harmonic_baseline(days, series, clean_ids, n_harm=3)
    print("\n  MEAN ANOMALY PER PRAYER against a smooth annual baseline fitted on clean days")
    print("     window                    " + " ".join("%7s" % q for q in PRAYERS))
    prof = {}
    for label, a, b in WINDOWS:
        idx = [i for i, d in enumerate(days) if a <= d["date"] <= b]
        prof[label] = {q: statistics.mean(anom[q][i] for i in idx) for q in PRAYERS}
        print("     %-24s " % label + " ".join("%+7.2f" % prof[label][q] for q in PRAYERS))

    ramp = prof["ramp     05-27..05-31"]
    pert = prof["perturbed 06-01..06-05"]
    base = prof["baseline 05-01..05-26"]
    print("\n  TRANSIENT SHAPE (perturbed minus baseline), per prayer")
    shape = {q: pert[q] - base[q] for q in PRAYERS}
    print("     " + " ".join("%s %+.2f" % (q, shape[q]) for q in PRAYERS))
    ramp_shape = {q: ramp[q] - base[q] for q in PRAYERS}
    print("     ramp:      " + " ".join("%s %+.2f" % (q, ramp_shape[q]) for q in PRAYERS))

    # Jacobian over the perturbed window
    wd = window(*WINDOWS[2][1:])
    steps = [0.05, 0.05, 0.02, 0.02, 0.01]
    J = []
    for q in PRAYERS:
        row = []
        for i in range(5):
            up = list(p)
            up[i] += steps[i]
            s = 0.0
            for d in wd:
                s += (A.model(d, up)[q] - A.model(d, p)[q])
            row.append(s / len(wd) / steps[i])
        J.append(row)
    print("\n  JACOBIAN (minutes of that prayer per unit of that parameter)")
    print("     " + " ".join("%10s" % n for n in NAMES))
    for i, q in enumerate(PRAYERS):
        print("     %-8s " % q + " ".join("%+10.3f" % J[i][j] for j in range(5)))

    r = [shape[q] for q in PRAYERS]

    # latitude and horizon are exactly collinear at a fixed date: both stretch the day
    # symmetrically and neither moves Dhuhr. Prove it rather than assert it.
    def col(i):
        return [J[k][i] for k in range(len(PRAYERS))]

    def cosang(a, b):
        na = math.sqrt(sum(x * x for x in a)); nb = math.sqrt(sum(x * x for x in b))
        return sum(x * y for x, y in zip(a, b)) / (na * nb)

    collin = cosang(col(0), col(4))
    print("\n  DEGENERACY: cosine between the latitude and horizon columns = %+.6f" % collin)
    print("     (|1.000000| means the two are the same direction at a fixed date, so a")
    print("      latitude change and a horizon change cannot be told apart by any fit)")

    print("\n  CAN A PARAMETER CHANGE REPRODUCE THE SHAPE?")
    print("     model                        delta                                   mismatch rms (min)")
    report = {}
    singles = []
    for i, name in enumerate(NAMES):
        Ji = [[J[k][i]] for k in range(len(PRAYERS))]
        di, mi = lstsq(Ji, r)
        report[name + " only"] = {"delta": di[0], "mismatch_min": mi}
        singles.append((mi, name, di[0]))
        print("     %-8s only              %s %+7.3f%*s %.3f"
              % (name, name, di[0], 26, "", mi))

    # identifiable combinations: horizon is dropped in favour of latitude (collinear pair)
    for label, idxs in (("lon+lat+fajr+isha", [1, 0, 2, 3]),
                        ("lon+lat (shift+stretch)", [1, 0]),
                        ("lon+horizon (shift+stretch)", [1, 4])):
        Jp = [[J[k][i] for i in idxs] for k in range(len(PRAYERS))]
        dp, mp = lstsq(Jp, r)
        report[label] = {"delta": dp, "mismatch_min": mp, "params": [NAMES[i] for i in idxs]}
        txt = "  ".join("%s %+6.3f" % (NAMES[i], dp[j]) for j, i in enumerate(idxs))
        print("     %-26s %s   %.3f" % (label, txt, mp))

    # what the winning shift+stretch means in minutes and in kilometres
    dshift = report["lon+lat (shift+stretch)"]["delta"]
    lon_deg, lat_deg = dshift[0], dshift[1]
    minutes = -4.0 * lon_deg
    km_ns = lat_deg * 111.0
    km_ew = lon_deg * 111.0 * math.cos(math.radians(p[0]))
    print("\n  INTERPRETATION OF THE BEST FIT")
    print("     longitude change %+.3f deg  = %+.2f min of clock time" % (lon_deg, minutes))
    print("     latitude  change %+.3f deg  = %+.0f km north, %+.0f km east" % (lat_deg, km_ns, km_ew))
    print("     i.e. for those days the times behave as if computed for a point displaced")
    print("     about %.0f km from the station, then reverted." % math.hypot(km_ns, km_ew))
    best = min(report.items(), key=lambda kv: kv[1]["mismatch_min"])
    print("     best reproducing model: %s at %.3f min mismatch" % (best[0], best[1]["mismatch_min"]))

    payload = {"card": "A2c", "generated_by": "collab/arena/scripts/a2c_transient_signature.py",
               "target": {"city_key": key[0], "year": key[1]},
               "clean_fit": {"days": len(clean), "rmse_min": math.sqrt(v),
                             "params": dict(zip(NAMES, p))},
               "profiles": prof, "transient_shape_min": shape, "ramp_shape_min": ramp_shape,
               "jacobian": {"rows": list(PRAYERS), "cols": list(NAMES), "values": J},
               "models": report, "best": {"model": best[0], "mismatch_min": best[1]["mismatch_min"]},
               "lat_horizon_collinearity_cos": collin,
               "displacement": {"lon_deg": lon_deg, "lat_deg": lat_deg, "minutes": minutes,
                                "km_north": km_ns, "km_east": km_ew,
                                "km_total": math.hypot(km_ns, km_ew)}}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=1)
    print("\n  written: %s" % os.path.relpath(OUT, os.path.dirname(HERE)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
