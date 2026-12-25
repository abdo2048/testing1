---
title: "The ten claims"
layout: default
nav_order: 7
permalink: /reports/claims/
lang: en
direction: ltr
translation_url: /ar/reports/claims/
translation_status: pending
---

# `claims.md` — the ten things this project asserts, and what would prove them wrong

Every claim here is stated with its **status**, the **number** that carries it,
the **section** where the evidence lives, and the **falsifier** — the observation
that would end it. The fourth column is the point of the file. A claim without a
falsifier is a belief, and this repository tries not to carry those.

Status vocabulary is defined once, in `reports/README.md`. In short:
**Established** (measured, re-derivable from the tracked export) ·
**Strongly supported** (measured, with a named alternative ruled out) ·
**Plausible, unresolved** (visible, not separated from a competing explanation) ·
**Rejected / superseded** (withdrawn, kept visible).

---

## The claims

### C-01 — ESA's method is Fajr 19.5°, Isha 17.5°, standard Shafi'i Asr

| | |
|---|---|
| **Status** | Established |
| **Number** | Asr mean residual **1.8 s** under the standard rule, against **~15 min** under the 1.5-shadow rule |
| **Evidence** | `FINDINGS.md` §8, §10; `reports/reverse-engineering.md` §4, §10 |
| **Falsifier** | Any city-year in which the 1.5-shadow rule fits better than the standard one. Nobody has found one. |

The angles are inverted from the archive itself, not taken from a book, and they
are corroborated independently by the 2015 Benha paper (§11.1) and the Mihrab
Methods parameter set (§20.6). This is the least contested claim in the repo.

---

### C-02 — The reconstruction reproduces the Authority's own output at 89.25 % exact

| | |
|---|---|
| **Status** | Established, **for the two tier values quoted** |
| **Number** | v2.1 fitted tier: **89.25 % exact / 99.82 % within ±1 min** on 116,149 rows (696,894 values). v1, the original model, stands at **80.24 % / 99.667 %**. |
| **Evidence** | `reports/reverse-engineering.md` §12.19; `FINDINGS.md` §12.19, §13.3 |
| **Falsifier** | Re-running `scripts/rebuild_db.mjs --verify` and the scorer on the tracked export and getting a different figure. The export round-trips byte-identical, so this is checkable by anyone. |

Two numbers, not one, because there are two models. **Quote v2.1 when the
question is what the method achieves; quote v1 when the question is what a
straightforward model achieves.** Neither number may be quoted without saying
which tier it is.

The scored population is 116,149 rows, not the archive total of 146,669. That is
a deliberate cutoff at **2026-12-09**, not a stale denominator: the later harvest
falls outside it by design. The arithmetic closes exactly —
`880,014 − 696,894 = 183,120`, and §12.9 accounts for all 183,120.

---

### C-03 — v2.1 performs at 96.93 % exact on 2027 forward-validation data

| | |
|---|---|
| **Status** | Established |
| **Number** | **96.93 % exact / 99.998 % within ±1 min** on the clean 75-city subset of ESA's 2027 calendar (164,250 values). 2027 was excluded from numerical parameter fitting but consulted once during D-030 Asr method selection. |
| **Evidence** | `reports/reverse-engineering.md` §8.5, §11.6; `FINDINGS.md` §12.19; decision D-030 |
| **Falsifier** | A reproducible error in the reported 2027 score, or a materially poorer result on the next untouched calendar. 2028 is the next genuinely untouched calendar — see C-09. |

The 2027 number is *higher* than the era number, and that is not a paradox: the
historical sample spans a 2024 coordinate-registry switch that penalises the fit
in 18 cities (C-05), while the 2027 comparison uses a clean 75-city subset.
However, 2027 is **not a blind test**: numerical parameter fitting excluded it,
but D-030 consulted it once to choose the Asr convention. The 96.93 % figure is
therefore forward validation after method selection, not an untouched hold-out.

---

### C-04 — The horizon is −0.833°, with no elevation term

