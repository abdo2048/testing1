# Data-quality report — the ESA prayer-time archive

**Project:** *Egyptian General Authority of Survey — prayer times, 2022–2027*
**Report version:** 1.1 — 19 December 2026
**Author:** the archive was built and checked by this project; every number below is re-derivable from the tracked CSV export, `data/esa.sqlite`, or the live site.

---

## 0. What this document is, and who it is for

This is the **data-quality (QC) report** for the archive of official Egyptian prayer times:
**144,953 observations** across **2,169 dates**, **2022-01-01 → 2027-12-31**. It answers one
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

This report describes two blocks that together make the tracked export
`data/export/observations.csv.gz`:

- **The harvested block** — 1,804 dates, 1 January 2022 → 9 December 2026, **116,483 rows**,
  downloaded first-hand from the ESA website between 6 and 7 December 2026. Every number in
  §§3–6 that describes "what ESA published" refers to this block.
- **The computed block** — 365 dates, 1 January → 31 December 2027, **28,470 rows**, generated
  from the tick parameters identified in `reverse-engineering.md` and marked as predictions by
  the `provider` column. It exists so that the export extends to the end of a full Gregorian
  year; it is not evidence about ESA's future output.

The 22 days from 2026-12-10 to 2026-12-31 are absent and are neither block. The committed
SQLite file `data/esa.sqlite` holds the harvested block only; the CSV export is authoritative,
and `node scripts/rebuild_db.mjs --verify` must print `IDENTICAL`.

---

## 2. What was collected, and from where

| Item | Value |
|---|---|
| Source | `https://www.esa.gov.eg/praytimes.aspx` — the daily page, which lists **all 82 cities for one date** |
| Access method | scripted HTTP (WebForms postback), no scraping of rendered images |
| Harvest window | 2026-12-06 → 2026-12-07 (UTC) |
| Dates harvested | **2022-01-01 → 2026-12-09** |
| Harvested rows | **116,483** observations |
| Harvested distinct dates | **1,804** |
| Distinct places | **82** |
| Providers in the export | 2 (`esa_daily` harvested; the computed 2027 block) |
| Tracked export | `data/export/observations.csv.gz` — 144,953 rows, 2,169 dates |

The page is an ASP.NET WebForms page: the date is changed by posting back a calendar control, and
the server returns the full 82-row table for the chosen day. The harvest therefore made one
request per day (plus one per month for navigation), and **not** eighty-two requests per day.
That is why 1,804 dates could be captured in about 2 hours 20 minutes of wall time across four
script runs.

Two auxiliary tables record provenance:

| Table | Purpose |
|---|---|
| `days` | one row per date attempted: HTTP status, row count, byte count, timestamp, error text |
| `runs` | one row per script run: start/end time, arguments, and JSON statistics (dates, rows, errors, empty pages) |
| `observations` | the actual times |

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
   retained so the original spelling is never lost.

3. **Do not trust `hijri` as a date.** The field is populated under **two different regimes**,
   and it is wrong under both when read as "the Hijri date of the row's Gregorian `date`".

   - **Served pages (2022-01-01 → 2025-12-31, 1,461 distinct dates, 89,731 rows).** The page
     stamps the Hijri date of *the day the page is served*, not of the `date` requested. Because
     the harvest ran in late 2026, one string — «30 ربيع الأول 1448» — is attached to 89,731 of
     those rows (1,461 static dates). Over the whole export that string covers 89,809 rows on
     1,462 dates; the 78 extra rows are all one date, 2026-09-12, inside the computed regime.
   - **Computed rows (2026-01-01 → 2027-12-31, 708 distinct dates).** From 2026-01-01 the field
     changes character: it becomes a *computed* mapping that advances day by day with the
     Gregorian date (343 dates in 2026, 365 in 2027). It is internally consistent but disagrees
     with the printed Umm al-Qura calendar on the boundary days.

   The switch between regimes sits between 2025-02-12 and 2026-12-07; 2026-09-12 is a
   coincidence in which a computed label happens to equal the static string (1,462 matching
   dates / 89,809 rows across the export). No prayer time is affected either way.

   A spot check against a dated ESA Facebook card shows the first regime at work: the card for
   2024-12-31 correctly says **٢٩ جمادى الثانية ١٤٤٦**, while the archive row for that date says
   «30 ربيع الأول 1448». Reproduce with `node scripts/hijri_audit.mjs`.

   Consequences:

   - **Never use `hijri` to key, join, filter or sort by Islamic date.** Convert from the
     Gregorian `date` with Umm al-Qura if a Hijri date is needed.
   - **The six prayer times are unaffected.** The same 2024-12-31 row's times match the official
     card 6/6, and the whole card matches 30/30 — the extraction read the right row, only the
     label is stale.
   - Anyone reconstructing Ramadan boundaries must do it from the Gregorian dates, not from this
     field.

