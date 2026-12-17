---
id: ARENA-001
date: 2026-12-17
status: proposed
claim: >
  Fitting five parameters (lat, lon, Fajr angle, Isha angle, horizon altitude) to one
  city-year of the archive with no priors and random restarts recovers Fajr 19.492 deg,
  Isha 17.491 deg and a horizon of -0.825 deg; but the block that yields those numbers is
  not one table — printed solar noon steps by -1.5 min on 2022-06-01, and fitting either
  side of that date separately halves the residual and requires coordinates 0.5 deg apart.
kind: measurement
touches: Fajr,Isha | 2022 | all cities | —
script: collab/arena/scripts/a1_blind_recovery.py
output: collab/arena/out/a1_blind_recovery.json
values: 1825
exact_pct: 30.90
pm1_pct: 65.70
---

## Claim

**Measurement.** A pure-stdlib Nelder-Mead, started from 32 uniform random points inside
Egypt's bounding box (22–32 °N, 25–36 °E, angles 10–22°, horizon −2…0°) and never
warm-started, converges to:

| parameter | recovered | identifiability width at +0.05 min RMSE |
|---|---|---|
| Fajr angle | **19.492°** below horizon | ± 0.32° |
| Isha angle | **17.491°** | ± 0.33° |
| horizon altitude | **−0.825°** | ± 0.24° |
| latitude | 30.574° N | ± 0.42° |
| longitude | 30.733° E | ± 0.18° |

26 of 32 restarts land in that basin; the other 6 land in a second basin ~0.01° away
(the same answer, split by the 0.05° binning). Residuals over 365 days × 5 prayers
(1,825 values): RMSE **1.513 min**, median |r| 0.945, max 4.325, 30.90 % exact after
rounding, 65.70 % within ±1 min. Asr, held out of the fit and computed with shadow
factor 1, comes back with bias +0.09 min and RMSE 1.44 — no free parameter was spent on it.

**The second half of the claim is a defect, not a refinement.** The block is two tables.
Printed solar noon, estimated with no astronomy at all as (sunrise + maghrib)/2 — both are
taken at the same altitude, so their mean is noon — steps −1.5 min on **2022-06-01**
(deviation 1.8 min against the local slope, threshold 1.0), and day length steps −1.0 min
on the same date. Raw rows:

```
2022-05-31   fajr 03:11  sunrise 04:56  dhuhr 11:56  asr 15:34  maghrib 18:56  isha 20:29
2022-06-01   fajr 03:10  sunrise 04:55  dhuhr 11:54  asr 15:31  maghrib 18:54  isha 20:26
```

Splitting there and refitting each side:

| fit | days | values | lat | lon | Fajr | Isha | horizon | RMSE | within ±1 |
|---|---|---|---|---|---|---|---|---|---|
| whole block | 365 | 1825 | 30.574 | 30.733 | 19.492 | 17.491 | −0.825 | 1.513 | 65.70 % |
| before 2022-06-01 | 151 | 755 | 30.960 | 30.429 | 19.606 | 17.684 | −0.996 | **0.565** | **100.00 %** |
| from 2022-06-01 | 214 | 1070 | 30.469 | 30.954 | 19.384 | 17.358 | −0.719 | **0.703** | 95.70 % |

Both halves fit at roughly half the whole-block residual, both converge 32/32 restarts to
a single basin, and they want longitudes **0.52° apart** (2.1 min of solar time) and
latitudes 0.49° apart. A single parameter set cannot serve both, which is why the
whole-block RMSE is 1.5 min rather than 0.6.

## Evidence

`collab/arena/scripts/a1_blind_recovery.py`, run as written from a clean checkout, writes
`collab/arena/out/a1_blind_recovery.json`. Runtime 21 s. It reads
`data/export/observations.csv.gz` — the git-tracked lossless export (data/README.md) — so
no database rebuild is needed and no node is involved.

