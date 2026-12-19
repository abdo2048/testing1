---
id: QWEN-006
date: 2026-12-19
status: proposed
claim: >
  The printed Cairo Ramadan 1447 imsakiyya equals the served archive on all six
  prayers for all 29 dates (174/174 values, 0 differing),
  so the 1975 +5/-5 Maghrib/sunrise precaution is absent from the modern printed
  sheet as well as from the served values.
kind: measurement
touches: maghrib,sunrise,fajr,dhuhr,asr,isha | 2026
script: collab/qwen/scripts/q7_margin.py
output: collab/qwen/out/q7_margin.json
values: 174
exact_pct: 100.0
pm1_pct: 100.0
---

## Claim

Q7 asks whether the 1975 +5 min Maghrib / -5 min sunrise precaution survives in
any modern value. The decoded printed Cairo Ramadan 1447 sheet
(`data/emskaya_1447_cairo.json`, from `1447/القاهرة2.jpg`) is compared with the
served archive on the same 29 Gregorian dates (2026-02-19 .. 2026-03-19).

## Evidence (`q7_margin.py`, full export)

- 29 dates x 6 prayers = **174 values; 0 differ.**
- Per column, printed-minus-archive (minutes): all of fajr/sunrise/dhuhr/asr/maghrib/isha
  have min=max=mean=0 and nonzero=0. Maghrib printed runs 17:47 -> 18:06 across the
  month and equals the archive exactly, day for day.

`exact_pct`/`pm1_pct` here are agreement rates over the 174 compared values
(all identical), per D-008.

## Interpretation (marked separate, S1)

The printed imsakiyya carries **no +5-minute Maghrib margin**: it is the served
value, which the record already shows equals geometric sunset to within seconds.
The 1975 precaution was therefore dropped somewhere between 1975 and 2022 (the
archive's start); by 2026 it is gone from both print and served output.

## How to falsify this

1. A date in the window where printed Maghrib differs from the archive by >=2 min.
2. A Facebook card or another city's 1447 sheet showing Maghrib = archive + ~5 min.

## Limits (honest)

Cairo is the only decoded 1447 city; the Facebook cards and other cities' sheets
are images I cannot read (no vision channel). Imsak/suhoor are out of scope (D-015).

## What would change in the canonical record if this is right

Closes the numeric half of Q7 for the decoded printed sheet: the margin is absent
from modern print and served values, sharpening the QWEN-001 open question (the
margin was dropped before 2022, not merely absent from the served archive).
