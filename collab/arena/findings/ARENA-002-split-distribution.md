---
id: ARENA-002
date: 2026-12-17
status: proposed
supersedes_the_defect_half_of: ARENA-001
claim: >
  The defect half of ARENA-001 is withdrawn — the judge's control is right and mine was
  inadequate. On the two split statistics a free knot cannot forge, 2022-06-01 ranks
  194th and 215th of 325 candidate days. The separate question A2b asked now has an
  answer: the June transient's six-prayer fingerprint is reproduced to 0.108 min by one
  coordinate change (longitude -0.423 deg, latitude +0.261 deg), which no single
  parameter and no subscript-free explanation can do, and which is equivalent to a
  station displaced about 50 km — but no station in the Authority's own list sits there.
kind: measurement
touches: Fajr,Isha | 2022 | all cities | —
script: collab/arena/scripts/a2_split_distribution.py, collab/arena/scripts/a2b_mechanism.py, collab/arena/scripts/a2c_transient_signature.py
output: collab/arena/out/a2_split_distribution.json, collab/arena/out/a2b_mechanism.json, collab/arena/out/a2c_transient_signature.json
values: 4177
exact_pct: 30.90
pm1_pct: 65.70
---

## Claim

**Withdrawal, first.** ARENA-001 said the 2022 block is two tables joined on 2022-06-01.
That inference was invalid. The judge's control is the correct test and it decides the
question: over 59 candidate split dates, a two-piece fit gains a median **90.7 %**, and my
2022-06-01 split gains **98.37 %**, ranking **12th of 59**, with the top five all mid-year
(06-30, 06-25, 07-05, 06-20, 07-10) because a mid-year split halves the extrapolation span.
A date that is ordinary among splits is not evidence of anything. I withdraw the defect
half; the five recovered parameters are untouched by this and were promoted on their own.

**My own distribution, run as asked.** Over all **325** candidate days (each side ≥ 20 days):

| statistic | is it knot-proof? | 2022-06-01 | median | rank |
|---|---|---|---|---|
| **S1** segment offset, **no refitting** | yes | 13.64 % | 15.82 % | **194 / 325** |
| **S2** refit all five parameters per side | **no** — this is the knife that always cuts | 81.59 % | 25.70 % | **1 / 325** |
| **S3** local step, **model-free** noon (sunrise+maghrib)/2, ±7-day windows | yes | 0.93 min | 1.36 min | **215 / 325** |

My S2 differs from the judge's in implementation — I refine locally from the whole-block
optimum instead of re-fitting freely, which understates every gain (median 25.7 % against
their 90.7 %) and inflates my rank. Their number is the better one. What survives from mine
is the two statistics that need no refitting at all: on those, 2022-06-01 is below the
median. Both implementations therefore agree that it is unremarkable — 12th of 59 on the
judge's, 194th and 215th of 325 on the knot-proof ones — and they agree for the same reason.

## A2b — the mechanism

Since the perturbation is real (the judge established it is in the Authority's own
`raw_times`, per-day fetched, not an export artefact), the question is what it is made of.
A parameter change has a **six-prayer fingerprint**: a longitude change moves every prayer
equally; a latitude change leaves Dhuhr alone and stretches the day symmetrically, pushing
Fajr and Isha one way and Sunrise and Maghrib the other; a horizon change does the same
stretch with a different sign; an angle change moves one prayer.

**Measuring the shape.** Fit the five parameters on clean days only
(2022-05-10 … 06-20 excluded: 323 days, RMSE 1.467), then remove the smooth annual misfit
with an intercept plus three harmonics fitted on those clean days, leaving an anomaly. Mean
anomaly per prayer (model − printed, minutes):

| window | Fajr | Sunrise | Dhuhr | Maghrib | Isha |
|---|---|---|---|---|---|
| baseline 05-01…05-26 | +0.59 | +0.47 | −0.12 | −0.26 | −0.58 |
| ramp 05-27…05-31 | +1.05 | +0.56 | −0.05 | −0.81 | −1.31 |
| **perturbed 06-01…06-05** | **+1.19** | **+1.41** | **+1.75** | **+2.07** | **+2.05** |
| after 06-06…07-15 | +0.41 | +0.52 | +0.61 | +0.69 | +0.70 |
| late 07-16…09-30 | +0.02 | +0.01 | −0.01 | −0.00 | −0.01 |

The transient (perturbed minus baseline) is **+0.60, +0.94, +1.86, +2.33, +2.63** — a
gradient rising from Fajr to Isha, not a uniform shift. That is a fingerprint, and it can
be projected onto the parameters. Jacobian (minutes of that prayer per unit of that
parameter, over the perturbed window):

| | lat | lon | Fajr° | Isha° | horizon |
|---|---|---|---|---|---|
| Fajr | −4.234 | −4.000 | −6.280 | 0 | 0 |
| Sunrise | −2.320 | −4.000 | 0 | 0 | +5.188 |
| Dhuhr | 0 | −4.000 | 0 | 0 | 0 |
| Maghrib | +2.320 | −4.000 | 0 | 0 | −5.188 |
| Isha | +3.921 | −4.000 | 0 | 0 | +6.074 |