| | |
|---|---|
| **Status** | Strongly supported |
| **Number** | Physical tier **−0.833°** (textbook refraction + solar semidiameter, latitude bias exactly 0); fitted tier **−0.845°** with a global latitude offset of **+0.020°** |
| **Evidence** | `FINDINGS.md` §8, §11.1; `reports/reverse-engineering.md` §2, §8 |
| **Falsifier** | A city with a documented elevation whose times show the dip a real horizon would produce. The 2015 worked example (§11.1) is the one case tested, and it shows flat. |

The fitted tier's +0.020° latitude offset is a **correction for model bias,
explicitly not a recovered coordinate.** It must never be published as a
measurement of where a city is.

---

### C-05 — 18 of 82 cities carry era-specific wrong coordinates in ESA's own table

| | |
|---|---|
| **Status** | Established |
| **Number** | **18 of 82** city-keys; a documented registry switch in 2024; whole-row substitutions detected in Q4 2023 and Q4 2024 (92 and 91 days), plus a 9-day identical run |
| **Evidence** | `FINDINGS.md` §12.2, §19.11, §19.12 (ARENA-008); `reports/reverse-engineering.md` §12 |
| **Falsifier** | Re-deriving the coordinates from a source other than the times and finding no discontinuity in 2024. None exists to check against. |

This is the claim that inverts the usual framing, so state it carefully: **in
these places the Authority's table is wrong and the reconstruction is right.** It
is verified against the live site rather than inferred from residuals.

---

### C-06 — 31 rows of 146,669 are physically impossible

| | |
|---|---|
| **Status** | Established |
| **Number** | **31 rows / 0.021 %** — `{'NOON': 25, 'TWILIGHT': 7, 'ORDER': 4}`; 23 cities affected; **18 of the 25** NOON failures fall on **2023-06-06** |
| **Evidence** | `reports/qc.md` §7; `FINDINGS.md` §12 |
| **Falsifier** | Re-running the invariant scan and getting a different set. The scan is a committed command. |

**Do not restate this as "4 failures."** That is the number a cruder
three-predicate scan produces, and it misses most of the noon defects. The
31-row figure is the one to quote.

---

### C-07 — The archive is a faithful copy of what ESA published

| | |
|---|---|
| **Status** | Established |
| **Number** | **2,191 of 2,191 dates** present, 0 HTTP errors, 0 empty pages; **1,944 live rows re-fetched with 0 cells differing**; **174 of 174** printed values identical to the Authority's own PDF; no duplicates, no nulls |
| **Evidence** | `reports/qc.md` §3–§6, §10 |
| **Falsifier** | A re-fetch that differs in any cell. None has. |

Faithfulness is not the same as *completeness*, and the holes are documented
rather than hidden: **three city-days** ESA itself omitted, **334 dates in 2022**
that are single-city and cannot be timezone-anchored, and a city roster that is
**not stable** — 82 `city_key` values against 105 `city_label` values.

---

### C-08 — Dar al-Ifta is a mirror of ESA, not an independent source

| | |
|---|---|
| **Status** | Established |
| **Number** | **24 values on one day, 20 Wayback snapshots across 16 months, zero differences** |
| **Evidence** | `reports/dar-alifta.md`; `FINDINGS.md` §4b |
| **Falsifier** | One value on Dar al-Ifta that differs from ESA. None found in 20 snapshots. |

The distinction is the whole content of the claim: it is genuine **corroboration
of the data** (same numbers, second host, second code path) and worth **nothing as
a check on the method**. Citing it as independent confirmation is a category
error even though every number is right.

---

### C-09 — The 2027 calendar is out-of-sample but not untouched

| | |
|---|---|
| **Status** | Established |
| **Number** | Consulted **once**, to choose the Asr convention (**D-030**). The next untouched calendar is **2028.** |
| **Evidence** | `FINDINGS.md` §12.19; `collab/judge/DECISIONS.md` D-030 |
| **Falsifier** | None available — this is a record of what we did, not a measurement. |

