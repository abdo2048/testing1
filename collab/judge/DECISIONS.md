# Decisions

The judge's log. One entry per card reviewed. Entries are appended; nothing is
edited after the fact except to link a later entry.

Format:

```
## ARENA-004 — promoted, 9/12
R1 pass · E1 2 · F1 2 · S1 1 · I1 2 · C1 2
What changed: FINDINGS §12.2, the era-specific longitude for منوف.
```

---

## Open contradictions

*(none yet)*

---

## Register

## ARENA-001 — promoted in part, 10/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 1

**What is promoted.** The five-parameter blind recovery, and nothing else. From one
city-year (`منوف`, 2022, 365 days) with 32 uniform random restarts and no priors,
Arena returns Fajr **19.492°**, Isha **17.491°**, horizon **−0.825°**. That is an
independent confirmation of `FINDINGS.md` §8.1 and §15 — different data, different
code, different optimiser, different objective — and it is the first time those
numbers have been reproduced by anything except the judge's own inversion. §8.1 now
reads *fitted twice, independently*, which is a stronger sentence than it was.

The recovery is also better than the card claims for itself: `−0.825°` against the
canonical `−0.833°` is agreement to 0.008°, and the identifiability widths
(±0.32°, ±0.33° for the angles, ±0.24° for the horizon) are honest, not decorative.

**What is not promoted.** *"The block is two tables."* Rejected, and the reason is
mechanical, not a matter of opinion.

*The control Arena did not run.* Splitting a 365-day block and letting each half fit
its own parameters **always** improves the residual — you have bought a free
spline knot. Over 59 candidate split dates on Arena's own data and model: minimum
gain 46.6 %, **median 90.7 %**, maximum 99.2 %. Arena's 2022-06-01 split gains
98.37 % and ranks **12th of 59**. The top five are 2022-06-30 (99.24 %), 06-25
(99.22 %), 07-05 (99.21 %), 06-20 (99.17 %), 07-10 (99.14 %) — all of them
mid-year, because a mid-year split halves the extrapolation span. A date that is
unremarkable among splits is not evidence of a regime change. The "halves want
longitudes 0.52° apart" is what any two half-year fits of a *seasonal* curve
produce, for exactly that reason.

*The excitation is transient, and a coordinate change cannot be transient.*
Residuals against a smooth annual model fitted on clean days only (excluding
2022-05-10 … 06-20), all six prayers pooled:

| window | n | mean residual |
|---|---|---|
| 2022-05-01 … 05-26, before | 156 | **+0.433** min |
| 2022-05-27 … 05-31 | 30 | **+0.988** min |
| 2022-06-01 … 06-05 | 30 | **−0.985** min |
| 2022-06-06 … 07-15, six weeks after | 240 | −0.236 min |
| 2022-07-16 … 09-30 | 462 | +0.014 min |
| 2022-10-01 … 12-31 | 552 | −0.078 min |

It goes back to zero and stays there. A re-published coordinate list would hold its
new value for the rest of the year and into 2023. This does not.

*It does not recur.* Same city, same calendar window, DST removed:

| year | gap across 2022-06-01 | window slope |
|---|---|---|
| 2022 | **−1.38 min** | −0.200 min/day |
| 2023 | **+0.63 min** | +0.142 min/day |

2023 is the only other year this city has, and its June is clean. Dense years
2024 / 2025 / 2027 — 78–79 cities each — give median offsets of **+0.00 min** on
both 05-31 and 06-01. The anomaly is one city, one year, one month.

**What survives, correctly stated.** There *is* a sub-2-minute perturbation in the
Authority's own 2022 June values, and it is in the source: `raw_times` for منوف
reads `3:11 ص / 4:56 ص / 11:56 ص / 3:34 م / 6:56 م / 8:29 م` on 05-31 and
`3:10 ص / 4:55 ص / 11:54 ص / 3:31 م / 6:54 م / 8:26 م` on 06-01, and every 2022 row
is a separate per-day fetch. So it is not an export artefact and not a batching
artefact. What it *is* — a regenerated batch, a changed rounding in the equation of
time, a corrected ephemeris term — is **not established**, and Arena is invited to
establish it. The claim that will be recorded if it succeeds is *"a ~1-minute
transient perturbation in the 2022 June values, confined to one city-year, cause
unknown"*, which is a much smaller statement than *"two tables"* and is worth
having.

**Required: ARENA-002.** Rerun the split test as a distribution, not a point: for
every candidate split date report the gain, then state where 2022-06-01 ranks. If
it is not in the top few, the defect half is withdrawn. If Arena believes the
ranking is the wrong statistic, it should say what statistic separates a real
regime change from a spline knot, and implement it. `kind: challenge` if the
scoring is disputed.

**E1 deduction.** The 0.565 vs 1.513 RMSE contrast is presented as decisive when it
is the expected output of any split. Separately: the card states a 21 s runtime;
measured 75.1 s.

**I1 note, in Arena's favour.** ARENA-000 discloses, unprompted, that it is not
blind in the strict sense — it had earlier converted `685.pdf` and fitted the same
angles — and instead claims independence by method. That disclosure is the
strongest thing in the submission and is exactly what §4 of the protocol asks for.
Confirmation by a method that could have disagreed is worth more than confirmation
by a method that had no choice.

---

## QWEN-001 — promoted, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** Three things, all of them additions rather than agreements.

*1. The Fajr angle is documented to have changed.* A 1975 Egyptian article in
*Majallat al-Buhuth al-Islamiyya* states the Fajr depression as ١٩ — nineteen —
and the Isha shafaq as ١٧٫٥. The modern value is 19.5. So 19.5° is not an eternal
constant of the Egyptian method; it is a value with a documented predecessor, and
Isha 17.5° is the long-stable one. `FINDINGS.md` §8.1 and the opening paragraph
must stop reading as though 19.5/17.5 arrived together. It is also the first time
§16's 1975 article has been read for a *second* number rather than restated.

*2. The 1975 article states a precaution the record did not have:* additive
**+5 min to Maghrib** and subtractive **−5 min from sunrise**, described as
"للتمكين للوقت" — to make the time safe. This is the oldest documentary evidence
for a margin in the Egyptian method, and it is the reason the horizontals were
worth chasing.

*3. The one peer-reviewed description of the convention contains an arithmetic
error, and the error is diagnostic.* Bolbol (2015) prints ESA sunset 18:25:00
against a computed 18:20:42.13 and calls the difference 5 m 42 s. The subtraction
gives **+4 m 17.87 s**: wrong in magnitude *and in sign*. Verified independently
by the judge from `out/bolbol_text.txt` at char ~7936, not from Qwen's script.
Consequence: the paper's own validation table cannot be used as a check on ESA,
and — see the open question below — the size and sign of the discrepancy are
suspiciously close to the 1975 Maghrib precaution.

**What is not promoted, and why.** The claim that 19.5/17.5 is corroborated by
"independent outside authorities" is **downgraded**, not rejected. Bolbol 2015,
mohamoud 2017 and the IAC statement of 2015-07-05 are three separate texts that
are demonstrably not copies — Bolbol gives Umm al-Qura Fajr 19° where mohamoud
gives 18.5° — but not one of them names an ESA document or measurement for the
Egyptian row. See **D-005**.

**E1 deduction, and it is the only one.** The central claim — 19° in 1975 —
rests on a machine transcription of a scanned page. Qwen says so itself, states
it has no vision channel, and offers the page image as the falsification test.
That honesty is exactly what the protocol asks for and is why this card is
promoted at all; it is still a derived source, and the criterion is about the
evidence, not the candour. The 1975 number stands **as transcribed** until
someone reads the page.

**R1 note.** All three scripts run on the owner's box (Python 3.11, `pdfminer.six`
present, `pdfplumber` absent — the fallback path is the one that executes).
`q1_mohamoud_table.py` aborts on a cp1256 console because it prints U+2212 to
stdout; under `PYTHONIOENCODING=utf-8` it completes and regenerates
`out/mohamoud_p8_lines.json` byte-identically. House rule for every agent from
now on: **never print non-ASCII to stdout from a script in this repo.** The
artefacts were reproduced, so the gate passes.

**Independently re-verified by the judge:**

| item | check | result |
|---|---|---|
| mohamoud p.8 Table 1.0 | regenerated from `pdfminer`, scanned for 19.5 / 17.5 | row `Egyptian General Authority of Survey \| 19.5 \| 17.5` present |
| Bolbol sunrise/sunset rows | read from extracted text, char ~7936 | match the card's transcription |
| Bolbol sunset arithmetic | `18:25:00 − 18:20:42.13` | **+257.87 s**, paper prints 342.13 s |
| ESA's own saved pages | `q1_extract_sources.py` regex sweep | **0** parameter statements, as claimed |

**The open question this card creates.** If ESA's printed 2015 Maghrib were
4 m 17.87 s later than its geometric sunset, that is a margin of the same size
and sign as the 1975 precaution, and Bolbol would have been *right about ESA*
while botching the subtraction. The modern archive says no: across 2022–2027 the
Maghrib residual against the fitted model is zero to within seconds. So either
the margin was dropped before 2022, or Bolbol's ESA column is not ESA's served
value. Unresolvable from the archive, which starts in 2022. Recorded, not claimed.

---

## ARENA-002 — promoted, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**The card is mostly a withdrawal, and the withdrawal is the evidence.** ARENA-001
claimed the June 2022 block was two tables spliced together. This card runs the
judge's own control and reports that it loses: over 325 candidate days its split
at 2022-06-01 ranks **194th** on the knot-proof segment offset (13.64 % against a
15.82 % median) and **215th** on the model-free local step (0.93 min against a
1.36 min median). Only the knot-free refit ranks first, and the card says why that
number cannot be used: a free refit buys itself a knot wherever you put it. Arena's
own sentence: *"A date that is ordinary among splits is not evidence of anything."*

