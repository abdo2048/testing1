---
id: ARENA-007
date: 2026-12-15
status: proposed
claim: >
  Whole-row substitution is a recurring defect, not a 2027 accident: there are three
  instances, not one - الحمام == الفيوم (2027, 365 of 365 days), مرسي مطروح == الاسكندرية
  (Ramadan 1448, 29 of 29 days, from ARENA-006), and كاترين == الطور for 92 days from
  2023-10-01 and again for 91 days from 2024-10-02 - and the full-year sort-and-compare test
  the assignment specifies finds only the first, because two of the three are partial-period
  and invisible to a whole-year comparison. Across 15,330 city-pair tests in six years the
  full-year test returns exactly one exact duplicate, and the run test returns two more.
kind: defect
touches: all cities | 2022-2027 | كاترين, الطور, الحمام, الفيوم
script: collab/arena/scripts/a7_row_duplicates.py
output: collab/arena/out/a7_row_duplicates.json
values: 15330
exact_pct: 0.01
pm1_pct: 0.19
---

## Claim

A7 asked whether whole-row substitution recurs. **It recurs.** Three instances across the
archive, and the method the assignment proposes would have found one of them.

| # | cities | span | shared dates | identical | where it lives |
|---|---|---|---|---|---|
| 1 | الحمام == الفيوم | 2027, full year | 365 | **365** | 2027 daily table |
| 2 | مرسي مطروح == الاسكندرية | Ramadan 1448 | 29 | **29** | printed imsakiyya (from ARENA-006; not in this export) |
| 3 | كاترين == الطور | 2023-10-01 → 12-31 | 92 | **92** | 2023 daily |
| 4 | كاترين == الطور | 2024-10-02 → 12-31 | 91 | **91** | 2024 daily |

Instances 3 and 4 are the same defect in two consecutive years, in the same city pair, in
the same window of the calendar. Instance 2 is outside this export entirely — the live site
carries no Ramadan grid — so "one duplicate in the live archive" and "one duplicate in the
Authority's output" are different counts, and the honest total is **four row-spans in three
distinct city-pairs over two products**.

**The methodological result is the part worth keeping.** The assignment specifies a
sort-and-compare over each city-year: for every city pair, an exact match on all common
dates. That test, run exactly as specified, returns **one** duplicate in 15,330 pairs. It
cannot return instances 3 and 4, because those two city rows are identical for a **quarter**
of the year and different for the rest; a whole-year equality test scores them as "not
duplicates" and moves on. A run-length test finds both immediately. Whoever quoted "2027 is
the only year" from the specification's method would have been wrong by two, and would have
had no way to know.

**`exact_pct: 0.01` and `pm1_pct: 0.19` above are rates over tested pairs, not agreement
rates**: 1 exact duplicate and 29 one-minute-apart pairs in 15,330. They are small because
the archive is mostly clean, which is the finding.

## Evidence

**Coverage.** `data/export/observations.csv.gz`, provider `esa_daily`, every city with at
least 300 published dates in the year: 2022 **1** city, 2023 **81**, 2024 **79**, 2025 **78**,
2026 **78**, 2027 **78**. Because 2022 has one city in the archive, the 2022 row of the table
below carries **0 pairs** — nothing can be tested there and nothing is claimed about it.

| year | cities | pairs tested | exact duplicates | ≤1 min on every day | longest identical run |
|---|---|---|---|---|---|
| 2022 | 1 | **0** | 0 | 0 | — |
| 2023 | 81 | 3,240 | 0 | 0 | **92 days**, الطور / كاترين |
| 2024 | 79 | 3,081 | 0 | 3 | **91 days**, الطور / كاترين |
| 2025 | 78 | 3,003 | 0 | 9 | 11 days, العاشر من رمضان / بدر |
| 2026 | 78 | 3,003 | 0 | 10 | 6 days, العاشر من رمضان / بدر |
| 2027 | 78 | 3,003 | **1** | 7 | 13 days, المحلة الكبري / كفر الشيخ |
| **total** | | **15,330** | **1** | **29** | |

**Why instance 1 is a copy and not a coincidence.** الحمام's and الفيوم's printed rows are
identical on all 365 days and all six prayers, and they are printed on different pages of
the same PDF (الحمام 478–483, الفيوم 66–71). The same pair, year by year, differs on 31/31 shared dates in 2022,
265/365 in 2023, 366/366 in 2024, 365/365 in 2025, 343/343 in 2026 with a maximum difference
of 4–13 minutes — and then **0/365 in 2027**. So the identity is not a standing property of
two neighbouring towns; it is new in the 2027 product.

**Why instances 3 and 4 are a copy and not geometry.** This is the whole difficulty of the
card, because a long run of identical days is exactly what two nearby cities are *expected*
to produce, and the archive contains plenty of those. The discriminator is the model: at
each city's own fitted position, the shared strip is either explained or it is not.

| run | city | rms at its own position | rms at the other city's position |
|---|---|---|---|
| 2023-10-01, 92 days | الطور | **0.616 min** | 1.213 min |
| 2023-10-01, 92 days | كاترين | 1.213 min | **0.616 min** |
| 2024-10-02, 91 days | الطور | **0.564 min** | 1.129 min |
| 2024-10-02, 91 days | كاترين | 1.129 min | **0.564 min** |

