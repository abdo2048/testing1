---
id: QWEN-004
date: 2026-12-18
status: proposed
claim: >
  One national angle is the right shape. At fixed latitude the Fajr-to-noon
  interval agrees across cities to 0.47 min (the rounding floor); across 119
  same-latitude / different-longitude city pairs the interval difference has
  std 0.74 min and seasonal slope at most 0.129 min per 100 days, and no city
  deviates from its latitude bin by more than 2 min. No per-city or per-season
  angle drift is present.
kind: measurement
touches: fajr,isha | 2023,2024,2025,2026,2027
script: collab/qwen/scripts/q5_angle_shape.py
output: collab/qwen/out/q5_summary.json
values: 119
exact_pct: null
pm1_pct: null
---

## Claim

A single national Fajr/Isha angle, combined with each city's latitude, explains
the archive. There is no structure-dependent angle: not per city, not per
season. Statistics only — no solar formula, no coordinates, no angles computed.

## Method (no astronomy)

- **Solar-noon proxy = the archive's own Dhuhr column** (FINDINGS: Dhuhr = solar
  noon + 0, rounded). Interval dF = Dhuhr - Fajr, dI = Isha - Dhuhr. Both are
  **DST-invariant** (the two terms shift together), so no DST handling is needed.
- **Latitude proxy = summer day length** (Maghrib - Sunrise, median over Jun
  15-25 across years) — monotone in latitude, derived from the data, not from a
  model. **Longitude proxy = winter Dhuhr** (median over December).
- **Test 1 (the clean one):** pairs of cities with |day-length difference| <= 1
  min (same latitude to ~0.2 deg) but |winter-Dhuhr difference| >= 8 min
  (clearly different longitude). If the angle is national, dF must be equal for
  the pair on every date, regardless of longitude. 119 such pairs, >= 200 common
  dates each.
- **Test 2:** bin cities by day length into 1-minute bins (34 bins); within each
  bin the per-date spread of dF. No regression, so no functional-form confound.

## Evidence (`q5_angle_shape.py`, 2023-2027, 82 city keys)

| Quantity | Value |
|---|---|
| Same-latitude / different-longitude pairs | **119** |
| Pair dF-difference std (median) | **0.74 min** |
| Pair seasonal slope, abs median / max | **0.04 / 0.129 min per 100 days** |
| Within-latitude-bin per-date dF std, median / p90 | **0.47 / 0.50 min** |
| Cities with abs mean deviation from their bin > 2 min | **0** |

The 0.47-min within-bin spread is the **rounding floor**: dF is the difference of
two minute-rounded values, so two cities with the same true interval differ by
~0.4-0.7 min of pure rounding. The observed spread sits at that floor.

Concrete pair (full table in `q5_pairs.json`): **الاسكندرية / السلوم**
(Alexandria / Sallum) — day lengths within 1 min (same latitude) but winter
Dhuhr ~19 min apart (~4.8 deg of longitude). Their dF difference: std 0.84 min,
seasonal slope 0.103 min/100 d. Longitude moves Dhuhr by 19 min and Fajr by the
same 19 min, leaving the interval unchanged — exactly what a national angle
predicts.

## Interpretation (marked separate, S1)

- The angle is **national and constant**: longitude has no effect on the
  Fajr-to-noon interval, and there is no seasonal drift beyond ~0.5 min/year
  (max pair slope 0.129 min/100 d). The implied-angle spread at fixed latitude is
  at the minute-rounding resolution.
- The section-12.2 wrong-coordinate cities **pass** this test: their defect is in
  latitude/longitude, applied consistently to every prayer, so they share the
  national angle. This test detects angle drift, not coordinate error — the two
  defect classes are distinct.
- Converting the 0.47-min interval spread into degrees requires the hour-angle
  formula, which is outside this card's constraint; the formula agents can do
  that. The substance — tight spread, no drift — is answered in minutes.

## How to falsify this

1. Exhibit a same-latitude / different-longitude pair whose dF difference has a
   seasonal slope >> 0.5 min/100 d, or a std >> 1.5 min — that would be a
   per-city or per-season angle.
2. Exhibit a city whose mean dF deviates from its latitude bin by > 2 min — a
   per-city angle offset.
3. Show the within-bin spread is significantly above the rounding floor for a
   subset of cities — structure dependence.

## What would change in the canonical record if this is right

- Adds a formula-free confirmation that **one national angle is the correct
  model shape** (no per-city, no seasonal angle), complementing the judge's
  fitted 19.5/17.5. The defect is confined to coordinates, not the angle.
- Strengthens the separation of the two defect classes: coordinate errors
  (section 12.2) vs angle drift (none found).
