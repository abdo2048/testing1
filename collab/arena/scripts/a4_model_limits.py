#!/usr/bin/env python3
"""A4 - try to break the model: does any added degree of freedom buy accuracy?

The canonical model is five numbers per city (lat, lon, fajr angle, isha angle,
horizon). A4 asks which of the extra freedoms - per-city angles, day-dependent
angles, a fitted elevation, a two-regime angle set - earns its keep on values the
fit never saw.

Method: clean era 2025-01-01 .. 2026-12-09, DST removed per city by detecting the
60-minute step model-free (no assumption about Egypt's DST dates); even days are
the training set, odd days the test set. Every model is fitted per city by
Nelder-Mead on training days only, then scored on test days.

Models, all in the same ephemeris and the same rounding (nearest minute):
  NAT   national angles fixed at 19.5 / 17.5 / horizon -0.833; 2 free per city
  BASE  the canonical five;                                 5 free per city
  ASYM  separate horizon for sunrise and maghrib;           6 free per city
  SEAS  fajr/isha angles drift on an annual harmonic;       9 free per city
  TWO   separate angle+horizon set before/after 2025-01-01;  8 free per city

Printed: exact % and within-1-minute % on held-out days, RMSE, parameter count,
AIC on training residuals, and the gain over BASE. A model that does not improve
held-out exactness does not explain anything the five parameters miss.
"""
import argparse, csv, datetime, gzip, json, math, os, statistics
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
FIT = os.path.join(ROOT, "data", "city_fit.json")
OUT = os.path.abspath(os.path.join(HERE, "..", "out", "a4_model_limits.json"))

COLS = ("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")
TZ = 2.0
ERA = ("2025-01-01", "2026-12-09")
NAT = (19.5, 17.5, -0.833)      # horizon is the altitude at sunrise: below the horizon
BOUNDS = {"lat": (22.0, 32.0), "lon": (24.5, 37.0), "ang": (15.0, 21.5),
          "hor": (-2.4, -0.3), "amp": (-2.0, 2.0)}


# ------------------------------------------------------------------ ephemeris
def solar(dates):
    """Apparent solar position, Meeus (Astronomical Algorithms ch. 25), vectorised.

    Returns equation of time (min), declination (deg) and the annual angle. This
    replaces the textbook approximation used in a1: that one carries a declination
    error of a few tenths of a degree, which shows up as a +-1.5 min seasonal swing
    in day length and would have been mis-read as a model defect.
    """
    jd = np.array([datetime.date(int(d[:4]), int(d[5:7]), int(d[8:10])).toordinal() + 1721424.5 + 0.5
                   for d in dates])
    T = (jd - 2451545.0) / 36525.0
    L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T
    M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T
    C = ((1.914602 - 0.004817 * T - 0.000014 * T * T) * np.sin(np.radians(M))
         + (0.019993 - 0.000101 * T) * np.sin(np.radians(2 * M))
         + 0.000289 * np.sin(np.radians(3 * M)))
    true_long = L0 + C
    omega = 125.04 - 1934.136 * T
    app_long = true_long - 0.00569 - 0.00478 * np.sin(np.radians(omega))
    eps0 = 23.0 + 26.0 / 60.0 + 21.448 / 3600.0 - (46.815 * T + 0.00059 * T * T - 0.001813 * T ** 3) / 3600.0
    eps = eps0 + 0.00256 * np.cos(np.radians(omega))
    decl = np.degrees(np.arcsin(np.sin(np.radians(eps)) * np.sin(np.radians(app_long))))
    alpha = np.degrees(np.arctan2(np.cos(np.radians(eps)) * np.sin(np.radians(app_long)),
                                  np.cos(np.radians(app_long)))) % 360.0
    eot = 4.0 * ((L0 - 0.0057183 - alpha) % 360.0)
    eot = np.where(eot > 720.0, eot - 1440.0, eot)
    return eot, decl, 2.0 * math.pi * T * 36525.0 / 365.2425