The strip fits الطور's own position and does not fit كاترين's, so **كاترين's October-
December rows carry الطور's computation**. The same test applied to the two other long runs
does the opposite and exonerates them: العاشر من رمضان / بدر are 19.6 km apart and the model
predicts sub-half-minute agreement on 261 days of the year (maximum 0.45 min in Oct–Dec), and
المحلة الكبري / كفر الشيخ are 14.4 km apart with 291 such days (maximum 0.37 min). Those runs
are the resolution limit, not defects. الحمام / الفيوم are not in this category at all: their
rows are identical for the *whole* year, which no pair of distinct positions can produce.

**Which numbers are large enough to be safe.** The two cities in instance 3/4 are **47.4 km
apart**, and the model predicts sub-half-minute agreement on **zero days** of the year, with
a maximum Oct–Dec difference of **1.93 min**. Yet the printed values agree exactly, on six
prayers, for 92 and 91 consecutive days. That is not a rounding coincidence at any plausible
confidence: it is a single computation printed under two labels.

**A false start, recorded because it is a trap in this dataset.** My first attempt to locate
instances 3 and 4 fitted each city's October-December slice in isolation and got 40 min rms
and a position 490 km away — for *both* cities, in *both* years. That was not a finding; it
was my own bug. A slice that begins inside DST starts on UTC+3, and the clock-step corrector
then aligns the later days *up* to the early ones, leaving the whole slice an hour off the
model's UTC+2. The fix is to put the **year** on one clock first and slice afterwards. Any
future work that windows this archive by calendar date has to do the same.

**What the ±1 min tier is.** 29 pairs agree to within a minute on every shared date. Their
separations are 9.0 km (min), 18.7 km (median) and 46.5 km (max). At one-minute rounding,
0.5 min of clock is about 12 km of longitude at this latitude, so agreement at 9–20 km is
expected and says nothing. The single 46.5 km outlier is المنصورة / بلطيم, and it is not a
near-duplicate of the innocent kind: ARENA-006's sweep found بلطيم 52.4 km from its own
position in 2027 and 15 km from المنصورة's implied point, with 359 of 365 days differing by
exactly 1 minute. So that pair is a **coordinate displacement** — a third class, distinct
from both a copy and a rounding collision — and ARENA-006 flagged it without explaining it.
Two independent detectors landing on the same city from opposite directions is the strongest
single confirmation in this card.

**The weaker test, for completeness.** The sort-and-compare variant the assignment suggests —
comparing the multiset of a city's values with no date alignment — returns **no pairs beyond
the date-aligned test** here. It is not wrong on this dataset; it is merely capable of
inventing duplicates (two cities whose values are a permutation of each other) and it happened
not to. The date-aligned version is strictly stronger and I used it throughout.

## How to falsify this

1. **Re-fetch كاترين and الطور for one date inside a run**, straight from
   `praytimes.aspx#date`, and show the two rows are different. That would move both instances
   from the Authority to the harvest, and it is the one check that can flip the blame.
   The export cannot settle it: the city labels on the two rows *are* different
   ("الطـــور" against "كاترين"), which argues the harvester read two distinct records, but a
   harvester that stamps its own request parameter into `city_label` would look identical.
2. **Find a fourth instance with a run test and a 5-day minimum.** If none exists, "recurring"
   rests on one pair in two years — which is what it currently rests on and the card says so.
3. **Show that the 2023 and 2024 windows are an artefact of the harvest calendar.** Both runs
   end on 31 December and both start in the first two days of October, which is a suspiciously
   calendar-shaped boundary. A site-side defect that switches a city's row at a quarter
   boundary is plausible; a harvest that does so twice at the same boundary is also plausible,
   and the mechanism is undetermined in this card, as it was in §12.6.
4. **Raise `--min-common` from 300 to 365** and show a duplicate appears or vanishes; pairs
   are only tested when they share 300 dates, so a city with a 10-month year is untested.
5. **Show that الحمام / الفيوم 2027 is not identical in the Authority's own 2027 workbook.**
   The 2027 identity is confirmed in `data/pdf685.json` and in the export; a disagreement
   between the two would be a harvest problem, not a book problem.

## What would change in the canonical record if this is right

- **The defect class named in ARENA-006 becomes a recurring one and moves up the report.**
  §19.11 currently presents the row substitution as two 2027 assembly errors found by hand. It
  should be rewritten as a class with **four row-spans in three city-pairs across two
  products**, and the finding that two of them sit in **2023 and 2024** — years the archive
  had already been certified clean for coordinate eras — is a new statement about those years.
- **The report gains a QA recipe that costs one second per year.** Longest-identical-run over
  city pairs belongs in every harvest, next to the coordinate sweep. It is cheap, it needs no
  astronomy, no PDF, no coordinates, and it found two instances that a whole-year equality
  test cannot see.
- **§12.5's QC claim narrows.** "The bad rows are real, not a scraping artifact" was argued for
  coordinate eras. For كاترين's Oct–Dec strips the export alone cannot make that argument
  (the row labels differ, which is suggestive but not decisive), so the record should carry the
  refetch as the open check rather than inheriting a conclusion from a different class.
- **The 2027 product is now the only year with a full-year copy, and the only year with two
  different kinds of defect at once** (a full-year row copy for الحمام, a longitude-only
  coordinate error for طابا, and a coordinate displacement for بلطيم). §12.2's timeline, which
  ends with "Jan 2024 rebuild → fixed; every city now matches its own modern fit", needs a
  2027 line saying that the rebuild was not the last word.
