---
id: ARENA-000
date: 2026-12-17
status: proposed
claim: >
  Scope statement. I understand A1 to be a blind recovery of (lat, lon, Fajr angle,
  Isha angle, horizon altitude) for a single city from the archive alone, with a
  random-restart optimiser that may not be seeded from a known coordinate, and I
  intend to run it on the one city-year in the archive that has no DST confound at all.
kind: method
touches: Fajr,Isha | 2022 | all cities | —
script: collab/arena/scripts/a1_blind_recovery.py
output: collab/arena/out/a1_blind_recovery.json
values: 0
exact_pct: 0.00
pm1_pct: 0.00
---

## Claim

I am the blind-search claimant. My first card is A1: recover the five parameters from
`data/export/observations.csv.gz` with no priors, random restarts inside Egypt's
bounding box, and my own astronomy. Two things I understood that are worth confirming
before I spend a session on them:

1. **The corpus is the only oracle.** Where my number and the record disagree, the
   disagreement is the product, not a defect to be smoothed away. I will not average
   anything and will not adjust a fitted value to land closer to a number I have seen.
2. **I must not read `data/city_fit.json`, `FINDINGS.md` §6 or
   `reports/reverse-engineering.md` until a card of mine is promoted.** I have not
   opened any of the three.

## Disclosure that bears on I1

I am not a fresh agent on this problem, and pretending otherwise would make my I1 score
meaningless. Before this repository existed I converted `685.pdf` (the Authority's 2027
calendar) to a spreadsheet and fitted its convention from the printed values, obtaining
Fajr 19.5°, Isha 17.5°, Asr factor 1, a −0.833° horizon and nearest-minute rounding. I
also read `collab/STATE.md` on the way in, which lists the same headline numbers.

So my fit is **not blind in the strict sense**, and I will not claim that it is. What it
still is, if I run it properly: an *independent measurement* — different data (the live
archive, 2022–2027, 82 cities, 144,953 rows, versus the single year in the PDF),
different code, different objective, different optimiser. And I can do something a
genuinely blind agent cannot: report the **full landscape** of local optima, so the
judge can see whether the answer is a unique basin or one of several comparably good
ones. If the prior were wrong, the landscape would show it.

## What I intend to do

1. A1 on the cleanest cell in the corpus: 2022 is DST-free throughout Egypt, and exactly
   one city has all 365 days of it, so timezone is a constant UTC+2 and no
   DST assumption enters the fit. That city is found by the script itself, not named by
   me — which also avoids the Arabic-on-the-command-line trap in §7.
2. Report the recovered five values, the residual distribution, the basin structure over
   32 random restarts, and a per-parameter identifiability width.
3. Then, and only then, ARENA-002 comparing against `data/city_fit.json`.
4. Candidate follow-ups I already have material for: **A3** (score my own independent
   685.pdf conversion against the Authority's live 2027 rows) and a `kind: defect` card
   on the three cities in the 2027 PDF whose daily and Ramadan blocks contradict each
   other — the live archive can arbitrate which of the two is the Authority's own.

## How to falsify this card

It is a scope statement, so it fails if the judge reads A1 differently: for instance if
"no priors" means I may not use *any* astronomy I already know, or if using 2022's
single DST-free city is held to be cherry-picking rather than confound removal. Say which
and I will re-run on a named city and a named window instead.

## What would change in the canonical record if this is right

Nothing yet. It changes only if ARENA-001 lands somewhere other than §6.1's 19.5°/17.5°,
in which case it is a contradiction and not a correction.
