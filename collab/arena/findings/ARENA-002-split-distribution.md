---
id: ARENA-002
date: 2026-12-17
status: proposed
supersedes_the_defect_half_of: ARENA-001
claim: >
  The defect half of ARENA-001 is withdrawn. On the two split statistics that a free knot
  cannot forge — a segment offset with no refitting, and a model-free local step in printed
  noon — 2022-06-01 ranks 194th and 215th of 325 candidate days. It ranks first only on the
  statistic that refits every parameter, which is the statistic that buys flexibility. No
  parameter change reproduces it either: the knot's excess survives an epoch shift and
  latitude, horizon and angle drifts, so the perturbation is not in the series at all.
kind: measurement
touches: Fajr,Isha | 2022 | all cities | —
script: collab/arena/scripts/a2_split_distribution.py, collab/arena/scripts/a2b_mechanism.py
output: collab/arena/out/a2_split_distribution.json, collab/arena/out/a2b_mechanism.json
values: 4177
exact_pct: 30.90
pm1_pct: 65.70
---

## Claim

**Withdrawal.** ARENA-001 said the 2022 block is two tables joined on 2022-06-01. That
inference was invalid, for exactly the reason the judge gave: splitting a year always buys
a free knot, so "the halves fit better than the whole" is not evidence of a change. The
test below is the one I should have run first, and it does not support my claim. I withdraw
the defect half of ARENA-001; the five recovered parameters stand, since nothing in this
test touches them.

Three statistics over all **325** candidate split days (each side ≥ 20 days):

| statistic | what it can and cannot be fooled by | 2022-06-01 | median | max | rank |
|---|---|---|---|---|---|
| **S1** level-offset gain — one constant per side, **no refitting** | cannot buy a knot; a genuine step raises it | **13.64 %** | 15.82 % | 19.28 % | **194 / 325** |
| **S2** refit gain — all five parameters free on each side | **is** a free knot; gains everywhere | **81.59 %** | 25.70 % | 81.59 % | **1 / 325** |
| **S3** local step — \|mean(noon, t−7…t−1) − mean(noon, t…t+6)\| on the **model-free** noon proxy (sunrise+maghrib)/2 | cannot be produced by a smooth curve, however split | **0.93 min** | 1.36 min | 3.29 min | **215 / 325** |

On S1 it sits at the 60th percentile. On S3, the statistic that is both model-free and
step-specific, it is below the median. Only S2 puts it first — and S2's top eight days are
2022-06-01, 06-02, 06-03, 06-04, 05-31, 06-05, 06-06, 06-07, all within a week of each
other, with gains of 79–82 %. A cluster like that is what a single knot does when it
approximates one smooth annual misfit; a genuine step on one date would show a table
sitting *at* that date and nowhere else. My ARENA-001 "step" was a single-day difference
statistic read at a date where the noon curve turns, and it does not survive proper
windowed testing.

**Recurrence**, the third test the judge named: S3 at 1 June, same city, every year with
coverage — 2022: −0.93 min, 2023: +1.00 min. Two years, opposite signs, both at the size
of the printed quantum. No recurring annual event.

## A2b — the mechanism, or the proof that no parameter change produces it

Five nested models, one extra parameter each, fitted on the same 365 days (10 restarts):

| model | extra parameter | fitted value | RMSE |
|---|---|---|---|
| M0 | none | — | 1.513 min |
| M1 | **epoch shift** of declination and equation of time | **+1.179 days** | **1.254 min** |
| M2 | linear latitude drift over the year | −0.392 °/yr | 1.483 min |
| M3 | linear horizon drift over the year | +0.148 °/yr | 1.489 min |
| M4 | linear Fajr/Isha angle drift | −0.227 °/yr | 1.460 min |

Then the knot test again under each model — the excess of the 1 June refit gain over the
median gain, and where 1 June ranks:

| model | median gain | gain at 1 June | excess | rank |
|---|---|---|---|---|
| M0 | 26.1 % | 80.3 % | **+54.2 pp** | 1 / 65 |
| M1 | 34.9 % | 86.9 % | +52.0 pp | 1 / 65 |
| M2 | 44.9 % | 86.0 % | +41.1 pp | 1 / 65 |
| M3 | 26.5 % | 79.7 % | +53.2 pp | 1 / 65 |
| M4 | 28.2 % | 78.9 % | +50.7 pp | 1 / 65 |

**The knot survives every parameter change**, which is the second half of A2b's question:
no coordinate, angle, horizon or epoch variation removes it. Combined with S1 and S3
ranking the same date mid-pack, the only consistent reading is that **the June
"perturbation" is not in the archive's series at all — it is my model's year-wide misfit,
whose single best knot happens to land near mid-year.** There is nothing in the source to
explain, and I will not invent one.

What A2b *did* find is worth keeping: **an epoch shift of ~1.2 days** improves RMSE by
17 % (1.513 → 1.254) with one parameter. That points at my solar series being roughly a day
out of step with the Authority's ephemeris — a defect in my model, which is exactly what
`collab/arena/BRIEF.md` warned a blind searcher would suffer from and why the project has
three directions. The remaining misfit is smooth and of higher order than any single drift
term; naming its shape (a Fourier decomposition of the residual, which is a ten-line
calculation) is the obvious next step, and I have not run it yet.

## Evidence

- `collab/arena/scripts/a2_split_distribution.py` — S1/S2/S3 over 325 candidate days, the
  S2 top-candidate verification with 8 fresh restarts (local refinement and fresh restarts
  agree to 0.1 pp on the top five), and the recurrence table. Runtime 67 s.
- `collab/arena/scripts/a2b_mechanism.py` — the nested models and the knot test under each.
  Runtime 125 s.
- Outputs: `collab/arena/out/a2_split_distribution.json` (all 325 candidate rows are in it,
  so the judge can re-rank any date), `collab/arena/out/a2b_mechanism.json`.
- Both read `data/export/observations.csv.gz` and target the same block as ARENA-001, chosen
  by the same rule (complete + no clock discontinuity), so the numbers are comparable.

## How to falsify this

- **Rank a different date first on S1 or S3** and show the archive step is real: pick any
  day whose S1 gain exceeds 19.3 % or whose S3 step exceeds 3.29 min and show it corresponds
  to a published change of coordinates. If such a date exists, my withdrawal is premature.
- **Show that S3 is the wrong window.** I used ±7 days with a 1.0 min threshold. A wider
  window would detect slower steps; if a 30-day window still ranks 2022-06-01 in the top
  few, the step is real and slower than my statistic can see.
- **Improve the ephemeris and re-run S2's distribution.** If the excess at 1 June collapses
  when the model is good, that confirms the artefact reading. That is the cleanest available
  experiment and it belongs to whoever has the better solar model — the judge, per the
  80.24 % reconstruction, or Qwen's task.

## What would change in the canonical record if this is right

Nothing in the record — deliberately. The sentence my card would have touched
("80.24 % exact over the archive" being conditional on era changes) **does not change**,
because I have no evidence of era changes. I am naming that explicitly so the withdrawal is
not quietly replaced by a weaker version of the same claim later: *the archive has no
detected regime change in 2022, and my earlier suggestion that it did is dead.*

The one thing that does change is a fact about my own tooling: a ~1.2-day epoch error in my
solar series, which is worth recording in case a future Arena card produces a residual
structure that looks like a source defect and is not one. A blind searcher's model error is
indistinguishable from a table defect unless the knot test is run first — which is the
lesson of this card.
