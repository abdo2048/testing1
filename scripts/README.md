# `scripts/` — a map, not a folder hierarchy

There are ~119 scripts here and they are **deliberately flat**. Moving them into
`lib/`, `probes/`, `harvest/` would have broken the 54 script paths cited across
`FINDINGS.md`, `RESUME.md`, `collab/`, and `reports/` — and a citation whose path
404s is worse than an untidy directory. So the structure is *this file*: the
directory stays flat, and the map below says what each tier is for.

Read the tier you need, not the directory.

---

## Tier 1 — the runnable spine

Five scripts do the actual work. Everything else is evidence-gathering that has
already happened.

| Script | What it does | Run it as |
|---|---|---|
| **`eras_v2.mjs`** | **The model — canonical since D-025/D-030 (v2.1, Asr noon-shadow target).** Both tiers (physical / fitted), definitional + held-out 2027 scoring, per-prayer breakdown. | `node scripts/eras_v2.mjs` — 29 s |
| **`eras.mjs`** | The v1 baseline (declination at noon). Prints 80.240 / 99.667. **Not canonical**; kept because it is the "before" in the before/after, and because the CI gate asserts its figure has not moved. | `node scripts/eras.mjs` |
| **`rebuild_db.mjs`** | Rebuilds `data/esa.sqlite` from the committed gzip CSV. Deterministic. | `node scripts/rebuild_db.mjs --verify` must print `IDENTICAL` |
| **`harvest_esa.mjs`** | Fetches the Authority's calendar through its ASP.NET postback into `data/raw/` + `data/esa.sqlite`. Resume-safe. | `node scripts/harvest_esa.mjs --from=2024-01 --to=2024-12` (also `--workers=3 --delay=350`) |
| **`reconstruct.mjs`** | The original reconstruction / worked example. Good for a single city and a single day. | `node scripts/reconstruct.mjs` |

**If you are new and want to see it work:** `node scripts/rebuild_db.mjs --verify`
then `node scripts/eras_v2.mjs`. That is the whole project in two commands.

## Tier 2 — library

Only `lib/` is a real subdirectory, because it is imported rather than run.

| File | Contents |
|---|---|
| `lib/sun.mjs` | Meeus solar ephemeris. `solar()`, `solarNoonMin()`, `latFromDayLength()`, `asrAltitude()`, `parseHM()`, `fmt()`. **Correct** Julian-epoch arithmetic (see the Arena bug note below). |
| `lib/spa.mjs` | NREL Solar Position Algorithm (Reda & Andreas 2004), independent of `sun.mjs`: `jdFromDate()`, `spaAtJD()`, `spaSun()`, `spaEvents()`, `spaSolar()`. Validated against the report's Tables A4.1, A5.1 and A2.1; built for D-029's ephemeris comparison, not imported by the model. |
| `lib/solar.mjs` | Lower-level solar position; `parseHM` lives here at line 108. |
| `lib/esa.mjs` | The Authority's site session: `EsaSession`, `parseRows`, `to24`, `cityKey`, `monthKey`, `daysInMonth`. |

## Tier 3 — probes, grouped by what they settled

`probe_*.mjs` are one-shot measurements, each of which produced a number quoted in
`FINDINGS.md`. They are kept so that number can be re-derived. **None of them is
needed to run the model.** Grouped by subject:

**The central finding (event-instant vs noon)**
`probe_event_instant.mjs` · `probe_event_instant_2027.mjs` · `probe_event_eot.mjs` ·
`probe_eot_fine.mjs` · `probe_one_method.mjs`

**Horizon, latitude bias, angles**
`probe_horizon_invert.mjs` · `probe_lat_bias.mjs` · `probe_bias_fine.mjs` ·
`probe_angle_refit.mjs` · `probe_metric_fit.mjs` · `probe_global_offset.mjs`

**Era segmentation and freeze-invariance**
`probe_era_bound.mjs` · `probe_era_count.mjs` · `probe_triple_split.mjs` ·
`probe_refine_holdout.mjs` · `probe_refine_wide.mjs` · `probe_head_bound.mjs`

**Where the model fails, and why**
`probe_fail_cities.mjs` · `probe_residual_structure.mjs` · `probe_2024_break.mjs` ·
`probe_2022_rows.mjs`

`probe_residual_structure.mjs` mirrors `eras_v2.score()` line for line, so its residual is
the shipped model's residual and not an earlier engine's (`FINDINGS.md` §12.16, D-027): six
per-prayer means, RMSE against the 1/√12 = 0.2887 min quantisation floor, tolerance shares,
residual by month, by published clock hour and by DST status, and the tail decomposition.

