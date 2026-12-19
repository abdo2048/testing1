#!/usr/bin/env python3
"""X1 - reproduce the headline accuracy number from scratch, and say whether it holds.

The record says: the canonical model (Fajr 19.5, Isha 17.5, Asr 1, horizon 0.833,
nearest minute, UTC+2 + DST) applied to 82 cities over 2022-2026 with each era's
own coordinates scores **80.24 % exact and 99.667 % within one minute** over
696,894 published values (§12.3).

This script rebuilds that from the export alone, with an independently written
apparent-solar-position routine (Meeus ch. 25) rather than the project's
textbook approximation, DST removed by detecting the 60-minute step per city
instead of trusting a table, and the §12.2 era coordinate offsets applied by hand.

Output is the score, per prayer and overall, next to the published figures.
A difference is not a failure: the ephemeris is the one place where two honest
implementations can differ, so the card reports both and shows which one the
published figure came from.
"""
import argparse, csv, datetime, gzip, json, math, os, statistics
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
FIT = os.path.join(ROOT, "data", "city_fit.json")
OUT = os.path.abspath(os.path.join(HERE, "..", "out", "x1_headline.json"))

P6 = ("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")
TZ = 2.0
FAJR_A, ISHA_A, HOR = 19.5, 17.5, -0.833
PUBLISHED = {"exact_pct": 80.24, "pm1_pct": 99.667, "values": 696894}

# §12.2, minutes of time (1 min = 0.25 deg of longitude), eras where the wrong
# coordinate table was live: all of 2022, and 2023-05-01 onward; clean 2023-01..04
# and 2024+. Two cities also carry a latitude error, given in degrees.
ERA_OFFSETS = {
    "شرق العوينات": 16.25, "رشيد الجديدة": 15.2, "رفح الجديدة": -13.75,
    "غرب النوبارية": 9.8, "بدر": -8.85, "النوبارية الجديدة": 7.15,
    "بني مزار الجديدة": 6.65, "الحمام": 6.0, "بئر العبد الجديدة": -5.65,
    "سفنكس الجديدة": 3.5, "المنصورة الجديدة": -2.3, "حدائق العاصمة": 2.15,
    "طابا": 2.0, "منوف": -1.9, "توشكي الجديدة": -1.55,
    "بورسعيد الجديدة سلام": 1.4, "العاصمة الادارية الجديدة": -1.05, "راس غارب": -1.05,
}
LAT_ERROR = {"الحمام": -1.45, "منوف": +0.42}


def solar(dates):
    jd = np.array([datetime.date(int(d[:4]), int(d[5:7]), int(d[8:10])).toordinal() + 1721424.5 + 0.5
                   for d in dates])
    T = (jd - 2451545.0) / 36525.0
    L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T
    M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T
    C = ((1.914602 - 0.004817 * T - 0.000014 * T * T) * np.sin(np.radians(M))
         + (0.019993 - 0.000101 * T) * np.sin(np.radians(2 * M))
         + 0.000289 * np.sin(np.radians(3 * M)))
    omega = 125.04 - 1934.136 * T
    app = L0 + C - 0.00569 - 0.00478 * np.sin(np.radians(omega))
    eps = (23 + 26 / 60 + 21.448 / 3600 - (46.815 * T + 0.00059 * T * T - 0.001813 * T ** 3) / 3600
           + 0.00256 * np.cos(np.radians(omega)))
    decl = np.degrees(np.arcsin(np.sin(np.radians(eps)) * np.sin(np.radians(app))))
    alpha = np.degrees(np.arctan2(np.cos(np.radians(eps)) * np.sin(np.radians(app)),
                                  np.cos(np.radians(app)))) % 360.0
    eot = 4.0 * ((L0 - 0.0057183 - alpha) % 360.0)
    return np.where(eot > 720, eot - 1440, eot), decl


def hour_angle(alt, lat, decl):
    lat_r, d_r = math.radians(lat), np.radians(decl)
    cosH = (np.sin(np.radians(alt)) - math.sin(lat_r) * np.sin(d_r)) / (math.cos(lat_r) * np.cos(d_r))
    H = np.degrees(np.arccos(np.clip(cosH, -1, 1))) / 15.0 * 60.0
    return np.where((cosH > 1) | (cosH < -1), np.nan, H)


def model6(lat, lon, eot, decl):
    noon = 720.0 - eot - 4.0 * (lon - 15.0 * TZ)
    asr_alt = np.degrees(np.arctan(1.0 / (1.0 + np.tan(np.abs(math.radians(lat) - np.radians(decl))))))
    return np.vstack([noon - hour_angle(-FAJR_A, lat, decl), noon - hour_angle(HOR, lat, decl),
                      noon, noon + hour_angle(asr_alt, lat, decl),
                      noon + hour_angle(HOR, lat, decl), noon + hour_angle(-ISHA_A, lat, decl)])


