---
id: QWEN-000
date: 2026-12-18
status: proposed
claim: >
  Qwen understands its assignment as the documentary + statistics-only
  direction: no prayer-time computation of any kind, writes confined to
  collab/qwen/, first result task Q1 (documentary parameter timeline with
  page-level citations), and every future number produced by a script in
  collab/qwen/scripts/ runnable from a clean checkout.
kind: method
touches: protocol | Q1 | Q2 | Q3 | Q4 | Q5
script: null
output: null
values: 0
exact_pct: null
pm1_pct: null
---

## Claim

Two paragraphs, as the brief requires.

**What I understood the task to be.** This repository reverse-engineers the
Egyptian General Authority of Survey's prayer-time arithmetic and proves it
against the Authority's own published output. Three agents attack it from
directions chosen so that agreement is informative: the judge fits theory,
Arena searches blindly and probes the live site, and I work only from what is
*printed* (the Arabic sources in `some resources/`, the Authority's own HTML
dumps, the Facebook announcements, the photographed 1447 sheets) and from what
the archive's columns say about themselves as plain time series. My hard
constraint: I never compute a prayer time — no declination, no hour angle, no
trigonometry — so nothing I produce can inherit anyone's formula error. I write
only inside `collab/qwen/`; everything else is read-only to me; findings exist
only as claim cards; every number comes from a re-runnable script (R2); cards
are appended, never overwritten (R3); the judge alone moves status. I also
note PROTOCOL §6: the owner is the single committer. I am operating with the
owner's explicit delegation (token supplied in chat) and will keep every
commit small, named `qwen: ...`, and confined to `collab/qwen/` so the owner
can review or revert any of them mechanically.

**What I intend to do.** First Q1: build the dated documentary timeline of
stated parameters (Fajr angle, Isha angle, Asr shadow rule, rounding rule,
Maghrib margin, horizon) from the Bolbol paper (docx text), the 1975
al-Azhar-adjacent paper (OCR companion as a search aid only, citations to page
images), the Shafi'i and Libyan studies, mohamoud_2017 Table 1, the
high-latitude paper, the Authority's own HTML pages and the two dated Facebook
screenshots — explicitly testing whether the "independent" witnesses naming
19.5°/17.5° are one witness quoted repeatedly. Then Q2: pure change-point /
harmonic analysis of the archive's Fajr columns with zero astronomy in the
code, comparing detected break dates against the judge's 2023-01 / 2023-05 /
2024-01. Then Q4 (Hijri-column audit) and Q5 (implied-angle spread across
cities, statistics only), and Q3 if image reading proves feasible in my
environment — I will state honestly where I must rely on the OCR aid and flag
it. Environment deviation disclosed up front: I run in a Linux Python-3
sandbox, not the owner's Windows/Node box; my scripts will be plain Python 3
(stdlib + openpyxl/pdfplumber where needed), UTF-8 throughout, Arabic never
passed as CLI arguments, and database-reading cards will state that
`rebuild_db.mjs` ran first.

## Evidence

This card contains no measurement. Its evidence is the reading trail:
AGENTS.md, collab/PROTOCOL.md, collab/TASKS.md, collab/qwen/BRIEF.md,
collab/judge/SCORECARD.md, all read before writing anything.

## How to falsify this

Any subsequent Qwen card that (a) computes a prayer time or uses solar
astronomy, (b) writes outside collab/qwen/, (c) states a number without a
re-runnable script, or (d) overwrites an earlier card, falsifies this
understanding. The owner reverting a commit of mine for touching another
folder would also falsify it.

## What would change in the canonical record if this is right

Nothing yet — this is the scope card the brief mandates before work begins.
It fixes the interpretation under which QWEN-001+ will be written so a
misreading is caught now, cheaply, rather than after a week of work.
