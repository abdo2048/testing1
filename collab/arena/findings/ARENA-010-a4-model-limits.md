---
id: ARENA-010
date: 2026-12-15
status: proposed
claim: >
  Four of the five extra freedoms fail to buy anything held out, and one buys a lot. Per-city
  angles over one national set: 85.50 % vs 85.88 % exact, no gain. A separate horizon for sunrise
  and maghrib: 85.86 %, no gain. A two-regime angle set split at 2025-01-01: 85.88 %, no gain.
  A fitted elevation: not a model at all - the free horizon lands at 0.844 deg in every one of 78
  cities (p10 0.841, p90 0.847), implying 0 m of height for 78 of 78, so the fifth parameter is
  the refraction constant and no city needs a hillside. What does buy accuracy is a seasonal
  drift in the twilight angles: held-out exact rises 85.88 -> 90.42 and within-1-minute 99.93 ->
  99.98 with four parameters shared by the whole country (fajr -0.083 sin, -0.014 cos; isha
  +0.047 sin, +0.008 cos degrees), and those four numbers are the same when fitted on 2025 alone
  and on 2026 alone, so it is seasonality and not a drift between years.
kind: measurement
touches: all cities | 2025, 2026 | model shape
script: collab/arena/scripts/a4_model_limits.py
output: collab/arena/out/a4_model_limits.json
values: 78
exact_pct: 90.42
pm1_pct: 99.98
---

## Claim

A4 asked which extra degree of freedom breaks the five-parameter model. The answer is none of
the structural ones and exactly one of the physical ones, and the split is sharp enough to state
as a table rather than an argument.

| model | free params | held-out exact % | held-out ±1 % | rmse | ΔAIC | verdict |
|---|---|---|---|---|---|---|
| NAT — national angles 19.5/17.5/−0.833 | 2 per city | 85.50 | 99.94 | 0.343 | +1,029 | buys nothing |
| **BASE — the canonical five** | 5 per city | **85.88** | **99.93** | 0.342 | 0 | reference |
| ASYM — separate sunrise/sunset horizon | 6 per city | 85.86 | 99.93 | 0.342 | +106 | buys nothing |
| SEAS — per-city seasonal angle drift | 9 per city | 90.47 | 99.98 | 0.314 | −27,521 | **improves** |
| **SEASN — one national seasonal drift** | 5 + **4 national** | **90.42** | **99.98** | 0.315 | — | **improves, parsimoniously** |
| TWO — separate angle set before/after 2025-01-01 | 8 per city | 85.88 | 99.93 | 0.342 | +468 | buys nothing |

Read the first two rows together: **per-city angles are worth 0.38 points of exactness over a
single national angle set**, on 165,672 held-out values (78 cities x 354 test days x 6 columns). The spread of fitted angles across
cities that §8 reported is real but its seasonal and geographic structure is nearly flat, and
at the printed minute it changes almost nothing. The model is not saved by per-city tuning.

Read the last two rows together: **four numbers for the whole country recover essentially all of
the per-city seasonal gain** (90.42 of 90.47) — which means the effect is national, one physical
cause acting on every city at once, not a bag of per-city fudges.

## Evidence

**Method** (`a4_model_limits.py`). Era 2025-01-01 … 2026-12-09, 78 cities, 708 days each. DST is
removed per city by detecting the 60-minute step on the model-free noon proxy
`(sunrise + maghrib)/2` — no table of Egyptian DST dates is assumed, so a wrong table cannot
manufacture or hide an effect. Even days train, **odd days test**; every model is fitted per
city by Nelder-Mead on training days only and scored on days it never saw. Exactness is the
share of the six printed columns reproduced as the same integer minute; ±1 is within a minute;
AIC is computed on training residuals with the parameter count of each model.

**The elevation answer, with numbers.** Fitting the horizon freely returns 0.844° (median) with
p10 0.841 and p90 0.847 across 78 cities. Converting to a physical height with the standard
`h = ((horizon − 0.833)/0.0347)²` gives a median of **0 m** and **0 of 78** cities implying more
than 100 m. A hillside is not in this data: the fifth parameter recovers the refraction constant
to ±0.006° and nothing else. Any card that reports "fitted elevation per city" is reporting the
horizon under a different name.

