---
title: "Data quality"
layout: default
nav_order: 5
permalink: /reports/qc/
lang: en
direction: ltr
translation_url: /ar/reports/qc/
translation_status: pending
---

# Data-quality report — the ESA prayer-time archive

**Project:** *Egyptian General Authority of Survey — prayer times, 2022–2027*
**Report version:** 1.2 — 22 December 2026
**Author:** the archive was built and checked by this project; every number below is re-derivable from the tracked CSV export, `data/esa.sqlite`, or the live site.

Changes from v1.1 are recorded in §11, including the one substantive error v1.1 carried.

---

## 0. What this document is, and who it is for

This is the **data-quality (QC) report** for the archive of official Egyptian prayer times:
**146,669 observations** across **2,191 dates**, **2022-01-01 → 2027-12-31**. It answers one
question only:

> *If someone reuses this archive, can they trust it? Is the archive a faithful copy of what the
> Egyptian government actually published, and exactly where are its holes?*

It does **not** explain how the times are computed. That is a separate document,
[`reverse-engineering.md`](reverse-engineering.md). A reader who wants the shortest possible
answer can read §9 (verdict) and stop.

Everything in this report is stated so that a reader with no prior knowledge of the project, of
Islamic prayer times, or of Arabic can follow it. Terms are defined the first time they appear.

---

## 1. Background in six sentences

The **Egyptian General Authority of Survey** (Arabic: الهيئة المصرية العامة للمساحة, abbreviated
here as **ESA**) is the government body that publishes the official prayer-time calendar for
Egypt. It publishes a daily table of six times for each of 82 named places, on its website,
`https://www.esa.gov.eg`, and in printed calendars and Ramadan fasting sheets.

The six times are: **Fajr** (dawn, the start of the fasting day), **Sunrise** (شروق), **Dhuhr**
(noon), **Asr** (afternoon), **Maghrib** (sunset, the end of the fasting day) and **Isha**
(night). All are given to the minute in local Egyptian clock time on a 24-hour clock, e.g.
`05:05`.

Egypt observes **daylight saving time** (DST) in some years and not others, so the same
astronomical event can appear one hour different from one year to the next. Any archive of these
times must therefore record the date and let the reader apply the offset, which is what this
archive does.

The tracked export `data/export/observations.csv.gz` is a **single uninterrupted harvest** of the
ESA site: **2,191 dates, 1 January 2022 → 31 December 2027, 146,669 rows**, downloaded
first-hand across six script runs between 7 and 17 December 2026. There is no modelled or
predicted block in the export; every row carries the six times exactly as ESA's server sent them,
together with the untouched 12-hour Arabic string they were derived from (§3). The provider
column is `esa_daily` for all 146,669 rows.

The 2027 rows deserve one sentence of their own, because they are unusual: ESA's site already
serves its own forward calendar for 2027, and those 28,470 rows were harvested from it on
2026-12-16, four months before the year begins. They are therefore *published* values, not
predictions — but they are the one part of the archive covering dates still in the future, and a
reader should treat them as ESA's current intention rather than as settled history (§4).

The committed SQLite file `data/esa.sqlite` holds the same rows as the export; the CSV export is
authoritative, and `node scripts/rebuild_db.mjs --verify` must print `IDENTICAL`.

---

## 2. What was collected, and from where

| Item | Value |
|---|---|
| Source | `https://www.esa.gov.eg/praytimes.aspx` — the daily page, which lists **all 82 cities for one date** |
| Access method | scripted HTTP (WebForms postback), no scraping of rendered images |
| Harvest window | 2026-12-07 → 2026-12-17 (UTC), six script runs |
| Dates harvested | **2022-01-01 → 2027-12-31** |
| Rows | **146,669** observations |
| Distinct dates | **2,191** |
| Distinct places | **82** (union over the archive; 77–81 on any single day, §5) |
| Providers in the export | **1** (`esa_daily`) |
| Tracked export | `data/export/observations.csv.gz` — 146,669 rows, 2,191 dates |

The page is an ASP.NET WebForms page: the date is changed by posting back a calendar control, and
the server returns the full 82-row table for the chosen day. The harvest therefore made one
request per day (plus one per month for navigation), and **not** eighty-two requests per day.

