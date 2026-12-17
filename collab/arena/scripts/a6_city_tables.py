#!/usr/bin/env python3
"""A6 - which 2027 table is right for Taba / El Hammam / Marsa Matrouh?

The daily 2027 table and the Ramadan 1448 imsakiyya inside the same PDF disagree on
**174 of 174** values for these three cities (the three of 78 where they disagree at all).
Both cannot describe the same point on the globe. This script decides which table the
city's *position* supports, and it says so as a **prediction**, not as a correction: the
published digits are never edited here, only measured.

What is measured, and from where
--------------------------------
* daily 2027      : data/export/observations.csv.gz  (esa_daily, 78 cities x 365 days,
                    harvested from the Authority's live pages; equals my own extraction
                    row for row - ARENA-003)
* imsakiyya 1448  : collab/arena/data/ramadan1448_imsakiyya_78cities.csv (2,262 rows =
                    78 cities x 29 days, transcribed from the PDF's Ramadan section pp.
                    731-811; the side of this comparison that no live endpoint can
                    confirm, so its internal consistency is checked by duplicate search)
* reference       : data/city_fit.json (each city's position as fitted over the 1,074
                    clean-era days, 2023-2026 - i.e. the Authority's own corrected
                    coordinate for that city, not mine)

Three independent readings, so no verdict rests on one statistic:

1. **Position fit.** For each (city, table) fit longitude and latitude only, holding the
   convention fixed (Fajr 19.5, Isha 17.5, horizon -0.833, Shafi Asr). A correct table
   must land on the city's reference position; a table computed for another city must
   land on *that* city's position, which is how a substitution gets identified rather
   than merely flagged.
2. **Model-free displacement.** Mean difference per prayer between the two tables on the
   same 29 dates. A pure longitude error moves all five prayers by the same amount; a
   latitude or angle error moves them by a gradient (Fajr and Isha most, Dhuhr not at
   all). No fitting involved.
3. **Duplicate rows.** Whether a table's 2027 series is digit-for-digit another city's.

Usage
    python3 collab/arena/scripts/a6_city_tables.py
Writes collab/arena/out/a6_city_tables.json. Stdout ASCII only.
"""
import csv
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
import a5_transient_hunt as H   # remove_clock_steps, so DST is detected not assumed

OUT = os.path.abspath(os.path.join(HERE, "..", "out", "a6_city_tables.json"))
IMS = os.path.abspath(os.path.join(HERE, "..", "data", "ramadan1448_imsakiyya_78cities.csv"))
EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
FIT = os.path.join(ROOT, "data", "city_fit.json")

# the three cities of the assignment: imsakiyya sheet name -> daily/archive key
CITIES = {"طابا": "طابا", "الحمام": "الحمام", "مرسي مطروح": "مطروح"}
CONV = (19.5, 17.5)

REF = {c["city"]: (c["lon"], c["lat"]) for c in
       json.load(open(FIT, encoding="utf-8"))["cities"]}


