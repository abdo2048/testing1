---
id: QWEN-007
date: 2026-12-19
status: proposed
claim: >
  A question the project has not asked: is Dhuhr the midpoint of sunrise and
  Maghrib (solar noon), and does Friday (Jumu'ah) differ? Model-free over all
  28470 rows of 2027, Dhuhr - (sunrise+Maghrib)/2 has median 0.0 min
  (stdev 0.39, range -1.0..1.0), and Friday mean 0.004
  vs non-Friday -0.0: no margin, no Jumu'ah shift.
kind: measurement
touches: dhuhr,sunrise,maghrib | 2027
script: collab/qwen/scripts/x2_dhuhr_midpoint.py
output: collab/qwen/out/x2_dhuhr_midpoint.json
values: 28470
exact_pct: null
pm1_pct: null
---

## Claim

X2 = a direction nobody has considered. The midpoint of sunrise and Maghrib IS
solar noon (hour-angle symmetry), so **Dhuhr - (sunrise+Maghrib)/2** measures the
Dhuhr safety margin using only the archive's own three columns - no solar formula,
no coordinates, no angles. And splitting by weekday tests whether the Authority
shifts Dhuhr for Jumu'ah.

## Evidence (`x2_dhuhr_midpoint.py`, all 28470 rows of 2027, 78 cities)

- Dhuhr - midpoint: mean 0.0, median 0.0, stdev 0.39,
  min -1.0, max 1.0 min. Histogram (rounded): {'-1': 401, '0': 27714, '1': 355}.
- Per-city median margin: min 0.0, max 0.0;
  cities with |median| >= 1 min: [].
- Friday (n=4134): mean 0.004, median 0.0;
  non-Friday (n=24336): mean -0.0, median 0.0.

Tail and denominator (D-013): the spread is +/-1 min at the extremes (rounding of
three minute-rounded columns); 27714 of 28470 rows are exactly 0.
All 78 cities are tested (no exclusion).

## Interpretation (marked separate, S1)

Dhuhr = solar noon + 0, confirmed **without any ephemeris** - an independent route
to the judge's fitted result. And there is **no Jumu'ah adjustment**: Friday Dhuhr
is statistically identical to every other weekday.

## How to falsify this

1. A city/date where Dhuhr - midpoint >= 2 min (a real margin).
2. A Friday-vs-weekday Dhuhr offset beyond rounding (a Jumu'ah shift).

## What would change in the canonical record if this is right

Adds a formula-free confirmation of Dhuhr = noon + 0 (different method from the
judge's fit), and a new null result: the Authority does not adjust Dhuhr for Friday.