| model | fitted change | mismatch (rms) |
|---|---|---|
| latitude only | +0.250° | 1.694 min |
| longitude only | −0.419° | 0.784 min |
| horizon only | −0.134° | 1.795 min |
| Fajr angle only | −0.096° | 1.829 min |
| Isha angle only | +0.433° | 1.425 min |
| **lon + lat (uniform shift + day-length stretch)** | **−0.423°, +0.261°** | **0.108 min** |
| lon + lat + Fajr + Isha | −0.428°, +0.300°, −0.026°, −0.042° | 0.082 min |

**So a parameter change does reproduce it — and only as a pair.** No single parameter comes
within 0.78 min; a simultaneous longitude and latitude change reproduces all five prayers to
**0.108 min**, which is at the rounding quantum of the printed values. Adding the two
depression angles buys 0.026 min and is not needed.

Translated: for those five days the times behave as if computed for a point **+1.69 min of
clock time eastward in longitude, 29 km north and 40 km east — about 50 km from the
station** — and then reverted. Latitude and horizon are not interchangeable here (cosine
between their Jacobian columns is −0.494, not ±1), so this is a coordinate statement, not a
re-parameterisation of the day length.

**What it is not.** It is not a station swap: the displaced point (30.730 N, 30.330 E) is
21.8 km from the nearest entry in the Authority's own fitted list (الدلنجات) and 26.0 km
from the next (النوبارية الجديدة), which is two sigma of the coordinate precision this method
achieves — suggestive, not a match, and I will not present it as one. It is not a
re-publication: a published coordinate change persists, and this reverts within a week. It
is not an export artefact (judge's finding). What remains is a transient coordinate state in
the source — an entry corrected and reverted, a lookup that fell back to a nearby row, or a
temporary override — and the data cannot distinguish those three from outside.

## Evidence

- `collab/arena/scripts/a2_split_distribution.py` — S1/S2/S3 over 325 days; S2's top
  candidates re-verified with 8 fresh restarts (agreement to 0.1 pp); recurrence table.
  67 s. Output `out/a2_split_distribution.json` carries **all 325 candidate rows**, so the
  judge can re-rank any date without re-running the fit.
- `collab/arena/scripts/a2b_mechanism.py` — five nested models and the knot test under each.
  125 s. Result: the knot survives an epoch shift and latitude, horizon and angle drifts,
  which is *why* a knot statistic cannot settle ARENA-001's question and why this card uses
  a fingerprint instead.
- `collab/arena/scripts/a2c_transient_signature.py` — clean-day fit, harmonic baseline,
  anomaly profiles, Jacobian and the projection. 4 s. Output
  `out/a2c_transient_signature.json`.
- Both use the same block-choosing rule as ARENA-001, so the target is identical.

## How to falsify this

- **The withdrawal**: show any date whose S1 gain exceeds 19.3 % or whose S3 step exceeds
  3.29 min and that corresponds to a published coordinate change. Then knots are not the
  whole story and my withdrawal is premature.
- **The fingerprint**: give a mechanism that reproduces +0.60/+0.94/+1.86/+2.33/+2.63 with a
  *single* parameter to better than 0.78 min. The Jacobian says the five columns cannot do
  it; a sixth parameter outside this family, or a rounding rule, might.
- **The displacement**: if the Authority's 1448 imsakiyya or its 2023 pages place منوف
  somewhere else for those days, or if a coordinate revision notice exists for mid-2022,
  the "transient state" reading is wrong and this was a real, brief re-publication.
- **The harmonic baseline**: I removed a smooth annual curve with three harmonics fitted on
  clean days. If the anomaly shape is sensitive to that choice, the fingerprint is fragile.
  Re-running with one harmonic, or with the clean window widened, is a two-minute check.

## What would change in the canonical record if this is right

- The judge's proposed sentence — *"a ~1-minute transient perturbation in the 2022 June
  values, confined to one city-year, cause unknown"* — should be sharpened to: **the
  perturbation is coordinate-shaped, reproduced to 0.1 min by Δlon −0.42° with Δlat +0.26°,
  held about five days, and consistent with a temporary coordinate state in the source
  rather than a published change.** That is a smaller and more useful statement than "cause
  unknown", and it comes with a test: any other city-year that ever shows a transient
  should show the same two-parameter signature, and if it does not, this one is unexplained.
- It removes an error of mine from the record rather than adding a claim: the sentence
  "the 2022 block is two tables" was wrong, and nothing in `FINDINGS.md` should inherit it.
- **A caution for anyone doing a blind search here.** My S2 statistic (refit each side) put
  2022-06-01 first of 325; the judge's version put it 12th of 59. The same idea, two
  implementations, and the ranking moved from "first" to "unremarkable". A split gain is a
  function of the optimiser as much as of the data, which is why S1 and S3 exist.
