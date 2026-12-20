# -*- coding: utf-8 -*-
"""Extract the 2027 table from 685.pdf  (v2).

Parsing notes that matter:
  * Every cell is wrapped in a bidi pair. Normalising  \\u202b\\u202a -> \\u202b
    and \\u202c\\u202c -> \\u202c  makes each cell one clean group.
  * Group 0 is the date (or '#########' = Excel "column too narrow").
  * The last group is the city label.
  * The middle groups hold 12 numbers in VISUAL right-to-left order, i.e.
        isha(2) maghrib(2) asr(2) dhuhr(2) sunrise(2) fajr(2)
    which is the reverse of the logical order fajr..isha.
  * If the column is narrow the hour and minute become two separate groups,
    so flatten all middles to a digit stream first; it is still 12 numbers.
"""
import re, json, os
from datetime import date, timedelta
from collections import Counter, defaultdict

SRC = r"C:\Users\Ad2048\AppData\Local\Temp\p685\all.txt"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "pdf685.json")
REP = r"C:\Users\Ad2048\AppData\Local\Temp\p685\extract_report.txt"

DATE_RE = re.compile(r"^(\d{1,2})/(\d{1,2})/(\d{4})$")
GRP_RE = re.compile(r"\u202b([^\u202c]*)\u202c")
NUM_RE = re.compile(r"^\d{1,2}$")

# visual order, left to right in the document
VIS = ["isha", "maghrib", "asr", "dhuhr", "sunrise", "fajr"]


def norm(s):
    s = s.replace("\u202b\u202a", "\u202b").replace("\u202c\u202c", "\u202c")
    return s


def parse_line(line):
    s = norm(line)
    grp = [g.strip() for g in GRP_RE.findall(s)]
    if len(grp) < 3:
        return None
    d = grp[0]
    label = " ".join(grp[-1].split())
    middle = grp[1:-1]
    if DATE_RE.match(d):
        datestr = d
    elif re.fullmatch(r"#+", d) or d == "":
        datestr = None
    else:
        return None
    nums = [int(t) for g in middle for t in g.split() if NUM_RE.match(t)]
    if len(nums) != 12:
        return {"kind": "badnum", "date": datestr, "label": label, "nums": nums}
    return {"kind": "row", "date": datestr, "label": label, "nums": nums}


def to_date(datestr):
    """685.pdf uses Excel's US locale: M/D/YYYY."""
    m, d, y = (int(x) for x in datestr.split("/"))
    return date(y, m, d)


def main():
    txt = open(SRC, "rb").read().decode("utf-8", "replace")
    pages = txt.split("\f")

    rows, bad = [], []
    for pi, pg in enumerate(pages):
        for line in pg.splitlines():
            if not line.strip():
                continue
            r = parse_line(line)
            if r is None:
                continue
            if r["kind"] == "badnum":
                bad.append({"page": pi + 1, "date": r["date"], "label": r["label"], "n": len(r["nums"])})
            else:
                r["page"] = pi + 1
                rows.append(r)

    # ---- segment into city runs by label change
    runs, cur = [], None
    for r in rows:
        if cur is None or r["label"] != cur["label"]:
            cur = {"label": r["label"], "labels": Counter(), "rows": []}
            runs.append(cur)
        cur["labels"][r["label"]] += 1
        cur["rows"].append(r)

    # merge consecutive runs with the same label (page-break artefacts)
    merged = []
    for run in runs:
        if merged and merged[-1]["label"] == run["label"]:
            merged[-1]["rows"].extend(run["rows"])
            merged[-1]["labels"].update(run["labels"])
        else:
            merged.append(run)

    # ---- assign dates inside each run
    def assign(run):
        rs = run["rows"]
        dates = [None] * len(rs)
        # forward fill
        prev = None
        for i, r in enumerate(rs):
            if r["date"]:
                try:
                    dt = to_date(r["date"])
                except ValueError:
                    continue
                dates[i] = dt
                prev = dt
            elif prev is not None:
                dates[i] = prev + timedelta(days=1)
                prev = dates[i]
        # back fill any leading hashed rows from the first known date
        first = next((i for i, x in enumerate(dates) if x), None)
        if first is None:
            return None
        for i in range(first - 1, -1, -1):
            dates[i] = dates[first] - timedelta(days=first - i)
        return dates

    # ---- assemble blocks
    blocks = []
    dbg = []
    for run in merged:
        dates = assign(run)
        dbg.append((run["label"], len(run["rows"]), sum(1 for r in run["rows"] if r["date"]), dates is not None))
        if dates is None:
            continue
        out = []
        for dt, r in zip(dates, run["rows"]):
            n = r["nums"]
            rec = {"date": dt.isoformat()}
            for k, p in enumerate(VIS):
                rec[p] = "%02d:%02d" % (n[2 * k], n[2 * k + 1])
            out.append(rec)
        printed = [r for r in run["rows"] if r["date"]]
        blocks.append({
            "label": run["labels"].most_common(1)[0][0],
            "n_rows": len(out),
            "n_printed": len(printed),
            "first": out[0]["date"],
            "last": out[-1]["date"],
            "rows": out,
        })

    # ---- consolidate by label (a city can appear in several runs)
    byc = defaultdict(list)
    for b in blocks:
        byc[b["label"]].append(b)
    cities = {}
    for lab, bs in byc.items():
        seen = {}
        dup = 0
        for b in bs:
            for rec in b["rows"]:
                if rec["date"] in seen:
                    dup += 1
                else:
                    seen[rec["date"]] = rec
        cities[lab] = {
            "label": lab,
            "n_runs": len(bs),
            "n_dates": len(seen),
            "duplicate_dates": dup,
            "first": min(seen),
            "last": max(seen),
            "rows": [seen[k] for k in sorted(seen)],
        }

    meta = {
        "source": os.path.join(ROOT, "sources", "esa-2027-table", "685.pdf"),
        "pdf_pages": len(pages),
        "pdf_author": "shimaa",
        "pdf_creator": "Microsoft Excel 2019",
        "pdf_producer": "iLovePDF",
        "pdf_created": "2026-12-08 14:42:42 +02:00",
        "parsed_rows": len(rows),
        "badnum_rows": len(bad),
        "runs": len(merged),
        "distinct_labels": len(cities),
        "cell_order": "visual right-to-left: isha, maghrib, asr, dhuhr, sunrise, fajr",
        "clock": "12-hour; dhuhr uses 12 for noon; asr/maghrib/isha need +12 when hour<12",
    }
    json.dump({"meta": meta, "cities": cities, "bad_rows": bad[:200]},
              open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    L = [json.dumps(meta, ensure_ascii=False, indent=1), ""]
    L.append("")
    L.append("---- runs (label, rows, printed, ok) ----")
    for d in dbg[:40]:
        L.append("%-24s %5d %5d %s" % d)
    L.append("")
    L.append("%-24s %5s %5s %5s  %-11s %-11s" % ("label", "rows", "dates", "dup", "first", "last"))
    for lab in sorted(cities, key=lambda k: -cities[k]["n_dates"]):
        c = cities[lab]
        L.append("%-24s %5d %5d %5d  %-11s %-11s" % (lab, c["n_runs"], c["n_dates"], c["duplicate_dates"], c["first"], c["last"]))
    open(REP, "w", encoding="utf-8").write("\n".join(L))
    print("rows", len(rows), "bad", len(bad), "runs", len(merged), "labels", len(cities))


if __name__ == "__main__":
    main()
