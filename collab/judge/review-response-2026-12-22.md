# Review response — ChatGPT review of 2026-12-22

Written by the judge. Everything below was re-checked against the export
(`146,669 rows / 2,191 dates`), not against the prose it was reviewing. Where a
claim could not be checked from this repository, it says so rather than guessing.

Verdict vocabulary, used strictly:

| Verdict | Means |
|---|---|
| **True** | The claim is correct as written and the repo had the defect. |
| **True, wrong detail** | The defect is real; the review's account of *why* or *how bad* is not. |
| **Symptom right, diagnosis wrong** | Something visibly disagreed; the review's explanation of the cause is incorrect. |
| **Stale** | Correct when written, invalidated by later work the review did not see. |
| **Unverified** | Cannot be settled from this repository; needs an outside observer. |
| **New and useful** | Not a defect — an addition worth absorbing. |
| **Rejected** | The review is wrong and the record should say so. |

---

## A. Defects claimed in the repository

Five were raised. Two were cleanly correct, one was correct in substance with a
false detail, one identified a real symptom with the wrong cause, and one is not
decidable from inside the repo.

### A1. `collab/STATE.md` is stale — **true, wrong detail**

The review said the file "contains no reference to v2.1 or D-030". That is
false: line 54 carried a complete, correct v2.1 row — 89.25 / 99.82 fitted,
96.93 / 99.998 held out, attributed to D-025 and D-030. What was actually wrong
was placement and three denominators, and the review read "I didn't find it" as
"it isn't there".

The real defects, now fixed:

- the v1 row (80.24 %) was printed **above** the canonical v2.1 row, so a reader
  met the superseded number first and could reasonably conclude it was current;
- `Last updated: 2026-12-19` predated two harvest runs;
- the invariant-scan row said 144,953 rows where the archive holds 146,669;
- the Dhuhr row stated a 2027-only measurement as if it covered the archive;
- the Hijri row said "708 computed dates (343 in 2026 + 365 in 2027)" — both
  years carry a full 365, so the true figure is 730 computed against 1,461
  frozen, and the boundary is the calendar-year line.

A dated "What changed, 2026-12-19 → 2026-12-22" block now sits in the file, so
the correction is legible from the file alone rather than only from git history.
That block names the runs that caused the shift, because a reader who finds
146,669 where they expected 144,953 deserves the reason in the same document.

### A2. `reports/qc.md` needed substantive 2027 revision — **true**

The sharpest of the five. `qc.md` v1.1 was written against a 116,483-row archive
and described a 22-day hole at the end of 2026 that no longer existed. Worse, it
recorded the 2027 rows as *computed predictions from identified parameters* with
a second `provider` value. Both were wrong, and the second was wrong **at
authoring time**: those rows came from run 5's real harvest on 2026-12-16, already
carrying `provider = esa_daily` and Arabic AM/PM `raw_times` with `source_url`
anchors like `#2027-06-01`.

Rewritten as v1.2. The retraction is explicit rather than silent — §11 carries
both the narrative and a dated changelog table with a "Wrong at authoring time"
row. The distinction matters: the earlier author did not invent a number and
later discover a better one, they mis-described provenance that was already
sitting in the database. Saying so is more useful to a future reader than
quietly correcting it.

### A3. `README.md` contradicts itself on 2027 — **true**

Line 17 said 2027 was "held out from every fit". Line 79 said 2027 was consulted
once, to choose the Asr convention (D-030). Both cannot stand. The second is
correct. Line 17 now reads "kept out of every fit / with one disclosed exception
— 2027 was consulted once to choose the Asr convention / (§4)".

This is the failure mode worth naming: the disclosure was written honestly in one
place and the headline claim was never revisited, so the document became false by
accretion rather than by anyone writing something untrue at the time.

### A4. README and `qc.md` disagree on archive size — **symptom right, diagnosis wrong**

They did disagree: 144,953 / 2,169 against 146,669 / 2,191. The review inferred a
definitional difference — that one document counted rows and the other counted
something else. That inference is wrong.

144,953 / 2,169 was **exactly correct** at commit `f5d4a00`, before run 5
(2026-12-16, 365 dates / 28,470 rows) and run 6 (2026-12-17, 22 dates / 1,716
rows) landed. The arithmetic reconciles without residue: runs 1–4 = 116,483 rows
over 1,804 dates; + run 5 = 144,953 / 2,169; + run 6 = 146,669 / 2,191. Every
run reports `status: ok` and `errors: 0`.

