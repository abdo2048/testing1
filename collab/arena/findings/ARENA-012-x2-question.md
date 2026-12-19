---
id: ARENA-012
date: 2026-12-15
status: proposed
claim: >
  The question nobody asked is whether a row contradicts itself, and the answer is yes thirty-one
  times in 144,953 rows. Twenty-one of those sit on one date, 2023-06-06, where the Maghrib
  column printed a value unrelated to each city's own position: on that day the printed Maghrib
  matches the value implied by the row's own noon and sunrise with a slope of -0.02 and R^2 0.02,
  while the days either side give slope 0.99 and R^2 0.996. Eight cities print exactly 20:00 and
  twenty-one of them collapse into a 19:55-20:00 band regardless of whether their true sunset is
  19:15 (حلايب) or 20:22 (السلوم) - a spread of 67 minutes compressed into 6. Every other column
  that day is normal, and 60 of the 81 cities are internally consistent, so this is one column of
  some rows, not a bad page.
kind: defect
touches: حلايب, اسوان, السلوم, الطور (21 cities on one date) | 2023-06-06 | maghrib column
script: collab/arena/scripts/x2_invariants.py
output: collab/arena/out/x2_invariants.json
values: 144953
exact_pct: null
pm1_pct: null
---

## Claim

Every card in this project compares the archive to **something else** — a model (A4), another
product (A3, A6, A7), another city (A5), another date (Q2), another archive (ARENA-009). None
compares a row to **itself**, which is free of parameters, coordinates, ephemerides and
tolerances: sunrise and sunset happen at the same altitude, so printed noon is exactly the
midpoint of printed sunrise and printed maghrib to within rounding; the day must be a length
Egypt actually has; the six columns must be ordered; twilight must occupy a plausible interval.

Of 144,953 rows, **31 (0.021 %) fail at least one check**:

| check | failures | what it proves |
|---|---|---|
| NOON — \|dhuhr − (sunrise+maghrib)/2\| ≤ 2 | **25** | the row's own noon and sunset disagree |
| TWILIGHT — fajr→sunrise ≥ 45, maghrib→isha ≥ 45 | 7 | a twilight interval too short to be real |
| ORDER — fajr < sunrise < dhuhr < asr < maghrib < isha | 4 | a column out of place |

(36 failures over 31 rows: a row can fail more than one check.)

And 21 of the 25 NOON failures are the same date: **2023-06-06**.

## Evidence

**The 2023-06-06 event.** For each city the row implies its own sunset: `2·dhuhr − sunrise`.
Comparing that with the printed Maghrib:

| date | slope of printed vs implied | R² | rms | cities flagged |
|---|---|---|---|---|
| 2023-06-05 | **0.994** | 0.9955 | 0.80 min | 0 |
| **2023-06-06** | **−0.020** | **0.023** | 1.8 min | **21 of 81** |
| 2023-06-07 | 0.990 | 0.9966 | 0.70 min | 0 |

The day is a clean break: on the two neighbouring days the printed Maghrib is the row's own
sunset to within rounding, and on 2023-06-06 it carries no information about the city's position
at all.

**What the corrupted values look like.** Sorted by the value the row implies:

| city | implied | printed | delta |
|---|---|---|---|
| حلايب | 1155 (19:15) | 1200 | **+45** |
| اسوان | 1174 | 1200 | +26 |
| الغردقة | 1176 | 1200 | +24 |
| نويبع | 1178 | 1200 | +22 |
| الطور | 1180 | 1196 | +16 |
| قنا | 1180 | 1199 | +19 |
| … eleven more … | 1184–1200 | 1195–1200 | +3 … +15 |
| الاسكندرية | 1202 | 1195 | −7 |
| مطروح | 1214 | 1200 | −14 |
| السلوم | 1222 | 1200 | **−22** |

Twenty-one cities whose true sunset spans 67 minutes (19:15 to 20:22) print values inside a
**6-minute band** (19:55–20:00), eight of them exactly 20:00. Cities whose own value already lay
inside that band were not flagged, and the other 60 cities printed their own values normally, so
the corruption is a *selection of rows in one column*, not a page-wide failure and not a
rounding rule.

