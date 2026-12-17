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
