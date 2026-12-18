---
id: ARENA-008
date: 2026-12-15
status: proposed
claim: >
  The كاترين copy is a hard switch on all six columns with no field ordering, confined to one
  row, and it is not a table-wide regeneration: 0 of 81 cities move at 2023-10-01 and 0 of 79
  at 2024-10-02, while the same instrument detects the May 2023 coordinate regression at 19 of
  81 cities - so the instrument works and the copy boundary is nobody else's boundary. Across
  15,330 pair-years there are 36 runs of five or more identical days and exactly 4 are copies
  (كاترين == الطور twice in 2023 and once in 2024, الحمام == الفيوم for all of 2027): 557
  city-days in total. The Authority's generation cannot be dated from this repository at all,
  and that is demonstrated rather than assumed - no raw page capture exists, every row of
  2022-2025 was fetched in one harvest pass on 2026-12-07, and the per-row Hijri field carries
  a single frozen string across those four years.
kind: defect
touches: كاترين, الطور, الحمام, الفيوم | 2023, 2024, 2027 | all cities
script: collab/arena/scripts/a8_q4_copy.py
output: collab/arena/out/a8_q4_copy.json
values: 15330
exact_pct: 11.11
pm1_pct: 97.22
---

## Claim

Three answers, one of which is a negative about the archive rather than about the Authority.

**Boundary.** The copy switches on all six columns at once. In 2023 the last differing day is
2023-09-30 (0 of 6 columns identical) and 2023-10-01 is 6 of 6 — no ramp, no column leading the
others. In 2024 the onset is 2024-10-02, and the day before it scores 5 of 6, which *looks* like
a ramp and is not: that pair scores 5 of 6 on **9 other days** of 2024, so one more such day is
ordinary rounding. There is no mechanism shape in the onset; it is a substitution that starts on
a date.

**Scope.** Across every city pair in every year — 15,330 pair-years sharing at least 300 dates —
233 pair-years over 92 distinct pairs are ever identical, 36 runs last five days or more, and **4 copies**:

| year | pair | span | days |
|---|---|---|---|
| 2027 | الحمام == الفيوم | 01-01 → 12-31 | **365** |
| 2023 | الطور == كاترين | 10-01 → 12-31 | **92** |
| 2024 | الطور == كاترين | 10-02 → 12-31 | **91** |
| 2023 | الطور == كاترين | 06-07 → 06-15 | **9** |

557 city-days. No other city-pair, no other month, no other year. The other 32 runs of five or
more days are the rounding grid, and the classifier only manages to say so because it refuses to
use one criterion — both are needed, and one real pair fails each:

* **الحمام / الفيوم, 2023-10-29 for 6 days** — a 5.92 min model gap, so "two cities cannot print
  the same minute" would call it a copy. It is not: that pair is identical on **25.1 %** of the
  other days of 2023 (89 of 354, both of its ≥5-day runs excluded), because §12.2's 2023 coordinate era put الحمام within a tenth of a degree
  of الفيوم. A coordinate collision, not a copy — and a classifier built on the model gap alone
  would have filed it as a fifth substitution.
* **توشكي / توشكي الجديدة, 2025-04-26 for 5 days** — never identical anywhere else in the year
  (base rate 0.0 %), so "this pair is otherwise never identical" would call it a copy. It is
  not: their positions are **0.68 min** apart, so a five-day identity is dribbling distance.

So the rule used is: a run is a copy only when the pair is otherwise never identical (base rate
≤ 5 %) **and** the two positions are at least 1 min apart. It returns 4, and the 4 are the ones
with an independent reason to exist.

**Mechanism.** The copy is confined to one row and is not a publication event. Scanning every
date for a simultaneous ≥1 min discontinuity in sunrise finds **0 of 81 cities** at 2023-10-01
and **0 of 79** at 2024-10-02, while the same scan finds the known May 2023 coordinate
regression on 19 of 81 cities (23 %) and a second cluster on 2024-05-12 and 05-13 (11 of 79).
The instrument sees table-wide events; these two dates are not among them. Whoever, or whatever,
produced كاترين's Q4 rows did it to كاترين alone.

That leaves three candidates, and the archive does not choose between them:

1. **A per-row data state that was set and reset** — most consistent with the evidence: one row,
   no neighbours moving, off again at the 2025 boundary. But the same state was entered on
   2023-10-01 and on 2024-10-02, one day apart in calendar terms, and again for nine days in
   June 2023, which no single manual edit explains.
2. **Quarter-batch assembly with a row fill** — fits two October boundaries and the year-end
   stop, and is weakened by the June 2023 episode, which is not at a quarter boundary, and by the
   absence of any other city moving at either boundary.
3. **A seasonal lookup fallback** — would explain June and Q4 and cannot be tested here at all.

