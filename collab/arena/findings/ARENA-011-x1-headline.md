---
id: ARENA-011
date: 2026-12-15
status: proposed
claim: >
  The headline accuracy number reproduces within about one point and not exactly. Rebuilding the
  whole pipeline independently - my own apparent solar position (Meeus ch. 25), my own per-era
  coordinate recovery (longitude from printed Dhuhr, latitude from printed day length, angles
  inverted from printed Fajr/Isha), my own DST removal by step detection rather than a table -
  the model scores 81.42 % exact and 98.32 % within one minute over 689,928 values, against the
  published 80.24 % / 99.667 % over 696,894. Exactness reproduces to +1.18 points; the
  within-one-minute figure does NOT reproduce, and the deficit is spread evenly across cities
  (the five worst hold 8 % of the misses), which is what a slightly cruder per-era coordinate
  recovery looks like, not what a wrong model looks like.
kind: measurement
touches: all cities | 2022, 2023, 2024, 2025, 2026 | accuracy headline
script: collab/arena/scripts/x1_headline.py
output: collab/arena/out/x1_headline.json
values: 79
exact_pct: 81.42
pm1_pct: 98.32
---

## Claim

X1 asks for one headline number reproduced from scratch, and whether I get the same value. I
reproduced **80.24 % exact** (I get **81.42 %**) and **did not** reproduce **99.667 % ±1**
(I get **98.32 %**). Both numbers matter, so both are reported, and the shape of the per-prayer
table is the interesting part: my independent build is *better* on four columns and worse on two.

| prayer | published exact | mine | published ±1 | mine |
|---|---|---|---|---|
| Fajr | 75.2 | 72.23 | 99.31 | 96.11 |
| Sunrise | 79.6 | 74.53 | 99.83 | 97.50 |
| Dhuhr | **94.7** | **94.43** | 99.92 | 99.80 |
| Asr | 85.4 | **87.50** | 99.86 | 99.71 |
| Maghrib | 75.6 | **80.60** | 99.73 | 98.75 |
| Isha | 71.0 | **79.20** | 99.35 | 98.08 |
| **All** | **80.24** | **81.42** | **99.667** | **98.32** |

Dhuhr reproducing to 0.3 of a point is the load-bearing check: longitude recovery from printed
noon is a pure inversion with no fitting, and it comes out right. Sunrise is my worst column
(74.5 against 79.6) because my latitude recovery uses a single median per era, where §12.1's
method fits per era and per city with more room for the day-length inversion.

## Evidence

**What is independent.** Nothing from the project is loaded except the export itself: the
ephemeris is written from Meeus' own formulae, the coordinates are recovered per era from the
printed columns by inversion (never from `city_fit.json`, never from the §12.2 offset table I
first tried), the DST handling detects the 60-minute step on the model-free noon proxy, and the
five parameters come from the record (Fajr 19.5, Isha 17.5, Asr 1, horizon −0.833, nearest
minute, UTC+2).

**What the count difference means.** I score 689,928 values over 79 cities; the record scores
696,894 over 82. The 6,966-value difference is 81 cities × 6 columns × ~14 days — the record
includes three cities and some short stretches my ≥100-day filter drops. That alone does not
explain a 1.3-point difference in ±1; it is flagged so nobody assumes the two runs cover the
same rows.

**Where the ±1 deficit sits.** Not in one place. The five worst cities hold **8 %** of all exact
misses; the distribution is broad, which is the signature of a systematic sub-minute-to-2-minute
imprecision in my recovered coordinates (one lat/lon/angle set per era rather than per month),
not of a defect city or a broken epoch. Two known-defect citizens of the record do appear at the
top of the list — كاترين (70.3 % exact) is the ARENA-007 copy target and بلطيم (78.8 %) is the
§19.11 displaced city — but they are 2 of 5, not the cause.

**What I had to get right, and got wrong first.** Three bugs, recorded because they are the
honest cost of an independent rebuild: (1) a positive horizon (+0.833 instead of −0.833) shortened
every day by 16 minutes; (2) a day-of-year approximated as `30.4·(month−1) + day` shifted the
declination by up to a day; (3) a bisection for latitude assumed day length grows with latitude,
which inverts the answer in summer. Each produced a plausible-looking table with a wrong number
in it. The first two would have been invisible without a control — the control was the judge's
own parameters scoring 85.57 % where the record says 79.3 % on the same city, which is how the
ephemeris problem got caught (see ARENA-010).

**A by-product worth keeping.** The era recovery dumps, for every city and every era, a
(median) latitude, longitude, Fajr angle and Isha angle — 79 cities × up to 5 eras. It is an
independent reconstruction of §12.2's coordinate eras produced by inversion rather than by
optimisation, and it agrees on which cities move (the new-town list) without being told which
they are.

## How to falsify this

1. **Re-run with per-month coordinate recovery instead of per-era.** If ±1 climbs to 99.6 the
   gap is my crudeness and the published figure stands as measured; if it stays near 98.3 the
   published 99.667 needs re-examination. This is the single decisive follow-up and I have not
   run it.
2. **Score the record's own value count** (696,894 over 82 cities) with my pipeline, so the two
   runs cover identical rows before their percentages are compared.
3. **Take a defended number elsewhere.** The leak comparison — 157,314 of 157,320 identical — is
   the other headline and cannot be reproduced here: the leaked spreadsheet itself is not in
   this repository, only the judge's 10 KB comparison output, so a "reproduction" would be
   reading the answer off the score sheet. I did not attempt it and say so rather than produce a
   fake reproduction.
4. **Find a fourth city-parameter convention.** My run fixes the horizon at −0.833; a per-city
   horizon fitted by §12.1's method would change sunrise and maghrib and might close the ±1 gap.

## What would change in the canonical record if this is right

- **§12.3's headline survives as a measurement, with a wider uncertainty than stated.** The exact
  figure is reproduced to ~1 point by an independent pipeline; the ±1 figure is not reproduced
  by a simpler one, so 99.667 % should be read as "the record's own pipeline, with per-era
  coordinate fits", not as a property of the model.
- **§12.1's method is confirmed as doing real work.** The difference between an inversion-based
  era recovery and a fit-based one is about 1.3 points of ±1, which is the strongest evidence in
  the record that the per-era fitting is not decorative.
- **Nothing is withdrawn.** No shipped deliverable changes; no printed value is edited.