**The residual's shape, and the boundaries of the eras**
`probe_tail_rows.mjs` · `probe_2023_05_tail.mjs` · `probe_coord_breaks.mjs` ·
`probe_era_boundaries.mjs` · `probe_seasonal_angles.mjs`

**D-030: Asr noon-shadow convention and SPA self-check**
`probe_asr_convention.mjs` · `probe_spa_selfcheck.mjs`

`probe_asr_convention.mjs` compares Asr error signatures under six declination conventions (`data/asr_convention.md`): noonAlt (noon declination for the shadow target, event declination for the hour angle; the v2.1 canonical convention) reaches 96.723 % (2026) / 96.584 % (2027) exact on the matched 75-city panel, vs event 92.423 / 91.751, noonAll 89.449 / 88.646, v1asr 88.712 / 87.890. `probe_spa_selfcheck.mjs` validates `lib/spa.mjs` against Tables A4.1 (16/16 exact), A5.1 (19/19 within tolerance) and A2.1 (sub-second) (`data/spa_selfcheck.md`), confirming the SPA port is faithful and reproducible; `--check` asserts the same tolerances, writes nothing, and exits nonzero on failure (run in CI). No change to D-029 conclusions.

The first two dump the raw published rows behind the 0.044 % tail (`data/tail_rows.md`,
`data/tail_2023_05.md`) and audit the archive for structurally impossible rows: 4 of
116,483 in 2022–2026, 0 of 28,470 in 2027. The next two show that 78 of 82 cities change
longitude by at least 0.25 min of time at an era boundary, and that the boundaries are not
one-day events — 2024-01-01 is clean, 2023-01 rolls out over four days, and 2023-05 is
spread over twenty-plus dates. `probe_seasonal_angles.mjs` is the transfer test for the
§12.10 seasonal term, which does not survive it.

**Out-of-sample tests: does anything actually generalise?**
`probe_residual_forward.mjs` · `probe_tail_classify.mjs` · `probe_city_era_breakpoints.mjs`

`probe_residual_forward.mjs` is the probe that answers the objection
`probe_residual_structure.mjs` cannot answer about itself — that its residual means are
computed on the same rows whose coordinates were fitted on them. It builds the table on a
fit window and scores 2027 (nothing refitted) and 2026 (fit ending 2025-12-31), reporting
per-prayer mean/median/RMSE, the RMSE split by era, by month, by published clock hour, by
DST status and by city, and a first-annual-harmonic fit to the monthly means for both
forward years (`FINDINGS.md` §12.17, D-028). Its in-sample column reproduces §12.16 and its
forward column reproduces the shipped 93.244 / 96.613, so it can be trusted to disagree
with the model where they differ.

`probe_tail_classify.mjs` assigns **every** tail value, not just the four extremes, through
an ordered decision list, and writes `data/tail_classification.csv` and `.md`: 304 values at
|e| > 5 min, of which 285/304 = **93.75 %** carry a high-confidence source-data
anomaly signature and 17/304 = 5.59 % are `unexplained` (adding the two likely
`source_wrong_cell` values gives 287/304 = 94.41 %). The unexplained rows are listed
individually, because a residual budget that hides its remainder is not a budget.

`probe_city_era_breakpoints.mjs` tests the per-city era-breakpoint idea against the global
`ERAS` dates on equal parameter counts, re-detecting the boundaries inside each fit window.
It finds 18 local boundaries across 17 cities and gains +162 physical / +207 fitted values
on the detection window — then scores **+1** physical / **+3** fitted on the true 2026
hold-out (fit through 2025-12-31 only) and **−3** on the 2027 hold-out. Recorded as a
negative result, not adopted.

**Two independent checks requested by D-029 (the annual harmonic; the ephemeris)**
`probe_harmonic_transfer.mjs` · `probe_ephemeris_spa.mjs` · `probe_ephemeris_spa_score.mjs`

`probe_harmonic_transfer.mjs` tests whether the annual harmonic of the residual transfers
across years without refitting, on one matched 75-city panel and 27,373 city-days per
prayer, fitted tier, with a 2,000-draw city-cluster bootstrap: amplitude and peak phase
per prayer, year-to-year contrasts with CIs, and 2026→2027 / 2027→2026 monthly-mean
prediction against a constant (`data/harmonic_transfer.md`). Only Asr's ~0.11 min
harmonic transfers (RMSE 0.012–0.013 vs 0.076–0.082, correlation 0.994–0.995); Dhuhr is
the control and fails. Not adopted.