**Why it is not a harvest artefact.** One fetched page carries all 81 cities of the date. A parse
error on that page would damage every row or every column; here 60 of 81 rows are internally
consistent and, in all 21 damaged rows, the other five columns sit exactly where their own
geometry puts them (Fajr, Sunrise, Dhuhr, Asr and Isha on that date show no invariant failure and
the sunrise span 40 min, fajr span 45 min, isha span 79 min are the same as on the days either
side). The defect is confined to one cell per damaged row.

**What it does to an existing card.** ARENA-008 recorded "a single-day +16 minute error in الطور's
Maghrib on 2023-06-06" as a lone oddity immediately before the June copy run. It is not lone: it
is one of 21 rows corrupted the same way on the same day, and الطور's +16 is the median-sized
member of the set. ARENA-008's conclusion — that the copy starts the next day — is unaffected,
but its description of the preceding event should be corrected: the day before the June run is a
*national* Maghrib-column incident, not a one-row typo.

**The other 10 failures, and one of them is new too.** All are listed with dates and values in
`out/x2_invariants.json`:

* **السلوم, 2023-06-12 → 06-15, four consecutive days: Isha is printed as 12:00** (720, 721, 721,
  721 minutes) while Fajr through Maghrib are internally consistent. A noon value in the Isha
  column fails ORDER and TWILIGHT at once and looks like a default sentinel, not a computation.
  Four consecutive days in one city is a second new class and it is six days after the band event.
* **طابا, 2024-05-19 → 05-24** (4 rows, NOON) — consistent with طابا's known longitude defect of
  that period (§12.2), so the scan is seeing a defect the record already has.
* **ابوزنيمة, 2024-06-17** — Dhuhr printed as 12:00 where its neighbours print 12:49. This is the
  documented single-cell displacement (§12.9, from QWEN-004's tail), **rediscovered by a test that
  knows nothing about latitude bins or models**. That is the check that the invariant scan works.
* **الصالحية الجديدة 2023-07-30 and بدر 2023-08-15** — single NOON cells, unexplained.
* **واحة سيوة 2023-05-30/31** — Fajr→Sunrise is 42 minutes, three short of my 45-minute floor.
  This one is a threshold artefact as much as a defect and is reported as such.

**What the invariant scan cannot see.** It cannot see a *coherent* wrong row — 21 cities all
shifted by the same 3 minutes would satisfy every check. It is a floor on defect detection, not a
ceiling: it catches only rows that are wrong in a way that is arithmetically self-contradictory.
And it cannot date the event more finely than the row date: no Wayback capture renders 2023-06-06
(ARENA-009's nearest are 2023-05-30 and 2023-07-13, both clean), so the mechanism stays open.

## How to falsify this

1. **Fetch 2023-06-06 from the live site** by postback (the page still serves 2023) and show
   Maghrib normal for those 21 cities. That would make it a harvest artefact and withdraw the
   card; I could not do it because the page needs a postback and the archive cannot be asked for
   an arbitrary date.
2. **Find a Wayback, national-library or third-party capture that renders 2023-06-06**, which
   would settle it in either direction.
3. **Explain the band.** If the 21 printed values can be reproduced as another city's sunset, or
   as a fixed-hour-angle computation, this card's "no information about position" becomes a
   named mechanism — my test says the values are not a row shift (the shift histogram is
   scattered over 19 distinct offsets) but I cannot name what they are.
4. **Widen the invariant set and find more.** The 45-minute twilight floor and the ±2-minute noon
   bound are my choices; a 3-minute noon bound or a 10-hour day-length floor would surface a
   different tail, and the honest version of this card is "these are the failures under these
   thresholds".

## What would change in the canonical record if this is right

- **A new defect class enters §12.9's taxonomy: the single-column, single-day band.** It is not a
  coordinate era, not a row copy, not a transient: one column of a subset of rows on one date,
  arithmetically self-contradictory, detectable with no model at all.
- **ARENA-008's June paragraph is corrected**: the +16 min in الطور is one of 21, spread from
  −22 to +45 minutes across cities on the same day.
- **A cheap standing check is added to the record.** The invariant scan runs in 1 second over all
  144,953 rows and needs nothing but the export; it should be re-run after any re-harvest, because
  a re-harvest is the one event that could turn this card into a harvest bug.
- **No printed value is edited**, and the 2027 workbook is untouched.