The six runs and what each contributed:

| Run | Started (UTC) | Range requested | Dates | Rows | Purpose |
|---|---|---|---|---|---|
| 1 | 2026-12-07 15:07 | 2026-09 → 2026-12 | 25 | 1,950 | probe current month, then extend |
| 2 | 2026-12-07 15:09 | 2026-04 → 2026-09 | 183 | 14,273 | rest of 2026 |
| 3 | 2026-12-07 15:24 | 2022-01 → 2026-03 | 1,551 | 96,750 | the historical bulk (1 h 50 m) |
| 4 | 2026-12-07 17:15 | 2026-10 → 2026-11 | 45 | 3,510 | fill gaps left by runs 1–3 |
| 5 | 2026-12-16 22:35 | 2027-01 → 2027-12 | 365 | 28,470 | ESA's published forward calendar |
| 6 | 2026-12-17 22:31 | 2022-01 → 2026-12 | 22 | 1,716 | the last eleven days of 2026 |

Every run reports `errors: 0`, `http500: 0`, `empty: 0`, and status `ok`. Runs 1–4 total
116,483 rows over 1,804 dates; run 5 adds 28,470 over 365; run 6 adds the remaining 1,716 over 22.
The arithmetic closes exactly on 146,669 / 2,191.

Three auxiliary tables record provenance:

| Table | Purpose |
|---|---|
| `days` | one row per date attempted: HTTP status, row count, byte count, timestamp, error text |
| `runs` | one row per script run: start/end time, arguments, and JSON statistics (dates, rows, errors, empty pages) |
| `observations` | the actual times |

Neither `days` nor `observations` contains a single null `fetched_at`, and no page returned an
empty table.

---

## 3. Anatomy of one record

A stranger can verify any single claim with this one row, which is the 6 December 2026 table for
Cairo exactly as stored:

| Field | Value | Meaning |
|---|---|---|
| `provider` | `esa_daily` | which source this row came from |
| `date` | `2026-12-06` | Gregorian date (ISO) |
| `city_key` | `القاهرة` | normalised city name used for joins |
| `city_label` | `القاهرة` | the label exactly as ESA printed it |
| `fajr` … `isha` | `05:05`, `06:37`, `11:46`, `14:36`, `16:55`, `18:17` | the six times, 24-hour, `HH:MM` |
| `raw_times` | `["5:5 ص","6:37 ص","11:46 ص","2:36 م","4:55 م","6:17 م"]` | **the untouched server text**, 12-hour, with Arabic AM/PM markers |
| `hijri` | `26 جماد الآخر 1448` | the Hijri text the page carried — **see the warning below: it is not the row's date** |
| `source_url` | `https://www.esa.gov.eg/praytimes.aspx#2026-12-06` | where it came from |
| `fetched_at` | `2026-12-07T15:08:28.392Z` | when |

Two design decisions matter for trust:

1. **`raw_times` is kept.** Every derived 24-hour value can be audited against the raw server
   string without re-downloading anything. If a conversion rule were ever wrong, it could be
   re-run over the archive offline.
2. **`city_label` is kept next to `city_key`.** ESA writes city names inconsistently — with and
   without *tatweel* (the Arabic elongation character U+0640), and with different hamza spellings:
   `القـاهـرة` and `القاهرة` are the same city. Joins must use the normalised key; the label is
   retained so the original spelling is never lost. Across the archive there are **82 distinct
   `city_key` values but 105 distinct `city_label` values** — that ratio is how much spelling
   drift would corrupt a naive join.

