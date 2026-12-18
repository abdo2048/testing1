---
id: QWEN-002
date: 2026-12-18
status: proposed
claim: >
  An astronomy-free per-city change-point scan of the archive finds 74 level
  shifts in only 20 cities; the two multi-city break dates (2023-05-03, 12
  cities; 2024-01-01, 16 cities) are coordinate-correction batches confined to
  the section-12.2 wrong-coordinate cities, with raw one-day jumps of 13-17
  minutes and mixed per-city signs - not national parameter changes.
kind: measurement
touches: fajr,sunrise,dhuhr,asr,maghrib,isha | 2022,2023,2024,2025,2026,2027
script: collab/qwen/scripts/q2_changepoints.py
output: collab/qwen/out/q2_events_verified.json
values: 74
exact_pct: null
pm1_pct: null
---

## Claim

Treated as six pure time series (no prayer-time formula, no solar model), the
archive's breaks are **not national**. They are concentrated in the cities
FINDINGS section 12.2 already flags as carrying era-specific wrong coordinates,
and they arrive as two coordinated correction batches plus one isolated
transient.

## Evidence

Method (`q2_changepoints.py`, verified by `q2_verify.py`): for each city, split
its dates into contiguous runs; remove DST arithmetically (a >45-minute median
day-jump across the six columns is a clock change, subtracted cumulatively);
fit a robust 4-harmonic + linear smoother (a *statistical* seasonal baseline,
iterated 2.5-sigma clipping - not a solar equation); run a 14-day window-mean
step statistic with a 45-day persistence gate; trim 28 days off each run edge.
Threshold 1.2 min. `q2_verify.py` then reports the **raw one-day jump**
(x[t]-x[t-1] minus the local median daily rate) so magnitudes do not depend on
the smoother.

Sanity: the scan recovers **788 DST transitions** (the expected ~2/year/city)
and **74 non-DST level shifts in 20 distinct cities**.

The two shared break dates (>=5 cities):

| Date | Cities | Example raw one-day jumps (min) |
|---|---|---|
| **2023-05-03** | 12 | شرق العوينات fajr -17, dhuhr -16; رفح الجديدة +13..+14; رشيد الجديدة fajr -17 (04:36 -> 04:19) |
| **2024-01-01** | 16 | الحمام fajr +8, dhuhr +7 (05:19 -> 05:27); شرق العوينات dhuhr +17; رفح الجديدة -13..-14 |

Isolated transient: **منوف 2022-06-01**, maghrib/isha step -2.7/-3.1 min
(detrended), reverting - this independently reproduces the event ARENA-002
characterised by a coordinate fit, here found by a different method (raw
window-mean step, no coordinates used).

The 20 event cities are: الحمام، الصالحية الجديدة، العاصمة الادارية الجديدة،
الفشن الجديدة، المنصورة الجديدة، النوبارية الجديدة، بئر العبد الجديدة، بدر،
بني مزار الجديدة، بورسعيد الجديدة سلام، توشكي الجديدة، حدائق العاصمة،
رشيد الجديدة، رفح الجديدة، سفنكس الجديدة، شرق العوينات، شرم الشيخ، طابا،
غرب النوبارية، منوف - i.e. the section-12.2 defect set plus منوف. The remaining
~58 cities show **no** non-DST break at this threshold.

## Interpretation (marked separate, S1)

A national parameter change (one angle, one rounding rule) would step **all 78
cities on the same date with one sign and similar size**. What the data shows
instead is <=16 cities stepping together with **heterogeneous signs and sizes**
(+14 for one, -17 for another, on the same day). That is the signature of
**per-city coordinate corrections applied in batches**, not a national
parameter change. So the 2023-05 and 2024-01 breaks are best read as the
Authority correcting the wrong-coordinate cities of section 12.2 in two passes.

## How to falsify this

1. Produce a non-DST break date shared by >=5 cities **outside** the 20-city
   set above - that would refute "confined to the defect cities".
2. Show that on 2023-05-03 or 2024-01-01 **all 78** cities step with one sign
   and comparable size - that would make it a national change, not a batch.
3. Show the منوف 2022-06-01 excursion is an artefact of my smoother (it is not:
   the raw maghrib/isha values jump and revert).

## Limitations (honest)

- A change at the **first date of a run** is at the trimmed edge and invisible
  to a two-sided test. The judge's "2023-01" is the coverage rollout (81 cities
  begin 2023-01-01); a parameter change exactly there cannot be seen by this
  method. This is a blind spot, not a disagreement.
- The robust smoother **underestimates large steps** (it partially follows a
  17-min jump); the raw one-day jumps in `q2_events_verified.json` are the
  honest magnitudes. Dates and signs are unaffected.

## What would change in the canonical record if this is right

- Sharpens section 12.2 and the 2023-05 / 2024-01 breaks: they are
  **coordinate-correction batches confined to the defect cities**, not national
  parameter changes - the per-city sign heterogeneity is the proof.
- Adds an independent, astronomy-free confirmation of the منوف 2022 transient
  (different method from ARENA-002, same event).
