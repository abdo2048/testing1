---
id: ARENA-005
date: 2026-12-15
status: proposed
claim: >
  Across all 395 full-year city-years in the archive (79 cities, 2022-2027), exactly one
  carries the منوف 2022 June signature once a reverting level is required: منوف itself.
  The claim is an exhaustive negative at a stated threshold - amplitude >= 1.0 min over the
  local background, two-parameter mismatch <= 0.40 min rms, |dlon|/|dlat| in 1.2-3.0,
  dlon < 0, dlat > 0, and a level that has come back within 60-120 days - and the ten
  events that pass without that last clause are dominated by the coordinate-era cities of
  §12.2, which is what makes the clause necessary rather than decorative.
kind: measurement
touches: all cities | 2022-2027 | منوف
script: collab/arena/scripts/a5_transient_hunt.py
output: collab/arena/out/a5_transient_hunt.json
values: 876
exact_pct: 100.00
pm1_pct: 100.00
---

## Claim

`FINDINGS.md` §12.6 left a test rather than a result: *if* the منوف June 2022 excursion is a
temporary coordinate state, any other city-year carrying one must show the same
two-parameter signature. A5 was to run that test over 79 cities × 6 years. This card runs it
and the answer is the **stronger of the two publishable outcomes**: an exhaustive negative
with the threshold stated, not a second instance.

**One hit in 395 blocks and 876 candidate events. It is منوف 2022-06-03**, amplitude
3.64 min, dlon **−0.377°**, dlat **+0.193°**, ratio **1.95**, two-parameter mismatch
**0.082 min rms**.

The number I am willing to be wrong about: **six of the ten signature events in the archive
belong to cities that §12.2 already lists as carrying an era-specific wrong coordinate**
(بئر العبد الجديدة 6.24 min and again 1.34, غرب النوبارية 4.70, النوبارية الجديدة 3.55,
رشيد الجديدة 1.93, توشكي الجديدة 1.06). They pass the signature, the signs, the ratio
and the amplitude. They fail one thing only: **their level does not come back**. That is the
whole difference between the منوف event and the 2023 incident, and it is why the filter has
a persistence clause at all.

**Which claim this is, in the assignment's terms.** Exhaustive negative, at:
amplitude ≥ 1.0 min over a ±45-day local background; mismatch ≤ 0.40 min rms (the archive's own mismatch
distribution has median 0.128 and p90 0.363, so 0.40 is the *permissive* end — my threshold
does not manufacture the negative); ratio 1.2–3.0; dlon < 0; dlat > 0; persist ≤ 0.5. I am
**not** claiming "only منوف, threshold 0.10" — at mismatch ≤ 0.15 there are six passes and
منوف is not even the largest (بئر العبد 6.24 still leads), which is exactly the point: the
mismatch statistic does not discriminate, because a two-parameter projection fits noise
almost as well as it fits a signal. The discriminating statistics are amplitude, sign, and
reversion.

**Two of the assignment's own numbers do not survive contact with the instance, and I say so
rather than tune to them.**

- *"3:1 ratio."* The instance is **1.95:1** at the window level and 1.62:1 in ARENA-002's
  continuous fit. No reading of the numbers gives 3:1 (km east/north 1.4:1, minutes of shift
  1.66:1). A 3:1 filter would reject منوف and return nothing — so the filter here is
  1.2–3.0, derived from the instance, and the discrepancy is reported, not smoothed.
- *"Reverting inside a week."* The event does not revert in a week: the 5-day mean amplitude
  is 3.55 min at its peak and still **2.91 min in the week that follows** (0.82 of peak). It
  decays over roughly three weeks. A one-week reversion test would also reject منوف. The
  persistence clause therefore compares the level 60–120 days after the event with the level
  90–30 days before it, and the instance scores **0.41** while the 2023 station-change cities
  score **0.96 to 3.41**.

## Evidence