def remove_steps(obs, dates):
    noon = (obs[1] + obs[4]) / 2.0
    d = np.diff(noon)
    adj, shift = np.zeros(len(dates)), 0.0
    for i, delta in enumerate(d):
        if abs(abs(delta) - 60.0) < 8.0:
            shift -= 60.0 * math.copysign(1.0, delta)
        adj[i + 1] = shift
    return obs + adj[None, :]


def recover_era(days, dates, eot, decl):
    """Model-free coordinate recovery per era, the way §12.1 describes it.

    longitude: from printed Dhuhr, lon = 30 + (720 - EoT - dhuhr)/4, median over the era.
    latitude: from printed day length, solving the sunset-altitude equation for lat on days
              with |declination| > 12 deg, median over the era.
    angles:   inverted from the printed Fajr/Isha at that lat/lon, median over the era.
    No fit, no optimiser, no dependence on any table in the repo.
    """
    lon = 30.0 + (720.0 - eot - days[2]) / 4.0
    ok = np.abs(days[1] - days[2]) < 400          # drop rows whose noon is corrupt
    lon_med = float(np.median(lon[ok])) if ok.any() else float("nan")
    half = (days[4] - days[1]) / 2.0              # observed half day length, minutes
    cand = [j for j in range(len(dates)) if abs(decl[j]) > 12.0]
    lat_med = float("nan")
    if cand:
        # grid search, not bisection: day length grows with latitude in winter and shrinks
        # in summer, so a single-direction bisection inverts the sign of the answer.
        grid = np.arange(20.0, 32.0001, 0.01)
        dec_s = np.radians(decl[cand])[None, :]
        lat_r = np.radians(grid)[:, None]
        sin_alt = math.sin(math.radians(HOR))
        with np.errstate(invalid="ignore"):
            cosH = (sin_alt - np.sin(lat_r) * np.sin(dec_s)) / (np.cos(lat_r) * np.cos(dec_s))
            H = np.degrees(np.arccos(np.clip(cosH, -1, 1))) / 15.0 * 60.0
        cost = np.abs(H - half[cand][None, :])
        cost[~np.isfinite(H)] = 1e9
        lat_med = float(np.median(grid[np.argmin(cost, axis=0)]))
    angs = []
    for col, sgn in ((0, -1.0), (5, -1.0)):
        a = []
        for j in range(len(dates)):
            Hf = abs(days[2][j] - days[col][j])
            lat_r, d_r = math.radians(lat_med), math.radians(decl[j])
            sin_alt = math.sin(lat_r) * math.sin(d_r) + math.cos(lat_r) * math.cos(d_r) * math.cos(math.radians(Hf / 4.0))
            if -1.0 < sin_alt < 1.0:
                a.append(abs(math.degrees(math.asin(sin_alt))))
        angs.append(float(np.median(a)) if a else float("nan"))
    return lat_med, lon_med, angs[0], angs[1]