**The one freedom that pays.** The seasonal term is
`angle(t) = angle + a·sin(2πt/365) + b·cos(2πt/365)` applied to Fajr and Isha. Estimated per
city on training days (median over 78 cities): Fajr **−0.083 / −0.014**, Isha **+0.047 / +0.008**
degrees. The per-city spread of the Fajr sine term is p10 −0.09, median −0.08, p90 −0.07 — the
78 cities agree to two hundredths of a degree, which is why the national version costs nothing.

**The test that separates seasonality from drift.** The same four numbers, fitted on 2025 alone
and on 2026 alone:

| year | fajr sin | fajr cos | isha sin | isha cos |
|---|---|---|---|---|
| 2025 | −0.083 | −0.012 | +0.046 | +0.008 |
| 2026 | −0.083 | −0.015 | +0.048 | +0.007 |

Identical to two decimals in both years, so the term tracks the day of the year, not the passage
of time. A drift between the years would have flipped the sign or halved the amplitude in the
second year.

**A finding about the record's own numbers, met on the way.** The project's textbook solar
approximation carries a declination error of a few tenths of a degree. Using it, the *judge's own
fitted parameters* for 6اكتوبر score 38 % exact on the 4,248 values of the same 708 days and
show a ±1.5 min seasonal swing in day length. Replacing the ephemeris with Meeus (ch. 25) and changing nothing else gives
**85.57 % exact and 99.69 % ±1** for the same parameters over those 708 days — the ±1 figure
reproducing `city_fit.json`'s 99.69 to the hundredth, and the exact figure landing six points above its recorded 79.3 (which covers a longer
1,074-day era, so the two are not the same sample). So §12.3's 80.24 % is partly an ephemeris artefact, and any A4
run that leaves the ephemeris unfixed will attribute that error to the *model* and "discover" a
seasonal angle drift that is really a seasonal declination error. I hit exactly that trap first:
with the old ephemeris SEAS looked like it bought 11 points.

## How to falsify this

1. **Show a held-out gain from a structural freedom.** Per-city angles, the sunrise/sunset
   asymmetry or the two-regime split, on the same split with a different optimiser, gaining more
   than 0.5 points of exactness. I get ≤0.02 for all three.
2. **Show that SEAS gains nothing with a different seasonal basis.** I used a single annual
   harmonic. A spline in day-of-year, or a term in `1/cos(lat)`-like geometry, could absorb the
   gain without any angle drift existing — that would make the finding "a 4-parameter seasonal
   correction is needed" rather than "the angles drift", which is weaker but still a defect in
   the constant-angle model.
3. **Find the physical cause and show it is not an angle.** A seasonal refraction or a
   temperature-dependent horizon would produce the same residual. The archive cannot separate
   "the Authority varies its angles" from "the Authority holds the angles and varies the
   refraction" — only the net effect is measured here.
4. **Break the national claim.** If the four national parameters are fitted on half the cities
   and scored on the other half and the gain vanishes, the effect was local after all. I did not
   run this split; it is the cheapest remaining check.

## What would change in the canonical record if this is right

- **§8's parameter table gains a clause.** The five parameters are right, but Fajr and Isha carry
  a national seasonal term of about 0.08° and 0.05°; a purely constant-angle statement is
  accurate to ~86 % of printed values, not to ~90 %. That is the difference between "the model
  reproduces the Authority" and "the model nearly reproduces it".
- **§12.3's 80.24 % needs a footnote.** Part of the gap to 100 % is the scoring ephemeris, not
  the Authority's algorithm: with Meeus the same parameters score 85.6 % on a clean city.
- **"Fitted elevation" should be struck from the defect vocabulary.** It measurably equals the
  horizon parameter and no Egyptian city needs it.
- **No printed value is edited and no reconstruction changes.** This card re-scores the model
  against data already in the archive.
