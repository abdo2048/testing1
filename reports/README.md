---
title: "The reports"
layout: default
nav_order: 2
permalink: /reports/
lang: en
direction: ltr
translation_url: /ar/reports/
translation_status: pending
---

# The reports

Four reports plus two registry files. The reports each answer a different
question — read them in this order, or jump to the one whose question is yours.
The registry files are not reports: they are the two lookups you reach for once
you know which report you care about. They are described at the end.

Every report stands alone: no prior reading is assumed, and no report requires
another to be understood. They differ in what they are *for*, and in how much of
their content has been re-derived as the archive grew — which is what the status
markers are about.

## How to read a status marker

Claims here are marked on a four-level scale. The scale describes **the evidence
behind a claim**, not the confidence of the author.

| marker | meaning |
|---|---|
| **Established** | Measured directly, re-derivable from the tracked export, and not dependent on a contested choice. If this is wrong, the export is wrong. |
| **Strongly supported** | Measured, with a stated residual uncertainty or a known alternative that the evidence rules out rather than merely disfavours. |
| **Plausible, unresolved** | Consistent with the evidence but not separated from a competing explanation. Recorded so nobody later mistakes it for measured. |
| **Rejected / superseded** | Was believed, and has been withdrawn. Kept visible so the record shows what changed and why. |

A report can be current as a whole while carrying one unresolved section. The
markers are attached to claims, not to files, wherever the two differ.

---

## 1. `reverse-engineering.md` — how ESA computes the times

**852 lines · §0–§17 · written 2026-12-13, extended to 2026-12-22**

> *Given only rounded minutes, can the Authority's computation be recovered from
> first principles — and how does the reconstruction perform on a later ESA
> calendar when its use during method selection is disclosed?*

