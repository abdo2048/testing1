#!/usr/bin/env python3
"""A9 - the Q4 copy as the Authority served it: sweep every Wayback capture of
praytimes.aspx and compare the archived page's own two rows.

ARENA-008 could not date the copy because the export's only timestamp is my
harvest. The Internet Archive holds 53 captures of the same page, each of which
rendered one date's full 82-city grid. That is a third observable: an
independent server's copy of the Authority's output, taken at a known moment.

For each capture this prints, in ASCII only:
  capture ts | rendered date | rows parsed | pair identical? | page == my export?

City identity comes from the export's own labels (data), never typed here.

usage: a9_wayback_copy.py [--max N] [--sleep S] [--out PATH]
"""
import argparse, csv, gzip, io, json, os, re, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
PRAYERS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"]
PAGE = "https://www.esa.gov.eg/praytimes.aspx"
CDX = ("http://web.archive.org/cdx/search/cdx?url=esa.gov.eg/praytimes.aspx"
       "&output=json&filter=statuscode:200&collapse=digest&limit=400")
UA = "Mozilla/5.0 (compatible; arena-research/1.0)"


def fetch(url, tries=3, timeout=90):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA,
                                                       "Accept-Encoding": "gzip, deflate"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                raw = r.read()
                if r.headers.get("Content-Encoding") == "gzip" or raw[:2] == b"\x1f\x8b":
                    raw = gzip.GzipFile(fileobj=io.BytesIO(raw)).read()
                return raw.decode("utf-8", "replace")
        except Exception as e:                      # noqa: BLE001
            last = e
            time.sleep(1.5 * (i + 1))
    raise last


def captures(use_cache=True):
    cache = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "out", "a9_cdx.json")
    if use_cache and os.path.exists(cache):
        return json.load(open(cache))
    rows = json.loads(fetch(CDX, timeout=120))[1:]
    out = [{"ts": r[1], "url": r[2], "length": int(r[6])} for r in rows]
    json.dump(out, open(cache, "w"), indent=1)
    return out


def norm(s):
    return re.sub(r"[\u0640\s]", "", s or "")


def page_minutes(t):
    m = re.match(r"(\d+):(\d+)\s*([\u0635\u0645])", t)
    if not m:
        return None
    h, mi, mer = int(m.group(1)), int(m.group(2)), m.group(3)
    if mer == "\u0645" and h != 12:
        h += 12
    if mer == "\u0635" and h == 12:
        h = 0
    return h * 60 + mi


def cells(row):
    return [re.sub(r"<[^>]+>", "", c).replace("\xa0", " ").strip()
            for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]


def parse(html):
    """-> (rendered_date or None, {city_key: [6 minutes]}, n_rows)."""
    m = re.search(r'<table[^>]*id="placeholder1_GridView1".*?</table>', html, re.S)
    if not m:
        return None, {}, 0
    rows = [c for c in (cells(r) for r in re.findall(r"<tr[^>]*>(.*?)</tr>", m.group(0), re.S)) if c]
    grid, date = {}, None
    for c in rows:
        if len(c) not in (8, 9):          # 9 = a hijri column was added in 2024
            continue
        if date is None and re.match(r"\d{4}-\d{2}-\d{2}", c[1]):
            date = c[1][:10]
        k = LABEL.get(norm(c[0]))
        t = [page_minutes(x) for x in c[-6:]]
        if k and all(v is not None for v in t):
            grid[k] = t
    return date, grid, len(rows)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=0)
    ap.add_argument("--sleep", type=float, default=1.0)
    ap.add_argument("--out", default=None)
    args = ap.parse_args()

    global LABEL
    LABEL, export, labels = {}, {}, {}
    with gzip.open(EXPORT, "rt") as fh:
        for r in csv.DictReader(fh):
            labels.setdefault(r["city_key"], r["city_label"])
            h, mi = r["fajr"].split(":")           # cheap probe that the row exists
            export.setdefault(r["date"], {})[r["city_key"]] = [
                int(x.split(":")[0]) * 60 + int(x.split(":")[1]) for x in (r[k] for k in PRAYERS)]
    for k, v in labels.items():
        LABEL[norm(v)] = k

    def key(label):
        return [k for k, v in labels.items() if norm(v) == norm(label)][0]

    A, K = key("الطور"), key("كاترين")
    caps = captures()
    if args.max:
        caps = caps[:args.max]

    recs, bad = [], []
    for i, c in enumerate(caps, 1):
        try:
            html = fetch("https://web.archive.org/web/%sid_/%s" % (c["ts"], PAGE))
        except Exception as e:                     # noqa: BLE001
            bad.append((c["ts"], "fetch: %s" % type(e).__name__))
            print("  %s  FETCH-FAIL %s" % (c["ts"], type(e).__name__))
            continue
        date, grid, nrows = parse(html)
        if not date:
            why = "no-grid" if "Temporarily Offline" in html else "no-date"
            bad.append((c["ts"], why))
            print("  %s  %-8s rows=%d" % (c["ts"], why, nrows))
        else:
            ex = export.get(date, {})
            pa, pk = grid.get(A), grid.get(K)
            ident = (pa == pk) if (pa and pk) else None
            agree = sum(1 for k, v in grid.items() if ex.get(k) == v)
            recs.append({"capture_ts": c["ts"], "rendered_date": date, "rows": nrows,
                         "pair_identical": ident, "page_rows": len(grid),
                         "page_equal_export": agree,
                         "el_tor": pa, "katherine": pk})
            print("  %s  %s  rows=%2d  identical=%-5s  page==export %d/%d"
                  % (c["ts"], date, nrows, ident, agree, len(grid)))
        time.sleep(args.sleep)

    # window membership
    def window(d):
        if "2023-10-01" <= d <= "2023-12-31":
            return "Q4-2023-copy"
        if "2024-10-02" <= d <= "2024-12-31":
            return "Q4-2024-copy"
        if "2023-06-07" <= d <= "2023-06-15":
            return "Jun-2023-copy"
        return "outside"
    for r in recs:
        r["window"] = window(r["rendered_date"])

    print("\n  usable captures: %d   unusable: %d" % (len(recs), len(bad)))
    print("  identical inside a copy window: %d of %d"
          % (sum(1 for r in recs if r["window"] != "outside" and r["pair_identical"]),
             sum(1 for r in recs if r["window"] != "outside")))
    print("  identical outside every copy window: %d of %d"
          % (sum(1 for r in recs if r["window"] == "outside" and r["pair_identical"]),
             sum(1 for r in recs if r["window"] == "outside")))
    print("  captures rendering the same date as my export and agreeing on all 80 rows: %d"
          % sum(1 for r in recs if r["page_equal_export"] == r["page_rows"]))
    ins = sorted(r["rendered_date"] for r in recs if r["window"] != "outside")
    if ins:
        print("  in-window rendered dates: %s .. %s" % (ins[0], ins[-1]))
    out = {"policy": __doc__.strip().splitlines()[0], "captures": recs, "unusable": bad}
    path = args.out or os.path.join(ROOT, "collab", "arena", "out", "a9_wayback_copy.json")
    json.dump(out, open(path, "w"), indent=1, ensure_ascii=True)
    print("  written: %s" % os.path.relpath(path, ROOT))


if __name__ == "__main__":
    main()
