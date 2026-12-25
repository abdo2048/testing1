# Prayer times of the Egyptian General Authority of Survey

A working reconstruction of how the **Egyptian General Authority of Survey**
(الهيئة المصرية العامة للمساحة) computes the prayer times it publishes — and a
proof of that reconstruction against the Authority's own output rather than
against a plausible story.

The short version: the method is not a secret. It is the textbook Egyptian
calculation — **Fajr 19.5°, Isha 17.5°, Shafi'i Asr, a flat horizon, real
per-city coordinates, solar noon for Dhuhr, rounded to the minute**, with the
sun's declination and equation of time taken **at each prayer's own instant**
rather than once at noon, and with the Asr shadow target measured from the noon
declination while the hour angle is solved at the event's own declination.
Reconstructed from the numbers alone, it reproduces **89.25 % of the 696,894
values in the era-scored sample exactly and 99.82 % within one minute** at the
fitted horizon (−0.845°, latitude bias +0.020°), and **87.88 % / 99.80 %** at the
physical horizon (−0.833°, zero bias) with no free parameter. The numerical
parameters were fitted without 2027, but that calendar was consulted once during
D-030 method selection to choose the Asr convention. The result is forward
validation, not a blind test: it reproduces **96.93 % of the Authority's own 2027
calendar exactly, 99.998 % within one minute** on the 164,250 values whose city labels are sound
(**93.24 % / 96.61 %** keeping all 170,820, because three of the 2027 city
blocks are published with another city's coordinates — that defect is measured
and named in §12, not smoothed away); the physical tier gives **94.65 / 99.998**
on the clean 164,250 and **91.05 / 96.60** on all 170,820. The 0.18 % that remain
outside ±1 minute are not rounding noise: the largest part is a documented
service defect — an exhaustive classification covers the 304 values beyond 5
minutes (93.75 % high-confidence source-data anomalies, 0.66 % likely, 5.59 %
unresolved), while the band between 1 and 5 minutes is counted but not
individually explained. This event-instant model is the **canonical model**
(`scripts/eras_v2.mjs`, v2.1); the older noon-evaluated model reaches 80.24 % and
is kept only as the before-half of that comparison.

The interesting part is what happens when you test that claim against sources
outside the reconstruction fit.

---

## What is in here

| Folder | What it holds |
|---|---|
| `FINDINGS.md` | The full evidence trail, §1–§20. The primary record. |
| `reports/` | Six self-contained files written for a reader who has not seen the rest — four reports plus the claims and sources registries. Start with `reverse-engineering.md`. |
| `RESUME.md` | The "where we are" handoff: state, current numbers, open questions. |
| `data/export/` | **The archive**, as gzipped CSV — 146,669 city-days, 2022-01-01 → 2027-12-31. |
| `data/schema.sql` | The table definitions the export rebuilds into. |
| `data/scan/1447/` | Reading copies of 81 photographed Ramadan 1447 sheets. |
| `scripts/` | Every number in the project comes from a script here. |
| `sources/` | The outside material everything rests on: the Authority's own 2027 table, its press pages and Facebook cards, the Accurate Times 5.7 exports, and the literature. Read `sources/README.md` before citing any of it. |
| `archive/` | Material the record **rejects**, kept so it can be rejected on evidence rather than by forgetting. Read `archive/README.md` first. |
| `docs/` | Operational guides, including `docs/cloud/` for Colab, Kaggle and GitHub Actions. |
| `collab/` | Three-agent collaboration: protocol, task board, claim cards. |

`data/esa.sqlite` (the working database) is **not** tracked — it is a binary
that rewrites itself on every harvest. The archive in git is the CSV export, and
it rebuilds exactly:

```sh
node scripts/rebuild_db.mjs --verify     # must print IDENTICAL
```

## What was found

- **The method**, recovered by solar inversion from the times alone, for all
  79 cities (`data/city_fit.json`): **81.20 % exact / 99.778 % ±1** on the clean
  2022–2026 period using period-specific city coordinates. A corrected
  evaluation instant then pushes that historical reconstruction from **80.24 %
  to 89.25 % exact** with no free parameter added,
  and the per-city twilight angles collapse back to the nominal 19.5° / 17.5°
  they were fitted to absorb. "No free parameter" is a statement about the
  *global* physical constants — horizon and zero latitude bias — not about the
  coordinates: longitude and latitude are still fitted per city per era from the
  Authority's own output, as any reconstruction must be.
