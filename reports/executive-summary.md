---
title: "Executive summary"
layout: default
nav_order: 3
permalink: /reports/executive-summary/
lang: en
direction: ltr
translation_url: /ar/reports/executive-summary/
translation_status: pending
---

# Executive summary

**One page. What was done, what it found, and what it does not claim.**

---

## The question

The Egyptian General Authority of Survey (ESA) publishes official prayer times
for Egypt. It publishes the *answers* and never the *method* — no angles, no
horizon, no formula. Third parties frequently claim to "match ESA 100 %".

Two questions follow, and they are different:

1. **Can the method be recovered from the published output alone?**
2. **Is the published output itself correct?**

This project answered both, from an archive of the Authority's own output.

## The archive

**146,669 observations · 2,191 dates · 2022-01-01 → 2027-12-31.**

Every date in that span is present — 2,191 of 2,191, zero HTTP errors, zero empty
pages, no duplicates, no nulls. Every row is ESA server output; nothing is
modelled, interpolated or filled. Checked four ways: re-fetched live (1,944 rows,
0 cells differing), against the Authority's printed PDF (174 of 174 values
identical), against a second host (20 of 20 snapshots identical), and by rebuilding
the database from the export (`IDENTICAL`).

Its honest limits: the city roster is not stable across the period, ESA itself
omitted three city-days, and there is no usable Hijri column.

## Result 1 — the method was recovered

| parameter | recovered |
|---|---|
| Fajr / Isha angles | **19.5° / 17.5°**, national constant, no per-city fitting |
| Horizon | **−0.833°** physical (fitted −0.845°); flat, **no elevation term** |
| Solar declination | evaluated at **each prayer's own instant**, not at noon |
| Asr | **standard Shafi'i** — shadow 1 × object + noon shadow |
| Coordinates | ESA-inferred per-city reference points, recoverable to ~2 km in longitude; exact original survey-station identities remain unconfirmed |
| Rounding | nearest minute |
| Hidden margin | **none** — the 1975 ±5-minute precaution is absent from every modern channel |

Reproduction, on the 2022–2026 historical sample with period-specific city
coordinates:

**89.25 % exact · 99.82 % within ±1 minute** (116,149 rows / 696,894 values).

## Result 2 — 2027 forward validation, with method selection disclosed

The 2027 calendar is ESA-published output, harvested from the Authority's site
before the year began; it is not a model prediction. The numerical parameters
were fitted without 2027. However, the calendar was consulted **once** during
D-030 method selection to choose the Asr convention. It is therefore forward
validation relative to the numerical fitting period, **not a completely untouched
blind test**. On the clean 75-city subset (164,250 values), the v2.1 reconstruction scores:

**96.93 % exact · 99.998 % within ±1 minute.**

The exact rate is higher than on the historical scoring sample. That is
consistent with documented defects in parts of the historical ESA output; it
should not be read as evidence that 2027 was never consulted. The next genuinely
untouched calendar is 2028.

## What moved, and why it matters

An earlier model — one that evaluated the sun's declination once at noon and
reused it — scored **80.24 %**. That number was always arithmetically correct; it
was the score of a simpler model. Evaluating at each prayer's own instant raises
exactness by **8.38 points, from 80.24 % to 88.62 %, without adding a single
parameter**; the corrected Asr noon-shadow term then adds a further 0.63 points,
taking it to 89.25 %.

The 80.24 % figure is retained throughout as a documented contrast, not as an
error. A method that improves without new free parameters is evidence the
improvement is real.

## Result 3 — the Authority's own output is not always self-consistent

This is the finding that reframes the project.

- **31 rows of 146,669 (0.021 %)** are physically impossible — a "noon" at or
  before sunrise, twilight inverted, times out of order. 23 cities, all in 2023
  and 2024.
- **18 cities were wrong by up to 16 minutes in 2023**, in a window that is
  verified as still live on the site today.
- Eighteen of the 25 noon violations fall on a **single date, 2023-06-06**,
  pointing at one bad batch rather than scattered typos.

So where the reconstruction "disagrees" with the Authority in those places, the
reconstruction is right and the printed table is wrong. Any claim of a 100 %
match to ESA is therefore either false, or is a claim to have copied ESA's
errors.

## Result 4 — "100 % match" claims do not survive inspection

- **Dar al-Ifta al-Misriyyah** — Egypt's official fatwa body — republishes ESA.
  Twenty-four values on one day, twenty snapshots over sixteen months, zero
  differences. It is a mirror, not a second computation. Useful as corroboration
  of the data; worthless as a check on the method. Citing it as independent
  confirmation is a category error: it is the same number twice.
- **salatcalendar.com** uses the same angles and the same Asr rule, and still
  diverges — consistent with the two services using different centre points for
  the same city name. *(That comparison is currently incomplete: ten of its
  twenty-four cities could not be located and are void pending a supplied
  export. See `salatcalendar-vs-esa.md`.)*
- **Mihrab Methods** independently publishes the same Asr convention this project
  recovered — the strongest external corroboration the model has.

## The honest limits

1. **The specific software ESA runs is not identified.** The output matches a
   Meeus ephemeris to within seconds. Any ephemeris of comparable quality would
   match equally well.
2. **Coordinates are not recovered to survey precision** — longitudes to ±0.02°,
   latitudes only to ±0.4°.
3. **Nothing is claimed before 2022.** The archive starts there.
4. **A residual few-kilometre eastward coordinate offset is visible and
   unexplained.** It is recorded as open rather than absorbed into the model.
   The earlier ~8-second afternoon-bias reading was withdrawn: the corrected
   model's fitted means are flat (Maghrib −0.0085 min, Isha +0.0004 min;
   D-027, FINDINGS §12.16).
5. **Whether −0.833° or −0.845° is ESA's effective horizon is not separable** from
   minute-valued data. Closing it needs unrounded seconds from the Authority.

## Why any of this is worth doing

Minute-level prayer times are a public service and a legal matter in Egypt, and
the method behind them is undocumented. Two things follow that are useful beyond
this repository:

- **A reproducible reconstruction is a check on the Authority**, not just a copy
  of it. It catches the 31 impossible rows and the 2023 window that a
  copy-the-numbers approach would silently reproduce.
- **The archive is reusable as ground truth.** Anyone claiming to compute Egyptian
  prayer times can now be measured against 146,669 real observations with no
  ambiguity about what "matching" means, because the scoring sample, the cutoff
  date, and the exclusions are all stated and reproducible to the value.

## Where to go next

| if you want | read |
|---|---|
| the whole method, end to end | `reports/reverse-engineering.md` |
| whether the data can be trusted | `reports/qc.md` |
| the one-line mirror verdict | `reports/dar-alifta.md` |
| the third-party comparison, and its current status | `reports/salatcalendar-vs-esa.md` |
| every experiment, including the failures | `FINDINGS.md` |
| why each decision was made | `collab/judge/DECISIONS.md` |

*All figures as of 2026-12-22, re-derivable from `data/esa.sqlite` and the
tracked export. Commands are in each report's reproduction section.*