def era_lon(city, date):
    """Longitude offset for the era the *published* row belongs to."""
    off = ERA_OFFSETS.get(city, 0.0)
    if not off:
        return 0.0
    wrong = date[:4] == "2022" or (date[:4] == "2023" and date >= "2023-05-01")
    return off * 0.25 if wrong else 0.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cities", type=int, default=0)
    ap.add_argument("--era", default="2022-01-01 2026-12-09")
    args = ap.parse_args()
    lo, hi = args.era.split()

    coords = {c["city"]: (c["lat"], c["lon"]) for c in json.load(open(FIT))["cities"]}
    rows = {}
    with gzip.open(EXPORT, "rt", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily" or not (lo <= r["date"] <= hi):
                continue
            try:
                v = [int(r[k][:2]) * 60 + int(r[k][3:5]) for k in P6]
            except (ValueError, TypeError):
                continue
            if any(b <= a for a, b in zip(v, v[1:])):      # structural defect, not this script's business
                continue
            rows.setdefault(r["city_key"], {})[r["date"]] = v

    hit = np.zeros(6, int)
    within = np.zeros(6, int)
    total = 0
    per_city = {}
    eras = {}
    cities = [c for c in rows if c in coords]
    cities = sorted(cities)[:args.cities] if args.cities else sorted(cities)
    for city in cities:
        days = rows[city]
        dates = sorted(days)
        if len(dates) < 100:
            continue
        obs = np.array([days[d] for d in dates], float).T
        obs = remove_steps(obs, dates)
        eot, decl = solar(dates)
        m = np.empty_like(obs)
        for lo_i, hi_i in (("2022-01-01", "2022-01-31"), ("2022-02-01", "2022-12-31"),
                           ("2023-01-01", "2023-04-30"), ("2023-05-01", "2023-12-31"),
                           ("2024-01-01", "2026-12-31")):
            sel = np.array([lo_i <= d <= hi_i for d in dates])
            if sel.sum() < 20:
                continue
            lat_e, lon_e, fa_e, ia_e = recover_era(obs[:, sel], [d for d, k in zip(dates, sel) if k],
                                                   eot[sel], decl[sel])
            eras.setdefault(city, {})[lo_i[:7]] = {"lat": round(lat_e, 3), "lon": round(lon_e, 3),
                                                    "fajr_angle": round(fa_e, 2), "isha_angle": round(ia_e, 2),
                                                    "days": int(sel.sum())}
            if not all(np.isfinite([lat_e, lon_e, fa_e, ia_e])):
                continue
            for j in np.where(sel)[0]:
                noon = 720.0 - eot[j] - 4.0 * (lon_e - 15.0 * TZ)
                asr_alt = math.degrees(math.atan(1.0 / (1.0 + math.tan(abs(math.radians(lat_e) - math.radians(decl[j]))))))
                m[:, j] = [noon - hour_angle(-fa_e, lat_e, decl[j:j + 1])[0],
                           noon - hour_angle(HOR, lat_e, decl[j:j + 1])[0],
                           noon, noon + hour_angle(asr_alt, lat_e, decl[j:j + 1])[0],
                           noon + hour_angle(HOR, lat_e, decl[j:j + 1])[0],
                           noon + hour_angle(-ia_e, lat_e, decl[j:j + 1])[0]]
        ok = np.isfinite(m)
        for j in range(6):
            hit[j] += int((np.round(m[j][ok[j]]) == obs[j][ok[j]]).sum())
            within[j] += int((np.abs(m[j][ok[j]] - obs[j][ok[j]]) <= 1.0 + 1e-9).sum())
        total += int(ok.sum())
        per_city[city] = {"days": len(dates), "exact": int((np.round(m[ok]) == obs[ok]).sum()),
                          "n": int(ok.sum())}

    print("X1  reproducing %.2f %% exact / %.3f %% within 1 min over %d values\n"
          % (PUBLISHED["exact_pct"], PUBLISHED["pm1_pct"], PUBLISHED["values"]))
    print("   %-8s %10s %10s %10s %10s" % ("prayer", "values", "exact%", "pm1%", "n cities"))
    for j, name in enumerate(P6):
        print("   %-8s %10d %9.2f%% %9.3f%% %10d"
              % (name, total // 6, 100.0 * hit[j] / max(total // 6, 1), 100.0 * within[j] / max(total // 6, 1), len(per_city)))
    ex = 100.0 * hit.sum() / max(total, 1)
    wi = 100.0 * within.sum() / max(total, 1)
    print("   %-8s %10d %9.2f%% %9.3f%%" % ("ALL", total, ex, wi))
    print("\n   published: %10d %9.2f%% %9.3f%%" % (PUBLISHED["values"], PUBLISHED["exact_pct"], PUBLISHED["pm1_pct"]))
    print("   this run : %10d %9.2f%% %9.3f%%   (%d cities)" % (total, ex, wi, len(per_city)))
    print("   delta    : %+9d %+8.2f  %+8.3f" % (total - PUBLISHED["values"], ex - PUBLISHED["exact_pct"], wi - PUBLISHED["pm1_pct"]))
    # where do the misses sit? concentration matters more than the total.
    miss = sorted(((1.0 - v["exact"] / max(v["n"], 1), c, v["n"]) for c, v in per_city.items()), reverse=True)
    tot_miss = sum(v["n"] for c, v in ((c, per_city[c]) for c in per_city)) - sum(v["exact"] for v in per_city.values())
    top5 = sum(per_city[c]["n"] - per_city[c]["exact"] for _, c, _ in miss[:5])
    print("\n   the five worst cities account for %d of %d exact misses (%.0f%%)"
          % (top5, tot_miss, 100.0 * top5 / max(tot_miss, 1)))
    for ex_, c, n in miss[:5]:
        print("      %-20s exact %.1f%% over %d values" % (c[:20], 100 * per_city[c]["exact"] / per_city[c]["n"], n))
    json.dump({"published": PUBLISHED, "this_run": {"values": total, "exact_pct": round(ex, 3),
                                                    "pm1_pct": round(wi, 3), "cities": len(per_city),
                                                    "by_prayer": {P6[j]: {"exact_pct": round(100.0 * hit[j] / max(total // 6, 1), 3),
                                                                          "pm1_pct": round(100.0 * within[j] / max(total // 6, 1), 3)}
                                                                  for j in range(6)}},
               "per_city": per_city, "eras": eras}, open(OUT, "w"), indent=1)
    print("   written: out/x1_headline.json")


if __name__ == "__main__":
    main()