So this was a **stale number, not a contested definition**, and the correct
repair was to update the figure — not to add a note explaining a distinction that
does not exist. A sweep of every other numeric claim in `README.md` found no
further drift *in that file*: totals, per-year row counts, the 89.25 / 99.82 and 96.93 / 99.998
headlines, the 696,894 and 164,250 sample sizes, 82 cities across the archive and
78 in 2027, the 28,470 Dhuhr values, the 1,461 / 89,731 Hijri regime — all match
the export. Two sites needed work, the 144,953 denominator and an unqualified
Dhuhr sentence.

### A5. CI has no green run since the fix — **unverified**

D-032 fixed a fresh-checkout failure in the workflow and landed as `2cdc4ea` on
`main`, with a fresh-clone run of the fixed workflow passing end to end locally.
Whether GitHub Actions has since gone green is a fact about GitHub, not about
this repository, and nothing here can establish it. Recorded as unverified rather
than as open-and-ignored. No further CI work is justified unless a fresh run
regresses.

---

## B. Report-by-report status

Four reports exist; `README.md` lists four; `RESUME.md` lists three. That gap is
real and the review was right to flag it — it is the ordinary drift of a reading
list maintained in two places.

| Report | Review's view | My assessment |
|---|---|---|
| `reverse-engineering.md` | updated, sound | **Partly wrong.** It reflects v2.1 in its scoring but carried the pre-run-5 export totals in §0, §12.8 and §12.9. Corrected — see B1 below. |
| `qc.md` | needs 2027 revision | **Correct, now done** — v1.2. |
| `dar-alifta.md` | useful, stable | **Agree.** 20/20 Wayback snapshots identical; the verdict has not moved. |
| `salatcalendar-vs-esa.md` | metadata needs review | **Agree, and it is the weakest of the four.** It has been re-derived least recently and carries era-relative framing. It should be re-read against the current export before anything else cites it. |

The `RESUME.md` versus `README.md` count mismatch resolves as part of the
deferred index work, not by editing one list to match the other.

### B1. Correction to this document

An earlier draft of this assessment said `reverse-engineering.md` was current and
should be left alone. That was wrong, and the error is worth recording because it
is the same failure this document criticises elsewhere: a claim asserted without
being checked.

