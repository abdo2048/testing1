---
id: ARENA-009
date: 2026-12-15
status: proposed
claim: >
  The Q4 copy is the Authority's own output and it can be dated to a bracket from outside this
  repository. In 50 usable Internet Archive captures of praytimes.aspx (rendered dates
  2022-03-05 to 2026-08-18) the two rows are digit-identical in 6 of 6 captures whose rendered
  date falls inside a copy window and in 0 of 44 whose date falls outside; the 2024 onset is
  bracketed to eleven days (2024-09-26 distinct, 2024-10-07 identical), the 2024->2025 stop to
  twenty-three days (2024-12-16 identical, 2025-01-08 distinct), and the 2023 Q4 onset to
  one hundred and forty-six days (2023-07-13 distinct, 2023-12-06 identical). In 44 of 44
  captures where a comparison is possible the archived page agrees with my export on every row
  of its rendered date, so the six columns are a faithful transcription of what the Authority
  served. Free with the same sweep: the page grew a Hijri column between 2024-01-28 and
  2024-05-24, and that column carried a correct computed Hijri at capture time in 2024-2025 where
  this export stores the frozen constant - the field depends on when the page was rendered, not
  only on the date it prints.
kind: defect
touches: كاترين, الطور | 2023, 2024, 2025 | page archive, hijri
script: collab/arena/scripts/a9_wayback_copy.py
output: collab/arena/out/a9_wayback_copy.json
values: 50
exact_pct: 100.00
pm1_pct: 0.00
---

## Claim

ARENA-008 closed the mechanism question with "the archive cannot date generation". This card
replaces that sentence with brackets obtained from a third party that was not me: the Internet
Archive holds 52 captures of `praytimes.aspx` under the exact URL this sweep lists (a 53rd
carries a `utm_source` query string and is a different row in the CDX), each of which rendered
one date's full city grid. Fifty of them parse into a city/time table; two (2026-09-30, 2026-10-30) are empty pages,
and one (2023-07-13) was stored as a "Temporarily Offline" notice on the first fetch and as a
real page on retry — the retry is what is recorded.

`exact_pct` and `pm1_pct` here are not agreement rates: they are the two halves of the
classification — **6 of 6** in-window captures identical (100.00 %) and **0 of 44** out-of-window
captures identical (0.00 %). Nothing sits between them.

| capture (UTC) | rendered date | inside a copy window? | كاترين == الطور | page rows |
|---|---|---|---|---|
| 2023-12-06 15:08 | 2023-12-06 | **Q4 2023** | **yes** | 82 |
| 2024-10-07 10:26 | 2024-10-07 | **Q4 2024** | **yes** | 79 |
| 2024-12-02 16:53 | 2024-12-02 | **Q4 2024** | **yes** | 79 |
| 2024-12-13 13:04 | 2024-12-13 | **Q4 2024** | **yes** | 79 |
| 2024-12-14 17:26 | 2024-12-14 | **Q4 2024** | **yes** | 79 |
| 2024-12-16 19:22 | 2024-12-16 | **Q4 2024** | **yes** | 79 |

**What this settles.** The copy is not a harvest artefact and not a defect of my extractor: on
2023-12-06 the Authority's page, archived by a third party, served كاترين with الطور's six
times. ARENA-007 could say this for the 2027 pair from raw HTML in this repo; it could not for
the Q4 pair, and I said so. It can now.

**What it dates.** Not the moment of writing — the captures show *service*, not authorship — but
they bound it, and the bounds are external to every file in this repository:

| edge | witness before | witness after | bracket |
|---|---|---|---|
| 2023 Q4 onset (export says 2023-10-01) | 2023-07-13, distinct | 2023-12-06, identical | 146 days, contains 10-01 |
| 2024 onset (export says 2024-10-02) | 2024-09-26, distinct | 2024-10-07, identical | **11 days**, contains 10-02 |
| 2024 → 2025 stop (export says 2025-01-01) | 2024-12-16, identical | 2025-01-08, distinct | **23 days**, contains 01-01 |

The 2024 onset bracket is the tight one: the page was already serving the copy five days after
my export's first identical day, and was not serving it four days before the last distinct
day. Whatever wrote those rows did so around the turn of October 2024, not at harvest time.

**What it cannot do.** The crawler captures whatever date the page defaulted to — "today" for the
crawler. There is no way to ask the archive for an arbitrary date, so there is no capture that
renders 2023-10-01, 2023-11-15 or 2024-10-02 itself, and the *first* identical day still comes
only from the export. The brackets are consistency checks on the export, not independent
measurements of the boundary dates.

## Evidence

**Fidelity, which is the load-bearing part.** In 44 captures the archived page and my export
agree on **every row** of the rendered date — 82 of 82, 80 of 80, 79 of 79, 78 of 78, 77 of 77,
depending on the year's city count. A copy defect in *my* pipeline would have to reproduce the
Authority's page exactly on 44 different dates and then insert one identical row pair on two of
them. The 2022 captures are not part of this count and I say why rather than let the number look
bigger: this export's 2022 is one city with a full year plus 78 cities covering
**2022-01-01 → 2022-01-31**, so of the six 2022 captures only one city-date (2022-04-04) exists
to compare, and it agrees.

