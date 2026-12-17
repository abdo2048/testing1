#!/usr/bin/env python3
"""A3 - score my own 685.pdf extraction against the Authority's live 2027 rows.

Two independent extractions of the same table, built by different hands:

  * collab/arena/data/arena_685_2027_24h.csv.gz - MY extraction. 28,470 rows read off
    the 814-page PDF, with a character-level parser, the two-column page layout handled
    explicitly, and 65 dates per city that printed as `#########` reconstructed from the
    monthly sequence (those are in the file as extracted; the reconstruction is a
    separate question and is flagged in my workbook's QA sheet, not silently merged).
  * data/export/observations.csv.gz - the judge's harvest of the live site, filtered to
    provider=esa_daily, 2027.

The live columns are already true 24-hour, so PROTOCOL D-004's meridian trap does not
bite on this comparison (checked: zero rows in 2027 need a half-day repair, and Dhuhr
prints 11:xx-13:xx across the year, never 01:xx).

City matching uses an explicit, documented alias table rather than fuzzy matching, so
every one of the 78 pairings in this script can be read and argued with. Aliases are
listed in ALIASES below and also written to the output.

Usage
    python3 collab/arena/scripts/a3_score_my_extraction.py
Writes collab/arena/out/a3_score.json and collab/arena/out/a3_disagreements.csv.
Stdout is ASCII only.
"""
import collections
import csv
import gzip
import json
import os
import re
import statistics
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
MINE = os.path.join(HERE, "..", "data", "arena_685_2027_24h.csv.gz")
LIVE = os.path.join(ROOT, "data", "export", "observations.csv.gz")
OUTJSON = os.path.abspath(os.path.join(HERE, "..", "out", "a3_score.json"))
OUTCsv = os.path.abspath(os.path.join(HERE, "..", "out", "a3_disagreements.csv"))

PRAYERS = ("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")

# Every alias below was read off the two sources by eye and is the same place. Anything
# not in this table must match after normalisation or it is reported as unmatched.
ALIASES = {
    "15مايو": "مدينة15مايو",
    "العاصمةالادارية": "العاصمةالاداريةالجديدة",
    "بورسعيدالجديدة": "بورسعيدالجديدةسلام",
    "سانتكاترين": "كاترين",
    "سفاجا": "سفاجة",
    "سفنكس": "سفنكسالجديدة",
    "سيوة": "واحةسيوة",
    "مرسيمطروح": "مطروح",
    "موط": "موط(الداخلة)",
}


def norm(s):
    """Strip bidi marks, tatweel and diacritics; unify alef/ya forms and Arabic digits.

    PROTOCOL §7: label keys contain invisible marks, so every lookup goes through this.
    """
    s = unicodedata.normalize("NFKC", s or "")
    s = re.sub(r"[\u0640\u064b-\u0652\u0670\u200b-\u200f\ufeff]", "", s)
    s = re.sub("[أإآٱ]", "ا", s).replace("ى", "ي").replace("ئ", "ي").replace("ؤ", "و")
    s = re.sub("[٠-٩]", lambda m: str(ord(m.group()) - 0x660), s)
    s = s.replace("(", "").replace(")", "")
    return re.sub(r"\s+", "", s)


def to_min(t):
    h, m = t.split(":")[:2]
    return int(h) * 60 + int(m)


def load_mine():
    out = {}
    with gzip.open(MINE, "rt", encoding="utf-8", newline="") as fh:
        for r in csv.DictReader(fh):
            out[(norm(r["city_ar"]), r["date"])] = {p: to_min(r[p]) for p in PRAYERS}
    return out


def load_live():
    out = {}
    with gzip.open(LIVE, "rt", encoding="utf-8", newline="") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily" or not r["date"].startswith("2027"):
                continue
            try:
                out[(norm(r["city_key"]), r["date"])] = {p: to_min(r[p]) for p in PRAYERS}
            except (ValueError, KeyError):
                continue
    return out