3. **Do not trust `hijri` as a date.** The field is populated under **two different regimes**, and
   it is wrong under both when read as "the Hijri date of the row's Gregorian `date`". The switch
   is exactly at the year boundary: every date from 2022-01-01 to 2025-12-31 is in the first
   regime, every date from 2026-01-01 onward in the second. There is no mixing inside a date.

   - **Regime 1 — served pages (2022-01-01 → 2025-12-31, 1,461 dates, 89,731 rows).** The page
     stamps the Hijri date of *the day the page is served*, not of the `date` requested. The
     historical part of the harvest ran on 2026-12-07, so one string —
     «30 ربيع الأول 1448» — is attached to all 89,731 of those rows. It is a harvest-timestamp
     fossil, identical on 2022-01-01 and on 2025-12-31.
   - **Regime 2 — pages served later (2026-01-01 → 2027-12-31, 730 dates, 56,938 rows).** From
     2026-01-01 the label advances day by day with the Gregorian date: 365 distinct labels over
     365 dates in 2026, and the same in 2027, with exactly one label per date throughout. It is
     internally consistent but still not the printed Umm al-Qura date.

   The frozen string covers **89,809 rows on 1,462 dates** across the export. The extra date is
   2026-09-12, where the day's *advancing* label coincidentally equals the fossil string — an
   artefact of the coincidence, not a third regime.

   A spot check against a dated ESA Facebook card shows Regime 1 at work: the card for
   2024-12-31 correctly says **٢٩ جمادى الثانية ١٤٤٦**, while the archive row for that date says
   «30 ربيع الأول 1448». Reproduce with `node scripts/hijri_audit.mjs`.

   Consequences:

   - **Never use `hijri` to key, join, filter or sort by Islamic date.** Convert from the
     Gregorian `date` with Umm al-Qura if a Hijri date is needed.
   - **The six prayer times are unaffected.** The same 2024-12-31 row's times match the official
     card 6/6, and the whole card matches 30/30 — the extraction read the right row, only the
     label is stale.
   - Anyone reconstructing Ramadan boundaries must do it from the Gregorian dates, not from this
     field. Ramadan work is a separate track and is not evidenced by this column at all.

---

## 4. Coverage — every date, no holes

The tracked export spans 2022-01-01 → 2027-12-31, a calendar of **2,191** days. The archive
contains **2,191** distinct dates. There are no absent days.

| Check | Result |
|---|---|
| Dates present (2022-01-01 → 2027-12-31) | 2,191 / 2,191 = **100.00 %** |
| Dates with HTTP error | **0** |
| Dates with empty table | **0** |
| Missing days anywhere in the span | **0** |
| Duplicate `(date, city)` rows | **0** (enforced by the primary key *and* verified by query) |

This is the first of the two PLAN success criteria and it is met with no margin for doubt: the
archive is a complete daily sequence, not a sample.

One caveat belongs here rather than in a footnote. **Completeness of dates is not completeness of
roster.** From February to December 2022 the archive holds one row per day instead of 79 (§5.1),
so 334 of the 2,191 dates are single-city days. The date sequence is unbroken; the *content* of
those 334 dates is not nationally representative. §5 quantifies this year by year.

Dates still in the future are covered by run 5 (§2), which harvested ESA's own 2027 calendar. They
are published values, not observations of measured events, and should be cited that way.

---

## 5. Row counts, and a city roster that is not stable

Row counts per date are constant **within** a year and change **between** years, because ESA's
city list itself changed:

| Year | Places per day (typical) | Rows in year | Dates in year |
|---|---|---|---|
| 2022, January only | 79 | 2,449 | 31 |
| 2022, February–December | **1** | 334 | 334 |
| 2023 | **81** | 29,565 | 365 |
| 2024 | 79 | 28,914 | 366 |
| 2025 | 78 | 28,469 | 365 |
| 2026 | 78 | 28,468 | 365 |
| 2027 | 78 | 28,470 | 365 |

Total: **146,669 rows** over **2,191 dates**. The per-year counts are exact multiples of the
roster size except where ESA itself omitted a city-day: 2025 is short by exactly one row
(2025-03-30, كاترين) and 2026 by exactly two (2026-03-20 and 2026-05-26, مدينة 15 مايو) — all
three accounted for in §6.

The row-per-date distribution makes the shape concrete:

| Rows on the date | Number of dates | Explanation |
|---|---|---|
| 1 | 334 | every date 2022-02-01 → 2022-12-31, Menouf only (§5.1) |
| 77 | 3 | the three city-day omissions (§6) |
| 78 | 1,092 | the 2025–2027 norm |
| 79 | 397 | 2024 plus January 2022 |
| 81 | 365 | all of 2023 |