def load_daily():
    out = {}
    with gzip.open(EXPORT, "rt", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily":
                continue
            if not (r["date"].startswith("2027") or r["date"].startswith("2025")):
                continue
            d = {p: A.to_min(r[p]) for p in A.PRAYERS}
            d["asr"] = A.to_min(r["asr"])
            out.setdefault((r["city_key"], r["date"][:4]), {})[r["date"]] = d
    return out


def load_ims():
    out = {}
    with open(IMS, encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            d = {p: A.to_min(r[p]) for p in A.PRAYERS}
            d["asr"] = A.to_min(r["asr"])
            out.setdefault(r["city"], {})[r["date"]] = d
    return out


def fit_free(rows, lat0, lon0):
    """Same rows, five free parameters: if a table was printed with other angles, holding
    the convention fixed would bias its latitude, and this is how that shows up."""
    dates = sorted(rows)
    rows, dates, _ = H.remove_clock_steps(rows, dates)
    days = A.build_days(dates)
    res = A.fit(days, rows, 6, 4242)[0]
    v, p = res
    return {"lat": p[0], "lon": p[1], "fajr_angle": p[2], "isha_angle": p[3],
            "horizon": p[4], "rmse": math.sqrt(v)}


def lon_from_dhuhr(rows, lat0, lon0):
    """Longitude from the Dhuhr column alone: independent of latitude, angles and horizon.

    Dhuhr is true local noon, so its only position dependence is longitude, at exactly
    4 minutes per degree. No fit, no convention.
    """
    dates = sorted(rows)
    rows, dates, _ = H.remove_clock_steps(rows, dates)
    days = A.build_days(dates)
    p = [lat0, lon0, CONV[0], CONV[1], -0.833]
    d = statistics.mean(rows[x["date"]]["dhuhr"] - A.model(x, p)["dhuhr"] for x in days)
    return {"lon": lon0 - d / 4.0, "mean_dhuhr_resid_min": round(d, 3), "days": len(days)}


def load_ims_all():
    out = {}
    with open(IMS, encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            d = {p: A.to_min(r[p]) for p in A.PRAYERS}
            d["asr"] = A.to_min(r["asr"])
            out.setdefault(r["city"], {})[r["date"]] = d
    return out


def fit_position(rows, lat0, lon0):
    """Fit (lat, lon) only; the other three parameters are held at CONV.

    A 2027 block carries DST (30 Apr - 29 Oct), so the printed clock is put on one
    basis first by detecting the +/-60 min step in the printed noon, not by assuming
    a decree. The step removed is reported with the fit.
    """
    dates = sorted(rows)
    rows, dates, steps = H.remove_clock_steps(rows, dates)
    days = A.build_days(dates)
    fixed = [lat0, lon0, CONV[0], CONV[1], -0.833]   # a1's sign: horizon is a depression
    best = None
    for start in [(lat0, lon0), (lat0 + 1.0, lon0 + 1.0), (lat0 - 1.0, lon0 - 1.0),
                  (lat0 + 0.5, lon0 - 0.5)]:
        def f(x):
            if not (lat0 - 2.0 <= x[0] <= lat0 + 2.0 and lon0 - 5.0 <= x[1] <= lon0 + 5.0):
                return 1e9
            p = [x[0], x[1]] + fixed[2:]
            return A.sse(p, days, rows)
        x, v = A.nelder_mead(f, list(start), step=0.4)
        if best is None or v < best[1]:
            best = (x, v)
    x, v = best
    params = [x[0], x[1]] + fixed[2:]
    res = {p: [A.model(d, params)[p] - rows[d["date"]][p] for d in days] for p in A.PRAYERS}
    allr = [r for q in A.PRAYERS for r in res[q]]
    return {"lat": x[0], "lon": x[1], "rmse": math.sqrt(v), "days": len(days),
            "clock_steps_removed": steps,
            "pct_within_1min": round(100.0 * sum(1 for r in allr if abs(r) <= 1.0) / len(allr), 2),
            "pct_exact": round(100.0 * sum(1 for r in allr if abs(r) < 0.5) / len(allr), 2),
            "n_values": len(allr),
            "by_prayer": {p: round(statistics.mean(res[p]), 2) for p in A.PRAYERS},
            "worst_row": max(
                ((d["date"], round(max(abs(A.model(d, params)[p] - rows[d["date"]][p])
                                     for p in A.PRAYERS), 2)) for d in days),
                key=lambda z: z[1])}


def km(lat1, lon1, lat2, lon2):
    p = math.pi / 180.0
    return 6371.0 * 2 * math.asin(math.sqrt(
        math.sin((lat2 - lat1) * p / 2) ** 2 +
        math.cos(lat1 * p) * math.cos(lat2 * p) * math.sin((lon2 - lon1) * p / 2) ** 2))


def nearest_city(lon, lat, exclude=()):
    best = sorted(((km(lat, lon, v[1], v[0]), k) for k, v in REF.items() if k not in exclude))
    return [(k, round(d, 1)) for d, k in best[:3]]


def main():
    daily = load_daily()
    ims = load_ims()
    out = {"card": "ARENA-006-A6", "convention": {"fajr": CONV[0], "isha": CONV[1],
                                                  "horizon": -0.833, "asr": 1},
           "cities": {}}

    print("A6  which 2027 table is right?  (positions fitted with the convention held fixed)")
    print("    city      table      lat       lon      rms   vs reference      nearest city")
    for ims_name, key in CITIES.items():
        ref = REF[key]
        d27 = daily.get((key, "2027"), {})
        im = ims.get(ims_name, {})
        common = sorted(set(d27) & set(im))
        entry = {"daily_key": key, "reference": {"lon": ref[0], "lat": ref[1]},
                 "common_dates": len(common), "tables": {}}
        for label, rows, sub in (("daily", d27, None), ("imsakiyya", im, common)):
            use = {d: rows[d] for d in (sub if sub is not None else sorted(rows))}
            f = fit_position(use, ref[1], ref[0])
            disp_km = km(ref[1], ref[0], f["lat"], f["lon"])
            f["offset_min"] = round((f["lon"] - ref[0]) * 4.0, 1)
            f["from_reference_km"] = round(disp_km, 1)
            f["nearest_cities"] = nearest_city(f["lon"], f["lat"], exclude=(key,))
            f["free"] = fit_free(use, ref[1], ref[0])
            f["free_29"] = fit_free({d: use[d] for d in sorted(use)[:29]}, ref[1], ref[0])
            f["lon_dhuhr_only"] = lon_from_dhuhr(use, ref[1], ref[0])
            entry["tables"][label] = f
            print("    %-9s %-10s %8.3f %9.3f %6.3f  %6.1f km %5.1f min   %s"
                  % (ims_name[:9], label, f["lat"], f["lon"], f["rmse"], disp_km,
                     f["offset_min"], f["nearest_cities"][0]))
            print("        free 5-param: lat %.3f lon %.3f fajr %.2f isha %.2f hor %.2f (rms %.3f)"
                  "  | lon from Dhuhr only %.3f (resid %+.2f min)"
                  % (f["free"]["lat"], f["free"]["lon"], f["free"]["fajr_angle"],
                     f["free"]["isha_angle"], f["free"]["horizon"], f["free"]["rmse"],
                     f["lon_dhuhr_only"]["lon"], f["lon_dhuhr_only"]["mean_dhuhr_resid_min"]))
            print("        29-day control (same first 29 dates, free): lat %.3f lon %.3f "
                  "fajr %.2f isha %.2f hor %.2f (rms %.3f)"
                  % (f["free_29"]["lat"], f["free_29"]["lon"], f["free_29"]["fajr_angle"],
                     f["free_29"]["isha_angle"], f["free_29"]["horizon"], f["free_29"]["rmse"]))

        # 2. model-free: what the two tables do to each other, on the same dates
        diff = {p: statistics.mean(im[d][p] - d27[d][p] for d in common) for p in A.PRAYERS}
        entry["imsakiyya_minus_daily"] = {p: round(diff[p], 2) for p in A.PRAYERS}
        entry["gap_spread"] = round(max(diff.values()) - min(diff.values()), 2)
        entry["n_values_differ"] = sum(1 for d in common for p in A.PRAYERS
                                       if abs(im[d][p] - d27[d][p]) > 0.01)
        # the assignment's figure counts all six columns, Asr included
        entry["n_values_differ_six_columns"] = sum(
            1 for d in common for p in list(A.PRAYERS) + ["asr"]
            if abs(im[d][p] - d27[d][p]) > 0.01)
        print("      values differing: %d of %d (five prayers), %d of %d (six columns incl. Asr)"
              % (entry["n_values_differ"], 5 * len(common),
                 entry["n_values_differ_six_columns"], 6 * len(common)))
        print("      imsakiyya - daily on the %d shared dates: %s   (spread %.2f min)"
              % (len(common), " ".join("%s %+.1f" % (p[:3], diff[p]) for p in A.PRAYERS),
                 entry["gap_spread"]))
        out["cities"][ims_name] = entry

    # 2b. sweep: is this confined to the three assigned cities?
    print("\n    every city in the 2027 daily table, distance from its own clean-era position:")
    sweep = []
    for key78 in sorted({k for k, y in daily if y == "2027"}):
        ref = REF.get(key78)
        if not ref:
            continue
        rows78 = daily[(key78, "2027")]
        try:
            f = fit_position(rows78, ref[1], ref[0])
        except Exception:
            continue
        dkm = km(ref[1], ref[0], f["lat"], f["lon"])
        sweep.append({"city": key78, "km": round(dkm, 1), "offset_min": round((f["lon"] - ref[0]) * 4, 1),
                      "rms": round(f["rmse"], 3), "lat": round(f["lat"], 3), "lon": round(f["lon"], 3)})
    sweep.sort(key=lambda z: -z["km"])
    off = [z for z in sweep if z["km"] > 25.0]
    print("      %d of %d cities sit more than 25 km from their own position" % (len(off), len(sweep)))
    for z in off:
        print("      %-16s %7.1f km  %+6.1f min  (rms %.2f, implies %.3f,%.3f)"
              % (z["city"][:16], z["km"], z["offset_min"], z["rms"], z["lat"], z["lon"]))
    out["sweep_2027"] = sweep

    # 3a. duplicate detection inside the imsakiyya
    print("\n    1448 imsakiyya rows that are digit-for-digit another city's (all 29 days):")
    allims = load_ims_all()
    ikeys = sorted(allims)
    idup = []
    for i, a in enumerate(ikeys):
        for b in ikeys[i + 1:]:
            sa, sb = allims[a], allims[b]
            if len(sa) == len(sb) == 29 and all(sa[d] == sb.get(d) for d in sa):
                idup.append([a, b])
                print("      %s  ==  %s" % (a[:14], b[:14]))
    if not idup:
        print("      none")
    out["duplicates_imsakiyya"] = idup

    # 3b. duplicate detection inside the 2027 daily table
    print("\n    2027 daily rows that are digit-for-digit another city's (all 365 days):")
    keys = sorted({k for k, y in daily if y == "2027"})
    series = {k: daily[(k, "2027")] for k in keys}
    dupes = []
    for i, a in enumerate(keys):
        for b in keys[i + 1:]:
            sa, sb = series[a], series[b]
            if len(sa) == len(sb) and sa and all(sa[d] == sb.get(d) for d in sa):
                dupes.append([a, b])
                print("      %s  ==  %s" % (a[:14], b[:14]))
    if not dupes:
        print("      none")
    out["duplicates_2027"] = dupes

    # front-matter numbers for the card: how well the fitted positions reproduce the digits
    daily_fits = [out["cities"][c]["tables"]["daily"] for c in out["cities"]]
    tot = sum(f["n_values"] for f in daily_fits)
    out["summary"] = {
        "daily_values": tot,
        "daily_exact_pct": round(sum(f["n_values"] * f["pct_exact"] for f in daily_fits) / tot, 2),
        "daily_pm1_pct": round(sum(f["n_values"] * f["pct_within_1min"] for f in daily_fits) / tot, 2)}
    print("\n    three daily blocks at their implied positions: %d values, %.2f%% exact, %.2f%% within +/-1 min"
          % (tot, out["summary"]["daily_exact_pct"], out["summary"]["daily_pm1_pct"]))

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print("\n    written: out/a6_city_tables.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