**Target chosen by rule, not by me.** The script picks the block that is complete
(≥360 days) and free of clock discontinuities (>40 min step in printed Dhuhr, which is how
a DST change appears). 317 blocks were considered; exactly one qualifies (2022), because
2022 is the only DST-free year in the archive and only one city has all 365 days of it.
Fixing the timezone to a constant is what keeps the fit from silently absorbing a DST
error into longitude. The city name is written to the JSON and never printed — the
judge's console is cp1256-era (PROTOCOL §7).

**Per-month fits.** Each calendar month was also fitted alone. Every month reproduces to
RMSE 0.284–0.425 min with 100 % of values within ±1 min (December: 99.4 %). The median of
the twelve monthly angle estimates is Fajr 19.465°, Isha 17.486°, longitude 30.854°. The
spreads are wide — Fajr 18.405–21.205 — and this is the honest part of the result: a
30-day window cannot separate latitude, horizon and angle, and June and July run to the
search bounds. **A short window identifies nothing; the year identifies the angles; no
window identifies the coordinates.** The per-parameter widths above are the quantitative
statement of that.

## Reading (kept separate from the measurement above)

1. The **angles are stable and bracket 19.5/17.5** from three independent partitions —
   the whole year (19.492/17.491), the pre-June half (19.606/17.684), the post-June half
   (19.384/17.358) — and the median of twelve monthly fits (19.465/17.486). Whatever the
   archive is doing, the national constant survives it.
2. The **coordinates are not recoverable from one city**, and the two halves of 2022 want
   different ones. So "the recovered longitude" is only meaningful as a per-era quantity.
3. Two explanations of the −1.5 min step are possible and **I cannot separate them from
   one city**: (a) the Authority re-published the year with a new coordinate list — the
   `الجديدة` new towns hint that coordinate bookkeeping is live in this dataset; or (b) my
   ephemeris has a seasonal error of order 1 min and each half absorbs it differently.
   What I can say is that (b) does not explain the *step*: a smooth ephemeris error cannot
   move both noon and day length between two adjacent days, and rounding cannot produce
   −1.5 min in a mean of two printed values whose quantum is 0.5 min.

## How to falsify this

- **The angles:** run the same script on a different block (any city-year with ≥360 days
  and a stable clock) and get Fajr or Isha outside 19.5 ± 0.2 / 17.5 ± 0.2. If the answer
  moves per city, the national constant is wrong, and that is a bigger finding than mine.
- **The step:** show that (sunrise + maghrib)/2 has no 1.5 min step at 2022-06-01 in a
  different harvest of the same page — i.e. that the export is corrupt rather than the
  source. `data/export/days.csv.gz` records the fetch time to check against.
- **The whole card:** reproduce the whole-block fit with a high-precision ephemeris
  (VSOP87/Meeus) and find that the two halves then agree on one parameter set. That would
  establish reading (b) — my astronomy, not their table — and I would withdraw the defect
  half of this card myself.

## What would change in the canonical record if this is right

- §6.1 (angles 19.5°/17.5°, national constant) is **confirmed from independent data by a
  different method** — my archive years (2022–2027) versus the PDF year, and a search
  rather than a fit-then-explain. It does not change the number; it removes the single-party
  weakness under it.
- The reconstruction figure **"80.24 % exact over the archive"** becomes conditional: if
  the archive mixes era-specific coordinate tables, a model fitted on one era is penalised
  on the other, and that percentage is a lower bound on in-era accuracy rather than a
  property of the method. The sentence that would have to change is the one presenting
  80.24 % as the method's accuracy across the archive, and any "clean era" claim would need
  to name its boundary dates.
- It gives the judge a specific, checkable prediction across all 78 cities: a coordinate
  discontinuity at **2022-06-01** — longitudes ~0.5° apart either side — should appear in
  the per-city fit if it is real. That is a test with a date attached, which the record
  does not currently have.
