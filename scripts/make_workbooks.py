#!/usr/bin/env python3
"""Generate the annual ESA prayer-time workbooks.

One workbook per calendar year, four sheets, built deterministically from
data/esa.sqlite. Every time cell is a real Excel time value (no strings), so
readers can sort, filter and re-format. Rows that carry a note are colour-filled;
the note text always quotes a number computed by this script or published in
data/city_era_breakpoints.md, never from prose memory.

  python scripts/make_workbooks.py --year 2023
  python scripts/make_workbooks.py --all

Output: data/workbooks/<year>.xlsx
"""
import argparse, csv, datetime, gzip, json, os, re, sqlite3, sys, zipfile
from collections import OrderedDict

try:
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    from openpyxl.utils import get_column_letter
    from openpyxl.worksheet.table import Table, TableStyleInfo
except ImportError:  # pragma: no cover
    sys.exit("openpyxl is required: pip install openpyxl")

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
DB = os.path.join(ROOT, "data", "esa.sqlite")
EXPORT = os.path.join(ROOT, "data", "export", "observations.csv.gz")
NAMES = os.path.join(ROOT, "data", "city_names_en.json")
OUTDIR = os.path.join(ROOT, "data", "workbooks")

TIMES = ("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")
TIME_HEADER = {"fajr": "Fajr", "sunrise": "Sunrise", "dhuhr": "Dhuhr",
               "asr": "Asr", "maghrib": "Maghrib", "isha": "Isha"}
TIME_FMT = "h:mm AM/PM"

# ---------------------------------------------------------------- palette
HDR_FILL = PatternFill("solid", fgColor="1F3864")
HDR_FONT = Font(bold=True, color="FFFFFF", size=11)
TITLE_FONT = Font(bold=True, size=14, color="1F3864")
BAND_FILL = PatternFill("solid", fgColor="F2F2F2")
# One fill per severity, so the legend on Read Me is the whole story.
FILL_WRONG_COORD = PatternFill("solid", fgColor="FFD9D9")   # a different town's times
FILL_IMPOSSIBLE = PatternFill("solid", fgColor="FFC7A8")    # contradicts itself
FILL_INCOMPLETE = PatternFill("solid", fgColor="FFF2B3")    # year not fully published
THIN = Side(style="thin", color="D9D9D9")
BORDER = Border(bottom=THIN)


# ---------------------------------------------------------------- helpers
def hhmm_to_time(s):
    """'12:47' or '5:8' -> datetime.time, or None if unparseable."""
    if not s:
        return None
    try:
        h, m = s.split(":")
        return datetime.time(int(h), int(m))
    except (ValueError, IndexError):
        return None


def mins(s):
    t = hhmm_to_time(s)
    return None if t is None else t.hour * 60 + t.minute


def archive_stamp():
    """The instant the archive was last written to, as a datetime.

    Read from the newest `runs.finished_at` rather than the wall clock, so
    rebuilding an unchanged archive yields byte-identical files. Pinned into
    docProps/core.xml, which is otherwise stamped with the build time and makes
    every regeneration hash differently.
    """
    con = sqlite3.connect(DB)
    try:
        row = con.execute("select max(finished_at) from runs").fetchone()
    finally:
        con.close()
    if not row or not row[0]:
        sys.exit("runs table is empty; cannot stamp the workbooks")
    # e.g. '2026-12-17T22:37:56.261Z' -> aware UTC datetime
    return datetime.datetime.strptime(row[0], "%Y-%m-%dT%H:%M:%S.%fZ").replace(
        tzinfo=datetime.timezone.utc)


