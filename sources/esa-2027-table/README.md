# ESA's own 2027 calendar

The Authority's published 2027 prayer table, captured in December 2026 — before
any model in this repository had been scored on 2027.

| File | What it is |
|---|---|
| `685.pdf` | The table as issued. Creator `Microsoft Excel 2019`, author `shimaa`, produced 2026-12-08 14:42:42 Egypt Standard Time, passed through iLovePDF. 78 cities, US-locale `M/D/YYYY` dates. |
| `prayer_times_2027_egypt.xlsx` | The same table as a workbook. |

## Why it is here

This is the **held-out test set**. The reconstruction at `scripts/eras_v2.mjs`
was fitted on 2022-01-01 … 2026-12-09 and never saw a 2027 value. That is what
makes the 96.12 % exact / 99.998 % within ±1 minute headline a prediction rather
than a fit, and it is the single most load-bearing file in `sources/`.

## What it cannot support

- **Not a ground truth about the sky.** It is a record of what the Authority
  printed, defects included. Three cities in the 2027 table are label-swapped
  copies of other cities (طابا, بلطيم, الحمام — FINDINGS §12.12); scoring
  excludes them and reports both numbers.
- **Not evidence of a per-year rule.** It is one year. Its agreement with 2022–2026
  is evidence *against* annual retuning (FINDINGS §12.14), not for any parameter.
- **Its `hijri` companion column is a page-timestamp artefact**, not a calendar
  computation. Never key a date on it.

## Reproducing the extraction

```
python scripts/pdf685_extract2.py     # writes data/pdf685.json, data/pdf685_*.txt
```

The script reads the PDF's text layer; it does not OCR. Its `SRC` is a
pre-extracted page dump and lives outside the repo — if that file is gone, re-dump
the text layer with `pdftotext -layout sources/esa-2027-table/685.pdf`.