The report reflected v2.1 in its **scoring** — 89.25 / 99.82, 96.93 / 99.998 — but
carried the pre-run-5 **export totals** in three places: §0 ("2,169 dates, 144,953
published rows, 869,718 individual times"), §12.8 ("a scan of all 144,953 rows")
and §12.9 ("the export has 144,953 rows / 869,718 values"). All three now read
2,191 dates, 146,669 rows, 880,014 values. The 869,718 figure is 144,953 × 6, so
it moved with the row count.

The one number that did **not** move is the scored sample, 116,149 rows /
696,894 values, and that is correct rather than stale. It is scoped to a
**2026-12-09 scoring cutoff**, so run 6 (1,716 rows, all after that date) falls
outside it by design, exactly as the 2027 block does. The reconciliation now
closes to the value: 880,014 − 696,894 = 183,120 = 2,004 (Menouf) + 170,820
(2027) + 10,296 (run 6). A stale denominator would not have produced a clean
residue; this one does, which is what distinguishes a scoping decision from an
arithmetic error.

The §12.9 "2027 computed block" row is also relabelled "2027 harvested block".
Those rows were never computed.

---

## C. The Hijri track

The review treats the frozen `hijri` column as a quality defect in the main
record. It is not — it is a **separate track**, and `qc.md` §8 item 7 now states
the operative conclusion plainly: there is no usable Hijri column here. Keying a
date on it would be an error; it moves no prayer time.

What is established: 2022-01-01 → 2025-12-31 carries one frozen string
«30 ربيـــــــع الأول 1448» across 1,461 dates / 89,731 rows, and 2026-01-01 →
2027-12-31 carries data-date labels across 730 dates / 56,938 rows. The boundary
is the calendar-year line to the day.

The genuinely new material is the **crescent-visibility comparison**: Accurate
Times 5.7 placing 7 Rajab 1448 where ESA places 9 Rajab 1448. That is a
falsifiable, two-day disagreement between a documented method and the Authority,
and it belongs in a claim card rather than in a report — it is an interesting
lead, not a result. Cairo Prayer Time's use of Umm al-Qura is a *different*
Hijri convention again, and the review is right that mixing the three would be
the easiest way to produce a confident wrong answer.

---

## D. External calculators

### D1. Mihrab Methods, Egypt page — **new and useful; the most valuable thing in the review**

Their published method is: Fajr 19.5°, Isha 17.5°, a 0.845° horizon, Meeus
apparent Sun evaluated per event, Asr shadow target taken from the **noon**
declination while the hour angle is solved at the **event's** declination,
nearest-minute rounding.

That last clause is the whole ballgame. It is precisely the v2.1 refinement we
arrived at in D-030, including the counterintuitive part — measuring the shadow
from noon declination, not the event's. A third party publishing the same
convention, independently, is meaningful corroboration for a conclusion that
otherwise rested on our own fitting.

At the numeric level it also independently lands on the same horizon we fitted
(−0.845°), and their certification figures are worth recording precisely: 77
places, 168,630 times in 2026, **99.373 % reproduced by method alone plus 1,056
corrections, yielding zero off-minute times**. That last number is the interesting
one. A competent team implementing the documented method still needed 1,056
manual corrections, which says the method is not quite complete — and our own
residual carries the same shape.

**Action:** claim card. Not a promotion into `FINDINGS.md` on one source, but this
is the strongest external support the Asr convention has.

### D2. Cairo Prayer Time — **new, needs a card before any claim**

27 governorates, 77 dated city records, 351 administrative units, 440 place
names. The structurally important detail is that it **separates 2026
reference-matched data from independently calculated 2027** — which is a cleaner
provenance discipline than most calculators bother with, and means its 2027
values are a genuine independent implementation rather than a copy of the
Authority.

Their engine's relationship to Mihrab is unconfirmed. Until that is settled, do
not treat the two as independent witnesses of each other.

---

## E. Geographic source leads — **open, not yet actionable**

Two administrative-boundary datasets disagree:

| Source | Governorates | Districts (Admin-2) | Villages (Admin-3) |
|---|---|---|---|
| Open Admin Data | 27 | 365 | 5,716 shiyakhas |
| OCHA COD-AB (2025 snapshot) | 27 | 402 | 5,866 |

The open question is version versus inclusion — a 2025 boundary revision, or a
different rule about what counts as a unit. It cannot be resolved from the
prayer-time evidence, and it does not currently block anything. Worth keeping on
the list because §3 of the open questions (geodetic station list) would benefit
from a name-level join if one of these ever reconciles.

Other leads recorded, none developed: Geofabrik/OSM Egypt, GeoNames, OCHA COD-AB
as primary, Adhan and Pray Times as reference implementations, ITL at 20°/18° as
an outlier worth explaining.

---

## F. Process advice

### F1. AI-research-skill repositories — **accepted as ideas, rejected as installation**

The recommendation to borrow *workflow* rather than code is right, and the
specific ideas are ones this project already half-uses and would benefit from
using deliberately: source triangulation, explicit hypotheses before fitting,
independent replication, evidence grading, adversarial review. The collaboration
protocol is already an instance of the last one.

What does not fit: installing whole skill collections into a repository whose
value rests on every number being traceable to a script in `scripts/`. A
dependency that produces a number nobody re-derived is a liability here.

### F2. Just the Docs website — **deferred, and I would defer it further than the review does**

The proposal is technically sound: a `website/` top-level, its own `pages.yml`
workflow, and a four-level status convention (established / strongly supported /
plausible-unresolved / rejected-superseded). That vocabulary is genuinely good
and should be adopted in the reports regardless of whether a site ever exists.

But publishing now would freeze a moving target. `salatcalendar-vs-esa.md` is
queued for re-derivation, `reports/README.md` and `executive-summary.md` are
still unwritten, and the Dhuhr claim was mis-scoped until this week. A public
site built on that base would spend its first month being corrected in public for
reasons that have nothing to do with publishing. Sequence: finish the reports,
write the index, *then* publish.

---

## G. What the review missed

Recorded not to score points but because a review's blind spots are as
informative as its hits.

1. **The archive grew twice in December and the review treats it as static.**
   Runs 5 and 6 added 30,186 rows and 387 dates. Every "stale document" finding
   is downstream of that, and the review diagnoses the symptoms without seeing
   the cause.
2. **It never noticed the Dhuhr claim is 2027-only.** The single most overclaimed
   statement in `STATE.md` — a 2027 measurement presented as an archive-wide
   property — passed unremarked, while a correct-but-misplaced row did not.
3. **It accepted the retracted "computed 2027 block" belief as a live defect**
   in one place and did not check it against the database in another, where one
   query would have shown `provider = esa_daily` for all 28,470 rows.

---

## Outcome

Of five claimed defects: **two plainly true** (A2, A3), **one true in substance
with a false supporting detail** (A1), **one real symptom with the wrong
explanation** (A4), **one not decidable here** (A5). Of the additions: **one is
the best external corroboration the Asr convention has received** (D1), **one
needs a card before use** (D2), **one is a valid but sequenced-later
recommendation** (F2), **one is accepted as method and declined as
infrastructure** (F1).

All repository fixes are on disk: `STATE.md` re-derived with a dated change
block, `qc.md` at v1.2 with the provenance retraction stated, `README.md`
corrected at three sites. Nothing in `collab/arena/` or `collab/qwen/` was
modified; their card scores and outputs are untouched.
