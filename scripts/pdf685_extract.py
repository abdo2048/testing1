# -*- coding: utf-8 -*-
"""Extract the full 2027 table from 685.pdf.

The PDF is an Excel 2019 workbook printed to PDF (creator "shimaa",
producer iLovePDF, created 2026-12-08 14:42 Egypt time). In Excel a cell
whose column is too narrow is rendered as #########. That is the only
defect: the *date* cell overflows on some rows. The prayer times are all
intact. Therefore dates are reconstructed from row position inside each
365-day city block, and every printed date is used as a check on that
reconstruction.

Output: data/pdf685.json
  { meta: {...}, blocks: [ { label, raw_labels, n_rows, dates_printed,
                             dates_hashed, gaps:[...], rows:[{d,fajr,...}] } ] }
"""
import re, json, sys, os
from collections import Counter

SRC = r"C:\Users\Ad2048\AppData\Local\Temp\p685\all.txt"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "pdf685.json")

BIDI = dict.fromkeys(map(ord, "\u202a\u202b\u202c\u202d\u202e\u200e\u200f\ufeff\u0640"), None)

DATE_RE = re.compile(r"^(\d{1,2})/(\d{1,2})/(\d{4})$")
HASH_RE = re.compile(r"^#+$")

PRAYERS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"]


def tokens(line):
    s = line.translate(BIDI)
    return s.split()


def clean_label(toks):
    """Trailing tokens that are not numeric and not a date."""
    out = []
    for t in reversed(toks):
        if re.fullmatch(r"\d+", t) or DATE_RE.match(t) or HASH_RE.match(t):
            break
        out.append(t)
    return " ".join(reversed(out)).strip()


def parse_page(page):
    """Return list of raw rows: (date_or_None, [12 ints], label)"""
    rows = []
    for line in page.splitlines():
        toks = tokens(line)
        if not toks:
            continue
        # header rows
        if toks[0] in ("عشــاء", "ق", "\u0642"):
            continue
        d = None
        hashed = False
        if DATE_RE.match(toks[0]):
            d = toks[0]
            rest = toks[1:]
        elif HASH_RE.match(toks[0]):
            hashed = True
            rest = toks[1:]
        else:
            continue
        nums = []
        i = 0
        while i < len(rest) and re.fullmatch(r"\d{1,2}", rest[i]) and len(nums) < 12:
            nums.append(int(rest[i]))
            i += 1
        label = " ".join(rest[i:]).strip()
        if len(nums) != 12:
            rows.append(("BADNUM", d, nums, label, line.translate(BIDI).strip()))
            continue
        rows.append(("row", d, nums, label, hashed))
    return rows