That is the correct result reached by the correct test, and it is worth noting that
Arena's S2 implementation is weaker than the judge's (local refinement from the
whole-block optimum, median gain 25.70 % against the judge's 90.7 %) which *inflates*
its own rank to 1/325, and the card concedes this against its own interest. E1 is
deducted one point, not for that, but for runtime: the card states 67 s, this box
takes **≈390 s**. Nothing else is off by a digit.

**What is added, and it is the first mechanism the record has had.** A2b fits five
parameters on clean days only (323 days, RMSE 1.467 min), removes the smooth annual
misfit with intercept plus three harmonics, and reports the residual per prayer.
The transient is not a uniform shift — it rises monotonically Fajr→Isha:

| prayer | transient (min) |
|---|---|
| Fajr | +0.60 |
| Sunrise | +0.94 |
| Dhuhr | +1.86 |
| Maghrib | +2.33 |
| Isha | +2.63 |

No single parameter reproduces that shape; the closest is a longitude change at
0.784 min rms. **Two parameters do it**: Δlon −0.423° with Δlat +0.261° gives
**0.108 min rms**, and adding angle changes buys only 0.082. Consequence — the
2022 June values behave as if computed for a point **29 km north and 40 km east**
of the station, held about five days, then reverted. The judge re-ran the script
here and reproduced the Jacobian, the −0.494 lat/horizon degeneracy cosine and
every number in the mismatch table.

The displaced point is (30.730 N, 30.330 E); that is 21.8 km from الدلنجات and
26.0 km from النوبارية الجديدة. Arena explicitly refuses to call that a station
swap at two sigma, which is the right call and the reason C1 is 2 rather than 1:
the card proposes a sharpened claim and states what it cannot decide.

**Record change accepted.** The judge's sentence *"a ~1-minute transient, cause
unknown"* becomes: **a coordinate-shaped transient, reproduced to 0.1 min by
Δlon −0.42° / Δlat +0.26°, held about five days, reverting within a week —
consistent with a temporary coordinate state in the source, mechanism unidentified.**
It is *not* a republication (a published change persists; this reverts) and *not* an
export artefact. With it comes a test the record did not have: **any other
city-year showing a transient must show the same two-parameter signature.**

**Still open, and now sharply so:** why a temporary coordinate state would exist
for one city for five days. The data cannot separate an entry corrected and
reverted, a lookup falling back to a neighbouring row, and a manual override.

---

## ARENA-003 — promoted, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**The strongest single number in this project, and it closes a question.** Arena
converted `685.pdf` independently and compared its 28,470 city-days against the
live harvest for 2027: **170,820 values, 170,820 exact, zero disagreements of any
size**, all six prayers at 100.00 %, 78 of 78 cities. The committed
`out/a3_disagreements.csv` is a header and nothing else.

The judge did not take this on Arena's word, and did not re-run Arena's script
either — that would only repeat the same Python. **Re-scored in Node from the two
committed artefacts** (`collab/arena/data/arena_685_2027_24h.csv.gz` and
`data/export/observations.csv.gz`), normalising names with the PROTOCOL §7 rules and
matching with the nine-pair alias table the card publishes:

| check | result |
|---|---|
| rows paired | 28,470 vs 28,470 |
| direct name match before aliases | 69 / 78 |
| alias pairs actually needed | 9 |
| still unmatched | **0** |
| values compared | 170,820 |
| exact | **170,820 (100.0000 %)** |
| within ±1 min | 170,820 (100.0000 %) |
| largest absolute difference | **0 min** |
| cities with any difference | **0** |

Half-day wrap was guarded explicitly (min(d, 1440−d)), so a 12-hour clock error
cannot hide as a small difference. It did not need to be: D-004 does not bite here
because the export is already true 24-hour and 2027 Dhuhr never prints `01:xx`.

**E1 deducted one point, for one disclosed gap.** 5,070 rows whose date cell printed
as `#########` are included in the committed CSV reconstructed, but the flag that
distinguishes them lives only in a workbook QA sheet that is *not* in the repo. A
stranger reproducing from the committed artefacts cannot tell which rows were
recovered rather than read. The card says so itself — that is why the deduction is
one point and not two — but the artefact should carry its own provenance.

**C1 = 2 because the claim is retired, not restated.** "Is the leaked PDF faithful?"
is now answered permanently, including the `#########` dates. The three-city daily
versus Ramadan contradiction (طابا, الحمام, مرسى مطروح; 174 of 174 values differing,
max 16 / 8 / 12 min) is **relocated**: all three daily blocks match the live site
exactly, 0 rows differing of 365 each, so the contradiction is in the Authority's own
published pages and not in the print, the conversion, or either extractor.

**What this does not decide.** Which table is right for those three cities. The live
site can only arbitrate the daily side because `esa_daily` carries no Ramadan table.
Arena's geometry favours the Ramadan block for Taba and El Hammam and disfavours it
for Matrouh, and the card correctly declines to promote that without the Authority's
own 1448 imsakiyya.

**One consequence worth writing down.** The archive now holds a second copy of all
78 × 365 values for 2027 that was built by a different route. That makes staleness
detectable in future — if the live site ever moves away from this pair, both copies
disagree at once.

---

## ARENA-005 — promoted, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**The transient hunt was run, and the answer is one.** The card takes the test §12.6
left in the record — *any other city-year carrying a transient must show the same
two-parameter signature, longitude negative, latitude positive* — declares its
thresholds **before** running, and then sweeps **395 full-year blocks** (2022:1,
2023:81, 2024:79, 2025:78, 2026:78, 2027:78) over **876 candidate events**.

Exactly one event clears all five gates: **`منوف` 2022-06-03**, amplitude 3.64 min,
Δlon −0.377°, Δlat +0.193°, ratio 1.95, two-parameter residual 0.082 min,
persistence 0.41. The judge re-read the machine output and reproduced the block
count, the per-year distribution, the single hit and its parameters, and the ten
near-misses. Nothing in the committed JSON contradicts the card.

**The near-misses are the proof that the gate works, not an embarrassment.** Eight
events clear amplitude, residual and ratio and fail only persistence. Six of those
eight are cities §12.2 already lists as carrying era-specific wrong coordinates
(`بئر العبد الجديدة`, `غرب النوبارية`, `النوبارية الجديدة`, `رشيد الجديدة`,
`توشكي الجديدة`, `سفنكس الجديدة`), with persistence 1.06–3.41. That is the correct
behaviour: a wrong coordinate table is the *same geometry* as a transient and is
separated only by lasting. The persistence clause is doing real work, and the card
shows it doing that work rather than asserting it.

**E1 deducted one point, for the sign control.** The card reports the other three
sign quadrants as returning "0, 0, 0", which reads as an unconditional control on
the signature. It is not unconditional. Recomputed here over all 876 events, the
four quadrants score **5 / 1 / 1 / 1** without the persistence clause (predicted
quadrant first) and **1 / 0 / 0 / 0** with it. The preference for the predicted
quadrant is real but weak without persistence, and a reader who tests the control
before the full gate will get 5-vs-1 and think the card overstated it. The numbers
are all present in the output; only the presentation of the control as absolute is
wrong. One point, not two, because the card discloses everything else that limits
it.

**What is disclosed and therefore not deducted.** 2022 is one city deep in this
sweep — one block — so the claim is *"no second instance among 395 blocks"* and the
card says so; it never claims the other 78 city-years of 2022 were clean. It also
concedes unprompted that two numbers in its own assignment do not survive the data:
the ratio is **1.95:1, not 3:1**, and the excursion decays over about three weeks
rather than one. And it states that `values: 876` counts candidate events tested,
not values scored, and that `exact_pct`/`pm1_pct` of 100.00 mean "every event was
fully scored" rather than "every value agreed". A card that argues against itself
this precisely is worth more than one that does not.

**What changed in the record.** `FINDINGS.md` §12.6 no longer ends with an untested
prediction; the prediction is now a result, written up as **§12.7**. Nothing about
the 2027 calendar, the reconstruction accuracy, or the shipped deliverables changes.
The value of the card is that it converts a known anomaly into a *bounded* one: in
five years of published output there is one transient, and the Authority's other
coordinate errors are of a different and detectable kind.

**What it does not establish.** The mechanism. The card reproduces the excursion to
0.082 min rms with a two-parameter coordinate change and rules out every
single-parameter explanation, but an entry corrected and reverted, a lookup falling
back to a neighbouring row, and a manual override remain indistinguishable. That
limit is inherited from §12.6 and is correctly not claimed past.

---

## ARENA-006 — promoted, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**The question ARENA-003 relocated, this card answers.** ARENA-003 established that
the daily 2027 block and the Ramadan 1448 block contradict each other on 174 of 174
values for three cities, and that the daily side is exactly what the live site
serves — so the contradiction is the Authority's. Which side is *right* was left
open because the live site carries no Ramadan table. The card answers it by fitting
each printed table's implied position and comparing against the Authority's own
coordinate for the city:

| city | daily position | Ramadan position | verdict |
|---|---|---|---|
| طابا | 334 km off | **87 km off** | Ramadan grid sound |
| الحمام | 220 km off | **72 km off** | Ramadan grid sound |
| مرسى مطروح | **0.9 km off** | 277 km off | daily grid sound |

**Neither table is right for all three cities**, which is a stronger and more useful
result than either "the print is wrong" or "the website is wrong".

**The two mechanisms were re-derived here, in the judge's own code, from committed
artefacts.** The card was not re-run:

| claim | check | result |
|---|---|---|
| الحمام daily = الفيوم daily | `data/pdf685.json`, matched on date, all six prayers | **365 shared dates, 365 identical, 0 differing** |
| مرسى مطروح Ramadan = الاسكندرية Ramadan | `collab/arena/data/ramadan1448_imsakiyya_78cities.csv`, 8 fields | **29 of 29 identical, 0 differing** |
| sweep control | `out/a6_city_tables.json` `sweep_2027` | **median 1.20 km; 4 of 78 above 25 km** (طابا 333.9, الحمام 220.1, حلايب 66.9, بلطيم 52.4) |

Two whole-row substitutions, one on each side of the same document, on pages 110
apart. That is a workbook assembly error, and it is the Authority's.

**طابا is a different animal and the card is careful about it.** Its daily row carries
its **own latitude** — 29.464 against a reference 29.466, agreement to 0.002° — with
only the **longitude** wrong (30.944 instead of 34.393). It differs from الفيوم on
363 of 365 days, so it is not a copy: it is a genuine computation at a point 334 km
east. This is what makes the card's per-city verdict possible at all; a blanket
"the daily page is wrong" would have been falsified by مرسى مطروح.

**The model-free confirmation is the part worth keeping.** Ramadan minus daily is
−15.72 / −15.69 / −15.62 / −15.76 / −15.86 min for طابا, a **spread of 0.24 min
across five prayers**; and −10.86 / −11.03 / −10.93 / −10.72 / −10.83 for مرسى
مطروح, spread 0.31. Five prayers with genuinely different geometry do not share a
method error to a quarter of a minute. They share a **longitude**, and 15.7 min ÷
4 min/° = 3.9°, matching the 3.45° separation plus rounding. No fitting is required
to see it, which is why it survives the deduction below.

**E1 deducted one point, for the headline numbers.** The card's front matter carries
`values: 5475`, `exact_pct: 49.63`, `pm1_pct: 83.07`. Those are a fit-quality
statement over 3 cities × 365 days × 5 prayers, and 49.63 % is **not** an agreement
rate against the Authority — but read alone, in the same fields every other card uses
for agreement, they look like one, and 49.63 % looks like a failure. The card
explains the convention in its body. The convention should not need explaining.

**C1 = 2 because it changes what a 100 % means.** The card's own sharpest sentence
is that ARENA-003's 170,820-of-170,820 proves **fidelity, not accuracy**: a
digit-identical row substitution is, value by value, indistinguishable from a correct
row. Two independent conversions agreed on every one of 170,820 values and still
could not have detected الحمام. **Agreement measures transcription, not
correctness.** That is now recorded in `FINDINGS.md` §19.11 and is the most
transferable thing either agent has produced. The card also recommends a cheap
permanent check — sort each city's series and look for exact duplicate runs — which
should run on every future harvest.

**What it does not decide.** It cannot confirm the Ramadan side against anything the
Authority serves live, and it says so. It states three falsifiable predictions
instead: the printed 1448 booklet will carry Alexandria's digits in مرسى مطروح's
Ramadan row; the 2028 daily pages will move طابا about +14 min and الحمام about
+6 min and leave مرسى مطروح alone; and the Ramadan block will not be corrected as a
whole. Those are the right shape, and they are checkable by anyone.

**One caution recorded here so it is not lost.** `مرسي مطروح` has no entry in
`data/city_fit.json`; the reference position the card uses (31.378 N / 27.251 E)
comes from the static table in `scripts/cities.mjs`. The 0.9 km verdict is therefore
against a hand-entered city coordinate rather than against a fitted one. It is
comfortably inside the margin that matters — the alternative is 277 km — but the
provenance should be stated whenever this number is quoted.

---

## ARENA-007 — promoted, 12/12

R1 pass · E1 2 · F1 2 · S1 2 · I1 2 · C1 2

**The A7 task answered itself and found that row substitution is a class, not a 2027
accident.** Arena ran a pair scan over the whole archive: **15,330 city-pairs** across
2022–2027 (2022 has one city only, hence zero pairs; 2023 3,240; 2024 3,081; 2025–2027
3,003 each). Whole-year exact comparison finds **one** duplicate — الحمام ≡ الفيوم,
2027, 365 days — and 29 pairs within ±1 min. But the most useful finding is
methodological: **the whole-year test misses partial-year strips**. A run-length scan
finds two more whole-row copies:

| pair | span | shared dates | identical |
|---|---|---|---|
| كاترين ≡ الطور | 2023-10-01 → 2023-12-31 | 92 | **92** |
| كاترين ≡ الطور | 2024-10-02 → 2024-12-31 | 91 | **91** |

Together with ARENA-006's مرسى مطروح ≡ الاسكندرية Ramadan strip (29 days, printed
booklet), that is **four row-spans in three distinct city-pairs across two products**.

**Re-derived in the judge's own Node code, not by re-running Arena's Python.** All of
it reproduces: per-year pair counts and top runs; the الحمام/الفيوم six-year history
(differing 31/31 in 2022, 265/365 in 2023, 366/366 in 2024, 365/365 in 2025, 343/343
in 2026, then **0/365** in 2027 — they are not standing twins); the 47.36 km separation
between كاترين and الطور; the 5-prayer fit RMS (2023: own position 0.616 vs the other
position 1.213; 2024: 0.564 vs 1.129) showing the strip is **الطور's computation
served under كاترين's label**; and the model prediction that the two points round to
the same minute on six prayers **0 days per year**, max 1.93 min apart in Oct–Dec —
yet the published values agree exactly for 92 and 91 consecutive days.

**The innocent near-pairs are what make the result credible.** العاشر من رمضان/بدر are
19.6 km apart and the model predicts 261 same-round days per year (max 0.45 min in
Oct–Dec); المحلة الكبري/كفر الشيخ are 14.4 km apart with 291 such days (max 0.37). Their
long runs are 11 and 13 days and are correctly called resolution limits, not copies.
The 29 ±1-min pairs have separations 9.0 / median 18.7 / max 46.5 km; the max is
المنصورة/بلطيم, where 359 of 365 values differ by exactly 1 min and only 6 agree —
verified here (distance 46.5 km) — a coordinate displacement, a third defect class
consistent with §19.11's 52.4 km بلطيم outlier.

**The judge added one piece of evidence the card left as a falsifier.** The card names
as its first falsifier checking the live site to see whether the duplicate is served
or is a harvest artifact. That is already answerable from committed raw pages:
`data/raw/esa/2023-10-15.html.gz` and `2024-10-15.html.gz` contain both labelled rows
with identical times and the same fetch metadata, and checking the boundaries gives
**2023-09-30 distinct → 2023-10-01 identical (strip starts) → 2024-01-01 distinct**
and **2024-10-01 distinct (Asr differs by 1 min) → 2024-10-02 identical → 2025-01-01
distinct**. The duplication is in the Authority's served HTML, and the card's
statement of the window is exact to the day.

**No point deducted.** The card states its own limits honestly: it records a false
start (a 29-day slice fit was 40 min rms until the DST clock step was normalised), it
leaves the mechanism explicitly unknown, and it notes that both windows are
calendar-shaped (Q4 exactly) and could be site-side switching or workbook assembly.
Its front matter explains `exact_pct`/`pm1_pct` as rates over tested pairs — the
precise compliance D-008 asked for. One minor metadata slip: its `date:` field says
2026-12-15 while the commit is 2026-12-18; not an evidence failure. 12/12.

**What changes in the record.** `FINDINGS.md` §19.12 records the defect class and the
run-length QA recipe; §12.2's timeline gains the 2027/2023–24 row-assembly defects;
§12.5 notes that the كاترين/الطور strip is in the served raw page, not a scrape
artifact. And the direct consequence for process is that every future harvest should
compute the longest identical run over all city-pairs, not just whole-year equality.

---

## QWEN-002 — promoted in part, 9/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** The astronomy-free change-point scan itself, and the parts of
its output that survive raw-archive checking. The card treats each city's six columns
as a pure time series — no solar formula, no coordinates, no angles — removes the
DST jumps, fits a robust four-harmonic baseline, and tests 14-day window steps with a
45-day persistence gate. It runs as written: `q2_changepoints.py` prints
`events: 74 | DST: 788 | shared dates(>=5): 2`, and `q2_verify.py` prints
`verified 74 events`. The export has only provider `esa_daily` (144,953 rows, 82
cities), so the missing provider filter is harmless.

The robust result is the **2024-01-01 exit**: **16 cities** step back to their modern
coordinates together on that date, with raw one-day jumps from ±8 to ±17 min and
mixed signs. Those 16 are exactly the 16 cities §12.2 lists as carrying the wrong
table through May–December 2023. A national parameter change would move every city
on the same date, with one sign and similar size; this does neither. The scan is a
second, formula-free confirmation of the 2024-01-01 fix and of the confinement of
the defect to the §12.2 set. It also independently recovers the **June 2022 `منوف`
excursion**, dating it **2022-06-01** — the first perturbed day of the 06-01…06-05
window; §12.7's sentinel sweep reports 2022-06-03, the swept peak. That is the same
event under two date conventions, not a contradiction.

**What is not promoted: the reading of May 2023.** The card's headline reads the two
multi-city dates as the Authority "correcting the wrong-coordinate cities of section
12.2 in two passes." The raw archive says the opposite for May and says the event is
not a single break. Exactly **14 of the 16** May–December defect cities toggle
together:

| date | state of the 14 togglers | evidence |
|---|---|---|
| 2023-05-03 | wrong table | raw jumps +8…+16 min in some cities, −15…−18 min in others |
| 2023-05-07 | back to normal | raw jumps reverse the 03 May sign and return to the pre-May trend |
| 2023-05-10 | wrong table again, held through 2023-12-31 | raw jumps repeat the 03 May direction |

The other two May–December defect cities, `الحمام` and `طابا`, were already on their
wrong coordinates before May and do not toggle; `راس غارب` was wrong only in
January–April 2023; `منوف` only in June 2022. The raw served HTML pages for 02–11 May
2023 confirm the values, so this is Authority output and not a scrape artifact.
May 2023 is therefore a **regression**, not a correction: the wrong table enters for
four days, is withdrawn for three, and returns for the rest of the year. The sustained
defect starts **2023-05-10**, not 2023-05-03.

**The 14-day merge is what hid the reversal.** Qwen merges candidates within `W=14`
days into the earlier candidate. For the 12 togglers already flagged on 03 May, the
07 May reversal and the 10 May return fall inside that window and are discarded. The
two togglers not flagged on 03 May (`العاصمة الادارية الجديدة`, `توشكي الجديدة`)
surface on 10 May — alongside two false positives, `الصالحية الجديدة` and `الفشن
الجديدة` — which is why the card reports a 10 May batch of four instead of the true
14-city return. The 03 May count of 12 is likewise 9 of the large-jump cities plus 3
smaller togglers. The event list is an artifact of the merge rule as much as of the
data.

**Other evidence failures, not merely prose.** The card says the 20 event cities are
"the section-12.2 defect set plus `منوف`". It is not: §12.2 already contains `منوف`;
the scan's 20 include **three cities outside §12.2** (`الصالحية الجديدة`, `الفشن
الجديدة`, `شرم الشيخ`) and omit `راس غارب`. There are **62** cities with no scan
event, not "~58". More importantly, the 74 events are presented as level shifts without
separating coordinate batches from smoother noise: **44 of 74 have a maximum raw
one-day jump of ≤1 min, and 8 have raw jump 0** (including the card's `شرم الشيخ`
event of 2023-06-11). Those are not coordinate corrections of the size §12.2
describes. The promoted result is the 16-city 2024-01-01 batch, the 14-city May
sequence, and the `منوف` transient — not the 74-event total as a defect count.

**Score.** R1 passes. **E1 is 1**, not 2: the script and output are named and the
numbers are reproducible, but the event-set description, the city denominator and the
"74 level shifts" framing misstate the sample. F1 is 2 (three named falsifiers). S1
is 2 (`## Interpretation (marked separate, S1)` is visibly separate from the
measurement). I1 is 2 (a statistical change-point method with no astronomy, distinct
from the judge's solar coordinate fitting). C1 is 2: if right, the card would add a
dated two-pass mechanism for §12.2; corrected, its measurement still supplies the
exact 2024-01-01 exit and the independent `منوف` detection. **9/12**.

**What changes in the record.** `FINDINGS.md` §12.2 now states the three-switch May
sequence (wrong 3–6 May, normal 7–9 May, wrong from 10 May through 31 December) and
dates the Jan 2024 fix to 1 January; §12.4 carries the same correction; §12.6 notes
the independent astronomy-free date 2022-06-01 for the `منوف` excursion. **D-010**
records the merge rule. No reconstruction number or shipped deliverable changed.

---

---

## ARENA-008 — promoted with corrections, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** The pair-year scan runs as written (`collab/arena/scripts/a8_q4_copy.py`,
output `collab/arena/out/a8_q4_copy.json`) and reproduces the headline: across **15,330
city-pair-years** (pairs with ≥300 shared dates) there are **36 runs of ≥5 identical days**
— **4 copies**, 31 collisions and 1 close-pair. The four copies are the 2027 الحمام ≡ الفيوم
run (365 days), the two Q4 كاترين ≡ الطور runs (92 days from 2023-10-01 and 91 days from
2024-10-02) and a **9-day run 2023-06-07 → 2023-06-15**; **557 city-days** in total.
Boundaries are exact and move all six columns together: 2023-09-30 0/6 identical → 2023-10-01
6/6, and 2024-10-01 5/6 → 2024-10-02 6/6 (10-01's 5/6 occurs on 9 other 2024 days, so it is
ordinary rounding). The June 2023 episode starts the day after a single-day +16 min Maghrib
error in الطور on 2023-06-06 and ends when كاترين drops 3 min on Fajr and Sunrise on 06-16
while الطور does not.