The four roster changes, in order:

| Change | Cities | Effect |
|---|---|---|
| 2023-01-01 | **+ أبو تشت**, **+ مدينة 15 مايو** | 79 → 81 |
| 2024-01-01 | **− أبو تشت**, **− ديرب نجم**, **− منوف**, **+ سمالوط** | 81 → 79 |
| 2025-01-01 | **− سمالوط** | 79 → 78 |
| — | 2025, 2026 and 2027 rosters otherwise identical | 78 |

Four places therefore have partial histories and must not be used as continuous series:

| City | Present | Rows |
|---|---|---|
| ديرب نجم | 2022-01-01 → 2023-12-31 | 396 |
| منوف | 2022-01-01 → 2023-12-31 | 730 |
| ابو تشت | 2023-01-01 → 2023-12-31 | 365 |
| سمالوط | 2024-01-01 → 2024-12-31 | 366 |

**This roster churn is itself a finding.** Any published statement of the form "ESA publishes 82
cities" is only true as a union over time; on any single day the number is 1, 77, 78, 79 or 81.

### 5.1 The 2022 anomaly, now explained

From February to December 2022 the archive holds **one row per day**, not 79. That was the single
unresolved question in an earlier version of this project's notes ("which city is it?").

**The answer: منوف (Menouf, Menoufia governorate), all 334 days.**