def main():
    t = open(SRC, "rb").read().decode("utf-8", "replace")
    pages = t.split("\f")

    allrows = []
    bad = []
    for pi, pg in enumerate(pages):
        for r in parse_page(pg):
            if r[0] == "BADNUM":
                bad.append({"page": pi + 1, "date": r[1], "nums": r[2], "label": r[3], "line": r[4]})
            else:
                allrows.append({"page": pi + 1, "date": r[1], "nums": r[2], "label": r[3], "hashed": r[4]})

    # --- split into city blocks by label change
    blocks = []
    cur = None
    for r in allrows:
        lab = r["label"]
        if cur is None or lab != cur["label_last"]:
            # a new label starts; but tolerate a single-row blip later
            cur = {"raw_labels": [], "rows": [], "label_last": lab}
            blocks.append(cur)
        cur["label_last"] = lab
        cur["raw_labels"].append(lab)
        cur["rows"].append(r)

    # merge tiny blocks whose label equals the previous block's label within 3 rows
    # (pdftotext sometimes mangles one label token on one page)
    merged = []
    for b in blocks:
        if merged and len(b["rows"]) <= 2:
            merged[-1]["rows"].extend(b["rows"])
            merged[-1]["raw_labels"].extend(b["raw_labels"])
            merged[-1]["label_last"] = b["label_last"]
            continue
        merged.append(b)

    out_blocks = []
    summary = []
    bad_dates = []
    for b in merged:
        n = len(b["rows"])
        label = Counter(b["raw_labels"]).most_common(1)[0][0]
        printed = [r for r in b["rows"] if r["date"]]
        hashed = [r for r in b["rows"] if r["hashed"]]
        # reconstruct dates: assume block is a contiguous run of days starting
        # at the first printed date minus its offset, in strict order.
        # First pass: verify printed dates are strictly increasing and consecutive.
        from datetime import date, timedelta
        prev = None
        gaps = []
        for idx, r in enumerate(b["rows"]):
            if r["date"]:
                y, m, d = [int(x) for x in r["date"].split("/")]
                try:
                    cur = date(y, m, d)
                except ValueError:
                    bad_dates.append({"label": label, "idx": idx, "raw": r["date"]})
                    r["date"] = None
                    continue
                if prev is not None:
                    if cur != prev + timedelta(days=1):
                        gaps.append({"idx": idx, "prev": prev.isoformat(), "cur": cur.isoformat()})
                prev = cur
        # anchor at first printed date, walk backwards for leading hashed rows
        first_i = next((i for i, r in enumerate(b["rows"]) if r["date"]), None)
        if first_i is None:
            continue
        y, m, d = [int(x) for x in b["rows"][first_i]["date"].split("/")]
        start = date(y, m, d) - timedelta(days=first_i)
        dates = [start + timedelta(days=i) for i in range(n)]
        # verify hashed/printed agreement: every printed date must equal reconstruction
        mism = []
        for i, r in enumerate(b["rows"]):
            if r["date"]:
                y, m, d = [int(x) for x in r["date"].split("/")]
                if (y, m, d) != (dates[i].year, dates[i].month, dates[i].day):
                    mism.append({"idx": i, "printed": r["date"], "reconstructed": dates[i].isoformat()})
        recs = []
        for i, r in enumerate(b["rows"]):
            nums = r["nums"]
            rec = {"date": dates[i].isoformat()}
            for k, p in enumerate(PRAYERS):
                rec[p] = "%02d:%02d" % (nums[2 * k], nums[2 * k + 1])
            recs.append(rec)
        out_blocks.append({
            "label": label,
            "raw_labels": sorted(set(b["raw_labels"])),
            "n_rows": n,
            "n_printed": len(printed),
            "n_hashed": len(hashed),
            "first_date": recs[0]["date"],
            "last_date": recs[-1]["date"],
            "printed_date_gaps": gaps,
            "reconstruction_mismatches": mism,
            "rows": recs,
        })
        summary.append((label, n, len(printed), len(hashed), recs[0]["date"], recs[-1]["date"],
                        len(gaps), len(mism)))

    meta = {
        "source": os.path.join(ROOT, "sources", "esa-2027-table", "685.pdf"),
        "pdf_pages": len(pages),
        "pdf_creator": "Microsoft Excel 2019",
        "pdf_author": "shimaa",
        "pdf_created": "2026-12-08 14:42:42 Egypt Standard Time",
        "total_rows": len(allrows),
        "n_blocks": len(out_blocks),
        "bad_rows": len(bad),
    }
    json.dump({"meta": meta, "blocks": out_blocks, "bad_rows": bad[:50]},
              open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    rep = []
    rep.append(json.dumps(meta, ensure_ascii=False, indent=1))
    rep.append("")
    rep.append("%-28s %4s %4s %5s  %-10s %-10s %s" % ("label", "rows", "prn", "hash", "first", "last", "gaps/mism"))
    for s in summary:
        rep.append("%-28s %4d %4d %5d  %-10s %-10s %d/%d" % s)
    open(r"C:\Users\Ad2048\AppData\Local\Temp\p685\extract_report.txt", "w", encoding="utf-8").write("\n".join(rep))
    print("blocks", len(out_blocks), "rows", len(allrows), "bad", len(bad))


if __name__ == "__main__":
    main()