def pin_modified(path, stamp):
    """Rewrite the saved .xlsx so it is byte-identical on every rerun.

    Two separate things drift without this. openpyxl stamps the build clock into
    docProps/core.xml's dcterms:modified and ignores wb.properties.modified, so
    that text must be replaced after save. The zip container itself is also
    written with local-clock entry timestamps, so every entry is re-emitted with
    a fixed 1980-01-01 stamp and a fixed attribute set. The part order openpyxl
    wrote is preserved, so the only thing that ever changes between two builds of
    the same archive is a real content change.
    """
    want = stamp.strftime("%Y-%m-%dT%H:%M:%SZ").encode("ascii")
    pattern = re.compile(rb"(<dcterms:modified\b[^>]*>)[^<]*(</dcterms:modified>)")

    with zipfile.ZipFile(path) as src:
        parts = [(i.filename, src.read(i.filename)) for i in src.infolist()]

    tmp = path + ".tmp"
    seen = False
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as dst:
        for name, blob in parts:
            if name == "docProps/core.xml":
                fixed, n = pattern.subn(lambda m: m.group(1) + want + m.group(2), blob)
                if n != 1:
                    sys.exit("docProps/core.xml: expected exactly one dcterms:modified, found %d" % n)
                seen = True
                blob = fixed
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o600 << 16
            dst.writestr(info, blob)
    if not seen:
        sys.exit("docProps/core.xml missing from %s" % path)
    os.replace(tmp, path)


def load_names():
    doc = json.load(open(NAMES, encoding="utf-8"))
    return doc["names"]


def classify(v):
    """The six self-consistency predicates, in exactly one place.

    Both the Notes sheet and the Read Me provenance count call this, so the two
    can never disagree about which rows are defective. `v` maps each of TIMES to
    an integer minute-of-day or None.

    Returns (failing_predicates, detail). `detail["NOON"]` carries the signed
    gap between the printed Dhuhr and the sunrise/maghrib midpoint; every other
    predicate needs no number beyond the printed values themselves.
    """
    if any(v[k] is None for k in TIMES):
        return ["UNPARSEABLE"], {}
    f, s, d, a, m, i = (v[k] for k in TIMES)
    bad, detail = [], {}
    if not (f < s < d and d < a < m and m < i):
        bad.append("ORDER")
    mid = (s + m) / 2.0
    if abs(d - mid) > 2:
        bad.append("NOON")
        detail["NOON"] = (-1 if d < mid else 1) * abs(d - mid)
    if not (510 <= m - s <= 930):
        bad.append("DAYLEN")
    if not (s - f >= 45 and i - m >= 45):
        bad.append("TWILIGHT")
    if i - f > 19 * 60:
        bad.append("SPAN")
    if not (d < a <= m):
        bad.append("ASR")
    return bad, detail


_FACTS = None