def hour_angle(alt, lat, decl):
    lat_r, decl_r = np.radians(lat), np.radians(decl)
    cosH = (np.sin(np.radians(alt)) - np.sin(lat_r) * np.sin(decl_r)) / (np.cos(lat_r) * np.cos(decl_r))
    bad = (cosH > 1) | (cosH < -1)
    H = np.degrees(np.arccos(np.clip(cosH, -1, 1))) / 15.0 * 60.0
    return np.where(bad, np.nan, H)


def sun_times(lat, lon, fa, ia, hs, hm, eot, decl, theta=None):
    """Six prayer times in minutes, TRN = 2 h, angles in degrees."""
    noon = 720.0 - eot - 4.0 * (lon - 15.0 * TZ)
    if theta is not None:                      # seasonally drifting angles
        fa = fa + theta[0] * np.sin(theta[2]) + theta[1] * np.cos(theta[2])
        ia = ia + theta[3] * np.sin(theta[2]) + theta[4] * np.cos(theta[2])
    asr_alt = np.degrees(np.arctan(1.0 / (1.0 + np.tan(np.abs(np.radians(lat - decl))))))
    return np.vstack([noon - hour_angle(-fa, lat, decl), noon - hour_angle(hs, lat, decl),
                      noon, noon + hour_angle(asr_alt, lat, decl),
                      noon + hour_angle(hm, lat, decl), noon + hour_angle(-ia, lat, decl)])