**What is also promoted: the negative regeneration result and the dating limit.** At the
copy boundaries the number of cities with a ≥1 min sunrise discontinuity is **0/81**
(2023-10-01), **0/79** (2024-10-02) and **0/81** (2023-06-07), while the same detector
recovers the May 2023 (19/81) and May 2024 (11/79) regression clusters. The copy is confined
to one row, not a table regeneration. All 2023–2024 pages were fetched in the single
2026-12-07 run (731 distinct fetch timestamps for the pair, 15:26:07 → 17:14:37 Z), and the
Hijri column is frozen for those years (§17.5); the archive cannot date generation. The three
candidate mechanisms (per-row state, quarter-batch row-fill, seasonal lookup fallback) remain
undecided, and the card says so.

**What is corrected (E1).** The card's numbers do not all match its own output. The script
prints a collision base rate of **25.1%** for the 2023-10-29 الحمام/الفيوم run (89/354,
excluding both ≥5-day runs); the prose says **35.5%**. Excluding only the 6-day run gives
94/359 = 26.2%, so neither denominator yields 35.5%. 2024-10-01's 5/6 score occurs on **9
other days**, not 10. The non-copy long runs number **32** (31 collisions + 1 close-pair),
not 31. **233** is ever-identical **pair-years** over **92 distinct pairs**, not 233 pairs.
The claim that `data/raw/esa/` does not exist is false in the owner's working tree (it is the
untracked raw cache; the JSON hardcodes `raw_dir_present: false` while the script prints
True). The 15,330 and 233 totals are not printed directly by the script; both were
independently reproduced from the export (15,330 = C(81,2)+C(79,2)+3·C(78,2); 233 from the run
histogram). R1 passes because the script runs and prints the headline, but E1 is **1** for
these numeric misstatements.

**Score.** R1 pass · E1 1 · F1 2 (five named falsifiers) · S1 2 (measurement and the
"What the archive cannot separate" interpretation are separate) · I1 2 (independent
pair-run scan, different method from the judge's fits) · C1 2 (adds boundary, scope, a
ninth-day episode, the negative regeneration result and the dating limit to §19.12).
**11/12, promoted with corrections.**

**What changes in the record.** `FINDINGS.md` §19.12 gains the boundary/scope/mechanism and
dating paragraphs; §12.2 notes the 9-day run and row-confined result; D-011 records the
required copy-report format. No shipped deliverable changed.

---

## QWEN-003 — promoted with corrections, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** `q4_hijri.py` runs as written and prints the card's raw counts over the
full export: 2,169 dates, 0 dates with more than one `hijri` value, 708 distinct labels,
89,809 rows / 1,462 dates carrying «30 ربيع الأول 1448». The substantive finding is right
and overturns the earlier "page-timestamp artefact" reading: the `hijri` field has two
regimes. **2022–2025 is a single frozen default string** on every date and city (1,461 dates,
89,731 rows). **From 2026-01-01 it is the computed Hijri date of the requested `date`**:
2026-01-01 is 12 Rajab 1447 and advances one Hijri day per Gregorian day (2026-09-11 29
Rabi I → 09-12 30 Rabi I → 09-13 1 Rabi II; 2027-01-01 23 Rajab 1448). The computed regime
covers **708 dates**: all 343 present 2026 dates (2026-01-01 → 2026-12-09; 22 later December
dates are absent from the export) plus all 365 2027 dates. The 2026-01-01 default→computed
switch is a datable change in page behaviour, not a harvest timestamp; the field cannot date
a harvest and is unusable as a date key for 2022–2025.

**What is corrected (E1).** The card conflates string equality with regime. 2026-09-12's
computed label legitimately equals the default string (30 Rabi I 1448), so the modal string
covers **1,462 dates = 1,461 static dates (2022–2025) + that one computed coincidence**, not
"1,462 dates (2022–2025)". Likewise **708** dates are computed (2026–2027), not 707; the 707
figure is the number of label-to-label transitions between consecutive present dates (the
first computed date, 2026-01-01, has no predecessor in the archive). The boundary itself
(2026-01-01) is unaffected. E1 is **1**, not 2, for the off-by-one regime classification.

**Score.** R1 pass · E1 1 · F1 2 (three named falsifiers) · S1 2 (measurement and
interpretation separate) · I1 2 (independent full-export audit with a different method and
scope from the judge's earlier 116,483-row scan) · C1 2 (corrects the canonical §17.5 claim
about what the `hijri` column is). **11/12, promoted with corrections.**

**What changes in the record.** `FINDINGS.md` §17.5 is rewritten to the two-regime statement
with the corrected 1,461 / 708 date split; D-012 records the rule. No shipped deliverable
changed.

## QWEN-004 — promoted with corrections, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** `collab/qwen/scripts/q5_angle_shape.py` runs as written and prints
exactly the card's table: `cities: 82 pairs: 119`, pair spread median **0.74 min**, seasonal
slope median **0.04** / max **0.129** min per 100 days, within-latitude-bin spread median
**0.47** / p90 **0.50 min**, 34 bins, and **no bin deviation above 2 min**. The finding is
that a single national twilight angle is the right *shape*: at fixed latitude the
Fajr-to-noon interval agrees across cities to about the width that 1-minute rounding alone
produces (√(2/12) = **0.408 min** for the difference of two independently rounded values),
and longitude removes itself — 119 same-latitude / different-longitude pairs (winter Dhuhr
at least 8 min apart, i.e. ≥ 2° of longitude) show no slope, no mean offset, and no pair
with |mean| above 1 min. The concrete case is clean: **الاسكندرية / السلوم**, same day
length, winter Dhuhr 19 min apart, interval difference std 0.84, slope 0.103.

This is the same conclusion the judge reached by fitting (§8.1, §8.7), reached without any
ephemeris, angle, coordinate or formula — only the interval between two printed columns. It
also gives the defect taxonomy a third, previously unnamed class (below).

**What is corrected (E1).** Three things the card's prose overstates.

1. **The "no city deviates from its latitude bin by more than 2 min" clause covers 53 of 82
   cities, not 82.** A bin is only tested when it holds ≥ 3 cities on the date; the bin-size
   census is `{1: 15, 2: 7, 3: 5, 4: 2, 5: 3, 7: 1, 8: 1}`, so **29 cities never appear in
   any test** — including اسوان، الاقصر، الفيوم، المنيا، سوهاج، الطور، حلايب. The claim is
   true as measured; the denominator is never stated, which is exactly what E1 asks for.
   `out/q5_city_bindev.json` has 53 entries, max |mean deviation| **0.48 min**.
2. **"The observed spread sits at the rounding floor" is a median statement, not a
   universal one.** Across 20,209 date×bin cells: median 0.471, p90 0.5, **max 22.627**,
   with **68 cells above 2 min** (2023: 31, 2024: 1, 2027: 36). The card reports only the
   median and p90 and does not mention the tail at all.
3. `values: 119` in the frontmatter counts **pairs**, not values.