**Dating: impossible, and here is the proof.** The assignment hoped `data/raw/esa/` would let the
Authority's month-batch generation be dated. **That directory does not exist in a clone of this
repository** (the field is now computed by the script, not hardcoded; an untracked raw cache in the
owner's working tree would make the probe print True, and the script records whichever it finds).
The export's per-row `fetched_at` records *my* harvest: all of 2022-01 to 2026-03 was captured in
a single run on 2026-12-07 between 15:24 and 17:14, and the two cities carry 731 distinct
timestamps across 2023-2024 inside that window — all of them after the fact. The one per-row
field that could have carried the Authority's own date, `hijri`, is **frozen across four years** —
and that is **QWEN-003's finding, not this card's**: their audit of all 144,953 rows establishes
that 1,462 dates (2022-2025) carry the single static value `30 ربيـــــــع الأول 1448` while 707
dates (2026-2027) carry a proper sequential Hijri, keyed to the *data* date and never to the
render date. My own count agrees and is offered only as corroboration: one distinct Hijri string
per year for 2022, 2023, 2024 and 2025 (89,731 rows in total), 343 distinct in 2026 and 365 in
2027. It is not a harvest-run artefact — the 2026 months captured in the same run as 2025 are
correct — so the page does not print a per-date Hijri for the older years. Combining their result
with mine: nothing in this repository can date the Authority's generation, and no future card
should assume otherwise without new raw capture.

## Evidence

**Method.** `a8_q4_copy.py`, `data/export/observations.csv.gz`, provider `esa_daily`. Every
year block is first put on one clock by detecting the ±60 min step, then sliced — slicing before
baselining is the trap ARENA-007 recorded and it is avoided here by construction. Month-by-month
comparison is exact string equality of the six printed values.

**Equality profile, median |difference| in minutes** (0.0 across all six columns means one
computation printed twice):

| year | Jan | Apr | Jun | **Oct** | **Nov** | **Dec** |
|---|---|---|---|---|---|---|
| 2023 | 1.0–2.0 | 1.0–2.0 | 0.0–1.5 | **0.0** | **0.0** | **0.0** |
| 2024 | 1.0–2.0 | 1.0–2.0 | 0.0–3.0 | **0.0** | **0.0** | **0.0** |
| 2025 | 1.0–2.0 | 1.0–2.0 | 0.0–3.0 | 1.0–2.0 | 1.0–2.0 | 1.0–2.0 |
| 2026 | 1.0–2.0 | 1.0–2.0 | 0.0–3.0 | 1.0 | 1.0–2.0 | 1.0–2.0 |

Column ranges are over the six prayers; the full 48-row matrix is in the JSON.

**Runs and classification** (`COPY` = base rate ≤ 5 % and model gap ≥ 1 min; `collision` = the
pair is identical elsewhere too; `close-pair` = the two positions are under 1 min apart):

| year | pair | run | start | base rate | local gap | gap rms | verdict |
|---|---|---|---|---|---|---|---|
| 2027 | الحمام / الفيوم | 365 | 2027-01-01 | 0.0 % | — | 6.37 | **COPY** |
| 2023 | الطور / كاترين | 92 | 2023-10-01 | 0.0 % | 2.0 | 1.24 | **COPY** |
| 2024 | الطور / كاترين | 91 | 2024-10-02 | 0.0 % | 1.5 | 1.24 | **COPY** |
| 2023 | الطور / كاترين | 9 | 2023-06-07 | 0.0 % | 2.0 | 1.53 | **COPY** |
| 2023 | الحمام / الفيوم | 6 | 2023-10-29 | **25.1 %** (89/354) | 0.0 | 5.92 | collision |
| 2025 | توشكي / توشكي الجديدة | 5 | 2025-04-26 | 0.0 % | 0.0 | **0.68** | close-pair |
| 2024 | العاشر من رمضان / بدر | 10 | 2024-03-10 | 18.9 % | 0.0 | 0.09 | collision |
| 2027 | المحلة الكبري / كفر الشيخ | 13 | 2027-03-01 | 28.1 % | 0.0 | 0.08 | collision |

`exact_pct` and `pm1_pct` in the front matter are **classification rates, not agreement
rates**: 4 of the 36 long runs are copies (11.11 %) and 35 of the 36 are not (97.22 %).
`local gap` is the median, over the ten days either side of the run and with no model involved,
of the largest single-column difference. It is what separates the June run — 2.0 min around it,
0.0 during it — from the collision pairs, whose local gap is 0.0 because they are near-identical
for months at a time. Run-length histogram over all 15,330 pair-years, capped: 0 days 15,097,
1 day 146, 2 days 48, 3 days 20, 4 days 4, 5 days 3, 6 days 4, 7 days 2, 10 days 1, 11 days 1,
13 days 1, ≥50 days 3. **218 runs of one to four days are not classified**: a one-day copy and a
one-day rounding coincidence print the same thing, and no statistic available here separates them.

**The June 2023 episode, which the assignment did not know about.** Nine consecutive identical
days, 2023-06-07 to 06-15, in the same city pair and a different season from the Q4 runs. It
begins the day after a **single-day +16 minute error in الطور's Maghrib** (2023-06-06 prints
1196 = 19:56 where both the day before and the day after print 1180 = 19:40), and it ends when
كاترين's Fajr and Sunrise drop by 3 minutes on 2023-06-16 while الطور's do not. Whether the
spike caused the copy, or both are residues of one edit on one afternoon, cannot be decided from
the export; it is the only trace in the whole archive of something that looks like a hand on a
single row.