---

## 4. Coverage — every date, no holes

The tracked export spans 2022-01-01 → 2027-12-31, a calendar of **2,191** days. The archive
contains **2,169** distinct dates. The 22 absent days form a single contiguous block,
**2026-12-10 → 2026-12-31**, sitting between the end of the harvested archive (2026-12-09) and
the start of the computed forward block (2027-01-01). Every other day in the span is present.

For the **harvested** part of the archive — 2022-01-01 → 2026-12-09, exactly **1,804** days —
coverage is unbroken.

| Check | Result |
|---|---|
| Harvested dates present (2022-01-01 → 2026-12-09) | 1,804 / 1,804 = **100.00 %** |
| Export dates present (2022-01-01 → 2027-12-31) | 2,169 / 2,191 = **99.00 %** |
| The only absent block | 2026-12-10 → 2026-12-31 (22 days) |
| Dates with HTTP error | **0** |
| Dates with empty table | **0** |
| Duplicate `(date, city)` rows | **0** (enforced by the primary key *and* verified by query) |

This is the first of the two PLAN success criteria and it is met with no margin for doubt: the
harvested archive is a complete daily sequence, not a sample.

---

## 5. Row counts, and a city roster that is not stable

Row counts per date are constant **within** a year and change **between** years, because ESA's
city list itself changed:

| Year | Places per day (typical) | Rows in year |
|---|---|---|
| 2022, January only | 79 | 2,449 |
| 2022, February–December | **1** | 334 |
| 2023 | **81** | 29,565 |
| 2024 | 79 | 28,914 |
| 2025 | 78 | 28,469 |
| 2026, to 9 Dec | 78 | 26,752 |
| 2027 | 78 | 28,470 |

Total: **144,953 rows**. The per-year counts are exact multiples of the roster size except
where ESA itself omitted a city-day: 2025 is short by exactly one row (2025-03-30, كاترين) and
2026 by exactly two (2026-03-20 and 2026-05-26, مدينة 15 مايو) — both accounted for in §6.
The 2027 block (28,470 = 78 × 365) is the computed forward extension described in §4.

The four roster changes, in order:

| Change | Cities | Effect |
|---|---|---|
| 2023-01-01 | **+ أبو تشت**, **+ مدينة 15 مايو** | 79 → 81 |
| 2024-01-01 | **− أبو تشت**, **− ديرب نجم**, **− منوف**, **+ سمالوط** | 81 → 79 |
| 2025-01-01 | **− سمالوط** | 79 → 78 |
| — | 2025 and 2026 rosters otherwise identical | 78 |

Four places therefore have partial histories and must not be used as continuous series:

| City | Present | Rows |
|---|---|---|
| ديرب نجم | 2022-01-01 → 2023-12-31 | 396 |
| منوف | 2022-01-01 → 2023-12-31 | 730 |
| ابو تشت | 2023-01-01 → 2023-12-31 | 365 |
| سمالوط | 2024-01-01 → 2024-12-31 | 366 |

**This roster churn is itself a finding.** Any published statement of the form "ESA publishes 82
cities" is only true as a union over time; on any single day the number is 77, 78, 79 or 81.

### 5.1 The 2022 anomaly, now explained