**Every 2027 claim in any document must carry this qualifier.** Saying "the
method reproduces a year it never saw" is true of the numbers and false as
process: we looked at 2027 before choosing the model. Write *forward validation*,
not *blind test*.

---

### C-10 — Nobody matches ESA exactly by calculation alone

| | |
|---|---|
| **Status** | Strongly supported |
| **Number** | Mihrab Methods reaches **99.373 %** by formula on 168,630 values, plus **1,056 hand-fitted corrections** (0.63 %) to reach 100 %. Certification ends **2026-12-31**; no 2027. |
| **Evidence** | `reports/reverse-engineering.md` §13.2–13.3; `FINDINGS.md` §13 |
| **Falsifier** | A published implementation with no correction table that matches ESA over a full year. |

The convergence matters and is the strongest single piece of evidence here: two
independent efforts, ours at 99.82 % within ±1 min and theirs at 99.373 % exact
before corrections, reach the same conclusion — **the residual is sub-minute.**
The 100 % figures in circulation are method *plus* correction table, which is a
different thing and must be named as such.

---

## Withdrawn claims

Kept visible because the record of what was believed is part of the evidence.

| Claim | Was | Now | Why |
|---|---|---|---|
| ESA adds a Dhuhr safety minute | Believed; `adhan`'s Egyptian preset does add +1 min | **Rejected** — ESA does not | With `methodAdjustments.dhuhr = 0` the systematic Dhuhr gap disappears (`FINDINGS.md` §10) |
| ESA uses a non-iterative Asr formula | Offered by the 2015 Benha paper, and taken seriously | **Rejected** | With correct coordinates, iterated and non-iterated Asr are indistinguishable: mean residual 0.03 vs 0.04 min (`FINDINGS.md` §8) |
| The disagreement rate equals mean absolute residual / 30 s | Carried in an earlier error budget | **Rejected** | Holds only for a uniform distribution on [−30, 30] s. Measured residuals are mean \|e\| = 19.847 s, sd 93.380 s — sharply peaked with heavy tails — so the formula predicts 66.2 % disagreement against 19.760 % observed (`FINDINGS.md` §12) |
| The seasonal angle term of §12.10 | Fitted, and looked real | **Rejected** | It does not transfer out of sample (`FINDINGS.md` §12.16) |
| salatcalendar.com's divergence is a finding about the two agencies | Reported as such | **Withdrawn to a harvest failure** for 10 of 24 cities, which returned a null location id and a uniform ≈ −93 min at 0.00 % exact. What survives is the other 14 cities at 21–64 % exact. |
| ESA's coordinates come from a survey control-point table | Stated as recovered | **Plausible, unresolved** — the offsets *point to* one; no document says so |

---

## Judgement calls that are not claims

Three things this project decided rather than measured. They are recorded here so
nobody later mistakes a preference for a result.

1. **The fitted tier exists at all.** Two free parameters buy a little exactness.
   Whether to lead with the physical or the fitted number is a presentation
   choice; both are honest, and both must be labelled.
2. **The 2026-12-09 scoring cutoff.** Scores are computed on a frozen population
   so that harvest growth does not silently move the target. Correct, and
   still a choice.
3. **The four-level status vocabulary.** Ours, not a standard. It is defined in
   `reports/README.md` and applied per claim, not per file.

---

## What this file does not do

It does not replace `FINDINGS.md`. Each row cites a section there; the section
holds the experiments, the failed attempts, and the raw numbers. This file is the
index of *what is being asserted* — if a claim here and a section there disagree,
**the section wins and this file is wrong.**

It also does not list the sources. Those are in `reports/sources-registry.md`,
which is the mirror of `sources/`: the material we know of and did not
incorporate.

---

*Written 2026-12-24. Ten claims, six withdrawals, three judgement calls. If an
eleventh claim is added, it needs a falsifier in the fourth column or it does not
belong here.*
