---
title: "Downloads"
layout: default
nav_order: 11
permalink: /downloads/
description: >-
  The prayer-time archive as files: six annual Excel workbooks generated from the
  Authority's own published calendar, and the gzipped CSV export the whole project
  is rebuilt from.
lang: en
direction: ltr
translation_url: /ar/downloads/
translation_status: pending
---

# Downloads

Two ways to take the archive away with you: the annual workbooks, which are for
reading and printing, and the raw export, which is the dataset everything on this
site was computed from. Neither is a prayer-time calculator and neither is
modelled — every time in both is a value the Authority published.

The live site does not serve these files itself; they are large binaries and CSV,
so the links below point at the files in the repository.

## Where these times come from

The workbooks preserve the six times ESA published on its [daily prayer-times
page](https://www.esa.gov.eg/praytimes.aspx). The archive was collected directly
from that page through scripted HTTP requests using its ASP.NET WebForms calendar
postback, in six harvest runs between **2026-12-07 and 2026-12-17**. Each request
returned the Authority's daily city table; the project did not calculate or
interpolate the prayer times in these files. The 2027 rows are also ESA-published
values: they were served as a forward calendar and harvested on **2026-12-16**,
before those dates occurred.

The tracked CSV export is the source from which the database and annual workbooks
are rebuilt. The data-quality report documents collection, coverage, re-fetches
and known gaps: [Data-quality report](reports/qc/).

---

## Annual workbooks, 2022 – 2027

One file per calendar year, generated from the archive on **2026-12-24** by
`scripts/make_workbooks.py`. They are generated artefacts: nothing in them was
typed by hand and nothing in them is adjusted, so regenerating from the same
database on the same platform reproduces the same file, byte for byte. A check
in CI rebuilds all six and fails if any cell, style or note differs while the
export is unchanged; if the host's zlib merely compresses the identical XML
into different container bytes, the check says so and passes.

| Year | File | Rows | Cities | Rows carrying a note |
|---|---|---|---|---|
| 2022 | [2022.xlsx](https://github.com/abdo2048/testing1/blob/main/data/workbooks/2022.xlsx) | 2,783 | 79 | 0 — a partial year at source, see its Read Me |
| 2023 | [2023.xlsx](https://github.com/abdo2048/testing1/blob/main/data/workbooks/2023.xlsx) | 29,565 | 81 | 42 notes, 3,877 rows filled |
| 2024 | [2024.xlsx](https://github.com/abdo2048/testing1/blob/main/data/workbooks/2024.xlsx) | 28,914 | 79 | 5 notes, 5 rows filled |
| 2025 | [2025.xlsx](https://github.com/abdo2048/testing1/blob/main/data/workbooks/2025.xlsx) | 28,469 | 78 | 0 |
| 2026 | [2026.xlsx](https://github.com/abdo2048/testing1/blob/main/data/workbooks/2026.xlsx) | 28,468 | 78 | 0 |
| 2027 | [2027.xlsx](https://github.com/abdo2048/testing1/blob/main/data/workbooks/2027.xlsx) | 28,470 | 78 | 0 |

The six files together hold the whole archive: 146,669 city-days over 2,191
dates, 880,014 published values, 82 city keys across the six years. The city
count changes year to year — that is the Authority's roster, not a gap in the
harvest — and each workbook names the cities that are missing from that year.

### What is in a workbook

Every file has the same four sheets:

| Sheet | What it holds |
|---|---|
| **Prayer Times** | One row per city-day. The six prayer times are real Excel time values formatted `h:mm AM/PM`, so they sort and difference correctly — there is no display-only text column anywhere in the sheet. |
| **Notes** | What must not be misread in that year, plus one row per affected date window, naming the city, the date and the size of the problem. |
| **Locations** | City key, Arabic name, English name and the number of days that city appears in that year. |
| **Read Me** | That year's coverage, the cities absent from its roster, and the caveats specific to it. |

**Colour is a pointer, not a verdict.** A filled row is one the `Notes` sheet
explains. In 2023 the fill runs from each city's first wrong day through
2023-12-31, because the wrong coordinates stayed in place until the end of that
year; the `Notes` row for the city gives the exact start date and the offset. In
2024 five rows are filled for physically impossible published times. No other
year has a filled row.

The English city-name column exists only so the sheet is readable to someone who
does not read Arabic. The Arabic name is authoritative; the English follows the
ten spellings fixed in §12.1 of the main report.

### The one thing to know before using 2027

2027 is the Authority's published forward calendar, and it is included here
unmodified. It is *out of sample but not untouched*: it was consulted once, to
choose between Asr conventions (decision D-030). A workbook is not a test of the
method and 2027 is not an independent holdout. The next untouched calendar is
2028.

2022 is the mirror case: it is short at source, not at harvest. 76 of its 79
cities hold only 31 January days, and its Read Me says so.

---

## The raw export

The dataset itself, gzipped UTF-8 CSV. This is the lossless form of the archive
and the thing the site's numbers are re-derived from.

| File | Size | What it is |
|---|---|---|
| [observations.csv.gz](https://github.com/abdo2048/testing1/blob/main/data/export/observations.csv.gz) | 2.85 MB | All 146,669 rows, 15 columns. |
| [days.csv.gz](https://github.com/abdo2048/testing1/blob/main/data/export/days.csv.gz) | 22 KB | The fetch ledger: one row per calendar date fetched (2,191). |
| [runs.csv.gz](https://github.com/abdo2048/testing1/blob/main/data/export/runs.csv.gz) | <1 KB | The six harvest runs and their statistics. |
| [observations.sha256](https://github.com/abdo2048/testing1/blob/main/data/export/observations.sha256) | <1 KB | Digest of the six prayer-time columns of every row, checked by `rebuild_db.mjs --verify`. |
| [schema.sql](https://github.com/abdo2048/testing1/blob/main/data/schema.sql) | <1 KB | Table definitions. |

The round trip is verifiable and was designed to be:

```sh
node scripts/rebuild_db.mjs --verify     # prints IDENTICAL
```

`city_label` in the CSV is padded with kashida (tatweel) characters, and
`raw_times` drops leading zeros. `city_key` is clean and is what the workbooks
join on — use that, not the label.

---

## Checksums

SHA-256 of each workbook as committed. If a file you download does not match the
hash for its year, it is not the file this site describes.

```
2022.xlsx   57F6E553268AA1A090C7464FF5F359144B6BE8240F0BF08F7DA68D51632FC5AC
2023.xlsx   1FF1595A36C3E758C1FAFA32F83CB52B61E9AD5489C6811B15AB27E2F3AD54B0
2024.xlsx   5BA60021E95A2729E29E011A4539C53D3A95158BB006C9968D0EF6B45CBBDCF4
2025.xlsx   FA36619A5ABC77243C7674EBE260DB182E6C204A80741F22B353DB601DBF30EE
2026.xlsx   325AEB254C0FBBF6A07E2AD6927D39E366164EE2FFCCE0008A23334CB670221E
2027.xlsx   115DB9E60168D6F7AD4387D718B3953065853E1CEA6F483A8086E55071DF35E5
```

On Windows: `Get-FileHash 2023.xlsx -Algorithm SHA256`. On macOS or Linux:
`sha256sum 2023.xlsx`.

---

## How these were made

```
data/esa.sqlite  (59 MB, gitignored, rebuilt from the CSV export)
      │
      ├── scripts/make_workbooks.py --all
      │        per year: roster from the archive, notes from the measured
      │        defect windows, names from data/city_names_en.json
      │
      └── data/workbooks/2022.xlsx … 2027.xlsx   ← the files above
```

The 2023 note text is generated from `data/city_era_breakpoints.md`, the registry
of coordinate changes recovered for that year, and from arithmetic on the
published values. No note is written by hand and no note states anything the
archive does not show.

Rebuild them yourself:

```sh
python scripts/make_workbooks.py --year 2023     # one year
python scripts/make_workbooks.py --all          # all six
```

Requires Python 3.11 and openpyxl 3.1.5. The generator reads the database and
writes the workbooks; it never writes to the archive. To check the committed
files without touching the tree, run `python scripts/check_workbooks.py`: it
rebuilds all six into a scratch directory, compares them with the files above,
and prints a part- or cell-level diff if anything moved. That is the same check
the repository's `verify` workflow runs.

---

## What these files do not claim

- **They are not a religious authority.** They are a transcription of what the
  Authority publishes, with its errors preserved and marked.
- **The filled rows are the Authority's errors, not transcription errors.** Where
  a time is filled and noted, the published value is reproduced exactly and the
  note says why it cannot be right.
- **Nothing here is modelled or corrected.** This is what the Authority said. The
  reconstruction that *does* reproduce an unseen year is the subject of the
  [main report](reports/reverse-engineering/), and it is kept separate on purpose
  — a file that quietly blended the two would be worth much less than either.
- **2027 is not an independent test.** See the note above.

*The method and the evidence are in the reports; the files are here so that the
claims can be checked against the same numbers they were checked against.*