# ---------------------------------------------------------------------- data
def load():
    """-> {city: {"dates": [...], "obs": (6, n) float, "fit": (lat, lon)}}"""
    coords = {}
    for c in json.load(open(FIT))["cities"]:
        coords[c["city"]] = (c["lat"], c["lon"])
    raw = {}
    with gzip.open(EXPORT, "rt", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily" or not (ERA[0] <= r["date"] <= ERA[1]):
                continue
            try:
                v = [int(r[k][:2]) * 60 + int(r[k][3:5]) for k in ("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")]
            except (ValueError, TypeError):
                continue
            if any(b <= a for a, b in zip(v, v[1:])):        # not monotone: skip, A4 is not an audit
                continue
            raw.setdefault(r["city_key"], {})[r["date"]] = v
    out = {}
    for city, days in raw.items():
        dates = sorted(days)
        if len(dates) < 300 or city not in coords:
            continue
        obs = np.array([days[d] for d in dates], float).T          # (6, n)
        noon = (obs[1] + obs[4]) / 2.0                             # model-free noon proxy
        obs = remove_clock_steps(obs, noon, dates)
        out[city] = {"dates": dates, "obs": obs, "fit": coords[city]}
    return out


def remove_clock_steps(obs, noon, dates):
    """Undo a 60-minute DST step without being told when Egypt switches.

    The noon proxy of consecutive days moves smoothly; a step of about +-60 min
    between neighbours is a clock change, not astronomy. Correct everything after
    it, so all rows live on standard time.
    """
    d = np.diff(noon)
    adj = np.zeros(len(dates))
    shift = 0.0
    for i, delta in enumerate(d):
        if abs(abs(delta) - 60.0) < 8.0:
            shift -= 60.0 * math.copysign(1.0, delta)
        adj[i + 1] = shift
    return obs + adj[None, :]


# ---------------------------------------------------------------- optimiser
def nelder_mead(f, x0, step=0.4, tol=1e-10, max_iter=1200):
    n = len(x0)
    sim = [np.array(x0, float)]
    for i in range(n):
        x = np.array(x0, float)
        x[i] += step
        sim.append(x)
    sim = np.array(sim)
    vals = np.array([f(x) for x in sim])
    for _ in range(max_iter):
        o = np.argsort(vals)
        sim, vals = sim[o], vals[o]
        if abs(vals[-1] - vals[0]) < tol:
            break
        centroid = sim[:-1].mean(axis=0)
        xr = centroid + (centroid - sim[-1])
        fr = f(xr)
        if fr < vals[0]:
            xe = centroid + 2.0 * (centroid - sim[-1])
            fe = f(xe)
            sim[-1], vals[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < vals[-2]:
            sim[-1], vals[-1] = xr, fr
        else:
            xc = centroid + 0.5 * (sim[-1] - centroid)
            fc = f(xc)
            if fc < vals[-1]:
                sim[-1], vals[-1] = xc, fc
            else:
                sim[1:] = sim[0] + 0.5 * (sim[1:] - sim[0])
                vals[1:] = np.array([f(x) for x in sim[1:]])
    return sim[0], vals[0]


def sse(params, kind, lat, lon, eot, decl, theta, obs):
    """Mean squared residual over six columns. Params are clipped to sane ranges."""
    p = np.array(params, float)
    if kind == "NAT":
        la, lo = p
        fa, ia, hs, hm, th = NAT[0], NAT[1], NAT[2], NAT[2], None
    elif kind == "BASE":
        la, lo, fa, ia, hs = p
        hm, th = hs, None
    elif kind == "ASYM":
        la, lo, fa, ia, hs, hm = p
        th = None
    elif kind == "SEAS":
        la, lo, fa, ia, hs = p[:5]
        th = (p[5], p[6], theta, p[7], p[8])
        hm = hs
    elif kind == "TWO":
        la, lo, fa, ia, hs, fa2, ia2, hs2 = p
        hm, th = hs, None
    if not (BOUNDS["lat"][0] <= la <= BOUNDS["lat"][1] and BOUNDS["lon"][0] <= lo <= BOUNDS["lon"][1]):
        return 1e7 + 1e4 * (abs(la) + abs(lo))
    for a in (fa, ia) + ((fa2, ia2) if kind == "TWO" else ()) + ((th[0], th[1], th[3], th[4]) if kind == "SEAS" else ()):
        if not (BOUNDS["ang"][0] <= a <= BOUNDS["ang"][1]) and not (BOUNDS["amp"][0] <= a <= BOUNDS["amp"][1]):
            return 1e7
    if kind == "TWO":
        sp = int(theta)                            # theta is the split index here
        m = np.hstack([sun_times(la, lo, fa, ia, hs, hs, eot[:sp], decl[:sp]),
                       sun_times(la, lo, fa2, ia2, hs2, hs2, eot[sp:], decl[sp:])])
    else:
        m = sun_times(la, lo, fa, ia, hs, hm, eot, decl, th)
    if not np.all(np.isfinite(m)):
        return 1e7
    return float(np.mean((m - obs) ** 2))


def score(model_times, obs):
    r = model_times - obs
    exact = np.mean(np.round(model_times) == obs)
    within = np.mean(np.abs(r) <= 1.0 + 1e-9)
    return exact, within, float(np.sqrt(np.mean(r ** 2)))


def seas_apply(p, kind, amp, theta, lat, lon, eot, decl):
    """Times for the seasonal variants: amp = (fajr sin, fajr cos, isha sin, isha cos)."""
    fa, ia, hs = p[2], p[3], p[4]
    return sun_times(lat, lon, fa, ia, hs, hs, eot, decl, (amp[0], amp[1], theta, amp[2], amp[3]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cities", type=int, default=0, help="limit to N cities (0 = all)")
    args = ap.parse_args()

    data = load()
    cities = sorted(data)
    if args.cities:
        cities = cities[:args.cities]
    print("A4  do any extra parameters buy accuracy?  era %s..%s, %d cities\n"
          % (ERA[0], ERA[1], len(cities)))
    print("   %-5s %4s %8s %8s %7s %9s %8s %s"
          % ("model", "par", "exact%", "pm1%", "rmse", "dAIC", "dExact", "verdict"))

    kinds = ("NAT", "BASE", "ASYM", "SEAS", "TWO")
    per_city = {k: {} for k in kinds}
    fits_all = {}
    rows = []
    for ci, city in enumerate(cities, 1):
        rec = data[city]
        dates = rec["dates"]
        eot, decl, theta = solar(dates)
        obs = rec["obs"]
        train = np.zeros(len(dates), bool)
        train[::2] = True
        split = int(np.searchsorted(np.array(dates), "2025-01-01"))
        fits = {}
        fits_all[city] = {}
        for kind in kinds:
            if kind == "NAT":
                x0 = list(rec["fit"])
            elif kind == "BASE":
                x0 = [rec["fit"][0], rec["fit"][1], NAT[0], NAT[1], NAT[2]]
            elif kind == "ASYM":
                x0 = list(fits["BASE"][0])
                x0[4] = max(x0[4], 0.5)
                x0 = x0 + [x0[4]]
            elif kind == "SEAS":
                x0 = list(fits["BASE"][0]) + [0.0, 0.0, 0.0, 0.0]
            else:
                b = fits["BASE"][0]
                x0 = list(b) + [b[2], b[3], b[4]]
            sp_tr = int(np.searchsorted(np.array(dates)[train], "2025-01-01"))
            tr = lambda p, k=kind: sse(p, k, rec["fit"][0], rec["fit"][1],
                                       eot[train], decl[train],
                                       sp_tr if k == "TWO" else theta[train],
                                       obs[:, train])
            best, val = nelder_mead(tr, x0)
            fits[kind] = (best, val)
            fits_all[city][kind] = (best, val)
            # test-set score
            p = best
            if kind == "NAT":
                m = sun_times(p[0], p[1], NAT[0], NAT[1], NAT[2], NAT[2], eot[~train], decl[~train])
            elif kind == "BASE":
                m = sun_times(p[0], p[1], p[2], p[3], p[4], p[4], eot[~train], decl[~train])
            elif kind == "ASYM":
                m = sun_times(p[0], p[1], p[2], p[3], p[4], p[5], eot[~train], decl[~train])
            elif kind == "SEAS":
                m = sun_times(p[0], p[1], p[2], p[3], p[4], p[4], eot[~train], decl[~train],
                              (p[5], p[6], theta[~train], p[7], p[8]))
            else:
                s_te = int(train[:split].sum())          # same calendar split in test slice
                sp = int(np.searchsorted(np.array(dates)[~train], "2025-01-01"))
                m = np.hstack([sun_times(p[0], p[1], p[2], p[3], p[4], p[4], eot[~train][:sp], decl[~train][:sp]),
                               sun_times(p[0], p[1], p[5], p[6], p[7], p[7], eot[~train][sp:], decl[~train][sp:])])
            if not np.all(np.isfinite(m)) or m.shape != obs[:, ~train].shape:
                per_city[kind][city] = (float("nan"), float("nan"), float("nan"), val, len(best))
                continue
            ex, wi, rm = score(m, obs[:, ~train])
            n_tr = obs[:, train].size
            aic = n_tr * math.log(max(val, 1e-9)) + 2 * len(best)
            per_city[kind][city] = (ex, wi, rm, aic, len(best))
        if ci % 20 == 0:
            print("      ... %d/%d cities" % (ci, len(cities)), flush=True)

    # ---- parsimonious seasonal: one national amplitude vector, per-city five params
    amps = [per_city["SEAS"][c] for c in cities]
    amp_vecs = []
    for c in cities:
        v = per_city["SEAS"][c]
        if v[0] == v[0]:
            amp_vecs.append(v[5:9] if len(v) > 5 else None)
    # per_city stores (ex, wi, rm, aic, npar) only; refit amplitudes here instead
    amp_vecs = []
    for city in cities:
        rec = data[city]
        dates, obs = rec["dates"], rec["obs"]
        eot, decl, theta = solar(dates)
        train = np.zeros(len(dates), bool); train[::2] = True
        base = list(fits_all[city]["BASE"][0])
        f = lambda a: sse(list(base[:2]) + [base[2], base[3], base[4]] + [0, 0],
                          "SEAS", rec["fit"][0], rec["fit"][1], eot[train], decl[train],
                          theta[train], obs[:, train]) if False else \
            float(np.mean((seas_apply(base, "SEAS", (a[0], a[1], a[2], a[3]), theta[train],
                                      base[0], base[1], eot[train], decl[train]) - obs[:, train]) ** 2))
        best, _ = nelder_mead(f, [0.0, 0.0, 0.0, 0.0], step=0.05)
        amp_vecs.append(best)
    nat_amp = np.median(np.array(amp_vecs), axis=0)
    print("\n   national seasonal amplitudes (fajr sin, fajr cos, isha sin, isha cos), median over cities: %s"
          % ", ".join("%+.3f" % v for v in nat_amp))
    print("   per-city spread of the fajr sine term: p10 %+.2f  median %+.2f  p90 %+.2f"
          % tuple(np.percentile(np.array(amp_vecs)[:, 0], [10, 50, 90])))
    seasn = {}
    for city in cities:
        rec = data[city]
        dates, obs = rec["dates"], rec["obs"]
        eot, decl, theta = solar(dates)
        train = np.zeros(len(dates), bool); train[::2] = True
        x0 = list(fits_all[city]["BASE"][0])
        f = lambda p: float(np.mean((seas_apply(p, "SEAS", nat_amp, theta[train], p[0], p[1],
                                               eot[train], decl[train]) - obs[:, train]) ** 2))
        best, val = nelder_mead(f, x0, step=0.2)
        m = seas_apply(best, "SEAS", nat_amp, theta[~train], best[0], best[1], eot[~train], decl[~train])
        if np.all(np.isfinite(m)) and m.shape == obs[:, ~train].shape:
            seasn[city] = score(m, obs[:, ~train])
    if seasn:
        ex = statistics.mean([v[0] for v in seasn.values()])
        wi = statistics.mean([v[1] for v in seasn.values()])
        rm = statistics.mean([v[2] for v in seasn.values()])
        rows.append({"model": "SEASN", "params": 5, "exact_pct": round(100 * ex, 2),
                     "pm1_pct": round(100 * wi, 2), "rmse_min": round(rm, 3),
                     "d_aic_total": None, "d_exact_pct": None, "cities": len(seasn),
                     "note": "BASE five + one national 4-term seasonal drift (4 params for the whole country)"})
        print("   %-5s %4s %8.2f %8.2f %7.3f %9s %8s %s"
              % ("SEASN", "5+4", 100 * ex, 100 * wi, rm, "-", "n/a",
                 "parsimonious seasonal (4 national params)"))
    if amp_vecs:
        json.dump({"national_amplitude": [round(float(v), 4) for v in nat_amp],
                   "per_city_amplitudes": [[round(float(x), 4) for x in v] for v in amp_vecs]},
                  open(os.path.join(HERE, "..", "out", "a4_seasonal_amps.json"), "w"), indent=1)

    # ---- is the seasonal term seasonal, or is it aliasing a drift between years?
    per_year = {}
    for city in cities:
        rec = data[city]
        dates, obs = rec["dates"], rec["obs"]
        eot, decl, theta = solar(dates)
        base = list(fits_all[city]["BASE"][0])
        for yr in ("2025", "2026"):
            sel = np.array([d.startswith(yr) for d in dates])
            if sel.sum() < 200:
                continue
            f = lambda a: float(np.mean((seas_apply(base, "SEAS", (a[0], a[1], a[2], a[3]), theta[sel],
                                                     base[0], base[1], eot[sel], decl[sel])
                                         - obs[:, sel]) ** 2))
            best, _ = nelder_mead(f, [0.0, 0.0, 0.0, 0.0], step=0.05)
            per_year.setdefault(yr, []).append(best)
    for yr in sorted(per_year):
        med = np.median(np.array(per_year[yr]), axis=0)
        print("   seasonal amplitudes fitted on %s alone (median over %d cities): fajr %+.3f/%+.3f  isha %+.3f/%+.3f"
              % (yr, len(per_year[yr]), med[0], med[1], med[2], med[3]))
    if len(per_year) == 2:
        a = np.median(np.array(per_year["2025"]), axis=0)
        b = np.median(np.array(per_year["2026"]), axis=0)
        print("   same sign in both years for fajr sine: %s, isha sine: %s  -> %s"
              % (a[0] * b[0] > 0, a[2] * b[2] > 0,
                 "seasonal, not drift" if (a[0] * b[0] > 0 and a[2] * b[2] > 0) else "year-dependent: reads as drift"))
        json.dump({"2025": [float(x) for x in a], "2026": [float(x) for x in b]},
                  open(os.path.join(HERE, "..", "out", "a4_seasonal_by_year.json"), "w"), indent=1)

    aic0 = [per_city["BASE"][c][3] for c in cities if per_city["BASE"][c][0] == per_city["BASE"][c][0]]
    for kind in kinds:
        ex = [per_city[kind][c][0] for c in cities if per_city[kind][c][0] == per_city[kind][c][0]]
        wi = [per_city[kind][c][1] for c in cities if per_city[kind][c][1] == per_city[kind][c][1]]
        rm = [per_city[kind][c][2] for c in cities if per_city[kind][c][2] == per_city[kind][c][2]]
        ai = [per_city[kind][c][3] for c in cities if per_city[kind][c][3] == per_city[kind][c][3]]
        par = per_city[kind][cities[0]][4]
        d_aic = (statistics.mean(ai) - statistics.mean(aic0)) * len(cities) if ai else float("nan")
        base_ex = statistics.mean([per_city["BASE"][c][0] for c in cities])
        rows.append({"model": kind, "params": par,
                     "exact_pct": round(100 * statistics.mean(ex), 2),
                     "pm1_pct": round(100 * statistics.mean(wi), 2),
                     "rmse_min": round(statistics.mean(rm), 3),
                     "d_aic_total": round(d_aic, 1) if d_aic == d_aic else None,
                     "d_exact_pct": round(100 * (statistics.mean(ex) - base_ex), 2),
                     "cities": len(ex)})
        print("   %-5s %4d %8.2f %8.2f %7.3f %9s %+8.2f %s"
              % (kind, par, rows[-1]["exact_pct"], rows[-1]["pm1_pct"], rows[-1]["rmse_min"],
                 ("%+.0f" % d_aic) if d_aic == d_aic else "-", rows[-1]["d_exact_pct"],
                 "reference" if kind == "BASE" else
                 ("buys nothing" if rows[-1]["d_exact_pct"] < 0.5 else "IMPROVES")))

    # the elevation question: is a free horizon distinguishable from a real hillside?
    base = {c: per_city["BASE"][c] for c in cities}
    print("\n   A fitted elevation is the horizon parameter renamed: implied height h = ((horizon-0.833)/0.0347)^2")
    bp = {c: [round(float(x), 4) for x in fits_all[c]["BASE"][0]] for c in cities}
    hor = np.array([-bp[c][4] for c in cities])          # sign: fitted horizon is negative
    elev = ((hor - 0.833) / 0.0347) ** 2
    print("   fitted horizon: median %.3f deg, p10 %.3f, p90 %.3f  -> implied height median %.0f m, p90 %.0f m"
          % (np.median(hor), np.percentile(hor, 10), np.percentile(hor, 90),
             np.median(elev), np.percentile(elev, 90)))
    print("   cities whose fitted horizon implies more than 100 m of elevation: %d of %d"
          % (int((elev > 100).sum()), len(elev)))
    json.dump({"era": ERA, "cities": len(cities), "rows": rows, "base_params": bp,
               "implied_elev_m": {c: round(float(v), 1) for c, v in zip(cities, elev)},
               "per_city": {k: {c: list(v) for c, v in per_city[k].items()} for k in kinds}},
              open(OUT, "w"), indent=1)
    print("   written: out/a4_model_limits.json")


if __name__ == "__main__":
    main()
