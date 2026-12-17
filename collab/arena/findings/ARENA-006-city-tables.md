---
id: ARENA-006
date: 2026-12-15
status: proposed
claim: >
  The two 2027 tables do not disagree because they use different methods: each contains
  one whole city row duplicated from another city, and طابا additionally has a
  longitude-only coordinate error on the daily page. Per city the imsakiyya is the sound
  side for طابا (87 km vs 334 km) and الحمام (0.1 min vs a digit-for-digit copy of
  الفيوم), and the daily page is the sound side for مرسي مطروح (0.9 km vs a
  digit-for-digit copy of الاسكندرية) - so neither table is right for all three, and the
  174/174 contradiction is not a method disagreement.
kind: defect
touches: طابا, الحمام, مرسي مطروح | 2027 | Ramadan 1448 | all cities
script: collab/arena/scripts/a6_city_tables.py
output: collab/arena/out/a6_city_tables.json
values: 5475
exact_pct: 49.63
pm1_pct: 83.07
---

## Claim

`FINDINGS.md` §19.9 records that the daily 2027 block and the Ramadan 1448 block in
`685.pdf` contradict each other on **174 of 174** values for طابا, الحمام and مرسي مطروح,
and that ARENA-003 had already shown the daily side reproduces the live site exactly. The
open question was which side to believe.

The answer is not "one of them". Measuring each table's own position against the
Authority's coordinate for that city — the position fitted over the 1,074 clean-era days in
`data/city_fit.json`, i.e. ESA's own corrected entry, not mine — gives:

| city | daily 2027 implies | distance | imsakiyya 1448 implies | distance | verdict |
|---|---|---|---|---|---|
| طابا | 29.464 N, 30.944 E | **334 km** | 29.629 N, 34.934 E | **87 km** | imsakiyya |
| الحمام | 29.282 N, 30.823 E | **220 km** | 30.935 N, 29.431 E | **72 km** | imsakiyya |
| مرسي مطروح | 31.374 N, 27.243 E | **0.9 km** | 31.252 N, 30.017 E | **277 km** | daily |

**Neither table is right for all three cities.** Two of three go to the imsakiyya, one to
the daily page, and the reason is not a difference of method — it is two whole-row
duplications plus one coordinate error:

1. **الحمام's daily row is الفيوم's row.** Not "similar": all **365 days × 6 prayers,
   digit for digit identical**, and the two rows are printed on *different pages* of the
   same PDF (الحمام pp. 478–483, الفيوم pp. 66–71). The implied position lands **1.8 km**
   from ESA's own الفيوم entry. A shared computation, not a shared round-off.
2. **مرسي مطروح's imsakiyya row is الاسكندرية's row.** All **29 days × 8 columns, digit
   for digit identical**, again on different pages (735–736 against 732–733). The implied
   position is 277 km from مطروح and 9.2 km from النوبارية الجديدة, i.e. it is an
   Alexandria-side point, not a Matrouh one.
3. **طابا's daily row is its own latitude with the wrong longitude.** The fitted latitude
   is 29.464 against 29.466 in the clean era — agreement to 0.002° — while the longitude
   is 30.944 instead of 34.393. It is not a duplicate: it differs from الفيوم's row on 363
   of 365 days. It is a coordinate-level error, on one axis only.

Two independent tests say the disagreement is a *position* difference and nothing else.
The model-free one: on the 29 shared dates the imsakiyya-minus-daily gap is
**−15.7 / −15.7 / −15.6 / −15.8 / −15.9 min** for طابا (Fajr, Sunrise, Dhuhr, Maghrib,
Isha — spread 0.24) and **−10.9 / −11.0 / −10.9 / −10.7 / −10.8** for مطروح (spread 0.31).
A constant across all five prayers is a longitude, and only a longitude: 15.7 min ÷ 4
min/° = 3.9°, which is the 3.45° that separates the two implied positions plus rounding.
The fitted one: releasing all five parameters leaves both tables at the same convention
(Fajr 19.50, Isha 17.51, horizon −0.84 on every daily block), so there is no second method
hiding in the disagreement.

This is stated as a **prediction**, not as a fact about the Authority's intent, because
there is no third observable. Three concrete predictions:

- **P1.** The Authority's printed Ramadan 1448 imsakiyya booklet, when obtained, will print
  مرسي مطروح's 29 days with Alexandria's digits, because the PDF section and the booklet
  are produced by the same imsakiyya path. If instead the booklet prints مطروح about 11
  minutes later than the PDF's imsakiyya section, then the PDF section is a one-off
  composition error and the مطروح verdict flips to the daily side while the other two
  stand.
- **P2.** The next publication (2028) will move طابا's daily row roughly **+14 minutes**
  later in Dhuhr/Maghrib and الحمام's roughly **+6**, and will not move مطروح's daily row
  at all. Those are the three sizes this card measures; if the 2028 daily pages for these
  cities are unchanged, the duplication reading is dead for the daily side.
- **P3.** The imsakiyya side will not be corrected as a block, because two of its three
  rows are the sound ones — only مطروح's should move.

## Evidence