`probe_ephemeris_spa.mjs` compares `lib/sun.mjs` (Meeus) with `lib/spa.mjs` on identical
coordinates, dates and time conventions: 8,764 solar positions and 131,460 event times on
21,910 city-days, with seconds, rounded-minute flips and a topocentric-geometry closure
check (`data/ephemeris_spa.md`). `probe_ephemeris_spa_score.mjs` refits the coordinate
tables with each engine and scores the forward 2026 and 2027 clean 75-city panels with
paired minute-agreement counts (`data/ephemeris_spa_score.md`). Meeus is retained: the
difference is ~1 s RMS, and the paired score change has mixed sign and is negligible
(+34 values on 2027, −303 on 2026 of 164,250 / 164,238).

**Numerical robustness of the solver itself**
`probe_v21_checks.mjs` — Dhuhr at the true transit, a ΔT term in the ephemeris, and
the `acos` domain / iteration cap, each re-scored rather than argued (`FINDINGS.md`
§12.15, D-026). Answers "does this line move a published minute?"; the answer for all
three is no, at the rounding floor.

**The 2027 held-out set**
`probe_2027_extent.mjs` · `probe_2027_labels.mjs` · `probe_2027_tail.mjs` ·
`probe_jan2027.mjs`

## Tier 4 — external comparison

Each of these measures *somebody else's* calculation against the Authority's, which
is how the project shows its reconstruction is not overfitted.

| Script | Compares against |
|---|---|
| `compare_mihrab.mjs` | Mihrab Methods engine — 100.000 % on 2026 via 1,056 corrections, 88.6 % on our archive |
| `salatcalendar_vs_esa.mjs`, `salatcalendar_harvest.mjs`, `salcal_probe.py` | IAC's consumer calculator (§20.5) |
| `compare.mjs`, `cities.mjs`, `offsets.mjs`, `rounding.mjs`, `seasonal.mjs`, `variants.mjs` | `adhan` library variants (§11) |
| `at_reproduce.mjs`, `at_dip_probe.mjs` | Accurate Times 5.7 (§20.6) |
| `daralifta.mjs`, `dar_*.mjs` | Dar al-Ifta |
| `misrquran_vs_esa.mjs`, `probe_misrquran*.mjs` | Misr Quran |
| `aladhan_vs_esa.mjs`, `check_api_engine.mjs` | Public APIs |
| `bolbol_check.mjs` | Bolbol 2015's own derivation |
| `hijri_audit.mjs` | The archive's `hijri` column (proves it is a page-timestamp artefact) |

## Tier 5 — one-off forensics

`pdf685_*.mjs|py` (17 files), `iac_*.py` (6), `emskaya_*.py|mjs` (5),
`dar_wayback_*.mjs`, and the singletons `q.mjs`, `probe2.mjs`, `batchdates.mjs`,
`debug_lat.mjs`, `diag_residuals.mjs`, `verify_harvest.mjs`, `qc_refetch.mjs`,
`list_cities.mjs`, `inspect_db.mjs`, `analyze_city.mjs`, `gen_2027_cairo.mjs`,
`leak_vs_esa_2027*.mjs`, `pdf685_*`.

These are the trail of working out *what a file even is*. They are narrow, some
are Windows-only, and several are superseded by a later `_2`/`_3`/`_final`
version. **Keep them; do not tidy them.** `pdf685_dbg.py`, `pdf685_dbg2.py` and
`pdf685_dbg3.py` differ by exactly the hypothesis that was being tested that hour,
and that is the history of the extraction.

## Dependencies

Two runtimes, no exotic packages.

- **Node ≥ 22.5** — 48 of the scripts use `node:sqlite`, which landed in 22.5.
- **Python 3.11** with `numpy` and `Pillow` only. No scipy, no astropy.

`scripts/package.json` declares two real npm dependencies, used by Tier 4 only:
`adhan` and `mihrab-methods`. Install with `npm install` **inside `scripts/`**;
no Tier-1 script needs them.

## Known bug, documented not repaired

`collab/arena/scripts/a4_model_limits.py:51` and `x1_headline.py:48` carry
`toordinal() + 1721424.5 + 0.5` — a 12-hour Julian-epoch shift. `lib/sun.mjs` is
correct. The bug is in the claimant's folder, so it is recorded and left in place
rather than silently edited.

## Naming

`probe_<question>.mjs` — one measurement, named for the question.
`<target>_vs_esa.mjs` — a comparison against the Authority.
`pdf685_<step>` — forensics on the 2027 table.
`_<name>` — scratch, gitignored by the `scripts/_*` rule.