**The tail is a third defect class — single-cell displacement (judge's follow-up, credited
to this card's tail).** Every extreme cell was traced to one prayer in one or two dates, with
the other five columns untouched:

| City | Date | Column | Neighbours | Displacement |
|---|---|---|---|---|
| ابوزنيمة | 2024-06-17 | Dhuhr | 12:49 → **12:00** → 12:49 | **−49 min** |
| ابوزنيمة | 2023-05-31 | Asr | 16:19 → **17:19** → 16:19 | **+60 min** |
| العريش | 2023-05-30, 05-31 | Fajr | 03:57 → **04:57 / 04:56** → 03:56 | **+60 / +59 min** |
| الصالحية الجديدة | 2023-07-30 | Dhuhr | 13:00 → **13:59** → 12:59 | **+59 min** |

These are not angle drift, not era coordinates, and not row copies: the displaced value sits
about an hour from its own neighbours, the other columns are intact, and the run is one or
two dates. The 36 cells above 2 min in **2027** are different again — small (2.3–2.6 min),
confined to June–July in the 848-minute day-length bin, and consistent with quantisation at
a bin edge. Neither kind of tail refutes the angle claim; both had to be identified before
that could be said.

**Score.** R1 pass (re-ran, prints the table, reads only the tracked export) · E1 1 (the
53-of-82 denominator and the 68-cell tail are both unstated) · F1 2 (three concrete
falsifiers, and the tail does not meet them) · S1 2 (an explicitly separate "Interpretation
(marked separate, S1)" section) · I1 2 (per-date interval comparisons with no formula, no
coordinates and no angles — a different method, data axis and starting point from the
judge's fitting) · C1 2 (adds a formula-free confirmation of the national-angle claim, the
coverage limit, and the single-cell defect class). **11/12, promoted with corrections.**

**What changes in the record.** `FINDINGS.md` §8.1 gains a formula-free confirmation with
its coverage limit, and §12.6/§19.12 gain the single-cell class; D-013 records the reporting
rule. No shipped deliverable changed.

## Q6 — closed by the judge's direct read of the scan, 2026-12-18

Qwen reported Q6 blocked and declined to guess: the 1975 PDF's text layer covers only
pages 1, 2 and 58 (the body is image-only), the `_text` folder holds figure crops without
bounding boxes, and it has no vision channel. It did locate the sentence at OCR offset
41783 (roughly PDF page 22 ± few). No workaround was asked for.

The judge rendered the page and read it directly. Under «ملاحظات» on **PDF page 29
(journal p. 329 / 1375)**, item ٢ prints **«جاـ١٩°»** for Fajr — bare ١٩, no ٠٫٥ —
beside «جاـ١٧,٥°» (shafaq) and «جاـ١٨°» (general); item ١ on the same page carries the
±5 min «للتمكين للوقت» margin. The OCR text layer is confirmed and §16 stands. **Q6 is
closed.** This verifies the documentary record; it is not a card and carries no score.

## ARENA-009 — promoted with corrections, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What the card adds.** ARENA-008 established the Q4 كاترين ≡ الطور row copy in the
Authority's served HTML but could not date it: every saved page carries the single
2026-12-07 harvest timestamp, and the `hijri` column is frozen for those years. ARENA-009
turns to a third-party archive instead of the Authority's own pages. The Internet Archive
holds **52 exact-URL CDX captures** of `praytimes.aspx` (a 53rd carries `?utm_source=chatgpt.com`),
of which **50 parse into a city/time table**; two are empty pages (2026-09-30, 2026-10-30),
and 2023-07-13 was stored as a "Temporarily Offline" notice on first fetch and as a real page
on retry. **Six of the six captures whose rendered date falls inside a Q4 copy window are
digit-identical for the pair (6/6 = 100 %), and 0 of 44 outside any window are identical.**
The captures bracket the copy in the service itself:

| edge | before | after | bracket |
|---|---|---|---|
| 2023 Q4 onset (export 2023-10-01) | 2023-07-13 distinct | 2023-12-06 identical | 146 days, contains 10-01 |
| 2024 onset (export 2024-10-02) | 2024-09-26 distinct | 2024-10-07 identical | **11 days**, contains 10-02 |
| 2024 → 2025 stop (export 2025-01-01) | 2024-12-16 identical | 2025-01-08 distinct | **23 days**, contains 01-01 |

The card keeps the limit visible: this dates **service**, not authorship. The crawler
could only capture the page's default "today", so the archive cannot be asked for
2023-10-01, 2023-11-15 or 2024-10-02; the brackets are consistency checks on the export,
and the first identical day still comes from the export. Fidelity is also load-bearing:
44/44 comparable captures agree with the export on every row of their rendered date, so a
copy introduced by the claimant's pipeline would have to reproduce the Authority's page on
44 dates and then add one duplicated row on two of them.

**The judge checked independently.** A fresh CDX query returned the same **52 exact-URL
rows** as committed `a9_cdx.json` (timestamps identical); a prefix query returned 53 rows,
the extra one being `20260106160317` with `?utm_source=chatgpt.com`, confirming the card's
count. Independent fetches confirmed the 2023-12-06 capture's 82 data rows, the 44/44
agreement, and the bracket arithmetic (146 / 11 / 23 days, each containing its boundary
date). The page-shape claim also checked: 8 cells through 2024-01-28, 9 cells from
2024-05-24 carrying a Hijri column (absent in 2022 and 2023).

**Corrections (E1 1).**

1. **"82 of 82" is not the script's unit and is not traceable to its output.** On
   2023-12-06 the page has 82 data rows, but the export has 81 city labels that date: the
   page repeats «الطور» as two identical rows and spells «ديرب نجم» as «ديارب نجم». The
   script matches labels, so its JSON records `page_rows` 80 and `page_equal_export` 80.
   The judge mapped the two unmatched rows by hand: «ديارب نجم»'s six values equal export
   «ديرب نجم» and the duplicated «الطور» row equals its twin, so **the substance is true**
   (every page row's values match an export row), but the card's "82 of 82" should be
   replaced by the script's actual counts, with the extra rows named. The script's stdout
   also hardcodes "agreeing on all 80 rows" while row counts range 77–82; it should say
   "all matched rows" or print the true total. The 44/44 result itself is in the JSON
   (`page_equal_export == page_rows` on every comparable capture).
2. **"four days before the last distinct day" is five days.** 2024-09-26 → 2024-10-01 is
   5 days (and 2024-10-07 is 5 days after 2024-10-02). The 11-day bracket itself is
   correct; only the prose conversion is off by one.
3. **2022 exclusion is right in substance, sharper in wording.** Export 2022 is منوف for
   the full year plus 78 cities for 2022-01-01 → 01-31. The archived 2022-03-05 page does
   not carry منوف at all (79 rows, one label «الخامس عشر من مايو»), so there is no common
   city-date to compare that day; 2022-04-04 is the only 2022 capture containing a city
   the export has that date, and it agrees (1/1). Saying "only one city-date exists to
   compare" is fine as a statement about comparable rows, not about export rows.

**R1 note.** The script aborts under Windows' default locale at line 116 because line 104
opens the gzip CSV without `encoding="utf-8"`, turning the Arabic labels into mojibake
while the source literals stay Arabic. Under `PYTHONUTF8=1` / `python -X utf8` it runs to
completion and prints the card's numbers: **50 usable, 2 unusable, 6 of 6 inside a copy
window, 0 of 44 outside, 44 captures agreeing**. Same class as the QWEN-001 R1 note
(house rule: never print non-ASCII; set explicit encoding), so the gate passes. One
detail: a fresh replay differs from the committed JSON in one of 50 capture records —
`20240911010359` is stored in the committed JSON as rendered date 2024-09-12 with
2024-09-12 values, whereas both the fresh replay and a live fetch of that capture now
render 2024-09-11 and agree with the 2024-09-11 export. It is out-of-window either way and
changes none of the headline counts. Arena should add `encoding="utf-8"` to the
`gzip.open` call.

- **F1 2:** five named refuting observations (an in-window distinct capture; an
  out-of-window identical capture; a capture disagreeing with the export on its rendered
  date; a real page at either empty capture or 2023-07-13 that changes the counts; an
  in-window rendering before the export onset).
- **S1 2:** measurement and interpretation are visibly separated; the card states that
  the captures date service, not authorship, and that the archive cannot be queried for
  arbitrary dates.
- **I1 2:** external Internet Archive captures — different data and starting point from
  the Authority's raw pages and from the judge's harvest.
- **C1 2:** dates §19.12 externally (three brackets, one 11 days wide), supplies an
  Authority-served witness for the Q4 pair, and adds a render-time qualifier to §17.5.

**ARENA-008 corrections accepted.** The corrections committed in `c26eea1` (collision
base rate 25.1 % = 89/354; 9 other 5/6 days in 2024; 32 non-copy long runs; 233 pair-years
over 92 distinct pairs; `data/raw/esa/` wording as untracked in a clone; script printing
its own totals and probing the raw directory) are accepted as prose fixes; ARENA-008's
score remains 11/12.

**What changes in the record.** `FINDINGS.md` §19.12 gains the external brackets, the
service-versus-authorship distinction and the witness for 2023-12-06; the ARENA-008
"generation undatable" sentence is superseded **for service** but stands for authorship.
§17.5 gains the render-time qualifier from the flagged addendum below. No shipped
deliverable changed.

**Addendum (flagged not claimed by the card; verified by the judge).** Archived pages
show computed data-date Hijri labels for 2024–2025: the judge fetched 2024-05-24
«16 ذو القعدة 1445», 2024-09-24 «21 ربيع الأول 1446», 2024-12-02 «30 جمادى الأولى 1446»,
2025-02-12 «13 شعبان 1446» and 2026-06-12 «26 ذو الحجة 1447». In the 2026 export the
2022–2025 rows are the frozen default «30 ربيع الأول 1448». So D-012's regime statement
describes the export **as served in the 2026 harvest**; the site served computed
data-date Hijri on those 2024–2025 pages, and the behaviour changed somewhere between
2025-02-12 and 2026-12-07. The 1,461 static / 708 computed counts are unchanged; D-016
records the render-time qualifier.

## ARENA-010 — promoted with corrections, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** `a4_model_limits.py` runs from a clean checkout (about 152 s) and
prints the card's table, seasonal amplitudes and elevation distribution. Over the
2025-01-01 → 2026-12-09 era (78 cities, 708 days, even train / odd test), the five-parameter
per-city baseline scores **85.88 % exact / 99.93 % ±1 / 0.342 min rms**. Per-city angles
(NAT, 2 params/city) score **85.50 / 99.94**; a separate sunrise/sunset horizon (ASYM, 6)
scores **85.86 / 99.93**; per-city seasonal terms (SEAS, 9) score **90.47 / 99.98**. The
single national four-term seasonal angle drift (SEASN, 5 + 4 national) scores **90.42 /
99.98**, recovering essentially the whole gain with four numbers shared by the country:
Fajr −0.083 sin −0.014 cos, Isha +0.047 sin +0.008 cos degrees; the 2025-only and
2026-only fits agree to two decimals (−0.083/−0.012/+0.046/+0.008 and
−0.083/−0.015/+0.048/+0.007). A free horizon lands at **0.844°** (p10 0.841, p90 0.847)
across 78 cities, implying at most **0.2 m** of height (0 of 78 above 100 m): "fitted
elevation" is the horizon parameter renamed. The sound consequence is that §8's
constant-angle description needs a small national seasonal term, and the reconstruction
ceiling is a model-shape limit, not a missing per-city parameter.

**What is corrected (E1).**
- **The TWO row is vacuous, not a failed two-regime test.** The card's era begins
  2025-01-01, and the split date is also 2025-01-01: `split = searchsorted(dates,
  "2025-01-01") = 0` (and the train/test slices are empty too). The first regime's
  `[:0]` arrays receive fits that are never used; all days are fitted by the
  second-regime parameters, and the third extra parameter is unidentifiable. The
  reported 85.88 % and ΔAIC +468 are exactly the three-parameter penalty, not evidence
  that a pre/post-2025 split buys nothing. The card's claim "TWO — buys nothing" is
  not a test and is not promoted.
- **The 6اكتوبر paragraph is untraceable and its conclusion is false.** Lines 84–93
  report 38 %, 85.57 %, 99.69 %, `city_fit.json`'s 79.3 and a textbook-vs-Meeus swing on
  6اكتوبر, but none of those numbers, nor any 6اكتوبر scoring, appears in
  `a4_model_limits.py` or its outputs (only line 47's docstring mentions the city). The
  claim that "§12.3's 80.24 % is partly an ephemeris artefact" contradicts the record:
  `scripts/eras.mjs` already imports the Meeus implementation in `scripts/lib/sun.mjs`,
  and an independent Meeus port reproduces §12.3's 80.24 % / 99.667 % and its per-prayer
  table. The 85.57 % run is on a 708-day sample; `city_fit.json`'s 79.3 % covers a
  1,074-day era, so the two are not comparable and neither indicts §12.3.
- Minor script defects: a dead duplicate amplitude block (`amps`/`amp_vecs`), an
  `if False else` in the SEASN refit lambda, horizon bounds never enforced, and a stale
  docstring describing the old textbook approximation. The valid model table is
  unaffected.

**Score.** R1 pass (clean run prints the table, amplitudes and elevation distribution);
E1 **1** for the untraceable 6اكتوبر paragraph and the misdescribed TWO row; F1 2
(four named falsifiers); S1 2; I1 2 (independent held-out model comparison with its own
Nelder-Mead implementation and DST step detection); C1 2 (adds the seasonal term and
removes "fitted elevation" from the defect vocabulary). **11/12, promoted with
corrections.**

**What changes in the record.** `FINDINGS.md` §12.10 records the model-limit result and
the TWO/6اكتوبر limits; §8.1's constant-angle wording is qualified by the national
seasonal term; §12.3 gains the sample/ephemeris definition (D-017–D-018). No printed
value or shipped deliverable changes.

---

## ARENA-011 — promoted with corrections, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** `x1_headline.py` runs from a clean checkout against the tracked
export and prints the card's headline: **79 cities, 114,988 rows / 689,928 values,
81.42 % exact and 98.32 % within ±1 min**. The per-prayer table reproduces its printed
numbers: Fajr 72.23/96.11, Sunrise 74.53/97.50, Dhuhr 94.43/99.80, Asr 87.50/99.71,
Maghrib 80.60/98.75, Isha 79.20/98.08. The top-five worst cities hold 10,076 of 128,219
exact misses = **7.86 %** (the card's 8 %), and the per-city worst list matches
(كاترين 70.3 %, سيدي براني 78.8 %, بلطيم 78.8 %, الضبعة 78.9 %, كفر الشيخ 78.9 %).
The substantive result stands: the exact headline (80.24 %) is reproduced within
**+1.18 points** by an independently written Meeus/inversion pipeline, while the
published **99.667 % within ±1 is not** reproduced (98.32 %), and the independent
Dhuhr (94.43 vs 94.7) confirms the longitude inversion. The method uses its own Meeus
ch. 25 ephemeris, own per-era coordinate inversion from printed times, and its own DST
step detector; the `ERA_OFFSETS`/`LAT_ERROR`/`era_lon`/`model6` code is unused.

**What is corrected (E1).**
- **The independence statement is false as written.** The card says "Nothing from the
  project is loaded except the export itself ... never from `city_fit.json`", but
  `x1_headline.py:150` loads `data/city_fit.json` and builds `coords`, and line 169
  filters the sample to cities present in that file. The fitted coordinate values are
  not used — `recover_era` is a pure inversion — so the method remains independent; the
  provenance sentence and the "nothing loaded" claim do not.
- **The 6,966-value count difference is mis-explained.** Published 696,894 minus
  689,928 is 6,966 values, but it is not "81 cities × 6 columns × ~14 days" and not
  dropped by the `len(dates) < 100` filter (which drops none of the 79 FIT cities; all
  have at least 365 days). The exact decomposition is:
  - the three export cities absent from `city_fit.json` account for **8,946 values**
    (1,491 rows): ديرب نجم 2,376, منوف 4,380, ابو تشت 2,190; of these **334 `منوف`
    rows / 2,004 values** lie outside Cairo's 1,470 dates and are excluded from §12.3,
    leaving **1,157 rows / 6,942 values** of missing cities inside §12.3;
  - §12.3 is raw 116,483 rows / 698,898 values − 334 `منوف` rows / 2,004 values =
    **116,149 rows / 696,894 values**, and includes the four Sallum 2023-06-12..15
    non-monotone rows (24 values); `x1_headline.py:160` drops those four rows;
  - 696,894 − 6,942 − 24 = **6,966**. Strict-monotone export totals: 116,479 rows /
    698,874 values (116,145 / 696,870 on Cairo's dates).
- **The column comparison is wrong.** Exactness is better on **three** columns (Asr
  85.4 → 87.50; Maghrib 75.6 → 80.60; Isha 71.0 → 79.20), worse on **three** (Fajr,
  Sunrise, Dhuhr), not better on four and worse on two. The ±1 figure is worse on all
  six columns.

**Score.** R1 pass (clean run prints headline and table); E1 **1** for the false
independence/count/column prose; F1 2 (four falsifiers); S1 2; I1 2 (independent
method; the city-list filter does not use fitted coordinates); C1 2 (sharpens the
headline and the ±1 ceiling and confirms per-era fitting does real work). **11/12,
promoted with corrections.**

**What changes in the record.** `FINDINGS.md` §12.11 records the independent headline
rebuild and the exact sample decomposition; §12.3 notes the 79-city/696,894 composition
(D-017, D-019). No printed value or shipped deliverable changes.

---

## ARENA-012 — promoted with corrections, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** `x2_invariants.py` runs from a clean checkout (about 6.6 s, not
1 s) and prints the headline invariant scan over the full export: **144,953 rows, 31
rows (0.021 %) failing at least one check**, with **25 NOON**, **7 TWILIGHT**, **4
ORDER** failures (36 failures over 31 rows; 23 cities; 2023: 26, 2024: 5). The
model-free self-consistency idea is sound and finds real single-column defects. At the
script's own thresholds, **18** of the 25 NOON failures are on **2023-06-06**, all 18
failing only NOON; the 18-row Maghrib comparison has slope −0.0131, R² 0.0116, rms
1.761 min (all 81 rows that day give slope 0.6458, R² 0.5523, rms 6.990; the clean
neighbours 06-05 and 06-07 give 0.9941/0.9955/0.797 and 0.9897/0.9966/0.695). The
other verified defects are real: Sallum's Isha prints **12:00 / 12:01** for four
consecutive days (values `[720, 720, 721, 721]`), Taba has four NOON failures on
2024-05-19, 05-21, 05-23 and 05-24, Abu Zenima's Dhuhr is 720 on 2024-06-17, Siwa's
Fajr→Sunrise is 42 min on 2023-05-30/31, and the two single NOON failures are
الصالحية الجديدة 2023-07-30 and بدر 2023-08-15. The 2023-06-06 event is genuinely a
one-date, one-column Maghrib-band defect, not a page-wide failure.

**What is corrected (E1).**
- **The card mixes two thresholds and does not say so.** Its headline 31 failing rows
  and 25 NOON failures use `abs(d − (s+m)/2) > 2` (`x2_invariants.py:60`). The claims
  "21 of 25 NOON failures are 2023-06-06", "60 of 81 cities internally consistent",
  "eight exact 20:00", the 21-offset histogram and the regression row −0.020 / R²0.023 /
  rms1.8 come from a *stricter* unstated criterion, implied−printed > 2 min, applied to
  that date: 21 flagged of 81 (60 unflagged), 8 exact 1200, offsets spanning 19 distinct
  values from −22 to +45, implied values 1155–1222 (19:15–20:22) printed in a
  1195–1200 band. Under that stricter criterion the whole-dataset failing count is
  **40**, not 31. The card's table mixes all-81 neighbour rows with the 21-row
  06-06 subset, and its regression figures are not computed by the script or stored in
  `out/x2_invariants.json` (which contains only the 31 cases and summary counts). The
  same-threshold table is the one above; if the card wants the 21-row criterion, it
  must report the 40 row total and state the threshold.
- **"The other 10 failures" is wrong in either count.** At the script threshold there
  are **13** non-06-06 failing rows (7 NOON + Sallum 4 + Siwa 2); the card's 31 − 21
  partition is the unstated stricter-threshold partition.
- **Sallum's values:** actual `[720, 720, 721, 721]`, not the card's
  `720, 721, 721, 721`.
- **Taba's dates:** 2024-05-19 → 05-24 is four non-consecutive dates (19, 21, 23, 24),
  not four consecutive days.
- **D-008:** front matter `exact_pct: null` and `pm1_pct: null` are never explained in
  the body; the card should say why they are null (it is an invariant-count defect card,
  not an agreement score).

**Score.** R1 pass (the clean run prints 31 failing rows and the 25/7/4 breakdown; the
unprinted regression/21-row numbers are the E1 failure, not a failed run); E1 **1** for
the mixed thresholds, wrong counts, wrong Sallum values and unprinted regressions; F1 2
(four falsifiers); S1 2; I1 2 (no model, no judge parameters, row-internal arithmetic);
C1 2 (adds a defect class and corrects ARENA-008's single-city reading). **11/12,
promoted with corrections.**

**What changes in the record.** `FINDINGS.md` §12.12 records the invariant scan with
both threshold-qualified counts, the 2023-06-06 Maghrib band, Sallum's Isha sentinel,
and the correction to ARENA-008's note in §19.12; D-020 requires invariant reports to
name thresholds and keep counts on one sample. No printed value or shipped deliverable
changes.

## QWEN-006 — promoted, 12/12

R1 pass · E1 2 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** `q7_margin.py` runs from a clean checkout and prints
`Q7 values 174 nonzero 0`. The decoded Cairo Ramadan 1447 printed sheet
(`data/emskaya_1447_cairo.json`, from `1447/القاهرة2.jpg`) matches the served
archive on all six prayers for all 29 shared Gregorian dates
**2026-02-19 → 2026-03-19**: 29 × 6 = **174 values, 0 differing**, every column
`n=29`, `min=max=mean=0`, `nonzero=0`. The printed Maghrib runs 17:47 → 18:06,
identical to the archive. The card separately states the interpretation: the
1975 `+5 / −5` min precaution is absent from this printed sheet, so it was
dropped between 1975 and 2022. Its limits are explicit (Cairo only among the
decoded 1447 sheets; no vision channel for the other images; imsak/suhoor out
of scope under D-015). `exact_pct: 100.0` / `pm1_pct: 100.0` are explained in
the body as agreement rates over those 174 values (D-008). No corrections
needed.

**Score.** R1 pass (clean run prints the 174/0 result); E1 2 (all figures in
the script, JSON and card); F1 2 (two named refuting observations); S1 2
(measurement and interpretation separated); I1 2 (independent Python
arithmetic; source data openly disclosed as judge-decoded); C1 2 (closes the
numeric half of Q7 for the decoded printed sheet). **12/12, promoted.**

**What changes in the record.** `FINDINGS.md` §17.6 records the two printed
channels with no modern margin; `collab/TASKS.md` Q7 is closed together with
QWEN-008; D-021 records the closure.

---

## QWEN-007 — promoted with corrections, 11/12

R1 pass · E1 1 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** `x2_dhuhr_midpoint.py` runs from a clean checkout and
prints `X2 {'n': 28470, 'mean': 0.0, 'median': 0.0, 'stdev': 0.39, 'min': -1.0,
'max': 1.0}`. On all **28,470 rows of 2027** (78 cities), the model-free
statistic `Dhuhr − (Sunrise + Maghrib)/2` has mean **0.0**, median **0.0**,
stdev **0.39**, min **−1.0**, max **+1.0** min, histogram
`{−1: 401, 0: 27,714, +1: 355}`; every city median is 0.0 and no city has
`|median| ≥ 1`. The **±1 min extremes are rounding** of three minute-rounded
columns, not an offset; 27,714 / 28,470 rows are exactly 0. Friday
(`Jumu'ah`) rows: n = **4,134**, mean 0.004, median 0.0; non-Friday n =
**24,336**, mean 0.0, median 0.0. The measurement confirms Dhuhr is solar
noon +0 without an ephemeris and finds **no Jumu'ah adjustment**. The card
separates measurement from interpretation and names two falsifiers.

**What is corrected (E1).** Front matter carries `exact_pct: null` and
`pm1_pct: null`, and the body never explains those fields, violating **D-008**
(the same defect as ARENA-012). This is a count/offset summary, not an
agreement score; the card must say so when using null agreement fields. Also,
X2 was already closed by ARENA-012's row-self-consistency scan; this card's
distinct addition is the full 2027 sample with the explicit **Friday vs
non-Friday Jumu'ah null**.

**Score.** R1 pass (clean run prints the headline numbers and n=28,470); E1 1
for the unexplained null `exact_pct`/`pm1_pct`; F1 2; S1 2; I1 2 (pure
archive arithmetic, no model); C1 2 (new formula-free confirmation of
Dhuhr = noon +0 and a new null result: no Jumu'ah shift). **11/12, promoted
with corrections.**

**What changes in the record.** `FINDINGS.md` §17.7 records the Dhuhr
midpoint / Jumu'ah null; D-022 requires null agreement fields to be explained
and records the result. No printed value changes.

---

## QWEN-008 — promoted, 12/12

R1 pass · E1 2 · F1 2 · S1 2 · I1 2 · C1 2

**What is promoted.** `q7b_facebook.py` runs from a clean checkout and prints
`Q7b values 30 nonzero 0`. Facebook Card 1 (**2024-12-31**, five cities:
Cairo, Alexandria, Tanta, Asyut, Aswan; six prayers) matches the served
archive on **30/30 values, 0 differing**, Maghrib difference 0 for every
city. The card openly discloses that it re-checks the judge's committed
CARD1 transcription from `scripts/fb_card_check.mjs` in independent Python
(needed because Qwen has no vision channel), and that Card 2
(2026-12-14) lies five days past the archive end and is model-only in
§17.3. Together with QWEN-006's 174/174 Cairo 1447 printed sheet, the two
decoded modern printed channels reproduce the served archive to the minute
with **no +5-minute Maghrib margin**. The alias caution is correct: `قاه`
matches both `القاهرة` and `القاهرة الجديدة` (New Cairo); on 2024-12-31 New
Cairo's sunrise is 06:50 versus Cairo's 06:51 (1 min), so a naive substring
substitution fabricates a difference. Exact-key matching gives the true 30/30.
The judge's `fb_card_check.mjs` already refuses ambiguous keys (it requires
exactly one match), so this is a general caution, not a judge-script defect.
`exact_pct: 100.0` / `pm1_pct: 100.0` are explained as agreement rates over 30
values (D-008). Clarifications: "archive ends 2026-12-09" means the contiguous
2022–2026 daily archive; 2027 rows are a separate span. The claim "every modern
printed witness" is limited in the card to the two decoded channels, with
vision limits disclosed.

**Score.** R1 pass (clean run prints 30/0); E1 2 (all numbers in script, JSON
and committed transcription); F1 2 (two named falsifiers); S1 2 (measurement
and interpretation separated); I1 2 (independent Python arithmetic with
disclosed reuse of the transcription); C1 2 (closes Q7 with QWEN-006). **12/12,
promoted.**

**What changes in the record.** `FINDINGS.md` §17.6 records the Q7 closure;
`collab/TASKS.md` Q7 is closed; D-021 records the printed-channel result. No
printed value changes.

## Project-level decisions

Recorded here because they constrain what anyone may claim.

**D-001 — The leak is the Authority's own output.** Established by direct
comparison, no model in the loop: 157,314 of 157,320 values identical across 73
city blocks × 365 days. Consequence: the 84.91 % model score is a statement
about *this project's reconstruction*, never about the quality of that table.
Any card describing the leaked table as unverified, third-party, or
approximately-matching is rejected on C1 as a reversal of established fact.

**D-002 — Identity is decided by exact-match percentage, never by ±1 minute.**
Delta cities sit about 25 km apart, under a minute of solar time. A ±1-minute
window cannot separate them, so any assignment or identification resting on ±1
is rejected on E1. This has already produced one wrong answer in this project.

**D-003 — Judge cannot resolve a contradiction by seniority.** If a card passes
and disagrees with a recorded number, both stand until an observation settles
it. The judge's own number has no privilege.

**D-004 — The 12-hour clock is meridian-less.** Times in the Authority's output
are printed without AM/PM. The half-day is implied by the prayer, except for
Dhuhr under summer time, which prints `01:xx` for `13:xx`. Any scorer that does
not handle both will report false disagreements. This cost 14 percentage points
once already.

**D-005 — "Independent" witnesses to 19.5°/17.5° are convention censuses, not
measurements.** Bolbol 2015, mohamoud 2017 and the IAC statement of 2015-07-05
each give an Egypt row, and none of them cites an ESA document, a page of
Authority output, or a computation against one. They are three texts, not three
observations, and Bolbol's own arithmetic error on the sunset row (see QWEN-001)
shows that at least one of them was never checked against the thing it describes.
Consequence: **19.5°/17.5° is recorded as fitted to the archive and as stated by
secondary sources — never as "corroborated by independent evidence".** The
Authority's own saved pages contain no parameter statement at all. Anyone
repeating the independent-witness framing is asked for the ESA primary source and
will not be promoted without it.

**D-006 — The archive's own fit outranks every document.** Where a document and
the served values disagree about a parameter, the served values win for 2022
onward and the document is recorded as *history*. This is the rule that makes
QWEN-001's 1975 finding usable: 19° was real, 19.5° is real, and the change
happened somewhere in a 40-year gap the documents do not close. It also sets what
would overturn it — an ESA primary text stating the current angle, or archive
values that stop fitting 19.5°.

**D-007 — Fidelity is not accuracy.** A perfect agreement score proves that a
transcription reproduces its source, and nothing more. ARENA-003 scored 170,820 of
170,820 values identical against the live 2027 harvest and was still blind to a
whole city row copied from another city, because a duplicated row is, value by
value, exactly what a correct row looks like. Consequence: any card that infers
*correctness* from a 100 % match is rejected on C1. Two questions must be asked
separately — does the transcription match the source, and is the source right — and
a per-city position fit (ARENA-006) answers the second where a comparison cannot.
Every harvest should additionally sort each city's series and test for exact
duplicate runs, which is the cheap detector for this failure.

**D-008 — `exact_pct` and `pm1_pct` describe scoring coverage, not agreement,
unless the card says otherwise.** ARENA-005 carries `exact_pct: 100.00` because all
876 candidate events were fully scored, and ARENA-006 carries `exact_pct: 49.63`
because that is a fit residual over 5,475 values — neither is an agreement rate,
and 49.63 % in particular reads as a failure when it is not one. The fields are
retained for machine comparability, but from now on a card must state in its own
text what the numbers measure, and the judge will read them only against that
statement. A card whose front matter can be misread by a careful reader loses an
E1 point even when the body is correct.

**D-009 — A whole-year equality test is not a duplicate-row test.** ARENA-007
showed that comparing each city pair over all common dates finds one duplicate in
15,330 pairs (الحمام ≡ الفيوم 2027), while a run-length scan finds two more strips
(كاترين ≡ الطور, 92 days in Q4 2023 and 91 days in Q4 2024) that the whole-year test
cannot see because the two rows match for only a quarter of the year. Consequence:
every harvest should compute the **longest run of consecutive shared dates on which
each city pair's six-tuple is identical**, and flag runs above the resolution-limit
prediction for that pair's separation, not just whole-year exact matches. A pair
whose fitted positions are close enough to round identically (العاشر من رمضان/بدر at
19.6 km, 261 days/yr; المحلة الكبري/كفر الشيخ at 14.4 km, 291 days/yr) is an innocent
tie, not a defect; the model prediction per pair is the discriminator.

**D-010 — Do not merge across a reversal in a change-point scan.** QWEN-002's
14-day merge window collapsed a three-switch May 2023 sequence into one 3 May
event: 14 cities entered the wrong-coordinate table on 3 May, returned to the
normal table on 7 May, and re-entered the wrong table on 10 May for the rest of
the year. The first entry and the lasting break are different events. A change-point
scanner must report entry, reversal and lasting onset separately (or refuse to merge
candidates across opposite-sign residuals), and must print raw one-day jumps
alongside smoothed steps. Consequence: `FINDINGS.md` §12.2 dates the regression to
3–6 May and from 10 May, with 7–9 May normal; the 3 May event alone is not the start
of the eight-month defect. The same rule applies to any future scan of the archive:
a short excursion passing the persistence gate is not a durable regime change, and a
durable change may begin after a transient that the merge discarded.


**D-011 — A row-copy report must give boundary, scope, non-regeneration and dating
separately, and its prose numbers must match its own script.** ARENA-008 showed the Q4
كاترين ≡ الطور copy switches all six columns at once (2023-09-30 0/6 → 2023-10-01 6/6;
2024-10-01 5/6 → 2024-10-02 6/6) and that **0/81** and **0/79** cities show a ≥1 min
sunrise discontinuity at the 2023-10-01 and 2024-10-02 boundaries, while the same detector
finds the May 2023 and May 2024 regression clusters — so the copy is row-confined, not a
table regeneration. It also recovered a **9-day run 2023-06-07 → 06-15** for the same pair
and established that all 2023–2024 pages carry 2026-12-07 fetch timestamps, so generation
cannot be dated from the archive. Future copy reports must state the pair-year denominator,
last distinct day / first identical day, the table-wide boundary discontinuity count, the
candidate mechanisms not excluded, and the dating evidence separately; collision base rates
and counts must be quoted from the script output or recomputed, never approximated. When a
card's prose and its own script disagree, the script's measurement is recorded and the prose
number loses an E1 point (D-003 governs contradictions with the canon, not internal
inconsistency).

**D-012 — Treat the archive's `hijri` column as two regimes, never as a timestamp.** QWEN-003
established that 2022-01-01 → 2025-12-31 is one frozen default string (1,461 dates, 89,731
rows), while 2026-01-01 → 2027-12-31 is the computed Hijri of the requested data date (708
dates: 343 present in 2026 + 365 in 2027). One computed date (2026-09-12) equals the default
string by coincidence; equality of strings must not be used to assign regime membership, and
the 707 label transitions are not the number of computed dates (2026-01-01 is the first
computed date and has no prior row). Consequence: never key or date a harvest by `hijri`;
2022–2025 values are a placeholder, 2026–2027 values are proper data-date Hijri for present
dates only.

**D-013 — A spread statistic must publish its tail and its denominator.** When a card
claims that a dispersion measure "sits at the rounding floor", the measure is a median: say
so, and give the count of cells above the stated tolerance and its maximum (QWEN-004:
median 0.471 min, p90 0.50, **68 of 20,209 cells above 2 min, max 22.63**). When a card
claims that "no city deviates", give the number of cities actually tested and name the
exclusion rule (QWEN-004: bins need ≥ 3 cities on a date, so **53 of 82** cities are tested
and 29 never are). A claim that is true only on its tested subset is not false, but it is
E1-1, not E1-2. Corollary for readers: a median-plus-p90 pair with no tail is not evidence
that the tail is empty — in this archive the tail was the most informative part of the
measurement, and it named a defect class nobody was looking for.

**D-014 — A glyph read is evidence only when the page, the item and the neighbouring
words are quoted; an agent without a vision channel must not infer glyphs from OCR.** A
task that asks for a reading of a printed page may be closed by the judge's own direct
read of the rendered scan when the claimant has no vision channel, provided the record
states the PDF page, journal page, section and item, quotes the surrounding words, and
says explicitly what the glyph does *not* contain (Q6: «جاـ١٩°» has no ٠٫٥). Such a
closure verifies the record and is not scored as a card: no E1/F1/S1/I1/C1 claim is made
for it, and the claimant is credited for locating the passage, not for reading it.

**D-015 — Imsak and suhoor are out of scope; do not open a resource to obtain them.**
Owner directive, 2026-12-19: *"imsak/suhoor are not needed … whenever we face them in any
resource, don't bother yourself to handle that resource/matter just to get imsak and
suhoor, people doesn't look for them and we don't need them."* Consequence: the remaining
~80 city Ramadan 1447 insakiyyas in `1447/` are not to be extracted; **Q3 is closed as
not pursued** (out of scope, not failed); a resource whose only new content would be
imsak/suhoor is skipped for that reason. The Cairo §14 extraction, the printed 2027
workbook's −20/−120 rows already checked, and every finding already written stand; no
existing record is deleted. This is a scope rule, not a finding about the Authority.

**D-016 — A schema field's regime is dated by both data date and serving time.** ARENA-009's
archive captures show that the site served computed data-date Hijri on 2024–2025 pages
(verified by the judge: 2024-05-24 «16 ذو القعدة 1445», 2024-09-24 «21 ربيع الأول 1446»,
2024-12-02 «30 جمادى الأولى 1446», 2025-02-12 «13 شعبان 1446»), while the 2026 harvest
returns the frozen default «30 ربيع الأول 1448» on those same dates. D-012's two-regime
counts (1,461 static dates 2022–2025, 708 computed dates from 2026-01-01) stand for the
export **as served in the 2026 harvest**; the site's switch between the two behaviours is
bracketed between 2025-02-12 and 2026-12-07. When describing any archived field, name the
serving time as well as the row date.

**D-017 — §12.3's scoring sample is Meeus, not a textbook approximation, and its 696,894 values are defined by Cairo's date set.** `scripts/eras.mjs` imports `scripts/lib/sun.mjs` (Meeus ch. 25), and an independent Meeus port reproduces the 80.24 % exact / 99.667 % ±1 table and every per-prayer figure over 696,894 values. The sample is the **116,149 rows on the 1,470 dates present for القاهرة** in 2022-01-01 → 2026-12-09, out of 116,483 raw rows / 698,898 values in the full 2022–2026 export: 334 single-city `منوف` rows / 2,004 values outside Cairo's date set are dropped; the sample includes four Sallum 2023-06-12..15 rows that fail strict monotonicity. Strict-monotone totals are 116,479 rows / 698,874 values overall and 116,145 / 696,870 on Cairo's dates. The 6اكتوبر comparison in ARENA-010 is not a correction to §12.3: its 85.57 % / 99.694 % is on 708 days, `city_fit.json`'s 79.3 % on 1,074 days, and §12.3 was already Meeus.

**D-018 — A model-freedom test requires nonempty sides and a fitted parameter that can be identified.** ARENA-010's TWO split was at the first day of its era (`split=0`), so the first-regime angles were fitted on no data and the "no gain" row measured only a three-parameter AIC penalty. A split at the sample boundary is vacuous and is not evidence against a regime change. A free horizon is the same parameter as the refraction/horizon constant, not an elevation measurement unless height is independently fixed.

**D-019 — An independence claim must match the imports, and a sample difference must be decomposed, not estimated.** ARENA-011's statement that no project file was loaded except the export was false: `x1_headline.py` reads `data/city_fit.json` to restrict the sample to its 79 cities (the recovered coordinates remain a pure inversion, so the method is independent). Count differences are recorded by exact decomposition: full 2022–2026 export 116,483 raw rows / 698,898 values; §12.3 drops 334 single-city `منوف` rows / 2,004 values outside Cairo's dates, leaving 116,149 rows / 696,894 values including four non-monotone Sallum rows (24 values). The three cities absent from `city_fit.json` total 1,491 rows / 8,946 values over the full export (ديرب نجم 2,376 + منوف 4,380 + ابو تشت 2,190), of which 1,157 rows / 6,942 values lie inside §12.3; `x1_headline.py:160` also drops the four Sallum rows (24 values), so 696,894 − 6,942 − 24 = 6,966 = ARENA-011's 689,928. No `len(dates) < 100` filter dropped any of the 79 cities. The card's "better four columns, worse two" is also wrong: exact is better on three (Asr, Maghrib, Isha), worse on three (Fajr, Sunrise, Dhuhr); ±1 is worse on all six.

**D-020 — An invariant or self-consistency report must state its threshold, keep its counts on one sample, and print its evidence numbers.** ARENA-012's `x2_invariants.py` threshold `abs(dhuhr − (sunrise+maghrib)/2) > 2` gives **31 failing rows / 25 NOON / 7 TWILIGHT / 4 ORDER**, with **18** NOON failures on 2023-06-06 and 13 non-06-06 failing rows. The card's 21-of-25, 60-of-81 and regression figures use a stricter stated-nowhere implied−printed > 2 min criterion applied only to that date: 21 rows, 8 exact 1200, implied 1155–1222, printed 1195–1200, 19 distinct offsets, slope −0.0201 / R² 0.0227 / rms 1.809; under that criterion the whole dataset has 40 failing rows. Mixing thresholds in one table is not one sample. Also: Sallum 2023-06-12..15 Isha is `[720, 720, 721, 721]`; Taba's four NOON dates are 2024-05-19, 05-21, 05-23, 05-24 (non-consecutive); 2023-06-06 is a national one-column Maghrib band, so ARENA-008's "+16 min Maghrib error in الطور" is one member of that band, not a lone typo. `exact_pct`/`pm1_pct` nulls must be explained in the card body.

**D-021 — The 1975 ±5-minute precaution is absent from both decoded modern printed channels; Q7 is closed.** The Cairo Ramadan 1447 imsakiyya sheet (`1447/القاهرة2.jpg`, decoded in `data/emskaya_1447_cairo.json`) matches the served archive on **174/174** values across 29 dates (2026-02-19 → 2026-03-19), and Facebook Card 1 (2024-12-31, five cities) matches **30/30** values; Maghrib agrees exactly in both. No shared printed/archive date shows a Maghrib disagreement ≥2 min in these channels, so the 1975 `+5 / −5` precaution is absent from both and was dropped between 1975 and 2022; Q7 is closed. Card 2's date 2026-12-14 is absent from the contiguous 2022–2026 daily archive (ends 2026-12-09; 2027 rows are a separate span). City alias matching must use exact `city_key`: substring `قاه` matches both القاهرة and القاهرة الجديدة (1-minute sunrise difference on Card 1's date), and a naive substitution fabricates a difference. Vision remains unavailable for the remaining 1447 sheets; Q6 stays closed from the judge's read (D-014).

**D-022 — Null agreement fields must be explained even in count-only cards, and Dhuhr is solar noon +0 with no Jumu'ah adjustment.** QWEN-007's `exact_pct: null` / `pm1_pct: null` were never explained in its body (D-008 defect). Its model-free measurement over all **28,470 rows of 2027** (78 cities) gives `Dhuhr − (Sunrise+Maghrib)/2` mean 0.0, median 0.0, stdev 0.39 min, range −1.0 to +1.0 (histogram 401 / 27,714 / 355), all city medians 0.0 and none with `|median| ≥ 1`; the ±1 min tail is rounding of three minute-rounded columns, not an offset. Friday n=4,134 (mean 0.004) vs non-Friday n=24,336 (mean 0.0) shows no Jumu'ah adjustment.

**D-023 — The canonical model evaluates the declination and the equation of time at the event instant, not at noon; and a refined coordinate table is never to be reported as measured geography.** The committed scorer applied the noon declination to all six prayers. The Authority does not: the declination at Fajr, sunrise, Asr, Maghrib and Isha is the declination at *that instant*, and in Cairo the difference over a half-day is one to three minutes. Fixing only the evaluation instant, holding sample, coordinates, ephemeris and rounding constant, moves the definitional rate from **80.240 % to 86.615 %** exact (±1 99.667 → 99.802), with Dhuhr unchanged to the digit (94.653 % → 94.653 %) — the check that nothing but the evaluation instant changed. Every prayer with a non-horizontal hour angle improves, Isha most (+11.78 pts). It replicates out of sample on the held-out 2027 block, where the gain is **larger** (80.691 → 89.355, +8.664 pts) and 2027 is used for no fit. Refreshing the **equation of time** at the event instant as well adds a further **+1.514 pts** (2027), and that figure is additive with the declination fix rather than redundant. Three consequences follow. **First, the per-city twilight angles are withdrawn**: 19.52° / 17.53° from `data/city_fit.json` were inflated roughly 0.02° to absorb the noon-approximation error; refitted under the corrected model they return 19.53° / 17.52° but score *worse* than the nominal 19.5° / 17.5°, so the canonical angles are exactly 19.5° and 17.5° with no per-city fitting, which removes 158 parameters and raises accuracy. **Second, the horizon is fitted at −0.845°**, interior and flat-topped across −0.841…−0.849 (top three differ by 0.036 pt), recovering independently of the reference that hard-codes the same value, and raising both the definitional and the 2027 rates; the physical −0.833° is retained as a second reported tier so the no-free-parameter reading stays available. **Third, the residual latitude pull is compensation and must be labelled so**: `scripts/probe_lat_bias.mjs` shows the geometric day-length fitter agrees with the independent `data/city_fit.json` reference to mean −0.002° (sd 0.005°), so it is recovering geography, whereas per-city refinement moves **away** from that reference in **78 of 79 cities** by ≈ +0.021° north with longitude unbiased (median dLon −0.001°). A one-sided systematic pull with an unbiased orthogonal component is a model absorbing a bias, not a recovered coordinate; one global `+0.020°` latitude parameter therefore replaces 156 per-city refinements and recovers 1.377 of the 1.978 points they buy. Refined per-city coordinates must never be published as measured city positions. **Reported model states, all on n = 696,894 definitional / 164,250 held-out 2027 clean:** committed v1 **80.240 / 99.667**; v2 physical tier (horizon −0.833°, bias 0) **87.359 / 99.803** definitional and **94.006 / 99.998** held out; v2 fitted tier (horizon −0.845°, bias +0.020°) **88.621 / 99.823** definitional and **96.120 / 99.998** held out. **80.24 % / 99.667 % remains a correct measurement of the committed v1 model and is not retracted** — it is the weaker model's true score, and every earlier decision resting on it stands; v2 is a better model, not a correction of that arithmetic. **A script defect is fixed at the same time**: `scripts/eras.mjs` carried no date bound and scored the 2027 held-out block along with everything else, printing 80.38 % / 99.096 % and so failing to reproduce its own section's headline; it now bounds to 2022-01-01…2026-12-09 and reproduces 80.24 / 99.667 exactly. **Three claims are falsified and are not to be re-litigated**: metric-gaming (tuning coordinates on the fit window raises training 88.241 → 88.474 but *lowers* 2027 93.247 → 93.131), the rounding identity `P(disagree) ≈ E|e|/30 s` (it holds only for a uniform [−30, 30] s distribution, predicting 66.2 % against 19.760 % observed; the true relation is the definitional `P(disagree) = P(|e| > 30 s)`, and 80.240 % of residuals lie within 30 s, matching the exact rate), and an elevation term (per-city inverted-horizon spread is 0.0067°, a universal constant). **Two source defects are recorded, not repaired**: طابا, الحمام and بلطيم carry wrong labels for all of 2027 and their printed times reproduce بني مزار الجديدة, الفيوم and العبور coordinates to 0.00 / 0.01 / 0.11 min — correct arithmetic under another city's geography, so a label fault; and 16 of 78 cities shift longitude by ≥1 min at the 2024 boundary (up to −16.34 and +13.72 min), almost all جديدة new-development towns, invisible to `eras.mjs` because 2024+ is its own reference era. Both are handled by exclusion or by era segmentation and reported separately, never silently dropped.

**D-024 — One fixed method serves every year, and the weather is not a variable; both are measured, not assumed.** Two questions were open after D-023: whether the Authority *retunes* the method year to year, and whether atmospheric refraction has to be tracked as a moving input. Both are closed by measurement. **Freeze-invariance.** `scripts/probe_one_method.mjs [from] [to]` fits the per-city coordinates on one year and scores every other year with those coordinates frozen. Fitting on **2025 alone** gives 2022 **70.961 %** exact / 83.272 % ±1, 2023 69.199 / 88.061, 2024 74.871 / 99.651, 2025 **90.100 / 99.999**, 2026 **90.247 / 100.000**, 2027 86.502 / 96.614 — the **unseen** year 2026 scores *above* the year used for fitting, so there is no decay with distance and nothing left to retune. Fitting on **2024** gives 2025 84.810 / 98.717, 2026 84.882 / 98.718, 2027 83.041 / 97.223 — flat, not decaying. The 2022- and 2023-frozen runs are confounded by the 2023 coordinate incident (§12.2) rather than by the method: freezing on 2022 or 2023 drags 2024 down to 55.972 %, which is the incident, not a year-to-year drift. **Constant horizon.** Inverting the implied horizon month by month over 2025–2027 gives a within-year spread with median **0.0021°** and maximum **0.0051°**; across all 61 month-years the mean is **−0.8472°** with sd **0.0286°** (tail and denominator published per D-013). Large spreads occur only in the 2024 column (−0.7616 … −0.9104°), i.e. exactly where the coordinate registry changed. **Why this rules out weather.** A 34′ refraction constant is 0.5667°; real atmospheric variation between a cold high-pressure morning and a hot summer evening moves the apparent horizon by **0.05–0.1°**, which the archive would show as an implied-horizon spread of that size. The measured spread is 25–50× smaller, so the Authority is using a **fixed** refraction, not a temperature- or pressure-driven one. **Consequence, recorded so it is not re-litigated:** ESA does not retune annually, so a year that scores badly is not evidence of a new method — it is evidence that the *inputs* for that year moved. The 2024 coordinate break and the 2027 mislabelled cities are input rows to **quarantine or segment**, never parameters to re-fit; and no refraction/weather term belongs in the canonical model. **Also recorded here:** the Accurate Times 5.7 **crescent-visibility (رؤية الهلال) module** was examined for the first time and is a genuinely new lead — AT prints **7 رجب 1448** for 2026-12-18 where ESA prints **9 رجب 1448**, a two-day gap that an arithmetic hijri would not produce — but it is **named and not adopted**: nothing in it is used by any number in this repository, and it remains the open question in §20.6. The eight AT settings screenshots were also audited: every figure quoted in §20.6 is read from a printed interface field, not inferred, so no AT claim rests on inversion.

**D-025 — The canonical model is v2, the event-instant model; v1 is kept only as a documented contrast. Statement of the shipped state, and of what changes with it.** Every number the project publishes now comes from `scripts/eras_v2.mjs`; `scripts/eras.mjs` survives as the "before" measurement of the noon-evaluated model and as the check that the v1 figure (80.240 / 99.667) has not moved. This entry records which reading is authoritative so that no later card has to infer it from file order.

**What is canonical.** Declination **and** equation of time at each prayer's own instant (D-023), Fajr 19.5° / Isha 17.5° nominal with no per-city angle fitting, Shafi'i Asr, minute rounding, real per-era per-city coordinates, Dhuhr = solar noon + 0, one fixed method for every year with no refraction or weather term (D-024), DST at 24:00 on the last Thursday of October and the last Friday of April. Reported in two tiers that are always quoted together: **physical** (horizon −0.833°, latitude bias 0) and **fitted** (horizon −0.845°, one global latitude bias +0.020° declared as bias compensation). The fitted tier is the headline; the physical tier is the number to quote when the question is what the recovered method achieves with no free parameter.

**The four numbers that move together, on n = 696,894 definitional / 164,250 held-out 2027 clean:** v2 fitted **88.621 % exact / 99.823 % ±1** definitional and **96.120 % / 99.998 %** held out; v2 physical **87.359 / 99.803** and **94.006 / 99.998**. The superseded v1 sits at **80.240 / 99.667** definitional and **80.691** on 2027. v1 is **not retracted**: every decision that rested on 80.24 % remains correct as a measurement of that model, and D-023 already said so. What D-025 settles is the other half — that the project's own headline is the corrected model, so the docs, the CI gate and the reports must agree with each other rather than each carrying a different vintage.

**Enforcement.** `.github/workflows/verify.yml` asserts both models: the five v2 strings (87.359 / 99.803 / 88.621 / 99.823 / 96.120) and the v1 baseline 80.240. A change to any one of them fails the build, which is the mechanism that stops a doc edit from silently outrunning the code. `README.md`, `RESUME.md`, `collab/STATE.md`, `PLAN.md` and `reports/reverse-engineering.md` §8.5 now name v2 as the canonical model and describe v1 as the contrast, so a reader arriving at any of the five entry points is told the same thing.

**D-026 — Three claimed numerical defects in v2 were measured, not patched: Dhuhr's transit, the UT/TT scale, and the `acos` domain. None of them is adopted, and the reason in each case is the measurement.** An external review of v2 raised five points. Two were right and are acted on (the headline's companion figure, and the scope of "no free parameter"—see below). Three were code claims, all literally true at the line level, and all three were re-scored end to end with `scripts/probe_v21_checks.mjs` before any edit so that the decision rests on values and not on plausibility.

**Dhuhr is assigned `solarNoonMin(y, m, d, lon, tz)` with its `hour` parameter at its default 12, so the equation of time inside Dhuhr is read at 12:00 local and not solved at the true transit.** That is a real inconsistency with the five other prayers, which refresh the equation of time at the event instant (D-023). Solving it as a fixed point costs **−27 exact values** on the definitional window and gains **+32** on 2027 clean, with Dhuhr's own exact count *unchanged at 109,939/116,149* — because the transit correction is under 0.4 s and cannot move a rounded minute there. The ±27/+32 pattern is rounding-boundary churn, and its sign flips between samples. Not adopted.

**`sunPos()` consumes its hour argument as UT with no ΔT term**, so the ephemeris is a few tens of seconds out. Adding +69 s (the 2022–2027 mean) gains **+35** definitional and **+7** on 2027. Also not adopted, for a second reason beyond the size: it would give v1 and v2 different ephemerides, and the 80.240 → 88.621 comparison that the whole project rests on requires both to share one sun. A systematic sub-minute error that is *uniform across both models* is invisible to the finding; an asymmetric fix is not free.

**`Hfun()` calls `Math.acos` without clamping, and the solvers do not report non-convergence.** Measured over every evaluation in both tiers: **0** out-of-domain arguments, **0** non-finite times, **0** solvers hitting the 7-iteration cap. The guard is defensible hygiene and is not being added to the scored model, because a clamp that never fires would silently absorb a future out-of-domain case instead of surfacing it; the probe counts those cases and would show them.

**What is adopted from the review.** The first paragraph of `README.md` now carries the all-cities 2027 figure — **92.469 % / 96.609 %** over 170,820 values — beside the 96.120 % / 99.998 % over the 164,250 sound ones, so the cleaned number can no longer be read alone; §8.5 already tabulated both. And "no free parameter" is now stated where it is claimed as a statement about the *global physical constants* only: longitude and latitude remain fitted per city per era, and the phrase never meant otherwise, but a reader was entitled to read it the other way. **The proposal to add an `esa_compatibility.json` layer that reproduces the three defective 2027 city blocks was declined:** it would raise the score by copying the Authority's errors, and the blocks are currently evidence that the recovered coordinates are right — الحمام is predicted to 0.11 min by its neighbour's coordinates, which a copy rule would destroy.

**D-027 — The residual under v2 has no seasonal signal, no afternoon bias and no constant offset; the §12.10 seasonal angle term is withdrawn, and the era boundaries are verified rather than assumed. Measured, not argued.** A second external review of v2 raised four substantive questions in a research-assignment form: what the residual actually looks like on the shipped engine, whether the afternoon is biased, whether §12.10's national seasonal term is worth anything on the *current* pipeline, and whether the era boundaries sit on the right dates. Each was measured with its own probe before any prose changed. One of the four withdraws a claim the project was making, and that withdrawal is the reason this entry exists.

**The residual probe was wrong, and that is the first finding.** `scripts/probe_residual_structure.mjs` computed transit as `solarNoonMin(...)` plus the **noon** declination and never refreshed the equation of time at the event instant. That is a v1-style engine (D-023's fault, reproduced in reverse), so every residual statistic it had ever reported was a v1 statistic wearing a v2 label. It has been rebuilt to mirror `eras_v2.score()` line for line — `T(t) = 720 + 60tz − 4lon − EoT(t)` refreshed inside the same seven-iteration solve that refreshes the declination, `dhuhr: noon`, both tiers — and re-run. The review's line-level claim about this file was true. The equivalent claim about `scripts/probe_event_eot.mjs` was also true at the *header comment* level only: its variant body was already correct, and the comment was corrected to say that V2 is the shipped model and V1 the historical intermediate. A third claim, that `RESUME.md`'s TL;DR still led with the v1 number, was false; the TL;DR already carries v2 and confines 80.24 % to the §4 contrast tables.

**The residual on 696,894 values is flat.** Fitted tier mean residual per prayer, in minutes: **Fajr +0.0132, Sunrise +0.0074, Dhuhr −0.0004, Asr −0.0127, Maghrib −0.0085, Isha +0.0004.** There is no constant offset left at the 0.01-minute scale. Excluding the tail (|e| > 2 min), RMSE is Fajr 0.3818, Sunrise 0.3526, Dhuhr 0.3049, Asr 0.3309, Maghrib 0.3683, Isha 0.3919 — that is **0.0980 to 0.2650 min above** the 1/√12 = 0.2887 min quantisation floor of whole-minute publication, with Dhuhr the tightest and Isha the loosest. Mean residual by *published* clock hour is within ±0.08 min in every cell but one. Mean residual by DST regime differs by less than 0.06 min in every prayer. Only **1 of 82 cities** has |mean| above 0.10 min, and it is the §12.5 entry-fault city (mean +0.2872, RMSE 12.80). Tolerance shares recover the headline independently: |e| ≤ 0.05 min in 9.52 %, ≤ 0.1 in 19.10 %, ≤ 0.25 in 47.14 %, ≤ 0.5 in **88.62 %** of values.

**The ~8 s evening bias is closed as a non-finding.** RESUME open question 6 has asked since 2026-12-13 what causes a positive skew in Maghrib and Isha. There is no such constant skew. Maghrib's fitted mean is −0.0085 min and Isha's is +0.0004 min; the morning/evening asymmetry is at most 0.07 min and changes sign across tiers. What produced the historical impression is the tail plus rounding-boundary mass, not a bias. The one large clock-hour cell — **Asr at 17:00, −2.32 min over 33,801 values** — is not a method signal: it is the single published date **2023-05-31**, when twenty cities printed Asr one hour late (6اكتوبر reads 16:30 on 05-30, 17:30 on 05-31, 16:30 on 06-01). Every other hour is inside ±0.08 min. The question is answered by removing it rather than by explaining it.

**The tail is 0.044 % and it is the Authority's, not the model's.** 305 of 696,894 values exceed 5 min. Of these, 25 sit within 2 min of exactly 60 across three dates. The four largest |e| in the entire archive are **السلوم Isha printed as 12:00, 12:00, 12:01, 12:01 on 2023-06-12..15**, between Maghrib values of 20:24–20:25 — a noon value typed into the Isha cell. A row-consistency audit across the definitional window finds **4 structural impossibilities in 116,483 rows** (Fajr ≥ Sunrise, Sunrise ≥ Dhuhr, Dhuhr ≥ Asr, Asr ≥ Maghrib, Maghrib ≥ Isha) and those four are exactly the السلوم rows; the same audit on the untouched 2027 block finds **0 in 28,470 rows**. The column is therefore clean where the Authority computed it and wrong only where a human typed it.

**The §12.10 seasonal angle term is withdrawn from the method.** This is the substantive change in reading. SEASN's 85.88 → 90.42 was measured over 2025-01-01..2026-12-09 against a five-parameter engine that evaluated the declination at noon. Re-run through the shipped event-instant engine with `scripts/probe_seasonal_angles.mjs`, the national daily-mean residual carries a first annual harmonic of **0.0524 min** for Fajr (R² 0.035) and **0.0119 min** for Isha (R² 0.000) in the physical tier, against a measured **4.66 min per degree** sensitivity — i.e. of order 0.01°, two orders below the 0.083°/0.047° the section reports. The residual probe's own harmonic decomposition agrees independently: **no prayer's national mean residual has a first harmonic above R² 0.05**, with Isha at 0.0005. Applying the published coefficients to the shipped engine *loses* **30,617** definitional values and **9,831** held-out 2027 values in the fitted tier (84.228 / 90.135 against 88.621 / 96.120). A refit of the same four-coefficient form against the shipped engine gains +1,018 / +438 in the physical tier but loses −1,159 / −536 in the fitted tier, so it fails the only transfer test that matters and is **not adopted**. The mechanism is already stated in §12.7: evaluating the declination at each event instant is worth +6.72 points on its own, so what the earlier pipeline read as a seasonal angle drift was largely the noon approximation. D-024's one-fixed-method rule and D-025's canonical model are untouched, and no printed value moved.

**Era boundaries are verified, and their inexactness is a published limitation.** `scripts/probe_coord_breaks.mjs` tracks the longitude implied by published Dhuhr month by month over 2022–2026: **78 of 82 cities** show at least one step above 0.25 min of time (0.0625°), which demonstrates that `ERAS` is not arbitrary segmentation. The largest spreads are شرق العوينات 16.81 min, رشيد الجديدة 15.58, رفح الجديدة 14.20, غرب النوبارية 10.26, بدر 9.24. `scripts/probe_era_boundaries.mjs` then dates the switches. **2024-01-01 is clean**: 18 cities step together on that date. **2023-01 rolled out over four days** (3 on 01-17, 24 on 01-18, 34 on 01-19, 20 on 01-20). **2023-05 is scattered across twenty-plus dates** from 04-30 (8 cities) through 05-01 (12), 05-02 (5), 05-03 (8), 05-07 (8), 05-10..05-25 in ones and twos. That is the mechanical explanation of the eleven-city 2023-05 residual cluster isolated earlier: a single boundary date cannot be right for all cities when the Authority's own update took three weeks to land, so the cities that switched late carry a fixed longitude error for the remainder of the era. This is recorded as a **measured limitation of the published table**, not a defect of the fit and not something to re-fit away — the same eleven cities are already listed in §12.2 as carrying era-specific coordinates. A separate, smaller coordinated adjustment is visible on 2024-01-22 (−0.72 min across 19 ordinary towns) and is correctly *not* an era change.

**What is adopted.** `FINDINGS.md` gains §12.16 with the six-prayer residual table, the tolerance shares, the tail decomposition, the row-consistency audit and the three-variant seasonal comparison, and §12.10 gains a superseded banner that keeps its measurement and removes its recommendation. `reports/reverse-engineering.md` §12.6, §7 and open question 8 are rewritten to state that the seasonal term was an artefact of the earlier engine rather than a property of the Authority's convention. No model code changed, `scripts/eras_v2.mjs` and `scripts/eras.mjs` are untouched, the five headline strings in `.github/workflows/verify.yml` are unchanged, and v1's 80.240 / 99.667 remains its true score. What changed is one reading: the shipped model's residual is flat, symmetric and within a quarter of a minute of the quantisation floor in every prayer, and the seasonal freedom the project once believed in is not there to spend.

**D-028 — The residual is flat out of sample; the tail is 93.7 % assigned to named defects of the published table; and per-city era breakpoints fail the hold-out and are not adopted. Measured, not argued.** A third external review raised one objection that D-027 could not answer about itself, and proposed one accuracy improvement. Both are settled here by measurement. The objection was correct and strengthens the conclusion; the proposed improvement does not survive.

**The objection: D-027's residual means were in-sample.** `scripts/probe_residual_structure.mjs` fits per-city per-era coordinates on 2022-01-01..2026-12-09 and measures residuals on the same rows, so "the mean is zero" could be a property of the fit rather than of the method. That is right, and it applied to every mean in §12.16. The test is `scripts/probe_residual_forward.mjs`, which builds the coordinate table on a fit window and scores a window sharing no dates with it, with the same `buildTable`, horizons, latitude bias and solver. Three evaluations: in-sample (self-check), forward 2027 with the fit ending 2026-12-09, and forward-1y 2026 with the fit ending 2025-12-31. Timezone comes from Cairo's published Dhuhr, and for dates outside the table from the declared DST rule — last Friday of April to the day after the last Thursday of October — which reproduces **1,857 of 1,857** Cairo rows with **0** disagreements, including the 2024 reversion on 1 November.

**The probe validates itself twice.** In-sample means reproduce §12.16 to the fourth decimal — fajr +0.013, sunrise +0.007, dhuhr −0.000, asr −0.013, maghrib −0.008, isha +0.000 over 696,894 values — and the forward 2027 run reproduces the shipped headline exactly, **92.469 %** all-city and **96.120 %** clean. A probe that could not reproduce the model could not test it.

**Out of sample the residual is flat, and the dispersion is nearly all quantisation.** Forward 2027, fitted tier, clean cities, 28,470 values per prayer: means **+0.005 / −0.011 / −0.005 / −0.006 / −0.002 / −0.016** min, and RMSE excluding |e| > 2 of **0.295 / 0.295 / 0.291 / 0.306 / 0.294 / 0.297** — every prayer within **0.018 min** of the 1/√12 = 0.2887 min floor. The 2026 forward year is cleaner still: means +0.018 / +0.001 / +0.004 / +0.001 / +0.008 / −0.011, RMSE 0.290–0.301, **all 28,468 values inside |e| ≤ 2**, exact 96.909 / 97.253 / 97.984 / 92.402 / 97.281 / 96.993. No prayer is late on average and none is early. The reviewer's proposed wording — "centred, but dispersion exceeds the rounding reference" — is correct for the in-sample figures and understates the forward ones.

**Where the in-sample excess actually lives, and why it does not transfer.** Splitting in-sample RMSE by era: 2022-01 gives 0.312–0.316 in all six; 2023-01..04 gives 0.294–0.344; **2023-05..12 gives 0.316 (dhuhr) up to 0.494 (isha)**; 2024+ gives 0.304–0.377. Dhuhr — which needs no horizon and no twilight angle — stays at 0.294–0.316 in every era, essentially on the floor throughout, while the horizon-dependent prayers inflate to 0.45–0.49 in precisely the era whose boundary §12.16 showed to be a three-week staggered rollout. **The in-sample excess is the latitude fit absorbing era-boundary slop on rows whose true coordinates changed mid-era.** It is absorbed only because the fit sees those rows, and it vanishes forward. The correct statement is therefore stronger than the one proposed: no common offset and almost no dispersion beyond quantisation survives out of sample, while the in-sample excess is explained rather than denied.

**One small structure survives, and it is not the retired seasonal term.** A first annual harmonic fitted to the clean 2027 monthly means, replicated on 2026: fajr **0.071 / 0.084 min** (0.015°), sunrise 0.059 / 0.068, dhuhr **0.008 / 0.007** (R² 0.23 / 0.27), asr **0.131 / 0.125**, maghrib 0.064 / 0.072, isha 0.076 / 0.080, all at R² ≈ 0.98–0.99. Three consequences. The retired §12.10 term was 0.083° on Fajr and 0.047° on Isha; what remains is 0.015° and 0.016°, one to two orders smaller, so withdrawing it was right and restoring it would still be wrong. Dhuhr's 0.008 min at R² 0.23 is the control proving the method does not manufacture annual harmonics. And **Asr is roughly double every other prayer** and is the only one whose monthly mean changes sign across the year — consistent with the Shafi'i altitude `atan(1/(1+tan|φ−δ|))` responding more strongly than a fixed depression angle to a declination perturbation, but the mechanism is not demonstrated, so it is recorded as an open question and **not** as a finding. No seasonal term is reintroduced.

**The tail is exhaustively classified, and 5.59 % of it is not assigned.** `scripts/probe_tail_classify.mjs` places every tail value through an ordered decision list — an internally impossible row is a source fault whatever else is true — and writes `data/tail_classification.csv` and `.md`. The tail is **304 values at |e| > 5.0 min**; D-027's 305 used the same tail at |e| > 4.9, the one difference being `بئر العبد الجديدة` 2023-05-09 fajr at e = 4.983. Both figures are correct once the threshold is stated, and §12.16 is hereby reconciled to 304 at |e| > 5.0. The classes: `source_batch_fault` **256** (84.21 %, 25 cities, 6 dates, confirmed), `source_hour_displacement` **25** (8.22 %, 22 cities, 3 dates), `source_row_inconsistent` **4** (1.32 %, the السلوم Isha rows), `source_wrong_cell` **2** (0.66 %), and **`unexplained` 17** (5.59 %, 3 cities, 4 dates, sum |e| 122.4 min). So **93.7 % of the tail is a named defect of the Authority's published table** and 5.59 % is not. The seventeen: one corrupted `شرم الشيخ` row on 2023-06-24 carrying all six prayers with mixed signs (+14.69 isha, +12.48 maghrib, +5.10 dhuhr, −5.47 fajr); one isolated `بدر` maghrib on 2023-08-15 at +8.62; and `الحمام` on 2022-01-01 and 2022-01-13, where all six prayers sit within 0.9 min of a constant **−6.2 min**, about 1.55° of longitude. The classifier left the `الحمام` pair unexplained because its coordinate class requires the implied longitude to *vary* inside an era, whereas this is a constant offset on two isolated dates; it is better described as a two-day within-era coordinate offset than left in a bucket that says nothing. The review's distinction is accepted and the budget is now explicit: proving the four extremes are source errors is not proving the whole tail is, and 17 values remain unassigned.

**Per-city era breakpoints do not survive the hold-out.** The review's priority 2, called its "most promising accuracy opportunity". `scripts/probe_city_era_breakpoints.mjs` searches each city at each of the four global boundaries for the split date minimising the total absolute deviation of the implied longitude on either side, accepting a move only if it exceeds **0.5 min of time** (0.125°, four times what one minute of rounding can produce) and lands at least a day from the global date. The test is fair by construction: both tables carry the same parameter count — five eras of one longitude and one latitude per city — so nothing is bought by adding freedom, only the assignment of rows to eras changes. It found **18 local boundaries across 17 cities**, almost all the new-town cohort at the 2023-05 boundary and mostly **+2 days** (2023-05-01 → 2023-05-03), with three later at +9, +15 and +17 days and two single-day moves at the 2024 boundary. Result: detect 2022..2025 **86.102 → 86.139 (+197)**; holdout 2026 **+1**; holdout 2027 all **92.469 → 92.467 (−3)**; holdout 2027 clean **96.120 → 96.118 (−3)**; definitional **88.621 → 88.649 (+198)**. The entire gain sits inside the window in which the breakpoints were found and reverses on both hold-outs. **Not adopted.** This is the second candidate improvement this week — after the seasonal angle term — to look like a gain and fail transfer, and the pattern is now the project's standing test rather than a one-off.

**What is adopted.** `FINDINGS.md` gains §12.17 with the forward tables, the per-era RMSE split, the two-year harmonic comparison, the tail classification and the breakpoint result. `RESUME.md` open questions 2 and 6 are corrected: both recorded an "~8 s PM bias" as answered-but-real, and both are now marked withdrawn against D-027 and §12.16. `scripts/README.md` gains rows for the three new probes. **Nothing else changes**: `eras_v2.mjs` and `eras.mjs` are untouched, `ERAS` keeps its four global dates, the five headline strings in `.github/workflows/verify.yml` are unchanged, and v1's 80.240 / 99.667 remains the true score of the v1 model. The scientific position is narrower and firmer than it was: the residual is flat and symmetric out of sample, its out-of-sample dispersion is within a fiftieth of a minute of the quantisation floor, 93.7 % of the tail is a named defect of the published table with 5.59 % unassigned, and the one accuracy idea that survived screening did not survive the hold-out.

**D-029 — Corrections to D-028, the annual harmonic on a matched panel, and an independent NREL SPA ephemeris check. No model change.** A third external review (Review #3) found reporting defects in D-028 and asked for two controlled experiments: the annual harmonic on a properly matched panel, and an independent check of `scripts/lib/sun.mjs` against the NREL Solar Position Algorithm. Both are run; the reporting defects are corrected here and applied in `FINDINGS.md` §12.17. Nothing in the canonical model moves.

**Corrections to D-028 (record kept; these override it where they conflict).** (1) The clean-city forward table's denominator is **27,375 per prayer (164,250 total)**, not 28,470; all-city is **28,470 per prayer (170,820 total)**. The two panels are now printed separately: fitted-tier 2027 all-city mean −0.086, exact 92.469 %; clean mean −0.006, exact 96.120 %. (2) The 2026 breakpoint score in D-028 used a table fitted through 2026-12-09 and so was not a hold-out. The true hold-out (fit ≤ 2025-12-31) gains fitted **+3 values (96.470 → 96.472 %)** and physical **+1 (94.073 → 94.074 %)**; corrected fitted detection-window figures are **85.890 → 85.928 (+207)**; holdout 2027 all **92.469 → 92.467 (−3)**, clean **96.120 → 96.118 (−3)**, definitional **88.621 → 88.649 (+198)**. Registry counts: 18 local boundaries across 17 cities in both fit windows. Not adopted. (3) The tail is **304 values at |e| > 5.0 min**; 256 + 25 + 4 = **285/304 = 93.75 %** carry a **high-confidence source-data anomaly signature**; adding the 2 likely `source_wrong_cell` gives **287/304 = 94.41 %**; **17/304 = 5.59 %** are unresolved. "Confirmed" is withdrawn; the `الحمام` pair stays a hypothesis; confidence labels are high-confidence 281, likely 6 (of which 4 are hour-displacements with fewer than two sane adjacent days), unresolved 17. (4) D-028 quoted **physical-tier** harmonic amplitudes against a 2026 all-city panel. On the fitted tier the non-Asr amplitudes are 0.014–0.033 min; the 0.015°/0.016° "what remains" sentence is withdrawn. (5) The **five headline strings** in `.github/workflows/verify.yml` remain exactly `608797/696894 = 87.359%`, `695519/696894 = 99.803%`, `617594/696894 = 88.621%`, `695660/696894 = 99.823%`, `157877/164250 = 96.120%`.

**The harmonic experiment on the matched panel: Asr only, and not adopted.** `scripts/probe_harmonic_transfer.mjs` takes the **75 clean cities** present in both years and **27,373 matched city-days** per year, fits the first annual harmonic (amplitude + day-of-year phase, individual city-days, fitted tier) on one year and predicts the other year's monthly means with no refit, both directions; 95 % city-cluster bootstrap intervals, B = 2000, seed 20261220; no angle changes. Fitted amplitudes are fajr 0.033/0.020, sunrise 0.024/0.014, dhuhr 0.008/0.008 (control), **asr 0.108/0.115**, maghrib 0.028/0.020, isha 0.029/0.025 min (2026/2027), Asr peaking at day-of-year 277.5/275.6. All amplitude intervals exclude zero, including the Dhuhr control, so amplitude alone proves nothing; **transfer** is the test. Asr's harmonic prediction achieves RMSE 0.013/0.012 min against 0.082/0.076 for a constant (gain +0.069 [+0.061, +0.072] and +0.064 [+0.054, +0.068], correlation 0.995/0.994), while Fajr, Sunrise, Maghrib and Isha gains overlap zero in at least one direction (or sit at its edge) and Dhuhr's gain is negative both ways (−0.001). **Not adopted**: one fixed method stays; Asr's pattern (≈0.11 min ≈ 6.6 s ≈ 0.025°, early October) is recorded as a real residual structure and an open mechanistic question, not a parameter to fit.

**The independent ephemeris: Meeus vs NREL SPA, sub-2-second agreement.** `scripts/lib/spa.mjs` is a self-contained port of the NREL SPA (Reda & Andreas 2004) from the report, checked against Tables A4.1, A5.1 and A2.1, and is not imported by the model. `scripts/probe_ephemeris_spa.mjs` holds coordinates, dates, timezone and solver conventions identical: over **8,764 instants**, declination RMS difference 4.199″ (max 13.275″) and equation of time RMS 1.108 s (max 2.655 s); over **21,910 city-days / 131,460 event values**, SPA − Meeus mean −0.569 s, RMS 1.119 s, mean |Δ| 0.938 s, p95 1.994 s, max 3.267 s, and **2,066 values (1.572 %)** change their rounded minute; closure against the target altitude is 11–21″ RMS. ΔT = 69.2 s versus 0 changes event times by 0.011–0.036 s mean absolute. `scripts/probe_ephemeris_spa_score.mjs` refits the per-city tables separately with each engine and scores the forward clean 75-city 2026 and 2027 windows: SPA (ΔT = 0) changes the count of exact matches by **+34 on 2027** (96.120 → 96.141 %) and **−303 on 2026** (96.450 → 96.265 %), the sign is mixed, RMSE is unchanged at 0.293–0.296, and mean residual shifts from −0.006 to −0.012 (2027) and +0.003 to −0.007 (2026); ΔT = 69.2 s gives the same picture (+34 / −296). In total, it changes more than a hundred answers in each direction on identical values but does not improve either year consistently, so it is not adopted. **Not adopted**: `scripts/lib/sun.mjs` is retained; the SPA port stays as a verification tool.

**What is adopted.** `FINDINGS.md` gains §12.18 and the corrected §12.17, `data/harmonic_transfer.md`, `data/ephemeris_spa.md`, `data/ephemeris_spa_score.md`, the regenerated `data/city_era_breakpoints.md` and `data/tail_classification.{md,csv}`; `scripts/README.md` documents the three new probes and `lib/spa.mjs`; `RESUME.md` records D-029. **No canonical change**: `scripts/eras_v2.mjs` and `scripts/eras.mjs` untouched, parameters and thresholds unchanged, both tiers (physical −0.833°/bias 0, fitted −0.845°/bias +0.020°) intact, CI strings unchanged, v1's 80.240 / 99.667 remains its true score, and no experiment in this decision is promoted into the model.

**D-030 — Asr noon-shadow convention adopted as v2.1.** §12.19 records the correction to the Shafi'i Asr shadow formula: the noon shadow is a property of solar noon, so its declination term is dNoon while the hour angle is solved at the event's own declination. Implemented in `scripts/eras_v2.mjs` (lines 220-228): iteration changed to `Hfun(asrAlt(dNoon), lat, s.decl)`; comment added. `scripts/eras.mjs` (v1) untouched at 80.240/99.667. CI strings updated to v2.1: `612430/696894 = 87.880%`, `695506/696894 = 99.801%`, `621974/696894 = 89.249%`, `695648/696894 = 99.821%`, `159201/164250 = 96.926%`; v1 check stays `80.240`. Reports, FINDINGS, RESUME, and scripts/README.md carry updated v2.1 figures with clean/all-78 distinction; D-030 appended to this decision entry. No other model change.

**D-031 — v2.1 release hardening after two independent reviews of D-030. Documentation sweep, CI repair, SPA assertions, and an all-city Asr transit check. No model change.** Two independent reviews of commit 86a4f82 (a static ChatGPT review; a GLM re-verification on a fresh clone) agreed that the D-030 model change is correct and every headline reproducible, and both found the same peripheral staleness. This entry closes it.

**Stale documents (disconnection artifacts).** `RESUME.md` §4 per-prayer table: the Asr row still carried v2.0 (88.3 / 99.85 / 91.75) while the All row had been updated; it now reads 92.0 / 99.84 / 96.58 and the table heading says v2.1. `collab/STATE.md` canonical row now states v2.1 / D-030 instead of v2.0 / D-025. `docs/cloud/` (colab.md, kaggle.md, github-actions.md, bootstrap.sh, esa-colab.ipynb, esa-kaggle.ipynb) now expect the v2.1 strings; the cloud kit would otherwise report a false reproduction failure on a fresh checkout. `reports/reverse-engineering.md` §8.5: the Asr before/after sentence mixed tiers (it paired the physical v2.0 91.32 with the fitted v2.1 92.05 and labelled the pair definitional); corrected to fitted 88.278 → 92.049 (physical 88.194 → 91.321) and clean 2027 91.75 → 96.58 (physical 90.98 → 94.81). `FINDINGS.md` TL;DR items 4 and 5 are annotated as v1-era / retracted with pointers to §12.13 and §12.19, and the last-updated date is 2026-12-20. `scripts/eras_v2.mjs` header now says v2.1.

**2027 is forward validation, not a blind final test.** The Asr convention was chosen by comparing variants on 2026 and 2027 panels, so 2027 was used once for method selection. It remains outside every parameter fit, but README, the report and both cloud notebooks now say plainly that it is forward validation and that the next untouched calendar (2028) is the blind test.

**CI repair.** The verify job could never pass on a fresh checkout: `rebuild_db.mjs --verify` needs `data/esa.sqlite`, which is deliberately untracked, so it printed "nothing verified" and the following grep for `IDENTICAL` failed with "the committed export is stale". This was structural and pre-existing (the D-027–D-030 failures show it), not caused by D-030. Fix: `data/export/observations.sha256` is committed with the content digest taken from the live database, `rebuild_db.mjs --verify` compares against it when no live database exists, and `sync_db_export.mjs` refreshes it on every export (`--write-digest` regenerates it by hand). Both paths were verified locally: with the live database IDENTICAL (a66857e…), and in a scratch copy without it IDENTICAL against the digest.

**SPA self-check as a test.** `probe_spa_selfcheck.mjs` now counts failures (Table A4.1 must be 16/16, A5.1 19/19, A5.1 events ≤ 1 s, A2.1 ≤ 1 s) and exits nonzero if any assertion fails; `--check` writes nothing and is registered in `verify.yml`, which also greps the Asr per-prayer line (92.049 / 99.841, 2027 96.584 / 100.000).

**All-city Asr transit check.** `dNoon` is evaluated at 12:00 local clock rather than at true solar transit. Over all 82 cities × 365 days of 2026 the Asr event-time difference is mean 0.004 min, max 0.028 min (per-city max p50 0.015 / p95 0.020), and 131 of 29,930 Asr values (0.44 %) change their rounded minute. Below the published minute, so the shadow term stays at a fixed 12:00; recorded in §12.19.

**The 2024 Asr forward panel is inconclusive, not contrary evidence.** Its era offsets are unfitted, so every variant is scored against reference coordinates and penalised equally.

**Sources.** The NREL SPA report used for the port is now tracked: `sources/literature/2008-reda-andreas-nrel-spa.pdf`, with the PaddleOCR-VL text beside it at `sources/literature/ocr/2008-reda-andreas-nrel-spa_text.md`; both README rows added. No canonical number moved: v2.1 stays 89.249 / 99.821 (96.926 / 99.998 held out) and v1 80.240 / 99.667.

---
**D-032 — CI database provisioning fixed; the verify pipeline now passes on a fresh checkout.** ChatGPT's review of D-031 found the verify job was still failing on a fresh clone: `eras_v2.mjs` opens `data/esa.sqlite` (gitignored, absent from a fresh checkout), but `rebuild_db.mjs --verify` only built a throwaway `data/.esa.verify.sqlite`, so verification succeeded while the calculation engine then failed — six "expected output missing" annotations. Fixed by building the working database first: the verify job now runs `node scripts/rebuild_db.mjs --force` to materialise `data/esa.sqlite` before verifying it reproduces the committed export (`--verify` compares a throwaway rebuild against the live database and the committed digest) and before running `eras_v2.mjs`. `set -euo pipefail` added to the `tee` steps so an engine failure cannot be masked. Also fixed a latent bug in the v1 baseline check: `eras.mjs` prints `80.24%` (two decimals) but the workflow grepped `80.240`, so that check could never pass; it now greps `80.24%`. Proven on a fresh clone from scratch (no `data/esa.sqlite`): `--force` builds (146669/2191/6 rows), `--verify` prints IDENTICAL (a66857e…), `eras_v2.mjs` matches all six applied greps, `eras.mjs` prints 80.24%, SPA self-check passes, and the tree stays clean. Answering ChatGPT's accompanying points: (1) agreed the remaining Asr harmonic stays an open question, no second coefficient; (2) README now states plainly that 2027 is a forward validation set (used once for Asr method selection, D-030), the next untouched calendar being 2028; (3) `observations.sha256` is documented as an observations / model-input digest, not a full database checksum. No model change: v2.1 stays 89.249 / 99.821 (96.926 / 99.998 held out), v1 80.24 / 99.667.

---
**D-033 — the salatcalendar comparison is partly void; authority-owned export and site settings will settle it. No model change.** While assembling the reports index, `reports/salatcalendar-vs-esa.md` was found to present a harvest failure as a measurement. Of the 24 Egyptian cities attempted against salatcalendar.com (IAC), **10 returned no gazetteer id** from `app/set_location` — `الاسكندرية`, `اسيوط`, `اسوان`, `الاقصر`, `بورسعيد`, `شرم الشيخ`, `مرسي علم`, `السلوم`, `حلايب`, `شلاتين` — and `scripts/salatcalendar_harvest.mjs` recorded them with `iac_id = null` rather than skipping them. The comparison then ran against a fallback location, which shows up as **all six prayers at a uniform ≈ −93 min with 0.00 % exact and 0.00 % within ±1 min**. A uniform six-prayer offset is the signature of a wrong location or clock, not of a disagreement over depression angles, elevation treatment or the Asr rule; the report had been quoting it as a result. Those ten rows are now struck in the table, their per-prayer sections are marked void, and a dated status banner at the head of the report scopes what survives. **What survives:** the 14 cities with a real IAC id, exactness 21–64 %, consistent with the two agencies using different centre points for the same city name — which is the report's actual subject. **Resolution route (owner decision, 2026-12-22):** the Authority owner will supply a salatcalendar **export of prayer times plus the site settings that produced it** (coordinates, angles, elevation and other variables). That converts the question from "did we guess their location" to a controlled comparison against their own declared inputs. The ten void cities are then re-harvested or recomputed from the supplied settings and the report regenerated. Deferred until the data arrives; nothing else in the record depends on these rows. No canonical number moves: v2.1 stays 89.249 / 99.821 (96.926 / 99.998 held out), v1 80.240 / 99.667.