This is the central report. It inverts the archive: it recovers the angles
(Fajr 19.5°, Isha 17.5°), the horizon (−0.833° physical, fitted −0.845°, flat and
with **no** elevation term), the evaluation instant (each prayer's own instant,
not noon), the Asr rule (standard Shafi'i, shadow = 1 × object + noon shadow),
the coordinate set (per-city points recoverable to ~2 km in longitude, offset
from city centres in a pattern consistent with a survey control-point table),
and the rounding (nearest minute).

Its result, and the number everything else in this repository hangs from:

| | exact | within ±1 min |
|---|---|---|
| historical sample (period-specific city coordinates), 116,149 rows / 696,894 values | **89.25 %** | **99.82 %** |
| 2027 forward validation (consulted once for D-030 method selection), clean 75-city subset, 164,250 values | **96.93 %** | **99.998 %** |

A **coordinate era** is a period during which the effective coordinates
inferred from a given city's published prayer times remain stable; this is an
inference from ESA's outputs, not a direct read of the Authority's internal
coordinate database. Boundaries can differ from city to city, so the broad
archive picture — an early-2022 pilot solution, corrected 2023 positions, the
May–December 2023 regression, and the 2024-onward clean solution (§12) — is only
an outline; for example, the May 2023 regression rolled out in staggered steps
during 3–18 May. The *historical sample* (also called the *era-aware sample* in
§8.2 and §12) scores each row with the effective coordinates inferred for that
city and date; it runs from
2022-01-01 to the 2026-12-09 scoring cutoff, less 334 single-city `منوف` rows
that cannot be timezone-anchored (§8.2, §12.9).

**Status: established** for the parameter recovery, the reproduced
percentages, and the absence of a constant afternoon bias under the corrected
model. **Strongly supported** for the horizon convention, which fits two ways
and is broken from the alternative by the 2015 worked example (§11.1).
**Plausible, unresolved** for the residual few-kilometre eastward coordinate
offset — it is visible, not explained, and §15 states the limit in the report's
own words. The earlier ~8-second afternoon-bias reading was withdrawn after
D-027 and FINDINGS §12.16 measured flat fitted residual means (Maghrib
−0.0085 min, Isha +0.0004 min over 696,894 values).

Its most consequential section is §12: **ESA's own output is not always
self-consistent.** 31 rows of 146,669 (0.021 %) are physically impossible, and 18
cities were wrong by up to 16 minutes in 2023. That finding inverts the usual
framing — the reconstruction is not failing to match the Authority; in those
places the Authority's table is wrong and the reconstruction is right, which is
verified against the live site rather than inferred.

*Corrected 2026-12-22:* five places carried pre-run-5 export totals
(144,953 rows / 869,718 values / 2,169 dates). They now read 2,191 / 146,669 /
880,014. The scored sample of 116,149 / 696,894 did **not** move, and that is
correct: it is cut at a deliberate 2026-12-09 scoring boundary, so the later
harvest fell outside it by design. §12.9 reconciles the two with no residue.

---

## 2. `qc.md` — can the archive be trusted?

**464 lines · §0–§11 · version 1.2, 2026-12-22**

> *If someone reuses this archive, is it a faithful copy of what the Egyptian
> government published — and exactly where are its holes?*

The data-quality report. It answers only that question and deliberately does not
explain the computation. A reader who wants the shortest answer reads §9 and
stops.

What it establishes: **2,191 of 2,191 dates are present** with zero HTTP errors
and zero empty pages; 1,944 live rows re-fetched with **0 cells differing**; 174
of 174 printed values identical to the Authority's own PDF; no duplicates, no
nulls; every row is ESA server output, nothing modelled. It also documents the
things a user needs to know and would not guess — the city roster is **not
stable** (four changes across the period, 82 `city_key` values against 105
`city_label` values), there are **three city-days** ESA itself omitted, and 334
dates in 2022 are single-city and cannot be timezone-anchored.

**Status: established** throughout. This is the most heavily cross-checked
document in the repository: every claim is reproduced from a committed command
in §10, and §11 keeps a dated account of what this report believed at each
version and why it changed — including the one substantive error v1.1 carried.
That changelog is the pattern the other reports should follow.

Its §8 item 7 is worth noting before use: the archive has **no usable Hijri
column**. Dates are Gregorian, and the Hijri label ESA serves switches regime
once, on a calendar-year boundary, so it cannot be used for Hijri-date lookup.

---

## 3. `dar-alifta.md` — is the second source independent?

**123 lines · §0–§7**

> *Dar al-Ifta al-Misriyyah publishes Egyptian prayer times. Are they a second
> computation that corroborates ESA, or the same numbers republished?*

The verdict is one line: **one source, one buggy mirror.**

Twenty-four values on one day, twenty Wayback snapshots across sixteen months,
**zero differences**. Dar al-Ifta republishes ESA. The consequences are stated
precisely, because the distinction matters more than the finding:

- as **corroboration of ESA's data**, it is genuine — the same numbers from a
  second host through a second code path;
- as a **check on ESA's method**, it is worth nothing, since a mirror cannot
  disagree with its source;
- citing it as independent confirmation is **a category error**, even though the
  numbers are right. It is the same number twice.

**Status: established.** Small, closed, and finished — the cleanest report here.

---

## 4. `salatcalendar-vs-esa.md` — why a good calculator still diverges

**325 lines · §Per-prayer detail**

> *salatcalendar.com is a well-built calculator using the same 19.5°/17.5° angles
> and the same Shafi'i Asr rule. Why does it still not match ESA?*

**Status: partially rejected, and awaiting data.** Read the dated banner at the
head of the report before any number in it.

Ten of the 24 cities were never compared against their own gazetteer entry:
`set_location` returned a null id and the harvest kept the rows anyway, so they
were scored against a fallback location. The signature is a uniform ≈ −93 min on
all six prayers at 0.00 % exact — the shape of a wrong clock, not of a
disagreement about angles. Those ten rows are struck and their sections marked
void. **They were previously reported as a finding; they are a harvest failure.**

What survives is the other fourteen cities, at 21–64 % exact — consistent with
the two agencies using different centre points for the same city name. That is
the report's real subject and it stands.

The Authority owner will supply a salatcalendar export together with the site
settings that produced it, which converts the question from *did we guess their
location* to a controlled comparison against their own declared inputs. Until
then this report's headline number is not citable. Recorded as D-033.

---

## What none of these six establish

Stated once, centrally, so no reader has to assemble it:

1. **The specific software ESA runs is not identified.** The report proves ESA's
   output matches a Meeus ephemeris to within seconds. Any ephemeris of
   comparable quality gives the same answer.
2. **ESA's true coordinates are not recovered to survey precision.** Longitudes
   to ±0.02°, latitudes only to ±0.4°. The fitted tier's global +0.020° latitude
   offset is a correction for model bias, explicitly not a recovered coordinate.
3. **Nothing is claimed about years before 2022**, and the 2015 reproduction is a
   single-date check, not coverage.
4. **The 2027 calendar is a genuine out-of-sample test set but not an untouched
   one.** It was consulted once, to choose between Asr conventions (D-030). The
   next untouched calendar is 2028.
5. **`salatcalendar-vs-esa.md` is incomplete by design** until the export and
   settings arrive.

---

## Where the full evidence lives

These six files are the readable layer. They rest on:

- `reports/claims.md` — the ten claims the reports rest on, each with its
  status, the number carrying it, the section it comes from, and the observation
  that would end it. Read this when you want the assertion, not the argument.
- `reports/sources-registry.md` — the mirror of `sources/`: material we know of
  and deliberately did **not** incorporate, with the reason and what it must not
  be used for.
- `FINDINGS.md` — the full evidence trail, §1–§20, including every experiment
  that failed and every claim that was withdrawn.
- `collab/judge/DECISIONS.md` — the append-only decision log, D-001 onward. Never
  edited after the fact except to link a later entry.
- `collab/STATE.md` — the current state, with a dated "what changed" section so
  that moved denominators are legible from the file itself.
- `data/esa.sqlite` and `data/export/observations.csv.gz` — the archive itself.
  `node scripts/rebuild_db.mjs --verify` prints `IDENTICAL`.

*This index describes the reports as of 2026-12-25. `README.md` lists the same
six files in the same order; `RESUME.md` now also lists the two registry files.
The registry files were added on 2026-12-24 and cite the reports rather than
replacing them.*