**What the archive cannot separate, stated plainly.**

- **Copy versus collision.** A row copied from الطور and a second computation from a shared
  coordinate entry print *identical minutes*; there is no observable that distinguishes them
  through a minute-rounded table. The row-copy reading is preferred only because the shared strip
  fits الطور's own position better (ARENA-007: 0.616 against 1.213 min rms), which is suggestive.
- **The June episode versus the Q4 runs.** Same pair, same effect, different season, different
  length, and one of them sits next to a one-day corruption. One mechanism or two is undecidable
  here.
- **Generation date.** As above: no raw capture, one harvest pass, frozen Hijri.

## How to falsify this

1. **Capture the raw page** for one date inside a run — `praytimes.aspx#2023-11-01` — and show
   كاترين's row printed with its own numbers. That moves the whole class from the Authority to
   the harvest, and it is the same one check ARENA-007 could not perform.
2. **Find a fifth COPY-class run** by lowering the amplitude floor: scan pairs with 250 shared
   dates instead of 300, or years with partial coverage. My 15,330 pair-years exclude every city
   whose year is shorter than 300 days, and 2022 is one city deep.
3. **Show a city other than كاترين moving at 2023-10-01 or 2024-10-02** with a smaller
   discontinuity than the 1-minute floor used here. The scan uses ≥1 min; a 0.4 min shift
   affecting everyone would be invisible to it and would restore the batch-rebuild reading.
4. **Date the generation from outside this repo** — an ESA page snapshot service, a Wayback
   capture of `praytimes.aspx`, or the Authority's own database — and show the Q4 rows were
   written in October. Nothing in the repo contradicts that; nothing in it supports it either.
5. **Produce a printed 1445 or 1446 calendar** for الطور and كاترين. Like ARENA-006's imsakiyya
   booklet, a printed witness for those years is the third observable this card does not have.

## What would change in the canonical record if this is right

- **§19.12 becomes a dated class, not a list.** The row substitution now has a boundary
  (2023-10-01, 2024-10-02, and a nine-day June 2023 episode), a scope (4 runs, 1 pair beyond the
  2027 one, 557 city-days, nothing else in 15,330 pair-years) and a negative mechanism result
  (not a table-wide regeneration, because no other city moves). That is enough to write it up as
  a *defect with a date* rather than a curiosity.
- **§12.2's era table gains a warning about its own ruler.** The classifier above fails if the
  model gap is computed at clean-era positions: it misfiles الحمام's 2023 six-day collision as a
  fifth copy, because in that year الحمام *was* at الفيوم's coordinates. Any future duplicate
  detector in this report must use a base rate, not a model, for the 2023 era specifically.
- **The report gains a second demonstrated limit on dating.** §12.6 said the mechanism of the
  منوف transient could not be named; this card adds that the archive cannot even say *when* the
  Authority wrote a row, and shows why: no raw capture, one harvest pass, and a Hijri field that
  is frozen across four years. That last item is **not mine**: QWEN-003 audited the Hijri field
  independently while this card was being written, and reached the same two regimes; my count is
  recorded as corroboration, not as a claim.
- **Nothing about the 2027 calendar, the extraction or the reconstruction changes.** No printed
  value is edited and no accuracy number moves.

## Corrections after judging (ARENA-008 was promoted 11/12 with E1 1)

The judge found six numeric misstatements; all six are confirmed and fixed, and the script now
prints every one of them so prose cannot drift again (D-011).

| # | was | is | where it came from |
|---|---|---|---|
| 1 | collision base rate 35.5 % | **25.1 % (89/354)**; 26.2 % (94/359) excluding only the 6-day run | an intermediate patch run, never re-derived after §3 was rewritten |
| 2 | 2024-10-01 5/6 occurs on 10 other days | **9** other days | miscount |
| 3 | "the other 31 runs" | **32** non-copy long runs (31 collisions + 1 close-pair) | added the close-pair, forgot the total |
| 4 | "233 pairs that are ever identical" | **233 pair-years over 92 distinct pairs** | conflated pair with pair-year |
| 5 | `data/raw/esa/` "does not exist in this repository" | not in a **clone**; the JSON field was hardcoded `False` while the probe tested the directory. Now computed, with `raw_dir_entries` | hardcoded value left beside a live probe |
| 6 | 15,330 and 233 not printed by the script | printed, with `pair_years_tested` / `ever_identical_pair_years` / `ever_identical_distinct_pairs` in the JSON | totals were derived off-line |

Two additions the corrections forced into the open: the 0/81 sunrise-discontinuity count also holds
at 2023-06-07, and the 2027 الحمام/الفيوم run has **no outside days**, so its base rate is
undefined (0/0) and its COPY verdict rests on the model gap alone — the script now says so.