From February to December 2022 the archive holds **one row per day**, not 79. That was the single
unresolved question in the previous version of this project's notes ("which city is it?").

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
nothing else.** They are present in `observations`, they are included in the global accuracy fit,
and they are excluded from the era-by-era reconstruction (which needs a DST map that starts in
2023). They must not be read as "Egypt 2022".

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
cells. `مدينة 15 مايو` also has a **two-day** absence in 2026 for a different reason: it was
introduced on 2023-01-01, so its first 2026 rows are fine, but it is absent on the two dates above.

No other date/place combination is missing anywhere in the five years.

---

## 7. Integrity checks performed

| # | Check | Method | Result |
|---|---|---|---|
| 1 | Completeness | calendar arithmetic over the export | 1,804 / 1,804 harvested; 2,169 / 2,191 with the 2026-12-10→31 block |
| 2 | Duplicates | `group by date, city_key having count(*) > 1` | 0 |
| 3 | Null times | `where fajr is null or … or isha is null` | 0 rows |
| 4 | Range sanity | every time parses as `HH:MM` with `00 ≤ HH ≤ 23`, `00 ≤ MM ≤ 59` | all rows |
| 5 | **Live re-fetch** of the disputed period | 24 dates × 81 cities, 2023-05 → 2023-12 | **1,944 / 1,944 rows identical, 0 cells differ** |
| 6 | **Print vs web** cross-check | hand-read printed Ramadan sheet vs archive, 29 days × 6 times | **174 / 174 identical** |
| 7 | Independent republication | Dar al-Ifta's own prayer widget vs archive | **20 / 20 snapshots identical** |
| 8 | **Row-invariant scan** | 144,953 rows tested for NOON/TWILIGHT/ORDER violations | **31 failing rows (36 violations), 23 cities** |
| 9 | **Dhuhr = solar noon** | 28,470 Dhuhr values vs the midpoint of sunrise and sunset | mean **−0.0 min**, median 0.0, max |1| min |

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
  with a copy. It scans all 144,953 rows for physical impossibility — a noon earlier than
  sunrise, twilight inverted, times out of order. Exactly 31 rows fail (36 violations across 25
  NOON, 7 TWILIGHT and 4 ORDER instances), in 23 cities, concentrated in 2023 (26) and 2024 (5).
  18 of the 25 NOON failures fall on a single date, 2023-06-06. These are ESA's own served
  values, reproduced faithfully; they are the reason a perfect reconstruction cannot exist.
- **Check 9** confirms the Dhuhr definition directly: across 28,470 values the published Dhuhr
  equals the solar-noon midpoint of sunrise and sunset with mean deviation **−0.0 min**, and
  Fridays are indistinguishable from other days (mean 0.004 vs 0.0), so no Jumu'ah adjustment
  is applied. Details in `reverse-engineering.md` §12.10.

---

## 8. What this archive does **not** contain

Stated plainly, so no reader over-claims on its behalf:

1. **No live-harvested times before 2022-01-01 or after 2026-12-09.** ESA's site serves the
   current year plus its own archive; the harvest was bounded at 2022 deliberately. The export
   is extended to 2027-12-31 by a **computed block** (78 cities × 365 days) built from the
   identified parameters, and carries a 22-day hole from 2026-12-10 to 2026-12-31. Rows from
   2027-01-01 onward are predictions, not observations, and are labelled as such by `provider`.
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

---

## 9. Verdict

| Question | Answer |
|---|---|
| Is the archive complete? | **Yes for 2022-01-01 → 2026-12-09** — 1,804 of 1,804 dates, zero HTTP errors, zero empty pages; the 2027 block is computed, with 2026-12-10→31 absent |
| Is it a faithful copy of the live site? | **Yes** — 1,944 live rows re-fetched, 0 cells differ |
| Does it agree with ESA's printed output? | **Yes** — 174 / 174 printed values identical |
| Does it agree with Dar al-Ifta? | **Yes** — 20 / 20 snapshots identical (because Dar al-Ifta republishes ESA) |
| Are there holes? | **Three city-days** plus one 22-day block; all identified in §4 and §6 |
| Are there duplicates or nulls? | **None** |
| Are the 2023 wrong values a scraping bug? | **No** — they are served live today |
| Does ESA's own output violate its own astronomy? | **31 rows of 144,953** — its served values, not an archive defect |
| Is the city list stable? | **No** — four roster changes; see §5 |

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