def main():
    mine, live = load_mine(), load_live()
    m_cities = sorted({c for c, _ in mine})
    l_cities = sorted({c for c, _ in live})

    # apply the alias table on the live side
    # ALIASES is mine -> live; the live keys are what need rewriting here
    rename = {norm(v): norm(k) for k, v in ALIASES.items()}
    live2 = {(rename.get(c, c), d): v for (c, d), v in live.items()}
    l2_cities = sorted({c for c, _ in live2})
    unmatched_mine = sorted(set(m_cities) - set(l2_cities))
    unmatched_live = sorted(set(l2_cities) - set(m_cities))

    print("A3  my PDF extraction vs the Authority's live 2027 rows")
    print("  my rows      : %d (%d cities)" % (len(mine), len(m_cities)))
    print("  live rows    : %d (%d cities)" % (len(live), len(l_cities)))
    print("  alias pairs  : %d applied (see ALIASES)" % len(ALIASES))
    print("  unmatched    : %d of mine, %d of live" % (len(unmatched_mine), len(unmatched_live)))
    if unmatched_mine:
        print("                 (names withheld from stdout; see the JSON)")

    both = sorted(set(mine) & set(live2))
    print("  comparable   : %d city-days" % len(both))

    per = collections.defaultdict(lambda: collections.Counter())
    disagree = []
    for key in both:
        a, b = mine[key], live2[key]
        for p in PRAYERS:
            d = a[p] - b[p]
            per[p]["n"] += 1
            per[p]["exact"] += (d == 0)
            per[p]["pm1"] += (abs(d) <= 1)
            per[p]["abs_sum"] += abs(d)
            if d != 0:
                disagree.append({"city": key[0], "date": key[1], "prayer": p,
                                 "mine": a[p], "live": b[p], "diff_min": d})

    n = sum(per[p]["n"] for p in PRAYERS)
    exact = sum(per[p]["exact"] for p in PRAYERS)
    pm1 = sum(per[p]["pm1"] for p in PRAYERS)
    print("\n  OVERALL  %d values: exact %6.2f %%  within 1 min %6.2f %%  mean |diff| %.3f min"
          % (n, 100.0 * exact / n, 100.0 * pm1 / n,
             sum(per[p]["abs_sum"] for p in PRAYERS) / n))
    print("     prayer   n        exact    within1   mean|d|")
    for p in PRAYERS:
        c = per[p]
        print("     %-8s %6d  %7.2f %%  %7.2f %%  %6.3f"
              % (p, c["n"], 100.0 * c["exact"] / c["n"], 100.0 * c["pm1"] / c["n"],
                 c["abs_sum"] / c["n"]))

    worst = sorted(disagree, key=lambda r: -abs(r["diff_min"]))[:10]
    print("\n  largest disagreements")
    for r in worst:
        print("     %s %s %-8s mine %02d:%02d live %02d:%02d  %+d min"
              % (r["date"], r["city"][:14], r["prayer"], r["mine"] // 60, r["mine"] % 60,
                 r["live"] // 60, r["live"] % 60, r["diff_min"]))
    by_city = collections.Counter(r["city"] for r in disagree if abs(r["diff_min"]) > 1)
    print("\n  cities with any disagreement beyond 1 min: %d" % len(by_city))

    os.makedirs(os.path.dirname(OUTJSON), exist_ok=True)
    with open(OUTCsv, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=["city", "date", "prayer", "mine", "live", "diff_min"])
        w.writeheader()
        w.writerows(sorted(disagree, key=lambda r: (r["city"], r["date"], r["prayer"])))

    payload = {
        "card": "ARENA-003",
        "generated_by": "collab/arena/scripts/a3_score_my_extraction.py",
        "mine": {"file": "collab/arena/data/arena_685_2027_24h.csv.gz",
                 "rows": len(mine), "cities": len(m_cities)},
        "live": {"file": "data/export/observations.csv.gz", "provider": "esa_daily",
                 "year": 2027, "rows": len(live), "cities": len(l_cities)},
        "aliases": ALIASES,
        "unmatched": {"mine": unmatched_mine, "live": unmatched_live},
        "comparable_city_days": len(both),
        "overall": {"values": n, "exact_pct": 100.0 * exact / n, "pm1_pct": 100.0 * pm1 / n,
                    "mean_abs_diff_min": sum(per[p]["abs_sum"] for p in PRAYERS) / n},
        "per_prayer": {p: {"n": per[p]["n"], "exact_pct": 100.0 * per[p]["exact"] / per[p]["n"],
                           "pm1_pct": 100.0 * per[p]["pm1"] / per[p]["n"],
                           "mean_abs_diff_min": per[p]["abs_sum"] / per[p]["n"]} for p in PRAYERS},
        "disagreements": len(disagree),
        "cities_with_gt1_min": len(by_city),
        "worst": worst,
    }
    with open(OUTJSON, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=1)
    print("\n  written: out/a3_score.json, out/a3_disagreements.csv")
    return 0


if __name__ == "__main__":
    sys.exit(main())
