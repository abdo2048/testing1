#!/usr/bin/env python3
"""Guard: the committed workbooks match a fresh rebuild from the archive.

CI has already rebuilt data/esa.sqlite from the committed export, so this
script rebuilds all six workbooks into a scratch directory and compares them
with data/workbooks/*.xlsx. Exit 0 when all six match, 1 when any drifts (and a
per-part, per-cell diff is printed so the cause is visible).

Comparison is two-level. Identical file bytes are the first pass. If the bytes
differ, every uncompressed zip part (sheet XML, styles, notes, docProps) is
compared exactly: two builds of the same database with different zlib builds
can compress the same XML into different deflate streams, and that is a
container difference, not a content difference. A rebuild passes when all
uncompressed parts are identical; it drifts when any part or cell differs.

Policy (decided 2026-12-24, option B): the failure only stands when the
archive the rebuild read is still the pinned one. data/export/
observations.sha256 is the content digest rebuild_db.mjs --verify checks —
SHA-256 over the eight columns, not over the .gz bytes — and it is what
--print-export-state re-derives from data/esa.sqlite. When that digest no
longer matches, a harvest has legitimately changed the archive and the
workbooks are expected to follow; the workflow downgrades that case to a
warning. This script reports which case it is on its first line and via
--print-export-state.

  python scripts/check_workbooks.py
  python scripts/check_workbooks.py --print-export-state
"""
import argparse, hashlib, json, os, shutil, sqlite3, sys, tempfile, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
sys.path.insert(0, HERE)

import make_workbooks as mw

DB = os.path.join(ROOT, "data", "esa.sqlite")
EXPORT_SHA = os.path.join(ROOT, "data", "export", "observations.sha256")
WORKBOOKS = os.path.join(ROOT, "data", "workbooks")
YEARS = (2022, 2023, 2024, 2025, 2026, 2027)
MAX_CELL_DIFFS = 40


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def archive_digest(db=None):
    """The content digest rebuild_db.mjs computes (time columns, not gzip bytes).

    observations.sha256 holds this value, not the hash of the .gz file, so the
    pinned check has to re-derive it from the database the same way: SHA-256
    over the JSON array of (date, city_key + six times) ordered by date, key.
    """
    con = sqlite3.connect("file:%s?mode=ro" % (db or DB), uri=True)
    h = hashlib.sha256()
    try:
        for r in con.execute(
                "SELECT date, city_key, fajr, sunrise, dhuhr, asr, maghrib, isha "
                "FROM observations ORDER BY date, city_key"):
            h.update(json.dumps(list(r), ensure_ascii=False,
                                separators=(",", ":")).encode("utf-8"))
    finally:
        con.close()
    return h.hexdigest()


def export_is_pinned():
    """True when the archive on disk is the one observations.sha256 names."""
    want = open(EXPORT_SHA, encoding="ascii").read().strip().split()[0].lower()
    return archive_digest() == want


def zip_parts(path):
    """Map each zip entry to (sha256 of its uncompressed bytes, size)."""
    out = {}
    with zipfile.ZipFile(path) as z:
        for info in z.infolist():
            blob = z.read(info.filename)
            out[info.filename] = (hashlib.sha256(blob).hexdigest(), len(blob))
    return out


def cell_diffs(a_path, b_path, limit=MAX_CELL_DIFFS):
    """List (sheet, coordinate, old, new) for differing cells.

    Rows are streamed once with iter_rows; indexing a read-only worksheet by
    cell() instead re-reads the sheet from the top for every access, which is
    quadratic. Rows and columns cover the union of both extents, so a missing
    row or column shows up as a diff too.
    """
    from openpyxl import load_workbook
    from openpyxl.utils import get_column_letter

    wa = load_workbook(a_path, data_only=True, read_only=True)
    wb = load_workbook(b_path, data_only=True, read_only=True)
    out = []
    names = list(wa.sheetnames) + [n for n in wb.sheetnames if n not in wa.sheetnames]
    for name in names:
        if name not in wa.sheetnames or name not in wb.sheetnames:
            out.append((name, "<sheet>", "present" if name in wa.sheetnames else "absent",
                        "present" if name in wb.sheetnames else "absent"))
            continue
        ra = list(wa[name].iter_rows(values_only=True))
        rb = list(wb[name].iter_rows(values_only=True))
        for i in range(max(len(ra), len(rb))):
            row_a = ra[i] if i < len(ra) else ()
            row_b = rb[i] if i < len(rb) else ()
            for j in range(max(len(row_a), len(row_b))):
                va = row_a[j] if j < len(row_a) else None
                vb = row_b[j] if j < len(row_b) else None
                if va != vb:
                    coord = "%s%d" % (get_column_letter(j + 1), i + 1)
                    out.append((name, coord, str(va)[:60], str(vb)[:60]))
                    if len(out) >= limit:
                        return out
    wa.close()
    wb.close()
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--print-export-state", action="store_true",
                    help="print PINNED or CHANGED and exit 0 (for the workflow to read)")
    a = ap.parse_args()

    pinned = export_is_pinned()
    if a.print_export_state:
        print("PINNED" if pinned else "CHANGED")
        return 0

    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except AttributeError:  # pragma: no cover
        pass

    print("archive digest is %s against observations.sha256"
          % ("PINNED (unchanged)" if pinned else "CHANGED (harvest landed)"))
    print("  digest %s" % archive_digest()[:16])

    tmp = tempfile.mkdtemp(prefix="wb-guard-")
    try:
        orig = mw.OUTDIR
        mw.OUTDIR = tmp
        try:
            for y in YEARS:
                mw.write_year(y)
        finally:
            mw.OUTDIR = orig

        bad = []
        for y in YEARS:
            got = os.path.join(tmp, "%d.xlsx" % y)
            want = os.path.join(WORKBOOKS, "%d.xlsx" % y)
            if not os.path.exists(want):
                print("%d  MISSING  %s" % (y, want))
                bad.append(y)
                continue
            hg, hw = sha256(got), sha256(want)
            if hg == hw:
                print("%d  MATCH    %s" % (y, hg[:16]))
                continue
            pa, pb = zip_parts(want), zip_parts(got)
            names = sorted(set(pa) | set(pb))
            part_bad = [n for n in names if pa.get(n, (None,))[0] != pb.get(n, (None,))[0]]
            if not part_bad:
                print("%d  SAME CONTENT  committed=%s rebuilt=%s (zlib builds compress the same parts differently)"
                      % (y, hw[:16], hg[:16]))
                continue
            bad.append(y)
            print("%d  DRIFT    committed=%s rebuilt=%s" % (y, hw[:16], hg[:16]))
            for n in part_bad:
                print("    part %s  committed=%s  rebuilt=%s"
                      % (n, (pa.get(n) or ("absent",))[0][:12],
                         (pb.get(n) or ("absent",))[0][:12]))
            for sheet, coord, old, new in cell_diffs(want, got):
                print("    [%s] %s  committed=%r  rebuilt=%r" % (sheet, coord, old, new))

        if not bad:
            print("WORKBOOKS OK — all six rebuild with identical content")
            return 0
        print("WORKBOOKS DRIFT — %d of %d differ: %s"
              % (len(bad), len(YEARS), ", ".join(str(y) for y in bad)))
        return 1
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