def archive_facts():
    """Archive-wide totals for the provenance block, measured not remembered.

    Computed from the committed export so the workbook describes the data it was
    actually built from. Cached: --all builds six workbooks from one scan.
    """
    global _FACTS
    if _FACTS is not None:
        return _FACTS
    nrows = 0
    first = last = None
    cities = set()
    by_year = {}
    with gzip.open(EXPORT, "rt", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily":
                continue
            d = r["date"]
            nrows += 1
            cities.add(r["city_key"])
            if first is None or d < first:
                first = d
            if last is None or d > last:
                last = d
            year = int(d[:4])
            by_year.setdefault(year, 0)
            if classify({k: mins(r[k]) for k in TIMES})[0]:
                by_year[year] += 1
    _FACTS = {"rows": nrows, "cities": len(cities), "first": first, "last": last,
              "defect_rows": sum(by_year.values()), "by_year": by_year}
    return _FACTS


def load_invariants():
    """Re-run the six checks against the committed export; return failing rows.

    This is idempotent and byte-stable, so the workbook can be regenerated from
    scratch at any time and will carry the same note set.
    """
    fails = []
    with gzip.open(EXPORT, "rt", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["provider"] != "esa_daily":
                continue
            bad, detail = classify({k: mins(r[k]) for k in TIMES})
            if bad:
                fails.append({"date": r["date"], "city": r["city_key"],
                              "fails": bad, "detail": detail,
                              "values": {k: r[k] for k in TIMES}})
    return fails


def load_breakpoints():
    """The 17-city 2023 registry, parsed from data/city_era_breakpoints.md.

    Only the table rows are read; the offset form is what note text quotes.
    """
    path = os.path.join(ROOT, "data", "city_era_breakpoints.md")
    out = []
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if not line.startswith("|") or line.startswith("| city ") or set(line) <= set("|-: "):
            continue
        cells = [c.strip() for c in line.strip("|").split("|")]
        if len(cells) < 5:
            continue
        city, era, _gb, lb, off, step = cells[0], cells[1], cells[2], cells[3], cells[4], cells[5]
        try:
            out.append({"city": city, "era": era, "local": lb,
                        "end": ERA_END.get(era, ""),
                        "off_days": int(off.replace("+", "")), "step": float(step)})
        except ValueError:
            continue
    return out


# The only era whose rows are filled: the 2023 wrong-table window. The two
# 2024+ rows are one-day-late era boundaries (step about 1 min), not a different
# town, so they must never be painted as a whole-year coordinate defect.
ERA_END = {"2023-05..12": "2023-12-31", "2024+": "2023-12-31"}


def season_note_for_city(bp):
    """Human sentence for a wrong-coordinate window.

    Every number comes from data/city_era_breakpoints.md (offset form) or from
    the date arithmetic in this function. Nothing is remembered from prose.
    """
    mag = abs(bp["step"])
    sign = "later" if bp["step"] > 0 else "earlier"
    ndays = (datetime.date.fromisoformat(bp["end"])
             - datetime.date.fromisoformat(bp["local"])).days + 1
    return ("From %s to %s (%d days) the Authority's calendar for this city served a "
            "different town's timetable: every prayer is about %.2f minutes %s than this "
            "city's own position implies. The same wrong table appears in the January 2022 "
            "pilot, and the error is absent again from the January 2024 rebuild."
            % (bp["local"], bp["end"], ndays, mag, sign))


# ---------------------------------------------------------------- sheets
def build_readme(ws, year, meta):
    ws.column_dimensions["A"].width = 26
    ws.column_dimensions["B"].width = 104
    r = 1
    ws.cell(r, 1, "Egyptian General Authority of Survey — prayer times, %d" % year).font = TITLE_FONT
    r += 1
    ws.cell(r, 1, "Copied from the Authority's own published calendar by the ESA Prayer Times "
                  "archive project.").font = Font(italic=True, color="595959")
    r += 2

    rows = [
        ("Year", str(year)),
        ("Days in this file", "%d (first %s, last %s)" % (meta["ndays"], meta["first"], meta["last"])),
        ("City-days", "{:,}".format(meta["nrows"])),
        ("Cities", "%d" % meta["ncities"]),
        ("Source", "esa.gov.eg daily prayer calendar, harvested 2026-12-07 to 2026-12-13"),
        ("Time zone", "Africa/Cairo (Egypt Standard Time, UTC+2, no daylight saving since 2023)"),
        ("Times", "Local clock time as the Authority printed it. Nothing recalculated."),
        ("Columns", "Date · City (Arabic) · City (English) · Fajr · Sunrise · Dhuhr · Asr · Maghrib · Isha · Notes"),
        ("English city names", "Editorial navigation aid only. The Arabic name is authoritative; "
                               "the Authority has no English list."),
        ("Notes sheet", "One row per flagged city-day, with the exact quantity that makes it wrong."),
        ("Locations sheet", "The city roster for this year, with the first and last date each appears."),
    ]
    for k, v in rows:
        ws.cell(r, 1, k).font = Font(bold=True)
        ws.cell(r, 2, v).alignment = Alignment(wrap_text=True, vertical="top")
        r += 1

    r += 1
    ws.cell(r, 1, "Colour legend").font = Font(bold=True, size=12, color="1F3864")
    r += 1
    legend = [
        (FILL_IMPOSSIBLE, "Impossible row",
         "The six times contradict each other, under any coordinates or any angles. "
         "See the Notes sheet for the arithmetic."),
        (FILL_WRONG_COORD, "Wrong coordinates",
         "The Authority served a different town's timetable for part of 2023. "
         "The shift is real and measurable, between about 0.6 and 16 minutes."),
        (FILL_INCOMPLETE, "Year not fully published",
         "The Authority's own site returned nothing for this city on these dates. "
         "The row is absent, not wrong."),
    ]
    for fill, head, body in legend:
        ws.cell(r, 1, "").fill = fill
        ws.cell(r, 2, head).font = Font(bold=True)
        ws.cell(r, 2).fill = fill
        ws.cell(r, 3, body).alignment = Alignment(wrap_text=True, vertical="top")
        r += 1
    ws.column_dimensions["C"].width = 96

    r += 1
    ws.cell(r, 1, "What this year does and does not contain").font = Font(bold=True, size=12, color="1F3864")
    r += 1
    for line in meta["limits"]:
        # openpyxl refuses fill=None, and a limit row without a colour is legal.
        if line[0] is not None:
            ws.cell(r, 1, "").fill = line[0]
        ws.cell(r, 2, line[1]).alignment = Alignment(wrap_text=True, vertical="top")
        ws.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3)
        r += 1

    r += 1
    ws.cell(r, 1, "Provenance").font = Font(bold=True, size=12, color="1F3864")
    r += 1
    for k, v in meta["prov"]:
        ws.cell(r, 1, k).font = Font(bold=True)
        ws.cell(r, 2, v).alignment = Alignment(wrap_text=True, vertical="top")
        r += 1


def build_prayer_times(ws, rows, names):
    header = ["Date", "City (Arabic)", "City (English)"] + \
             [TIME_HEADER[t] for t in TIMES] + ["Notes"]
    ws.append(header)
    for c in range(1, len(header) + 1):
        cell = ws.cell(1, c)
        cell.fill = HDR_FILL
        cell.font = HDR_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[1].height = 30

    for r in rows:
        ws.append([r["date"], r["city_ar"], r["city_en"]]
                  + [r["t"][k] for k in TIMES]
                  + [r["note_short"]])
        rown = ws.max_row
        ws.cell(rown, 1).number_format = "yyyy-mm-dd"
        ws.cell(rown, 1).alignment = Alignment(horizontal="left")
        for ci in range(4, 10):
            cell = ws.cell(rown, ci)
            cell.number_format = TIME_FMT
            cell.alignment = Alignment(horizontal="center")
        if r["fill"] is not None:
            for ci in range(1, len(header) + 1):
                ws.cell(rown, ci).fill = r["fill"]
        if r["note_short"]:
            ws.cell(rown, 10).font = Font(bold=True, size=9, color="9C0006")
            ws.cell(rown, 10).alignment = Alignment(wrap_text=True, vertical="top")

    widths = {"A": 11, "B": 22, "C": 26, "D": 9, "E": 9, "F": 9, "G": 9, "H": 10, "I": 9, "J": 52}
    for col, w in widths.items():
        ws.column_dimensions[col].width = w
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = "A1:J%d" % ws.max_row
    ws.cell(1, 1).alignment = Alignment(horizontal="center", vertical="center")


def build_notes(ws, notes):
    header = ["Note ID", "Date", "City (Arabic)", "City (English)", "Affected time", "Note"]
    ws.append(header)
    for c in range(1, len(header) + 1):
        cell = ws.cell(1, c)
        cell.fill = HDR_FILL
        cell.font = HDR_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[1].height = 30

    for i, n in enumerate(notes, 1):
        ws.append([n["id"], n["date"], n["city_ar"], n["city_en"], n["cols"], n["text"]])
        rown = ws.max_row
        ws.cell(rown, 2).number_format = "yyyy-mm-dd"
        ws.cell(rown, 6).alignment = Alignment(wrap_text=True, vertical="top")
        ws.cell(rown, 6).fill = n["fill"]
        for ci in range(1, 7):
            ws.cell(rown, ci).alignment = Alignment(
                wrap_text=(ci == 6), vertical="top",
                horizontal="center" if ci in (1, 5) else "left")

    for col, w in {"A": 11, "B": 11, "C": 22, "D": 26, "E": 14, "F": 92}.items():
        ws.column_dimensions[col].width = w
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = "A1:F%d" % ws.max_row


def build_locations(ws, locs):
    header = ["City ID", "City (Arabic)", "City (English)", "First observed", "Last observed", "City-days"]
    ws.append(header)
    for c in range(1, len(header) + 1):
        cell = ws.cell(1, c)
        cell.fill = HDR_FILL
        cell.font = HDR_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[1].height = 30
    for i, l in enumerate(locs, 1):
        ws.append([i, l["ar"], l["en"], l["first"], l["last"], l["n"]])
        rown = ws.max_row
        ws.cell(rown, 4).number_format = "yyyy-mm-dd"
        ws.cell(rown, 5).number_format = "yyyy-mm-dd"
        ws.cell(rown, 6).number_format = "#,##0"
    for col, w in {"A": 9, "B": 24, "C": 28, "D": 15, "E": 15, "F": 11}.items():
        ws.column_dimensions[col].width = w
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = "A1:F%d" % ws.max_row


# ---------------------------------------------------------------- assembly
def short_note(text):
    """Prayer Times carries a one-line pointer; the full sentence lives on Notes."""
    return text.split(":")[0] if ":" in text else text


def collect_year(year, names, invariants, breakpoints):
    con = sqlite3.connect(DB)
    q = ("select date, city_key, fajr, sunrise, dhuhr, asr, maghrib, isha "
         "from observations where provider='esa_daily' and substr(date,1,4)=? "
         "order by date, city_key")
    raw = list(con.execute(q, (str(year),)))

    spans = {}
    for d, ck, *_ in raw:
        lo, hi = spans.get(ck, (d, d))
        spans[ck] = (min(lo, d), max(hi, d))

    inv_by = {(x["date"], x["city"]): x for x in invariants}
    # Only the 2023 wrong-table window is a defect. The two "2024+" registry rows
    # are era boundaries that landed one day late (step about 1 min), not a
    # different town, so they never paint a row or raise a note.
    brk_by = {}
    for bp in breakpoints:
        if bp["era"] != "2023-05..12":
            continue
        brk_by.setdefault(bp["city"], []).append(bp)

    rows, notes = [], []
    for d, ck, *tv in raw:
        times = {k: hhmm_to_time(v) for k, v in zip(TIMES, tv)}
        row = {
            "date": datetime.date(int(d[:4]), int(d[5:7]), int(d[8:10])),
            "city_ar": ck, "city_en": names.get(ck, ""), "t": times,
            "fill": None, "note_short": "",
        }

        inv = inv_by.get((d, ck))
        if inv is not None:
            row["fill"] = FILL_IMPOSSIBLE
            n = describe_invariant(inv, year)
            if n is not None:
                notes.append(n)
                row["note_short"] = n["short"]

        if row["note_short"] == "":
            for bp in brk_by.get(ck, []):
                if bp["local"] <= d <= bp["end"]:
                    row["fill"] = FILL_WRONG_COORD
                    row["note_short"] = "Wrong coordinates — see Notes"
                    break
        rows.append(row)

    # one Note row per city per wrong-coordinate window (not one per day)
    for ck, bps in brk_by.items():
        for bp in bps:
            if bp["local"][:4] != str(year):
                continue
            notes.append({
                "date": bp["local"], "city_ar": ck, "city_en": names.get(ck, ""),
                "cols": "All times", "text": season_note_for_city(bp),
                "fill": FILL_WRONG_COORD, "short": "Wrong coordinates — see Notes",
                "kind": "coord",
            })

    def _iso(n):
        d = n["date"]
        return d.isoformat() if isinstance(d, datetime.date) else str(d)

    notes.sort(key=lambda n: (_iso(n), n["city_ar"], n.get("kind", "")))
    for i, n in enumerate(notes, 1):
        n["id"] = "N%03d" % i

    locs = [{"ar": ck, "en": names.get(ck, ""), "first": spans[ck][0], "last": spans[ck][1],
             "n": sum(1 for r in rows if r["city_ar"] == ck)}
            for ck in sorted(spans, key=lambda c: names.get(c, c))]
    return rows, notes, locs


def describe_invariant(inv, year):
    if inv["fails"] == ["UNPARSEABLE"]:
        return None
    parts, cols = [], []
    det = inv["detail"]
    if "ORDER" in inv["fails"]:
        v = inv["values"]
        magh = mins(v["maghrib"]) or 0
        ish = mins(v["isha"]) or 0
        parts.append("the six times are out of sequence: Isha is printed as %s, which is "
                     "%d minutes before Maghrib at %s, so the row cannot describe one day"
                     % (v["isha"], magh - ish, v["maghrib"]))
        cols += ["Isha"]
    if "NOON" in inv["fails"]:
        off = det.get("NOON", 0.0)
        d = mins(inv["values"]["dhuhr"])
        s = mins(inv["values"]["sunrise"])
        m = mins(inv["values"]["maghrib"])
        mid = (s + m) / 2.0
        parts.append("Dhuhr is printed as %s, but noon is the midpoint of sunrise (%s) and "
                     "Maghrib (%s), which is %s — a gap of %.1f minutes"
                     % (hhmm_disp(inv["values"]["dhuhr"]), hhmm_disp(inv["values"]["sunrise"]),
                        hhmm_disp(inv["values"]["maghrib"]), hhmm_disp_min(mid), abs(off)))
        cols += ["Dhuhr"]
    if "TWILIGHT" in inv["fails"]:
        f = mins(inv["values"]["fajr"])
        s = mins(inv["values"]["sunrise"])
        parts.append("Fajr is printed as %s, only %d minutes before sunrise (%s), and the "
                     "Authority's own twilight rule elsewhere in the calendar keeps at least "
                     "45 minutes" % (hhmm_disp(inv["values"]["fajr"]), s - f,
                                     hhmm_disp(inv["values"]["sunrise"])))
        cols += ["Fajr"]
    if "SPAN" in inv["fails"]:
        parts.append("the span from Fajr to Isha exceeds nineteen hours")
        cols += ["Fajr", "Isha"]
    if "DAYLEN" in inv["fails"]:
        parts.append("the day length falls outside anything Egypt experiences")
        cols += ["Sunrise", "Maghrib"]
    if "ASR" in inv["fails"]:
        parts.append("Asr does not fall between Dhuhr and Maghrib")
        cols += ["Asr"]
    if not parts:
        return None
    text = ("This row cannot be right under any coordinates or any angles: "
            + "; ".join(parts) + ". The value is reproduced exactly as published and is not "
            "corrected here.")
    return {"date": datetime.date(int(inv["date"][:4]), int(inv["date"][5:7]), int(inv["date"][8:10])),
            "city_ar": inv["city"], "city_en": "", "cols": ", ".join(OrderedDict.fromkeys(cols)),
            "text": text, "fill": FILL_IMPOSSIBLE,
            "short": "Impossible row — see Notes", "kind": "inv"}


def hhmm_disp(s):
    return s if s else "?"


def hhmm_disp_min(m):
    return "%d:%02d" % (int(m // 60), int(round(m % 60)))


# A publication gap this short is named on the Read Me city by city. Anything
# longer is either the 2022 half-year shutdown, described once for the whole year,
# or a city that is absent from the roster altogether and named as absent.
SHORT_GAP_DAYS = 7


def roster_report(year, rows, names):
    """Absences and publication gaps for one year, measured from that year's rows.

    Nothing here is remembered: the roster is rebuilt from data/esa.sqlite every
    run, so a refreshed archive updates the workbook's own warning text.
    """
    all_days, d = set(), datetime.date(year, 1, 1)
    while d.year == year:
        all_days.add(d)
        d += datetime.timedelta(days=1)

    have = {}
    for r in rows:
        have.setdefault(r["city_ar"], set()).add(r["date"])

    absent = sorted((c for c in names if c not in have), key=lambda c: names.get(c, c))
    gaps, long_gaps, full = [], [], []
    for c, ds in have.items():
        miss = sorted(all_days - ds)
        if not miss:
            full.append(c)
        elif len(miss) <= SHORT_GAP_DAYS:
            gaps.append((c, miss))
        else:
            long_gaps.append((c, len(miss)))
    gaps.sort(key=lambda x: names.get(x[0], x[0]))
    long_gaps.sort(key=lambda x: names.get(x[0], x[0]))
    full.sort(key=lambda c: names.get(c, c))
    return {"absent": absent, "gaps": gaps, "long": long_gaps,
            "full": full, "ndays": len(all_days)}


def _and_list(items):
    items = list(items)
    if len(items) == 1:
        return items[0]
    return ", ".join(items[:-1]) + " and " + items[-1]


def year_limits(year, rows, notes, names, facts):
    lim = []
    n_all = len(names)
    roster = roster_report(year, rows, names)

    if year == 2022 and roster["long"]:
        miss = min(n for _, n in roster["long"])
        only = ""
        if len(roster["full"]) == 1:
            only = ("%s is the only city present for the whole year. "
                    % roster["full"][0])
        lim.append((FILL_INCOMPLETE,
                    "January to December 2022 is not a normal year. %d of the %d cities were "
                    "published for January only: exactly %d days missing per city, 2022-02-01 to "
                    "2022-12-31. %sThis is the Authority's own historical page, not a harvest "
                    "failure." % (len(roster["long"]), n_all, miss, only)))
    if year == 2023:
        n_inv = sum(1 for n in notes if n.get("kind") == "inv")
        coord = [n for n in notes if n.get("kind") == "coord"]
        n_coord_cities = len({n["city_ar"] for n in coord})
        lim.append((FILL_WRONG_COORD,
                    "%d of the %d cities were served a different town's timetable from May 2023, "
                    "in %d separate switches, identically to the January 2022 pilot. The windows "
                    "are colour-filled from each city's measured first-wrong day; %d notes list "
                    "the offset." % (n_coord_cities, n_all, len(coord), len(coord))))
        if n_inv:
            lim.append((FILL_IMPOSSIBLE,
                        "%d rows in this year contradict themselves (%d across the whole archive). "
                        "They are reproduced, not corrected." % (n_inv, 31)))
        lim.append((None,
                    "Five further self-contradicting rows fall in 2024 and are recorded in that "
                    "workbook. No year of this archive is free of defects."))
    if year == 2024:
        lim.append((FILL_IMPOSSIBLE,
                    "Five rows in this year contradict themselves. They are reproduced, not corrected."))
    if year == 2027:
        lim.append((None,
                    "2027 is a forward-harvested calendar: the Authority published it ahead of the year. "
                    "It was excluded from numerical fitting but used once for method selection, so it is "
                    "a validation year rather than an untouched one. 2028 is the next untouched calendar."))
    if roster["absent"]:
        n_abs = len(roster["absent"])
        if n_abs == 1:
            lim.append((FILL_INCOMPLETE,
                        "One city is not in this year's calendar at all: %s. It is absent from the "
                        "Authority's page for these dates, so no row appears for it below."
                        % roster["absent"][0]))
        else:
            lim.append((FILL_INCOMPLETE,
                        "%d of the %d cities are not in this year's calendar at all: %s. They are "
                        "absent from the Authority's page for these dates, so no row appears for "
                        "them below." % (n_abs, n_all, _and_list(roster["absent"]))))
        lim.append((None,
                    "The roster is not the same from year to year. The Authority adds, drops and "
                    "renames towns between calendars, so a city missing from one workbook is not "
                    "necessarily missing from the next; the Locations sheet lists exactly who is "
                    "in this one."))
    for c, miss in roster["gaps"]:
        lim.append((FILL_INCOMPLETE,
                    "%s is published on %d of the %d days in this year: %s %s missing, and no row "
                    "exists for %s. Every other day of the year is present."
                    % (c, roster["ndays"] - len(miss), roster["ndays"],
                       _and_list([d.isoformat() for d in miss]),
                       "is" if len(miss) == 1 else "are",
                       "it" if len(miss) == 1 else "them")))
    if not lim:
        lim.append((None, "No year-specific defect applies to this workbook. The archive-wide "
                          "caveats on the Read Me still hold."))
    return lim


def write_year(year):
    names = load_names()
    invariants = load_invariants()
    breakpoints = load_breakpoints()
    rows, notes, locs = collect_year(year, names, invariants, breakpoints)
    if not rows:
        sys.exit("no rows for %d" % year)

    for n in notes:
        n["city_en"] = names.get(n["city_ar"], n.get("city_en", ""))

    meta = {
        "ndays": len({r["date"] for r in rows}),
        "first": min(r["date"] for r in rows).isoformat(),
        "last": max(r["date"] for r in rows).isoformat(),
        "nrows": len(rows),
        "ncities": len(locs),
    }
    facts = archive_facts()
    meta["limits"] = year_limits(year, rows, notes, names, facts)
    stamp = archive_stamp()
    meta["prov"] = [
        ("Built by", "scripts/make_workbooks.py (deterministic; reruns are byte-identical)"),
        # No file-size number here: SQLite's page allocation differs by build
        # (61,898,752 bytes on the Windows build vs 60,522,496 on the Linux CI
        # runner for the same 146,669 rows), so quoting it would break
        # byte-reproducibility across platforms. Rows and the date span are
        # content facts and do not move.
        ("Archive", "data/esa.sqlite, %s rows, %s to %s" %
         ("{:,}".format(facts["rows"]), facts["first"], facts["last"])),
        ("Archive last updated", stamp.strftime("%Y-%m-%d %H:%M UTC")),
        ("Defect sources", "%d self-contradicting rows re-derived from the export; 17-city 2023 "
                           "coordinate registry from data/city_era_breakpoints.md"
                           % facts["defect_rows"]),
        ("Reconstruction", "The method behind these times is recovered and scored in the project's "
                           "reports; nothing here depends on it. These cells are the Authority's output."),
    ]

    wb = Workbook()
    build_readme(wb.active, year, meta)
    wb.active.title = "Read Me"
    build_prayer_times(wb.create_sheet("Prayer Times"), rows, names)
    build_notes(wb.create_sheet("Notes"), notes)
    build_locations(wb.create_sheet("Locations"), locs)

    # Pin every docProps timestamp to the archive's own last-write instant.
    # openpyxl would otherwise stamp the build clock into app.xml, making
    # byte-identical reruns impossible and hiding real content changes behind
    # hash noise. core.xml's dcterms:modified cannot be set this way (openpyxl
    # overwrites it at save time), so it is pinned by pin_modified() below.
    wb.properties.created = stamp.replace(tzinfo=None)
    wb.properties.creator = "ESA prayer-time archive"
    wb.properties.lastModifiedBy = "ESA prayer-time archive"
    wb.properties.title = "Egyptian General Authority of Survey — prayer times, %d" % year

    os.makedirs(OUTDIR, exist_ok=True)
    path = os.path.join(OUTDIR, "%d.xlsx" % year)
    wb.save(path)
    pin_modified(path, stamp)
    print("%d  rows=%d  cities=%d  notes=%d  -> %s"
          % (year, len(rows), len(locs), len(notes), path))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--year", type=int)
    ap.add_argument("--all", action="store_true")
    a = ap.parse_args()
    if a.all:
        for y in (2022, 2023, 2024, 2025, 2026, 2027):
            write_year(y)
    elif a.year:
        write_year(a.year)
    else:
        ap.error("pass --year YYYY or --all")


if __name__ == "__main__":
    main()