- **A leaked 2027 annual table is the Authority's own calendar**, value for
  value: **157,314 of 157,320 values identical to the live site**, compared
  directly with no model in between. The current v2.1 reconstruction reaches
  **96.93 % exact / 99.998 % ±1** on the clean 164,250-value subset, at its own
  fitted noise floor rather than below it. The numerical parameters were fitted
  without 2027, but D-030 consulted that calendar *once* to choose the Asr
  convention. The v2.1 score is therefore **forward validation, not an
  unaided prediction or untouched blind test**. The initial v2.0 comparison was
  a genuine forward prediction before that method-selection step. The next
  independent validation is the untouched 2028 calendar.
- **The horizon is flat.** Any elevation term is rejected: a free horizon fits
  at **0.844°** (p10 0.841, p90 0.847), implying ≤ 0.2 m of height, and 0 of 78
  cities want more than 100 m. Inverting the horizon under the corrected model
  gives a per-city spread of **0.0067°**, against the ~0.3° a 1,000 m elevation
  would demand. The fitted national horizon is **−0.845°**.
- **One method, every year, no weather term.** Coordinates fitted on 2025 alone
  score **90.10 %** on 2025 and **90.25 %** on the *unseen* 2026 — the held-out
  year beats the fitted year, so there is nothing being retuned annually; fitted
  on 2024 the next three years sit flat at 84.8 / 84.9 / 83.0 %. The implied
  horizon wobbles by a median of only **0.0021°** within a year, where real
  atmospheric variation would move it 0.05–0.1°, so the refraction is a fixed
  constant and a bad year is a **data** problem, not a method change.
- **Dhuhr is solar noon, nothing else.** Across all 28,470 values of the 2027 calendar it matches the
  sunrise–sunset midpoint with mean deviation **−0.0 min**, and Friday is not
  special (mean 0.004 vs 0.0 min) — there is no Jumu'ah adjustment. (2022–2026
  have not been tested for this identity.)
- **Dar al-Ifta is a verbatim mirror**, 20 of 20 Wayback snapshots identical.
- **The archive's `hijri` column is not a date.** It runs under two regimes: a
  static served-page stamp for 2022–2025 (1,461 dates, 89,731 rows carrying
  «30 ربيع الأول 1448») and a computed day-by-day mapping from 2026-01-01. It
  must never key a date, and it moves no prayer time.
- **A 2023 data-quality incident is real and on the live site**, not a harvest
  artefact: 18 cities published another location's times for eight months. A
  live re-fetch of 1,944 rows found **zero** differences.
- **The Authority's own output is not always self-consistent.** A full invariant
  scan of all 146,669 rows finds **31 rows (36 violations) across 23 cities**
  where a time is physically impossible — 25 NOON, 7 TWILIGHT, 4 ORDER — 18 of
  the NOON cases on a single date, 2023-06-06. Those rows cap any claim of a
  100 % reconstruction, and they are served, not scraped.
- **The ±5-minute precaution printed in 1975 is gone.** It survives in none of
  the 2022+ values and in neither decoded modern printed channel.

## Reading order

0. `reports/README.md` — the index: what each report answers, what evidence
   it rests on, and a four-level status marker on every headline claim.
1. `reports/reverse-engineering.md` — the method and the accuracy.
2. `reports/qc.md` — the archive's own quality, gaps and anomalies.
3. `reports/dar-alifta.md` — the mirror verdict.
4. `reports/salatcalendar-vs-esa.md` — why a well-built third-party calculator
   still diverges, and what the residual actually is.
5. `reports/claims.md` — the ten claims this project makes, each with the number
   behind it and what would prove it wrong.
6. `reports/sources-registry.md` — what we looked at and did **not** use, and
   what each of those must not be cited for.
7. `FINDINGS.md` — the evidence behind all of it.

If you want the one-page result instead of the method, read
`reports/executive-summary.md` first.

## Environment

Windows, PowerShell. Node 26 (built-in `node:sqlite`, no native modules),
Python 3 with `openpyxl`, `pdfplumber`, `Pillow`. No API keys, no services.

Two traps worth knowing before you run anything: the console is cp1256-era, so
**never print Arabic to stdout** and **never pass Arabic as a command-line
argument** — write it to a file and read the file.