**Coverage — what "every city-year" actually means here.** 395 blocks, each 341–366 days:
2022 **1**, 2023 **81**, 2024 **79**, 2025 **78**, 2026 **78**, 2027 **78**. So the sweep is
six years deep for five years and **one city deep for 2022**, because منوف is the only 2022
city with a full year in the export. That gap is a real limitation and it is not closable
from this archive: the claim is *"no second instance among the 395 full-year blocks that
exist"*, **not** *"no other city had one in 2022"*. 78 city-years of 2022 are missing and I
cannot rule them out.

**Method, in the order it runs** (`a5_transient_hunt.py`, no priors, no Arabic on stdout).
The default run is 395 blocks and takes about 16 minutes on one core, which is the one thing
R1 should be warned about; `--workers N` divides it and `--limit N` shortens it to a smoke
test (a `--limit` run overwrites the committed output with a partial one, so re-run the
default before trusting the file).

1. **Clock segmentation.** 394 of 395 blocks show a 45–75 minute step in the model-free noon
   proxy; it is *detected* and removed, not assumed from a decree. (The single block without
   a step is the 2022 one, which predates Egypt's DST.)
2. **Fit** the five parameters per block (6 random restarts).
3. **Annual misfit out**: intercept + 3 harmonics, mask iterated twice at the 90th percentile
   of |anomaly| so a five-day excursion cannot bend the annual curve toward itself.
4. **Local background out**: subtract a ±45-day running median with a ±7-day guard. This is
   what makes a few-day excursion visible against a misfit that is slowly varying.
5. **Event finder**: local maxima of the 5-day mean anomaly norm, amp ≥ 1.0 min, one event
   per 30 days, at least 45 days from either end of the block (the background needs a full
   window — without this margin the first days of a block produce a large fake event).
6. **Two-parameter projection**: mean anomaly vector over the 5-day window, projected onto
   the block's own numerical (lat, lon) Jacobian → dlon, dlat, mismatch.
7. **Persistence**: vectored means of the *annual-misfit-removed* series over three long
   windows — pre [i−90, i−30], post [i+10, i+40], late [i+60, i+120] — and
   `persist = |late − pre| / |post − pre|`. A step keeps its new level (ratio ≈ 1); an
   excursion returns to the old one (ratio ≪ 1). The first version of this test used the
   high-passed series and was wrong: **a high-pass turns a persistent step into a spike**, so
   it reported the 2023 station changes as reverting. The distribution over all 876 events
   (p10 0.58, median 1.55, p90 4.12) shows 0.5 is below the tenth percentile, not a fit.

**The result table, at the permissive end (T = 0.40, amp ≥ 1.0):**

| # | city-year | date | amp | dlon | dlat | ratio | mismatch | persist |
|---|---|---|---|---|---|---|---|---|
| 1 | بئر العبد الجديدة 2023 | 05-08 | 6.24 | −0.192 | +0.103 | 1.88 | 0.037 | **2.19** |
| 2 | غرب النوبارية 2023 | 02-28 | 4.70 | −0.521 | +0.192 | 2.71 | 0.217 | **1.06** |
| 3 | **منوف 2022** | **06-03** | **3.64** | **−0.377** | **+0.193** | **1.95** | **0.082** | **0.41** |
| 4 | النوبارية الجديدة 2023 | 03-04 | 3.55 | −0.387 | +0.185 | 2.09 | 0.224 | **1.32** |
| 5 | رشيد الجديدة 2023 | 09-05 | 1.93 | −0.206 | +0.074 | 2.79 | 0.054 | **3.41** |
| 6 | بئر العبد الجديدة 2023 | 06-27 | 1.34 | −0.123 | +0.067 | 1.84 | 0.135 | **2.11** |
| 7 | الغردقة 2024 | 09-04 | 1.27 | −0.114 | +0.087 | 1.30 | 0.165 | **3.87** |
| 8 | نويبع 2027 | 02-25 | 1.17 | −0.110 | +0.061 | 1.78 | 0.057 | **1.17** |
| 9 | مرسي علم 2026 | 08-31 | 1.09 | −0.096 | +0.069 | 1.39 | 0.101 | **8.55** |
| 10 | توشكي الجديدة 2026 | 09-01 | 1.06 | −0.091 | +0.065 | 1.40 | 0.179 | **6.74** |

`values: 876` above is the number of events tested; 395 blocks × 341–366 days × 5 prayers is
the raw grid. `exact_pct` / `pm1_pct` are set to 100.00 because 876 of 876 events were scored
by the full filter with no missing statistic; they are not an agreement rate and should not be
read as one.

**Sign control.** The same filter applied to the other three sign quadrants returns
**0, 0, 0**. That is the honest test of whether "Δlon negative, Δlat positive" is doing work
or is just one of four equally likely outcomes: if the signature were meaningless, each
quadrant would collect about the same count. It collects 1, 0, 0, 0 — but the sample is thin
at amplitude ≥ 1.0, so this control is suggestive, not decisive. At the 0.6–1.0 min
amplitudes below the stated threshold the signature is not discriminable at all: the archive's
median background level is 0.75 min, so the local-misfit floor sits inside the signal band.

**Positive control, which is the strongest part of this card.** The detector's top two hits
are cities that §12.2 independently lists as carrying the wrong May 2023 coordinate table,
at amplitudes larger than the منوف event. A detector that found nothing would be a broken
detector; this one finds a known defect that took a separate investigation to identify, and
then separates the transient from it by persistence alone.

## How to falsify this

1. **Lower the amplitude floor to 0.6 min and show me a clean second instance.** If a
   city-year appears with the right signs, a reverting level and a mismatch under 0.15, the
   negative is falsified. I predict it would not, because the background is 0.75 min.
2. **Produce 2022 data for the other 78 cities.** That is the one large hole: my sweep is one
   city deep in 2022. If any of those cities carries an excursion in 2022, the claim
   survives as stated (it is a claim about 395 blocks) but its *interest* collapses — a 2022
   import fault affecting many cities would explain منوف without any transience at all.
3. **Show a step that scores persist < 0.5.** The persistence statistic is the load-bearing
   one. A known era change that scores below the cut would mean the statistic is measuring
   seasonal drift, not reversion, and the ten-to-one reduction is an artefact.
4. **Show that a single parameter fits منوف's anomaly to better than 0.4 min.** ARENA-002
   measured 0.784 for longitude alone; if that number is wrong, the whole two-parameter
   signature is unnecessary and this hunt filtered on a shape that has no reason to exist.
5. **Change the local background window from ±45 to ±20 days.** The منوف event has a
   ~3-week envelope; a shorter background would absorb part of it and could delete the one
   hit. That sensitivity is stated rather than hidden: the ±45 choice follows the measured
   envelope, not an optimum.

## What would change in the canonical record if this is right

- **§12.6's closing sentence becomes a result instead of a promissory note.** It currently
  says *"None has been found in 2022–2027 yet — but nothing has been searched with that
  signature as the filter."* After this card it reads: searched, 395 blocks, one instance,
  thresholds stated.
- **The report gains a second, sharper distinction between the two defect classes it already
  contains.** §12.2's incident is an *era*: a wrong coordinate that persists until the next
  rebuild. §12.6's is a *transient*: the same kind of wrong coordinate that reverts. Both are
  visible in the same archive, both are coordinate states, and only one of them is a data
  entry that was later corrected — the other was never corrected, because it was never
  published after the fact. §12.2 and §12.6 should be cross-referenced as a pair.
- **The claim "the archive contains exactly one unexplained anomaly" becomes checkable.**
  §12.5 currently asserts the bad rows are real rather than scraping artefacts; this card
  adds that the *residual* surface — after coordinates, clock, angles and a three-harmonic
  annual misfit are all removed — is flat everywhere except one city in one June.
- **Nothing in the extraction, the workbook, or the 2027 tables changes.** No number in
  ARENA-003 or ARENA-006 moves, and no printed value is edited: this card only measures.
