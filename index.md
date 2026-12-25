---
title: Home
layout: default
nav_order: 1
permalink: /
description: >-
  How the Egyptian General Authority of Survey computes the prayer times it
  publishes, recovered from its own calendar and proved against it.
lang: en
direction: ltr
translation_url: /ar/
translation_status: pending
---

# Reading the ESA prayer-time archive

The Egyptian General Authority of Survey (ESA, الهيئة المصرية العامة للمساحة)
publishes prayer times for Egypt. This repository asks one question about them:

> **Given only the rounded minutes the Authority publishes, can its calculation
> method be recovered — and how does that reconstruction perform against a later
> ESA-published calendar when every use of that calendar is disclosed?**

It can, and it does. Fajr at 19.5°, Isha at 17.5°, standard Shafi'i Asr, a flat
horizon with no elevation term, each prayer evaluated at its own instant. Fitted
on the 2022–2026 numerical sample and evaluated on 2027 forward-validation data:

| | exact | within ±1 minute |
|---|---|---|
| fit sample, 116,149 rows / 696,894 values | **89.25 %** | **99.82 %** |
| 2027 forward validation, clean 75-city subset, 164,250 values | **96.93 %** | **99.998 %** |

The 2027 calendar was excluded from numerical parameter fitting, but it was
consulted once during D-030 method selection to choose the Asr convention. Its
score is therefore **forward validation, not a completely untouched blind test**.
The next genuinely untouched calendar is 2028. The score remains useful: it shows
how the recovered method performs on ESA's later published calendar. The archive
also contains source defects that the reconstruction does not reproduce: 31 of
146,669 published rows are physically impossible, and 18 cities were wrong by up
to 16 minutes in 2023. Those findings are documented, not silently corrected.

---

## Start here

| | |
|---|---|
| **[Executive summary](reports/executive-summary/)** | One page. What was done, what it found, what it does not claim. |
| **[How ESA computes the times](reports/reverse-engineering/)** | The central report, §0–§17. The angles, the horizon, the coordinates, the rounding. |
| **[Data quality](reports/qc/)** | Can the archive be trusted, and exactly where are its holes? |
| **[Dar al-Ifta](reports/dar-alifta/)** | Is the second source independent, or the same numbers twice? |

Then, once you know which report you care about:

| | |
|---|---|
| **[The ten claims](reports/claims/)** | Each with its status, the number carrying it, and the observation that would end it. |
| **[Sources registry](reports/sources-registry/)** | Everything outside the repository we looked at and deliberately did *not* incorporate. |
| **[Full evidence trail](findings/)** | `FINDINGS.md` — §1–§20, including every experiment that failed and every claim withdrawn. |
| **[The reports index](reports/)** | The reading order, the status-marker scale, and what none of it establishes. |

---

## What this is not

It is not a religious authority, and it is not a prayer-time calculator. It is a
description of what the Authority publishes, checked against what it publishes.

- **The software ESA runs is not identified.** The output matches a Meeus
  ephemeris to within seconds; any ephemeris of comparable quality gives the same
  answer.
- **ESA's true coordinates are not recovered to survey precision.** Longitudes to
  ±0.02°, latitudes only to ±0.4°.
- **Nothing is claimed before 2022.** A 2015 reproduction is a single-date check,
  not coverage.
- **2027 is out-of-sample but not untouched.** It was consulted once, to choose
  between Asr conventions. The next untouched calendar is 2028.

---

## The archive itself

2,191 of 2,191 dates present, 2022-01-01 → 2027-12-31, 146,669 city-days, 880,014
published values. Every row is ESA server output; nothing is modelled. The
export is tracked as gzipped CSV and rebuilds exactly:

```sh
node scripts/rebuild_db.mjs --verify     # prints IDENTICAL
```

Every number on these pages is re-derivable from that export. The repository is
at [github.com/abdo2048/testing1](https://github.com/abdo2048/testing1).

If you would rather have the times as files than as an argument, **[the downloads
page](downloads/)** carries six annual Excel workbooks — 2022 through 2027, one
row per city-day, the Authority's own values with its known errors marked rather
than smoothed away — alongside the gzipped CSV export they were generated from.

*This site publishes the reports, `FINDINGS.md` and the downloads index. The
collaboration workspace, the raw harvest cache, and the scripts that produced
them stay in the repository, where they are citable but not browsable.*