**Verified live on 2026-12-13**, by re-asking the site for three dates and counting what it
returns (`scripts/probe_2022_rows.mjs`, the harvest's own client, all-cities selection):

| Date requested | Rows returned by the live site today | Distinct cities |
|---|---|---|
| 2022-01-15 | 79 | 79 (`القاهرة` … `ديرب نجم`) |
| 2022-06-15 | **1** | 1 (`منوف`) |
| 2022-11-20 | **1** | 1 (`منوف`) |
| 2023-06-15 | 81 | 81 (`القاهرة` … `ابو تشت`) |

So this is **not a harvesting artifact and not a default-selection bug**: ESA's own calendar, asked
today for any date between February and December 2022, answers with a single row for Menouf.
January 2022 (79 rows) and 2023 onward are normal. The most economical reading is that ESA's
back-office only ever loaded one city's data for those eleven months; whatever the cause, the
limitation is on their side and the archive reproduces it exactly.

Practical consequence: **the 334 rows of 2022-02 → 2022-12 are valid observations of Menouf and
nothing else.** They are present in `observations` and are excluded from the era-by-era
reconstruction. They must not be read as "Egypt 2022".

---

## 6. The three real holes: city-days that ESA itself omitted

Three dates in the archive carry **77** rows instead of the expected 78. Cross-joining every
date against the full roster isolates exactly which place is missing each time:

| Date | Missing place | Rows that day |
|---|---|---|
| 2025-03-30 | كاترين (St Catherine) | 77 |
| 2026-03-20 | مدينة 15 مايو | 77 |
| 2026-05-26 | مدينة 15 مايو | 77 |

In each case the page is well-formed and complete for the other 77 places: this is an omission on
ESA's side, not a truncated download. Nothing was silently interpolated — the archive simply has
no row, and any consumer that pivots to a full 78-city grid must carry `NULL` for those three
cells. `مدينة 15 مايو` disappears on those two 2026 dates and returns afterwards; it was
introduced on 2023-01-01, so its presence elsewhere in 2026 is normal.

No other date/place combination is missing anywhere in the archive.

---

## 7. Integrity checks performed

| # | Check | Method | Result |
|---|---|---|---|
| 1 | Completeness | calendar arithmetic over the export | **2,191 / 2,191 dates = 100.00 %** |
| 2 | Duplicates | `group by date, city_key having count(*) > 1` | 0 |
| 3 | Null times | `where fajr is null or … or isha is null` | 0 rows |
| 4 | Range sanity | every time parses as `HH:MM` with `00 ≤ HH ≤ 23`, `00 ≤ MM ≤ 59` | all 146,669 rows |
| 5 | **Live re-fetch** of the disputed period | 24 dates × 81 cities, 2023-05 → 2023-12 | **1,944 / 1,944 rows identical, 0 cells differ** |
| 6 | **Print vs web** cross-check | hand-read printed Ramadan sheet vs archive, 29 days × 6 times | **174 / 174 identical** |
| 7 | Independent republication | Dar al-Ifta's own prayer widget vs archive | **20 / 20 snapshots identical** |
| 8 | **Row-invariant scan** | 146,669 rows tested for NOON/TWILIGHT/ORDER violations | **31 failing rows (36 violations), 23 cities** |
| 9 | **Dhuhr = solar noon** | 28,470 Dhuhr values vs the midpoint of sunrise and sunset | mean **0.0 min**, median 0.0, max \|dev\| **1** min |

Checks 5–8 are the important ones, because they test the archive against a **second, independent
copy** of the same data rather than against itself:

- **Check 5** exists because the archive records an eight-month period in which 16 cities carry
  coordinates that are wrong by up to 16 minutes. A suspicious reader is right to ask whether the
  *archive* is broken rather than *ESA*. Re-downloading 1,944 live rows and comparing cell by cell
  proves the wrong values are still served by the live site today: the archive is faithful.
- **Check 6** compares the database against ESA's **printed** artifact (a scanned fasting sheet),
  i.e. against a different production pipeline. 174/174 identical means print and web come out of
  the same computation. Details in `reverse-engineering.md` §9.
- **Check 7** compares the database against a government *republisher* (Dar al-Ifta, Egypt's
  official fatwa authority), which many people believe publishes different times. It does not.
  Details in [`dar-alifta.md`](dar-alifta.md).
- **Check 8** is the only check that targets ESA's *internal* arithmetic rather than agreement
  with a copy. It scans all 146,669 rows for physical impossibility — a noon earlier than
  sunrise, twilight inverted, times out of order. Exactly 31 rows fail (36 violations across 25
  NOON, 7 TWILIGHT and 4 ORDER instances), in 23 cities, concentrated in 2023 (26 rows) and 2024
  (5). 18 of the 25 NOON failures fall on a single date, 2023-06-06. That is a failure rate of
  **0.021 %**. These are ESA's own served values, reproduced faithfully; they are the reason a
  perfect reconstruction cannot exist.
- **Check 9** confirms the Dhuhr definition directly: across all 28,470 values the published
  Dhuhr equals the solar-noon midpoint of sunrise and sunset with mean deviation **0.0 min** and
  a maximum of one minute either way; all 78 per-city medians are exactly 0. Fridays are
  indistinguishable from other days (mean 0.004 vs 0.0), so no Jumu'ah adjustment is applied.
  Details in `reverse-engineering.md` §12.10.

---

## 8. What this archive does **not** contain

Stated plainly, so no reader over-claims on its behalf:

1. **No live-harvested times before 2022-01-01 or after 2027-12-31.** ESA's site serves the
   current year plus its own archive; the harvest was bounded at 2022 deliberately. Everything
   inside that window is first-hand from ESA. The 2027 rows are ESA's *published forward
   calendar*, harvested on 2026-12-16 — real server output, but for dates that had not yet
   occurred, so they are the least stable part of the archive.
2. **No `Imsak` (إمساك) or `Suhoor` (سحور).** The website never publishes them. They exist only
   on the printed Ramadan sheet, which was read separately for Cairo 1447 (see
   `reverse-engineering.md` §9 and `data/emskaya_1447_cairo.json`).
3. **No second-by-second precision.** ESA publishes whole minutes; that is the resolution of the
   entire dataset and the reason exact-match percentages cap out (see
   `reverse-engineering.md` §6).
4. **No coordinates.** ESA publishes times, not the latitude/longitude it used. Coordinates in
   this project were *inverted from the times*; they are estimates, and `reverse-engineering.md`
   §3 says how good they are.
5. **No source of arbitration for the 2023 incident.** The archive can prove what ESA published;
   it cannot prove what ESA *intended*. The 2024 correction is the closest thing to an admission.
6. **Images are not stored.** The daily image channel (`/monthly/Y/M/D.jpg`) was reverse-engineered
   and is used only as a fallback check; its JPEG `Last-Modified` headers are what revealed ESA's
   publication schedule, but the bitmaps themselves are not in the database.
7. **No usable Hijri column.** See §3.3. The Gregorian `date` is the only reliable key.

---

## 9. Verdict

| Question | Answer |
|---|---|
| Is the archive complete? | **Yes** — 2,191 of 2,191 dates, zero HTTP errors, zero empty pages; one 334-date stretch is single-city (§4, §5.1) |
| Is it a faithful copy of the live site? | **Yes** — 1,944 live rows re-fetched, 0 cells differ |
| Does it agree with ESA's printed output? | **Yes** — 174 / 174 printed values identical |
| Does it agree with Dar al-Ifta? | **Yes** — 20 / 20 snapshots identical (because Dar al-Ifta republishes ESA) |
| Are there holes? | **Three city-days**, all identified in §6; no missing dates |
| Are there duplicates or nulls? | **None** |
| Are the 2023 wrong values a scraping bug? | **No** — they are served live today |
| Does ESA's own output violate its own astronomy? | **31 rows of 146,669 (0.021 %)** — its served values, not an archive defect |
| Is the city list stable? | **No** — four roster changes; see §5 |
| Is any of it modelled rather than observed? | **No** — all 146,669 rows are ESA server output |

The archive is fit for the purpose it was built for: measuring how well ESA's published output can
be reproduced from first principles, and holding third-party claims of "100 % match" to account.

---

## 10. How to verify any of this

```powershell
cd scripts

# coverage, duplicates
node q.mjs "select count(distinct date) d, count(*) n from observations"
node q.mjs "select date, city_key, count(*) c from observations group by 1,2 having c>1"

# the three real holes
node q.mjs "select date, rows from days where rows < 78"

# run-by-run provenance
node q.mjs "select id, started_at, note, stats from runs order by id"

# one record, with its raw server text
node q.mjs "select * from observations where date='2026-12-06' and city_key='القاهرة'"

# re-download 24 days of the disputed 2023 period and diff against the archive
node qc_refetch.mjs

# row-invariant scan and the Dhuhr = solar-noon check (Python)
python -X utf8 ../collab/arena/scripts/x2_invariants.py
python -X utf8 ../collab/qwen/scripts/x2_dhuhr_midpoint.py
```

`q.mjs` is a one-line SQLite query runner (`node q.mjs "<sql>"`). `qc_refetch.mjs` re-walks the
live site with the calendar postback and prints a pass/fail table; it takes about 20 seconds and
makes 61 HTTP requests. The two Python checks read the tracked CSV export directly and need
`PYTHONUTF8=1` on Windows because of the Arabic city keys.

---

## 11. What we thought, what changed, and why

This report has now described the archive as **one uninterrupted harvest of 2,191 dates**. Version
1.1 of this report described it as **two blocks, one harvested and one computed**, resting on
1,804 dates and 2,169 overall. The difference is not a change of mind about what the data is; it
is that v1.1 was written at a moment when the export genuinely stopped earlier, and then was left
unrevised while two more harvest runs landed. Separately, and more seriously, v1.1 attributed the
2027 rows to a *computed model* when in fact they had already been downloaded from ESA's site
four days before v1.1 was written. That second error was wrong at authoring time, not merely
outdated, and it is retracted outright: **no row in this archive is modelled.** Every one of the
146,669 rows is ESA server output with its raw Arabic string preserved.

Two smaller corrections follow from the same re-derivation. The 22 days from 2026-12-10 to
2026-12-31 were genuinely absent when v1.1 was written and were closed by run 6 on 2026-12-17, so
the "hole" was real and is now gone. And the harvest is six runs over eleven days, not four runs
over two days, which is why the report's provenance section is now a table rather than a
sentence.

The dated trail:

| Version | Date | Claim | Status after audit | Why it changed |
|---|---|---|---|---|
| v1.1 | 2026-12-19 | 144,953 rows / 2,169 dates | **Accurate at authoring time** | The export at commits `59c97e1` and `f5d4a00` really did hold 144,953 rows over 2,169 dates |
| v1.1 | 2026-12-19 | 22-day hole, 2026-12-10 → 2026-12-31 | **Accurate at authoring time** | Run 6 on 2026-12-17 closed it; 2026-12-10 is absent from the pre-run-6 export |
| v1.1 | 2026-12-19 | 116,483 harvested rows over 1,804 dates | **Accurate, now incomplete** | Runs 5 and 6 added 30,186 rows over 387 dates |
| v1.1 | 2026-12-19 | "2 providers" (`esa_daily` + computed 2027) | **Wrong at authoring time** | The 2027 rows were harvested on 2026-12-16 and already carried `esa_daily` and real `raw_times` |
| v1.1 | 2026-12-19 | 2027 rows are predictions from identified parameters | **Retracted** | They are ESA's published forward calendar, served from their own page |
| v1.1 | 2026-12-19 | Hijri regime switch "between 2025-02-12 and 2026-12-07" | **Imprecise** | The switch is exactly at 2025-12-31 / 2026-01-01; 2026 and 2027 each hold 365 distinct labels over 365 dates |
| v1.2 | 2026-12-22 | 146,669 rows / 2,191 dates / 1 provider | **Verified** | `runs`, `days` and `observations` reconcile exactly, run by run (§2) |
| v1.2 | 2026-12-22 | 100.00 % date coverage, no absent days | **Verified** | Calendar arithmetic over all 2,191 days |
| v1.2 | 2026-12-22 | 31 invariant failures across 146,669 rows | **Verified** | Canonical scanner `collab/arena/scripts/x2_invariants.py` |

What v1.1 got right and v1.2 keeps unchanged: the record anatomy and the `raw_times` rationale,
the `city_label`/`city_key` split, the Menouf explanation, the three city-day omissions, the
live-refetch and print cross-checks, and the verdict that a perfect reconstruction cannot exist.
The 31-row invariant figure was already correct in v1.1 and is unchanged — only the denominator
it is quoted against has moved.

For the record, since it is the kind of number that gets quoted out of context: the 2027 Dhuhr
check in §7 covers 28,470 values, and the invariant scan covers the full 146,669. Neither is a
sample.

*2026-12-24 — no data-quality claim in this report changed, and the table above is unchanged.*
Two registry files were added beside the reports: `claims.md`, which states what the project
asserts and what would falsify it, and `sources-registry.md`, which lists the outside material
that was examined and deliberately not incorporated. Neither carries a number this report is
responsible for. Recorded here because the absence of a §11 entry is itself information: this
report was not touched on 2026-12-24, so nothing in it is being revised.

*2026-12-24 (later the same day) — workbook reproducibility and its CI guard.* No data-quality
claim changed and the table above is unchanged. The six Excel workbooks in `data/workbooks/`
were found to drift byte-wise between identical rebuilds, solely because openpyxl 3.1.5 stamps
`dcterms:modified` in `docProps/core.xml` with the build clock (and zip entries carry local
timestamps). Both are now pinned after save — the timestamp to the archive's own last-write
instant, the zip entries to a fixed 1980-01-01 stamp — and two full six-year rebuilds produced
six identical sha256s (0 of 6 differing). The checksum block on `downloads.md` was refreshed
to those bytes. A new guard, `scripts/check_workbooks.py`, runs in the `verify` workflow:
it rebuilds all six workbooks into a scratch directory, compares them byte for byte with the
committed files, and prints a per-sheet cell diff on drift. It fails the build only when the
export still matches `observations.sha256`; if a harvest has changed the export the guard
downgrades to a warning, because stale workbooks after a real harvest are expected rather than
a contradiction.

*2026-12-24 (same day, after the first CI run of the guard).* The guard's first
run on the Linux runner failed with the digest still pinned and all six files
rebuilding: the only differing cell in each workbook was the Read Me provenance
line, which quoted the SQLite file's byte size — platform-dependent for the same
rows (61,898,752 bytes on Windows, 60,522,496 on the runner). The byte count was
removed from that line (row count and date span remain, computed from the rows),
the six workbooks were rebuilt, and the checksum block on `downloads.md` was
refreshed to the new bytes. No data-quality claim changed and the table above is
unchanged. A second CI run then showed the remaining byte difference was entirely
in the compressed container: with the byte-size cell gone, the guard's cell diff
was empty and every uncompressed zip part was identical, while the file bytes
still differed because the Linux runner's zlib compresses the same XML
differently from Windows zlib. The guard now passes a rebuild when all
uncompressed parts are identical and fails only on a differing part or cell;
the Downloads page wording was narrowed accordingly (byte-identical on the same
platform, content-identical across platforms). Workbook content and checksums
did not change.


*2026-12-25 — documentation and website release candidate (PR #1).* No archive
rows, source captures, row counts, coverage figures, or invariant results changed
in this pass. The public-facing documentation was aligned with the final v2.1
validation history: 2027 was excluded from numerical parameter fitting but was
consulted once during D-030 Asr method selection, so its v2.1 score is forward
validation, not a blind test; 2028 is the next untouched calendar. The same PR
adds the English/Arabic site foundation and locally hosted fonts. These are
reader-facing changes only; this QC report's measurements and verdict are
unchanged. The PR is still a draft pending final browser review and merge.


*2026-12-25 (later the same day) — browser visual review of PR #1.* The rebuilt
site was inspected in headless Chrome at 1280 px, 768 px, 375 px and 200 % zoom
on English and Arabic home, claims and downloads routes. No archive measurement
changed. Four reader-facing defects were fixed: Just the Docs' off-left skip
link produced a 999 px horizontal scroll band on every RTL page (now mirrored
to the right edge with the focused link visible); the theme's 14 px mobile root
made body copy and tables as small as 10.5 px (restored to a 16 px root with
14 px table cells); the shared English footer sentence was not direction-isolated
on Arabic pages; and the font folder README was published as a sidebar page
(now excluded, with the fonts and OFL licences still served). The English search
placeholder was shortened to match the site title. Post-fix checks show zero
horizontal overflow, zero broken internal links, locally loaded Inter/Vazirmatn
fonts, visible keyboard focus, and all English/Arabic routes rendering.


*2026-12-25 (release record) — PR #1 merged and deployed.* No archive rows,
measurements, model numbers or workbook contents changed. The visual-QA fixes
were pushed as commit `7f4d253` (PR verification runs 51781897167 and
51781904346 passed), and PR #1 was squash-merged into `main` as **`72814b7`**
(`Improve research site design and prepare Arabic layout (#1)`). The post-merge
`verify` workflow run `51783712383` passed every gate — export/database
round-trip, workbook rebuild guard, v2.1 and v1 model checks, NREL SPA
reference, Jekyll build and clean working tree — and the Pages workflow run
`51784625162` deployed the site at **https://abdo2048.github.io/testing1/**.
A repeat browser check against the live site deployed from `72814b7` (23
page/viewport combinations on English and Arabic home, claims and downloads
routes at desktop, tablet, mobile and 200 % zoom) found zero horizontal
overflow, zero failed resources, local fonts loaded, working keyboard skip-link
in RTL, and the six Downloads checksums matching the committed workbooks. The
later documentation-only commit `8115dce` was verified by workflow run
`51790408133`, deployed by Pages run `51792041033`, and checked on the live
`/reports/` page (HTTP 200 with the updated wording); the full 23-combination
browser pass was not repeated for that documentation-only change. The `/ar/...`
pages remain pending-translation placeholders; real Arabic report prose has not
been written yet. The earlier 2026-12-25 entries above accurately record the
pre-merge draft state and are left as written.

*2026-12-25 (documentation sync).* A review of the live release found that the
executive summary and `reports/README.md` still described the ~8-second
afternoon bias as an open limit even though D-027 and `FINDINGS.md` §12.16
withdrew it. Both public summaries now record the withdrawal and leave only
the unexplained eastward coordinate offset open; the detailed report and
historical entries are unchanged. The scoring-table label was changed to
**historical sample (period-specific city coordinates)**, with “coordinate era”
defined as a per-city stable period and a note that boundaries can differ by
city. No archive row, measurement, model number, workbook or code changed;
the site was rebuilt from the edited documentation.