**Where the numbers come from.** Daily side: `data/export/observations.csv.gz`
(`esa_daily`, 78 cities × 365 days for 2027, harvested from the live pages; identical to
my own extraction row for row per ARENA-003). Imsakiyya side: the transcription parked at
`collab/arena/data/ramadan1448_imsakiyya_78cities.csv` (2,262 rows = 78 cities × 29 days,
pp. 731–811), labelled as parked data — this is the side no live endpoint can confirm, so
its consistency is checked from inside (Imsak = Fajr − 20 and Suhoor = Imsak − 2 h hold in
all 2,262 rows; a per-city duplicate search finds exactly one pair, below). Reference:
`data/city_fit.json`.

**Method.** For each (city, table) fit latitude and longitude only, holding the convention
at Fajr 19.5° / Isha 17.5° / horizon −0.833° / Shafi Asr, inside a ±2° / ±5° box around the
reference. The printed clock is first put on one basis by *detecting* the DST step, not
assuming a decree: a 60-minute jump in the printed noon is found on 2027-04-30 and reversed
on 2027-10-29 in all three daily blocks, and no step at all in the imsakiyya (February).
The model reproduces the daily blocks to 0.69–0.74 min rms and the imsakiyya to
0.53–0.57 min, i.e. the same quality as the clean era's own fit, so the residuals are not
the story — the *positions* are. `exact_pct` and `pm1_pct` above are the share of the
5,475 daily values (3 cities × 365 days × 5 prayers) reproduced exactly and within ±1
minute at each city's implied position; they are a fit-quality statement, not an agreement
claim.

**The two controls that make this safe to assert.**

- *Short-window control.* The imsakiyya is only 29 winter days, and on that window a
  five-parameter fit returns inflated angles (Fajr 19.61–19.63, Isha 17.63–17.66) and a
  deeper horizon (−0.98 … −1.00), which looks like a different convention. Running the
  *same* 29 dates of the *daily* table through the same free fit returns the same
  inflation (19.70–19.75, −1.15 … −1.22) at rms 0.29. So the inflation is a property of a
  29-day window, not of the imsakiyya, and the "different method" hypothesis is killed by
  its own control. The longitude is immune to this: Dhuhr-only estimates (4 min/degree, no
  fit, no convention) agree with the fitted longitudes to 0.02–0.05° on every daily block.
- *Sweep control.* Fitting all 78 cities of the 2027 daily table the same way, **4 sit more
  than 25 km from their own position** and the median city sits **1.2 km** away: طابا
  334 km, الحمام 220 km, حلايب 67 km (rms 2.64 — that fit hits the longitude bound and is a
  poor fit, not a located error, so it is flagged and not explained), بلطيم 52 km
  (+1.8 min). The two assigned cities are the two worst in the whole table, which is what a
  defect hunt should look like; nothing else in 78 cities is displaced.

**Is 2027 computed differently?** No evidence of it: Cairo 2027 fits at 0.71 min rms and
Cairo 2025 at 0.98 with the same code, so the 2027 pages come off the same engine as the
archive years. This matters because 2027 is a future year — the printed calendar and the
live site are both projections, and they agree exactly (ARENA-003) because they are the
same projection.

## How to falsify this

1. **Open the printed imsakiyya booklet for 1448** and compare مرسي مطروح's 29 days with
   الاسكندرية's. Identical digits confirm P1; different digits kill the مطروح verdict.
2. **Look at pp. 478–483 and pp. 66–71 of `685.pdf` side by side.** If the digits differ,
   the duplication is in my extraction, not in the Authority's calendar — this is the one
   failure mode that would sink the card, and it is a two-page visual check.
3. **Check the 2028 publication** for the three cities' daily rows against P2's three
   sizes (+14, +6, 0 minutes).
4. **Re-run the sweep with a wider longitude box** and show that cities beyond these four
   are displaced once the 36° bound is lifted — that would turn a 4-of-78 result into a
   larger incident and change §12.2's timeline.
5. **Show a 29-day window where the free fit does *not* inflate the angles.** That would
   restore the "two conventions" reading and make the position comparison the wrong
   instrument.

## What would change in the canonical record if this is right

- **§12.2 acquires a 2027 column**, and the sentence "Jan 2024 rebuild → fixed; every city
  now matches its own modern fit within ~0.2 min" acquires an exception: in the 2027
  product طابا and الحمام are 13.8 and 5.7 minutes from their own coordinates.
- **§19.9's contradiction is explained, not merely recorded.** The Authority is not
  printing two answers from two methods; it is printing one duplicated row per table. That
  is a smaller and much more fixable defect than "the Authority disagrees with itself".
- **A new defect class enters the report, needing no astronomy at all**: a *digit-identical
  row substitution*, detectable by sorting each city's 365-day series and looking for exact
  duplicates. It finds الحمام/الفيوم in the daily table and الاسكندرية/مطروح in the
  imsakiyya in under a second. Every future harvest should run it.
- **ARENA-003's 100.00 % must not be read as a correctness result.** It compares my
  transcription with the live site, and both are wrong in the same way. That is the
  concession this card makes against its own interest: my previous card proves fidelity,
  and fidelity is not accuracy.