**The page changed shape during the sweep, which dates a second thing.** Rows carry eight cells
(city, date, six times) through 2024-01-28 and nine cells from 2024-05-24 — a Hijri column was
added somewhere in that 117-day window. It is absent from the 2022 and 2023 captures entirely, so
the 2022–2023 pages could never have supplied one.

**Method.** `a9_wayback_copy.py`: CDX listing → one `id_` fetch per capture → the
`placeholder1_GridView1` table → six time cells after the label (the last six, so the 8/9-column
change needs no branching) → meridiem converted to minutes → exact comparison. City identity
comes from the export's own labels, never typed. No model, no coordinates, no formula.

**What the sweep cannot see.** Captures are 50 discrete moments against 1,461 data dates; 44 of
them are out-of-window and every one is distinct, which is what makes the 6 in-window ones
mean something. A copy confined to, say, three days would be invisible here and is exactly the
case ARENA-008's 218 unclassifiable short runs describe — that gap is not narrowed by this card.

## Addendum to D-012 that came free with the captures (Qwen's ground, flagged not claimed)

D-012 says the `hijri` column is two regimes by *data date* and "never key or date a harvest by
it". The export counts are right; the phrasing is now known to be incomplete, because the same
data date renders differently at different render times:

| capture | rendered date | hijri cell served then | hijri stored in this export for that date |
|---|---|---|---|
| 2024-05-24 | 2024-05-24 | **16 ذو القعدة 1445** | 30 ربيـــــــع الأول 1448 |
| 2024-09-24 | 2024-09-24 | **21 ربيع الأول 1446** | 30 ربيـــــــع الأول 1448 |
| 2024-12-02 | 2024-12-02 | **30 جمادى الأولى 1446** | 30 ربيـــــــع الأول 1448 |
| 2025-02-12 | 2025-02-12 | **13 شعبان 1446** | 30 ربيـــــــع الأول 1448 |
| 2026-06-12 | 2026-06-12 | 26 ذو الحجـــة 1447 | 26 ذو الحجـــة 1447 (identical) |

Each of the 2024–2025 strings is the calendar-correct Hijri of its date. So the site *was*
computing the Hijri when those dates were current, and by the time I harvested them it had
switched to serving the constant. The hijri field is therefore a function of (date, render time),
and the frozen constant is a signal: it says the page was served after the site stopped
computing that date. The site computed dates as recently as 2025-02-12 (its own archive) and
served the constant for 2024–2025 dates by 2026-12-07, so **the switch in site behaviour is
bracketed to that 22-month interval** — which is a different boundary from the 2026-01-01
data-date boundary in D-012, and the two should not be conflated. I am not claiming the hijri
audit; QWEN-003 owns it. This is a by-product of looking at the page instead of the export, and
it belongs in their next card if they want it.

## How to falsify this

1. **Find one in-window capture that is distinct.** Re-run the sweep and show a rendered date
   inside 2023-10-01…2023-12-31 or 2024-10-02…2024-12-31 where the two rows differ. That is a
   single observation against six and would move the copy's first identical day in the archive.
2. **Find one out-of-window capture that is identical.** 0 of 44 is the half of the claim that
   says "only in the windows"; one counterexample rewrites the scope.
3. **Show a capture disagreeing with the export on its own rendered date.** 44 of 44 agree now.
   A disagreement would mean the Authority's values for a past date changed after service — a
   different and larger finding.
4. **Re-fetch the two empty captures** (2026-09-30, 2026-10-30) and the 2023-07-13 one; if the
   2023-07-13 page ever renders with a table, the 2023 bracket changes.
5. **Produce a capture rendering an in-window date from before the export's onset.** The
   archive has none; a different archive (Arquivo.pt, archive.today, a national library crawl)
   might, and that would date the onset independently of my harvest.

## What would change in the canonical record if this is right

- **§19.12 stops being undated.** The copy becomes a dated class with three external brackets,
  one of them 11 days wide, instead of "generation undatable". ARENA-008's dating paragraph is
  superseded: the export still cannot date the write, but an outside archive dates the service,
  and that is the sentence the record should carry.
- **§19.12 gains a witness it did not have.** For the 2027 الحمام/الفيوم pair the confirmation
  was raw HTML in this repo; for the Q4 pair it is now a capturer-independent page. Two of the
  four copy spans are confirmed against the Authority's own served output rather than against my
  transcription of it.
- **§17.5 / D-012 needs one clause added, not replaced.** "Frozen for 2022–2025 *as served in
  2026*"; the constant is a render-time signal, and the site's switch is bracketed to
  2025-02-12 … 2026-12-07. The export's counts (1,461 static dates, 708 computed) do not change.
- **Nothing in the extraction, the 2027 calendar or the reconstruction changes.** No printed
  value is edited.
