# RESUME — read this first

Handoff note so a new session (or another model) can continue without re-doing the investigation.
**`FINDINGS.md` is the full report; this file is the "where we are".**

Last updated: 2026-12-25

---

## 0. TL;DR of the whole project

ESA's official prayer times are **not a secret method**. They are the textbook Egyptian calculation (Fajr 19.5°, Isha 17.5°, Shafi Asr, real per-city coordinates, solar noon for Dhuhr, minute rounding), with the sun's declination **and equation of time evaluated at each prayer's own instant** rather than once at noon (and the Asr shadow target fixed at noon) — reproducible with a good ephemeris to **99.82 % within ±1 minute** and **89.25 % exactly** over 696,894 archived values at the fitted horizon, and to **96.93 % exactly / 99.998 % within ±1 minute** on the clean 75-city subset of the Authority's 2027 forward-validation calendar (**93.24 % / 96.61 %** over all 78 cities, 170,820 values; 2027 was excluded from numerical parameter fitting but consulted once for D-030 Asr method selection, §12.19).

The last minute is closed in public, not in secret: the open-source **Mihrab Methods** engine reports ESA **99.373 % exact "by the method alone"** plus **1,056 correction entries** to reach 100 % for **2026 only**. That correction list *is* the "100 % match" people brag about.

We tested that engine against our own archive (it never had it): **100.000 % on the certified 2026 span**, but only **88.6 % exact / 99.82 % within ±1 min** for 2024–2025, and **82.1 %** for 2022–2025 (the 2023 coordinate incident). So the corrections are date-specific polish, not a generalisable model — and that answers the 2027 question.

**As of 2026-12-17 that is no longer the ceiling.** ESA opened all of 2027 through the `praytimes.aspx` postback, the 2027 table was matched to it directly at **170,820 / 170,820 values identical**, and an independent **Mihrab Methods v1** now scores **93.65 % exact / 96.56 % within a minute** over 77 places against it (**98.22 %** on Cairo, beating our 84.16 % generator) — but scores **0 / 2,190 on طابا**, which is the Authority's own longitude error showing up in a third party's output. See §19.11 and §20.8.

## Workbook display decision — D-036 Part B superseded

An earlier D-036 Part B suggestion to remove AM/PM from workbook times and add
hidden numeric helper columns is **superseded and must not be used**. The annual
workbooks keep genuine Excel time values with the number format `h:mm AM/PM`.
Do not convert these cells to text, remove the AM/PM marker, or add hidden helper
columns. The current values already support sorting and arithmetic. If a future
generator change regenerates workbooks, preserve this format and refresh the
SHA-256 block in `downloads.md`; the cross-platform part-level CI guard remains
the verification source of truth.

---

## 1. State of the work

| Item | Status |
|---|---|
| ESA archive harvest | **DONE** — the archive now holds **146,669 rows / 2,191 dates / 880,014 values / 82 cities, 2022-01-01 → 2027-12-31, zero gaps** in six runs: runs 1–4 = 116,483 rows over 1,804 dates (2022-01-01 → 2026-12-09), run 5 = 28,470 rows over 365 dates (all of 2027), run 6 = 1,716 rows over 22 dates (2026-12-10 → 2026-12-31). The **696,894 values / 116,149 rows** quoted for the reconstruction below is a separate, deliberate scoring population — 2022–2026, Cairo's date set — not this total; 880,014 − 696,894 = 183,120 (see §12.3, §12.9) |
| Dar al-Ifta | **DONE** — 20 Wayback snapshots (2025-04 → 2026-11), **20/20 identical to ESA**, 0 differ |
| Solar inversion | **DONE** — recovered real coordinates, 19.50°/17.49°, DST transitions, from the data alone |
| Reconstruction accuracy | **DONE** — **89.25 % exact / 99.82 % within ±1 min** (696,894 values = 116,149 rows on Cairo's 1,470 dates, Meeus), v2.1 fitted tier — **the canonical model since D-025/D-030**; **87.88 / 99.80** physical tier with no free parameters. 2027 forward validation, clean 75-city subset: **96.93 / 99.998** (164,250 values); all 78 cities: **93.24 / 96.61** (170,820 values); physical tier 94.65 / 99.998 clean and 91.05 / 96.60 all. v2.0 (event declination in the Asr shadow target) was 88.62 / 96.12; v1 (declination at noon) was **80.24 / 99.667** and remains the correct score for that model; it is kept as the documented contrast behind the headline, not as the model — see §4 and D-023/D-025/D-030. **One method serves every year** (§12.14, D-024): coordinates frozen on 2025 score the unseen 2026 *higher* (90.10 → 90.25 % exact), and the implied horizon varies by only 0.0021° within a year, 25–50× less than weather would move it — no annual retuning, no refraction term |
| Data-quality incident | **QC PASSED (2026-12-13)** — 24 live re-fetches × 81 cities = 1,944 rows, **0 cells differ** from the archive; the 18 cities really are wrong on the live site May–Dec 2023 |
| Mihrab / cairoprayertime | **TESTED (2026-12-08)** — 100.000 % on certified 2026; 88.648 % exact / 99.82 % within ±1 outside it |
| `mihrab-methods` vs our 2022–2025 data | **DONE** — see §4b; corrections do **not** generalise |
| 2023 incident QC refetch | **DONE 2026-12-13** — 1,944/1,944 rows identical to live site, 0 cells differ (`scripts/qc_refetch.mjs`, FINDINGS §12.5) |
| Ramadan 1447 insakiyya | **EXTRACTED + VALIDATED (2026-12-13)** — Cairo, 29 days × 8 times; **174/174 = 100 % print = web** (user-verified); **imsak = fajr − 20**, **suhoor = imsak − 120** (FINDINGS §14, `data/emskaya_1447_cairo.json`). **Out of scope 2026-12-19 (D-015):** owner ruled imsak/suhoor are not needed; no other city sheets extracted. |
| Bolbol 2015 paper | **READ + REPRODUCED (2026-12-13)** — 6/6 ESA values exact for 2015-04-20; paper's Asr/sunrise errors are its own, not ESA's (FINDINGS §15) |
| Other Arabic papers (`sources/`) | **FAST PASS DONE (2026-12-13)** — Hussein Kamal al-Din 1975 is the key find: Fajr k=**19°**, Isha k=17.5°, "nearest minute", and the documented historical **+5 min Maghrib / −5 min Sunrise تمكين** margin. Zainab Salim (Jordan) & Ahmad Fahmi (2023) are pure fiqh, no numbers. Now written up as **FINDINGS §16**. |
| `printingmain.aspx` family | **CLOSED (2026-12-14)** — all three sibling pages saved to `sources/` and read: presses-sector content only (machine lists, printing history, directorate remit), **zero prayer-time material**. By-product: printing is a separate sector from the geodesy/calendar directorate, which is *why* print and web agree to the minute (FINDINGS §13.4.1). |
| `reports/` deliverables | **DONE (2026-12-13, extended 2026-12-22)** — `reverse-engineering.md`, `qc.md`, `dar-alifta.md`, `salatcalendar-vs-esa.md`, plus a `README.md` index and an `executive-summary.md`; all written for a stranger reader |
| 2022 single-city key | **RESOLVED (2026-12-13)** — the city is **منوف**; the site itself serves only 1 row for Feb–Dec 2022 (verified live, `scripts/probe_2022_rows.mjs`) |
| Per-city parameter table | **DONE (2026-12-13)** — `scripts/city_fit.mjs` → `data/city_fit.json`, 79 cities, all 19.5°/17.5°, **81.20 % exact / 99.778 % ±1** |
| **2027 official calendar** | ***BREAKTHROUGH — ESA SERVES THE WHOLE OF 2027* (found 2026-12-17)** — the `praytimes.aspx` postback returns **78 city rows for every date from 2027-01-01 to 2027-12-31**; 2028-01-01 returns **0 rows** (probe to 2028-01-01). Static `/monthly/2027/1/*.jpg` still 404, so the year comes through the postback only. Spot check: ESA's own Cairo 2027-12-31 = **05:18 06:51 11:58 14:46 17:05 18:28**, identical to the leaked PDF row for the same date. Harvested with `scripts/harvest_esa.mjs --from=2027-01 --to=2027-12`. Probes: `scripts/probe_jan2027.mjs`, `scripts/probe_2027_extent.mjs` → `data/probe_jan2027.txt`, `data/probe_2027_extent.txt` |
| ESA Facebook cards | **READ + VALIDATED (2026-12-14)** — 5 cities × 6 times; 31 Dec 2024 card **30/30 identical to archive**; 14 Dec 2026 card is **5 days past the archive end = first true out-of-sample test**: our inversion **27/30 = 90 % exact, 30/30 ±1** (FINDINGS §17) |
| `hijri` column in archive | **TWO REGIMES (corrected 2026-12-18, QWEN-003)** — 2022–2025 carries one frozen default string «30 ربيع الأول 1448» on all 1,461 dates (89,731 rows); **2026-01-01 onward** it carries the computed data-date Hijri on **all 730 dates present from that day** (365 in 2026 + 365 in 2027; 56,938 rows; e.g. 2026-01-01 = 12 Rajab 1447), 729 of which differ from the default. 2026-09-12's computed label equals the default by coincidence, which is why the frozen string spans **1,462 dates / 89,809 rows** and why the column holds **730 distinct labels in total** across 2,191 dates. Never varies by city. Never date a harvest by it; unusable as a date key for 2022–2025 (FINDINGS §17.5, D-012). **As served in 2026:** Internet Archive captures of 2024–2025 pages show computed data-date Hijri (e.g. 2024-05-24 «16 ذو القعدة 1445», 2025-02-12 «13 شعبان 1446»), while the 2026 harvest returns the frozen default for those years; switch bracketed 2025-02-12 … 2026-12-07 (FINDINGS §17.5, D-016). |
| Egyptra.pro | **CLOSED FOOTNOTE (2026-12-14)** — owner ruled it out; no data contributed. Kept only as a cautionary illustration in FINDINGS §18 (declares our exact parameters 19.5/17.5/Shafi/−0.833 yet scores **45/54 = 83.3 %** vs ESA). Do not spend further effort on it. |
| **Source review (§20)** | **DONE (2026-12-14)** — astronomycenter.net / IAC (Odeh) **independently names Egypt's 19.5°/17.5°** while arguing no study justifies anything but 18°; praytimes.org `Egypt 19.5/17.5`, no coordinates/rounding/accuracy claim; `mohamoud_2017.pdf` Table 1.0 is the **same convention census**, not an independent witness; **salatcalendar.com** (IAC's own calculator) **reaches only 54–64 % exact vs ESA**, and a forward model with IAC's coordinates + a **0.644° elevation dip** reaches **100 % ±1** — so the residual is elevation + city point, not the angle. Wrote `FINDINGS.md` §20, `reports/salatcalendar-vs-esa.md`, `scripts/salatcalendar_harvest.mjs` |
| **2027 annual table (`685.pdf`)** | **SETTLED — IT *IS* THE AUTHORITY'S 2027 CALENDAR (2026-12-17)** — direct comparison against ESA's own published 2027 rows, **no model in between**: **157,314 / 157,320 values identical = 100.00 % exact**, 157,320 / 157,320 = 100.00 % within ±1 min, **73 whole-city blocks × 365 days**, every prayer at 100.00 %. The only 6 differences are all **2027-01-01** in the column labelled `رى` (one foreign row contaminating the head of the شلاتين column). 2 further blocks are OCR page-debris, not cities (`سيدي بر ي` 3 rows → سيدى برانى 18/18; `شالتيى` 1 row → شلاتين 6/6). Comparator: `scripts/leak_vs_esa_2027_all.mjs` → `data/leak_vs_esa_2027_all.txt` (FINDINGS §19.3–§19.5). **The 84.91 % model figure is now a statement about *our reconstruction*, not about the leak's quality.** **Custody (unchanged)** — the Authority's working spreadsheet handed to a reporter (Excel 2019 → iLovePDF, author `shimaa`, no letterhead, created 6 min before the article). Contents: daily grid pp. 1–730, **imsakiyya pp. 731–811**, **Eid pp. 812–814**. **Clone check (`data/_check_clones.txt`):** the three clerical defects are in the Authority's own 2027 output — الحمام = الفيوم in **2,190/2,190 values for 2027** (all other years <8 %), طابا/بلطيم not clones (50.50 % / 46.48 %) |
| **2027 Cairo rebuild (§19.7)** | **DONE (2026-12-16)** — `scripts/gen_2027_cairo.mjs` → `data/esa_2027_cairo.{xlsx,sql,json}`; **84.16 % exact / 100.00 % within ±1 min**, 129 perfect days, max difference 1 min. Imsakiyya block **80.46 % / 100.00 %**; −20/−120 margins exact on all 2,262 rows (RESUME §4d) |
| **Git repository** | **DONE AND PUBLISHED (2026-12-17)** — live at **https://github.com/abdo2048/testing1** (public, `main`) — `git init` + first commit. **291 tracked files, 76 MB of working tree (61 MB packed in `.git`).** Excluded: `data/esa.sqlite` (58 MB binary), `data/raw/` (37 MB re-fetchable cache), `1447/` (224 MB originals), `scripts/node_modules/`. The archive git holds is `data/export/*.csv.gz` (2.8 MB), and `scripts/rebuild_db.mjs --verify` rebuilds the database and prints **IDENTICAL** (SHA-256 of all 144,953 rows). The photographed sheets are committed as greyscale half-resolution reading copies, `data/scan/1447/`, 29.3 MB. See RESUME §2b |
| **Agent collaboration (2026-12-19)** | **ACTIVE** — **ARENA-008 promoted with corrections, 11/12:** Q4 كاترين ≡ الطور copy boundary/scope/mechanism; 15,330 pair-years, 36 runs ≥5 d = 4 copies + 31 collisions + 1 close-pair (557 city-days), adds a 9-day run 2023-06-07 → 06-15; all six columns switch together; 0/81 and 0/79 cities show a ≥1 min sunrise discontinuity at the Q4 boundaries (not a table regeneration); mechanism undecided (per-row state / quarter-batch fill / seasonal fallback); generation undatable (731 fetch timestamps all 2026-12-07). **A8 closed.** **QWEN-003 promoted with corrections, 11/12:** `hijri` has two regimes (1,461 static dates 2022–2025 vs 708 computed dates 2026–2027 from 2026-01-01; 2026-09-12 coincidence). **Q4 closed.** **QWEN-004 promoted with corrections, 11/12:** one national angle confirmed formula-free (119 same-latitude pairs, interval std 0.74 min, no pair mean above 1 min, \|slope\| ≤ 0.129 min/100 d; within-latitude spread 0.47 median vs 0.408 rounding floor), coverage limited to 53 of 82 cities, and its tail named a third defect class — single-cell displacement (§12.9). **Q5 closed; Q6 closed** (judge's direct read of the 1975 scan, D-014); **ARENA-009 promoted with corrections, 11/12:** Internet Archive sweep of `praytimes.aspx` — 52 exact-URL captures (53rd `utm_source`), 50 usable, **6/6** in-window captures digit-identical for كاترين ≡ الطور vs **0/44** outside; **service brackets** 2023 onset 146 d (2023-07-13 → 2023-12-06), 2024 onset **11 d** (2024-09-26 → 10-07), stop **23 d** (2024-12-16 → 2025-01-08); 44/44 comparable captures agree with export; dates service, not authorship; §19.12 updated, D-016 (archived 2024–2025 pages show computed Hijri). ARENA-008 E1 corrections accepted. **Q3 closed by scope (D-015, 2026-12-19): imsak/suhoor not pursued.** **ARENA-010 promoted with corrections, 11/12:** A4 model limits (earlier model, D-017) — national seasonal angle drift raised the then-held-out exact rate from 85.88 % to 90.42 % (99.98 % ±1), free horizon 0.844° implies ≤0.2 m elevation; TWO split vacuous (`split=0`) and untraceable/wrong 6اكتوبر paragraph (D-017/D-018, §12.10). **ARENA-011 promoted with corrections, 11/12:** independent headline 81.42 % exact / 98.32 % ±1 over 79 FIT cities (689,928 values), reproducing §12.3 exact within +1.18 pts; false independence wording, 6,966-value decomposition, column comparison corrected (D-019, §12.11, §12.3). **ARENA-012 promoted with corrections, 11/12:** 144,953-row self-consistency scan, 31 failing rows (25 NOON, 7 TWILIGHT, 4 ORDER), 18 on one-column 2023-06-06 Maghrib band; threshold/sample mix, Sallum/Taba details corrected (D-020, §12.12). **Q7** remains open. |
| **Archive sync note (2026-12-18)** | `data/esa.sqlite` now has **146,669 rows / 2,191 dates** because harvest run 6 (2026-12-17 22:31–22:37, 22 dates, 1,716 rows) filled **2026-12-10 → 2026-12-31**; `data/export/observations.csv.gz` is still **144,953 rows / 2,169 dates** and has not been re-synced. The 2027 rows are in both (**28,470 rows, 78 cities, 365 dates, 2027-01-01 → 2027-12-31**). **Superseded 2026-12-22 — the export has since been re-synced; see the next row.** |
| **Archive sync note (2026-12-22)** | **The export caught up.** `data/export/observations.csv.gz` now decompresses to **146,669 rows / 2,191 dates** and `days.csv.gz` to **2,191** — the same data as `data/esa.sqlite`, so `node scripts/rebuild_db.mjs --verify` prints **IDENTICAL**. This supersedes the 2026-12-18 row above, which was correct as of that date. |
| **Collaboration layer** | **DONE (2026-12-17)** — `AGENTS.md`, `collab/PROTOCOL.md`, `collab/TASKS.md`, `collab/STATE.md`, `collab/judge/{SCORECARD,DECISIONS}.md`, `collab/arena/BRIEF.md`, `collab/qwen/BRIEF.md`. `.github/CODEOWNERS` was written and then **deleted**: it cannot restrict writes, only require review on a PR, and Arena and Qwen have no GitHub accounts (`Qwen` and `Arena` are already taken by unrelated users). Enforcement is the owner being the only committer — see `collab/PROTOCOL.md` §6 |
| **Public website** | **LIVE (2026-12-25)** — **https://abdo2048.github.io/testing1/** built with Just the Docs, self-hosted Inter/Vazirmatn fonts, and matching English/Arabic routes. PR #1 `Improve research site design and prepare Arabic layout` was squash-merged as **`72814b7`**; post-merge `verify` run 51783712383 passed and gated Pages deployment run 51784625162 succeeded. Arabic `/ar/...` pages are **pending-translation placeholders**; the next publication task is editorial translation of the homepage and executive summary, followed by another RTL browser pass. Site release details are recorded in `collab/STATE.md` and the dated 2026-12-25 entries in `reports/qc.md` |

---

## 2. Files

| File | What it is |
|---|---|
| `FINDINGS.md` | Full living report (§0–§20 + changelog). **Primary deliverable.** |
| `reports/qc.md` | Data-quality report: coverage, gaps, duplicates, anomalies, integrity checks. Self-contained. |
| `reports/reverse-engineering.md` | The method report: inversion, recovered parameters, accuracy, residual physics, the Asr answer, all 79 cities. Self-contained. |
| `reports/salatcalendar-vs-esa.md` | Third-party comparison. **Partially void** (D-033): 10 of 24 cities had no IAC id and were compared against a fallback location — read the banner before trusting any number in it. |
| `reports/README.md` | **The index.** What each report answers, what evidence it rests on, a four-level status marker on every headline claim, and one list of what the reports do *not* establish. |
| `reports/claims.md` | **Claims registry** — the ten claims the reports rest on, each with status, carrying number, source section and falsifier. |
| `reports/sources-registry.md` | **Sources registry** — material known of and deliberately not incorporated, with provenance and restrictions. |
| `reports/executive-summary.md` | **The one-page result** for a reader who wants the answer rather than the method. |
| `reports/dar-alifta.md` | The mirror verdict with dates. Self-contained. |
| `index.md`, `downloads.md`, `ar/` | **Public site pages** — homepage, annual workbook downloads with provenance/checksums, and pending-translation Arabic route shells. |
| `data/workbooks/2022.xlsx`–`2027.xlsx` | **Annual prayer-time workbooks** generated from the archive by `scripts/make_workbooks.py`, guarded in CI by `scripts/check_workbooks.py`; times stay real Excel values with `h:mm AM/PM`. |
| `RESUME.md` | This handoff. |
| `PLAN.md` | Original phase plan (partly superseded by this file). |
| `ai_report_gemini.md` | Gemini conversation; claims scored in `FINDINGS.md` §13.2. |
| `prayer conversation ai.md` | Older chat with another AI (motivation; several claims disproved). |
| `data/esa.sqlite` | **NOT TRACKED** — the working archive, 146,669 rows, 59 MB. Rebuild with `node scripts/rebuild_db.mjs`. Tables: `days`, `observations`, `runs`. |
| `data/export/*.csv.gz` | **The archive as git holds it** — 2.9 MB, all 146,669 rows, plus `data/schema.sql`. `--verify` round-trips exactly. |
| `data/scan/1447/` | 81 greyscale half-resolution reading copies of the photographed Ramadan 1447 sheets, 29.3 MB, plus a manifest. Originals (224 MB) stay off git. |
| `data/raw/esa/*.html.gz` | Raw HTML per date — **not tracked**, re-fetchable. `harvest_esa.mjs` regenerates. |
| `data/dar_wayback.json` | Parsed Dar al-Ifta snapshots. |
| `data/solar_inversion.json` | Fitted lat/lon/angles per city. |
| `scripts/*.mjs` | All working code (Node 26, ESM). |

### Scripts that matter

| Script | Purpose |
|---|---|
| `lib/esa.mjs` | WebForms client: `dayIndex`, `parseHidden`, `parseRows`, `to24`, `cityKey`, class `EsaSession` (cookie + ViewState, `post(arg)`, `goToMonth`, `day`). |
| `harvest_esa.mjs` | Harvester → SQLite + gzip raw. Flags `--from --to --workers --delay --limit --force --no-raw`. Resume-safe. |
| `verify_harvest.mjs` | Totals, cities/month, missing dates, Dar-vs-ESA join. |
| `inspect_db.mjs` | Quick sanity rows + counts. |
| `lib/solar.mjs` | Old rough NOAA model (kept for comparison only — **do not use**). |
| `lib/sun.mjs` | **Meeus solar position** (current). `solarNoonMin`, `sunPos`, re-exports `latFromDayLength`, `asrAltitude`. |
| `analyze_city.mjs` | Inverts lat/lon/angles/tz per city; `--tz` prints DST transitions. |
| `reconstruct.mjs` | Full first-principles reconstruction + accuracy + residual histogram. |
| `eras.mjs` | Per-era coordinate fits + the 2023 data-quality incident. |
| `city_fit.mjs` | **Per-city** lat/lon/angles over the clean 2024+ era → `data/city_fit.json`; 81.20 % exact / 99.778 % ±1. |
| `fb_card_check.mjs` | ESA Facebook cards vs archive (2024-12-31, 30/30) and vs our model (2026-12-14, out-of-sample 27/30). |
| `fb_card_crop.py` | Crops card table/header regions; keeps crops ≤1800 px so vision does not downsample. |
| `hijri_audit.mjs` | `hijri` column census — 343 labels, 89,809 rows sharing one string; two regimes (static 2022–2025 default, computed from 2026-01-01), never usable as a date key. |
| `probe_2022_rows.mjs` | Proves the Feb–Dec 2022 single-row pages are site-side (city = منوف). |
| `bolbol_check.mjs` | Reproduces the 2015 Benha paper's ESA test case 6/6. |
| `emskaya_validate.mjs` | Hand-read Ramadan 1447 insakiyya → 174/174 vs archive; writes `data/emskaya_1447_cairo.json`. |
| `qc_refetch.mjs` | Live re-fetch QC: 1,944 rows, 0 differences. |
| `diag_residuals.mjs` | Finds cities/eras with bad coordinates. |
| `dar_wayback_harvest.mjs` | Wayback → Dar snapshots (`--compare`). |
| `probe_misrquran*.mjs`, `misrquran_vs_esa.mjs` | Radio Qur'an API discovery + comparison. |
| `aladhan_vs_esa.mjs` | Aladhan `method=5` vs ESA. |

**Note:** observations use `provider='esa_daily'` (not `'esa'`). Wrong string silently returns 0 rows.

---

## 2b. What is in git, and what is not

The repository is real and committed (**291 files, 76 MB worktree, 61 MB git object store**), but three large things
are deliberately left out. Each exclusion is a decision with a reason, not an oversight.

| Excluded | Size | Why, and what replaces it |
|---|---:|---|
| `data/esa.sqlite` | 59.0 MB | A binary database does not diff. Re-expressed as `data/export/*.csv.gz` (2.9 MB), which is text, greppable, and round-trips **exactly** — see below. |
| `data/raw/esa/*.html.gz` | 37.1 MB | 2,191 raw pages, a re-fetchable cache. `harvest_esa.mjs` regenerates any of them. |
| `1447/` | 223.7 MB | The original 2550×3579 colour photographs. Too large for git; the reading copies are committed instead. |

**The archive as git holds it.** `data/export/observations.csv.gz`, `days.csv.gz`,
`runs.csv.gz` plus `data/schema.sql` (the exact DDL, hand-cleaned to drop
`sqlite_sequence`). Three commands:

```
node scripts/rebuild_db.mjs      # CSV -> data/esa.sqlite
node scripts/sync_db_export.mjs  # SQLite -> CSV (after new harvests)
node scripts/rebuild_db.mjs --verify   # rebuild to a throwaway file, compare
```

`--verify` rebuilds into `data/.esa.verify.sqlite` and compares a SHA-256 over
`(date, city_key, fajr, sunrise, dhuhr, asr, maghrib, isha)` for all 146,669 rows.
It prints **`IDENTICAL`** or **`MISMATCH — the export is stale`** and exits non-zero.
Current state: **IDENTICAL**. That is the whole proof — the 59 MB database and the
2.9 MB export are the same data, and anyone cloning the repo can check it in 15 seconds.

**The photographed Ramadan 1447 sheets.** `data/scan/1447/` holds 81 greyscale
half-resolution copies, **29.3 MB, 13 % of the originals**, plus `manifest.json`
recording for each file the source name, the derivative name, both byte sizes and both
pixel dimensions. Legibility was checked by opening the derivatives, not assumed.

> **Rule:** the derivatives are *reading copies*. Any figure quoted from them must be
> traced back to the original photograph before it goes into FINDINGS or a report.

**Also worth knowing.** `.gitignore` anchors every exclusion with a leading slash
(`/1447/`, not `1447/`) — the unanchored pattern matched at *any* depth and silently
swallowed `data/scan/1447/`. `.gitattributes` sets `* text=auto eol=lf` so Windows
CRLF never reaches a diff, and marks the JPEGs binary so no normalisation touches them;
the 81 stored blobs were compared byte-for-byte against the working tree at the git
object level to confirm it.

---

## 3. Established facts — do not re-derive

### ESA site
- Calendar postback: `__EVENTTARGET=ctl00$placeholder1$Calendar1`; argument = **days since 2000-01-01**; month nav = `V<same>`; **±1 month only**; out of range → HTTP 500.
- `?date=` is a **trap** (echoed into `action=`, grid still shows today). No query param selects data.
- `monthlymwaket.aspx`: 2 dropdowns (city, month), **no year** (`DateTime.Now.Year`); city values contain **tatweel**.
- Image archive: `https://www.esa.gov.eg/monthly/<Y>/<M>/<D>.jpg` (no `/images/`), starts 2024-09-01.
- Data is a DB filled **one month at a time**, ~5–10 days before the month. Whole-month JPEG batch shares one `Last-Modified`.
- No API: every `.asmx`, `/api/*`, `.ashx`, swagger, alternate page → 404. `/login.aspx` exists (admin CMS).

### ESA numbers
- Method: **19.50° / 17.49°**, Shafi Asr, Maghrib = sunset, Dhuhr = solar noon.
- Coordinates: **real per-city**, recovered from the data (Cairo 30.052 / 31.293 vs true 30.044 / 31.236 — note the ~0.057° eastward longitude, consistent with a survey/triangulation point rather than the city centre).
- DST: inferred from Dhuhr alone — **+2, → +3 on 2026-04-24, → +2 on 2026-11-01** (matches Egypt's rule).
- **Retracted:** "ESA uses a non-iterative Asr formula." With correct coordinates the difference is indistinguishable (mean 0.03 vs 0.04 min). The seasonal signal was adhan's bias.

### Archive shape
- 2022-01: 79 cities × 31 days (pilot import).
- 2022-02 → 2022-12: **1 city/day**, keyed under an unidentified `city_key`.
- 2023-01 → 2023-12: 81 cities/day.
- 2024: 79 cities/day. 2025–2026: 78 cities/day.
- 82 distinct cities over all history.

### Third-party sources
| Source | Behaviour |
|---|---|
| Dar al-Ifta `/ar/Partial/_TimePrayer?town=` | **Verbatim ESA mirror** (20/20 over 16 months). Display bugs: Dhuhr printed `11:46 م`, no ص/م, broken "next prayer" highlight, option `45792`. |
| Radio Qur'an `api.misrquran.gov.eg/api/PrayerTimes/GetTodaysTimes?lat=&lng=` | Own engine, **today only, UTC**, 31/36 exact vs ESA (86.1 %). |
| Aladhan `method=5` | 64.5–90.3 % exact, ±1 min. **Not** a match. |
| adhan (npm) | 84–88 % exact; its `Egyptian()` preset wrongly adds +1 min to Dhuhr — zero it. |
| **Mihrab Methods** (MPL-2.0) | Egypt: 77 places, 168,630 times, **0 off**, **99.373 % by method alone**, **1,056 corrections**, **2026 only**. |
| cairoprayertime.com | Thin front-end over Mihrab + Dar al-Ifta table. Honest about 2026-only certification. |

---

## 4. Current accuracy (the headline table)

Reconstruction over 696,894 values, 2022–2026, Meeus ephemeris, era-specific coordinates
(116,149 rows on the 1,470 dates present for القاهرة; the full 2022–2026 export has
116,483 raw rows / 698,898 values, or 116,479 strict-monotone rows / 698,874 values;
334 single-city `منوف` rows / 2,004 values outside Cairo's date set are excluded, while
the four non-monotone Sallum 2023-06-12..15 rows are included — FINDINGS §12.3, D-017):

**v1 — declination evaluated once, at local noon** (`scripts/eras.mjs`):

| Prayer | Exact | Within ±1 min |
|---|---|---|
| Fajr | 75.2 % | 99.31 % |
| Sunrise | 79.6 % | 99.83 % |
| Dhuhr | 94.7 % | 99.92 % |
| Asr | 85.4 % | 99.86 % |
| Maghrib | 75.6 % | 99.73 % |
| Isha | 71.0 % | 99.35 % |
| **All** | **80.24 %** | **99.667 %** |

**v2.1 — declination and equation of time at each prayer's own instant, Asr shadow target at noon** (`scripts/eras_v2.mjs`,
fitted tier: horizon −0.845°, one global latitude bias +0.020°):

| Prayer | Exact | Within ±1 min | 2027 forward validation, exact |
|---|---|---|---|
| Fajr | 86.6 % | 99.74 % | 96.88 % |
| Sunrise | 88.7 % | 99.91 % | 96.89 % |
| Dhuhr | **94.7 %** | 99.92 % | 97.66 % |
| Asr | 92.0 % | 99.84 % | 96.58 % |
| Maghrib | 87.6 % | 99.80 % | 96.83 % |
| Isha | 85.9 % | 99.71 % | 96.71 % |
| **All** | **89.25 %** | **99.82 %** | **96.93 %** (164,250 values) |

The physical tier — horizon −0.833°, latitude bias 0, no free parameters — scores
**87.88 % / 99.80 %** on the same sample and **94.65 % / 99.998 %** on 2027 forward-validation data.

Interpretation: exact-minute reproduction is still capped by minute quantisation, so **judge any claim on "within ±1 min", not "exact"** — but the v1 exact rate was never a ceiling. It was the score of a model that read the sun's declination too early in the day (§4a).

**Per-city fit, clean era (2024-01-01 → 2026-12-09), all 79 cities** (`scripts/city_fit.mjs`): **81.20 % exact / 99.778 % within ±1 min**. Use its per-city *coordinates* as an independent reference; do **not** use its per-city *angles* (19.52° / 17.53°) as recovered parameters — they are inflated about 0.02° to absorb the noon approximation, and under the corrected model the nominal 19.5° / 17.5° scores better with 158 fewer parameters.

### 4a. Residual physics — the evaluation instant, not the rounding boundary

The earlier reading of this section was that 80 % was a ceiling imposed by minute rounding: a model off by `r` seconds disagrees with the rounded minute only when the true instant lies within `r` s of a half-minute boundary, probability ≈ `r/60`, and 8–15 s residuals predict the 75–87 % observed. The arithmetic is right and the diagnosis was wrong: the residual was that large *because* the model read the declination once at noon and reused it for all six prayers. Between Fajr and Dhuhr in Cairo the declination moves about a quarter of a degree, worth one to three minutes of clock time.

Evaluating the declination at each prayer's own instant moves 80.24 % → 86.62 % on the same sample, and **Dhuhr does not move at all** (94.65 % → 94.65 %) — the control that shows only the evaluation instant changed. Refreshing the equation of time at the event instant as well adds a further ~0.8 pt in-sample and 1.51 pts on 2027. Under the corrected model the inverted horizon returns Fajr −19.513° / Isha −17.510°, and the per-city spread is 0.0067°, so elevation is ruled out as it was before.

**The "+1/+2 min Maghrib safety margin" hypothesis remains NOT supported.** The 1975 Al-Azhar article documents such a margin historically (add 5 min to Maghrib, subtract 5 from Sunrise), but the modern site does not do it: sunrise's bias is −4 s and its ±1 histogram is symmetric (11,657 : 11,653). A one-sided Maghrib margin would have lengthened the apparent day, forced the latitude fit low, and produced a matching +5 min bias in sunrise. Sunrise and Maghrib cannot both be right if the margin exists — and both are right.

### 4b. Mihrab Methods vs our archive (2026-12-08)

| Period | Mihrab status | Values | Exact | Within ±1 |
|---|---|---:|---:|---:|
| 2026 (certified) | corrections ON | 158,466 | **100.000 %** | 100 % |
| 2024–2025 | method only | 337,716 | 88.648 % | **99.82 %** |
| 2022–2025 | method only | 520,668 | 82.077 % | ~95 % |

- Their 100 % is **real** and reproduced against data they never had.
- It is **entirely the 1,056-entry correction table**: the engine alone is 88.6 % exact.
- The 82.1 % figure is the 2023 incident (their modern survey coordinates cannot reproduce ESA's wrong rows).
- Mihrab's coordinates are **survey points** (Cairo 30.075 / 31.2764 ≈ 3.4 km NE of the centre) — corroborating the geodetic-station claim and our recovered 31.293.
- Unmatched labels: ديرب نجم، منوف، ابو تشت، سمالوط، **مدينة 15 مايو** (3,294 rows).

**Consequence:** outside a certified year the best engine is ~99.8 % within ±1 min. That is the ceiling for anyone publishing "ESA 2027" before ESA does.

### The 2023 incident (publishable)
18 cities (mostly `الجديدة` new towns + طابا، منوف، راس غارب) published times of a **different location** (offset 1–16 min) during 2023-05 → 2023-12. Same wrong coordinate table also appears in the Jan-2022 pilot (offsets agree to 0.1 min), was partially fixed 2023-01, regressed 2023-05, and fully fixed in the 2024-01 rebuild. Independent corroboration: Mihrab's verification doc says days where "another town's times under a name" appear were set aside and listed.

**QC status: PASSED 2026-12-13** — 24 live re-fetches, 1,944 rows, 0 cells differ. The rows are on the live site, not a harvest artifact.

### 4c. The 2027 annual table — the strongest evidence in the project (2026-12-14)

A leaked 365-day 2027 table (`685.pdf`, from a Vetogate article) was the basis of the original v2.0 forward-prediction comparison. The v2.1 result is now described as **forward validation**, because D-030 consulted the same calendar once to choose the Asr convention; see the chronology note in `FINDINGS.md` and C-09 in `reports/claims.md`. 2028 is the next untouched calendar.

| | Result |
|---|---|
| Blocks assigned (label-free, exact% as discriminator) | **69 of 72** |
| Values compared, all 365 days, correct 2027 DST | **150,636** |
| Exact | **84.91 %** |
| Within ±1 min | **99.99 %** (9 values outside) |

That is the model's own noise floor (§4, 80–81 % exact). The PDF is a **correct re-implementation of the same algorithm**, not a coincidence. Proof of rounding convention: floor/ceil both ≈50 %, round ≈77–98 % per prayer — **ESA rounds, never truncates**; mean residuals are ±0.06 min.

Three blocks fail, all for clerical reasons established by fitting coordinates back out of the numbers:
- **الحمام** — byte-identical to الفيوم **365/365**; a copy-pasted city row.
- **طابا** — a correct computation at **30.95 °E** instead of its real 34.39 °E (longitude-only error, 13.8 min).
- **بلطيم** — a correct computation at **(31.54, 31.10)** instead of (31.095, 31.351); its latitude cell holds ~its own longitude.

**Keep two claims apart:** the *arithmetic* is demonstrably the Authority's; the *document* is the Authority's working spreadsheet passed along rather than published (Excel 2019 → iLovePDF, author `shimaa`, no letterhead, created 6 min before the article). It contains all three tables: daily grid pp. 1–730, **Ramadan imsakiyya pp. 731–811** (8 Feb – 8 Mar, 78 cities; `Imsak = Fajr − 20` and `Suhoor = Imsak − 120` exact on all 2,262 rows) and **Eid prayers pp. 812–814**. Full write-up: FINDINGS §19.

### 4d. The 2027 annual table against the Authority itself, and the Cairo rebuild (2026-12-16 → 17)

**First, the direct comparison — no model in between.** Once ESA published 2027 on its own site the leaked table could be scored against the source itself: `scripts/leak_vs_esa_2027_all.mjs` → `data/leak_vs_esa_2027_all.txt`.

| | Result |
|---|---|
| Whole-city blocks compared | **73 of 75** (2 are page debris) |
| Values compared | **157,320** |
| Identical to the minute | **157,314 = 100.00 %** |
| Within ±1 min | **157,320 = 100.00 %** |
| Prayers below 100.00 % | **none** |

Every one of the 6 non-zero differences is **2027-01-01 in the column labelled `رى`** (+37 Fajr, +43 Sunrise, +27 Dhuhr, +12 Asr, +11 Maghrib, +16 Isha) — a single foreign row at the head of the شلاتين column; from 2027-01-02 that column is exact for 364 days. The judgement is therefore unambiguous: **the leaked table is the Authority's own 2027 calendar, value for value.** The model score below is consequently a measurement of *our reconstruction*, not of the table.

Two blocks are excluded as page-continuation debris rather than cities, and both are perfect on the rows they kept: `سيدي بر ي` (3 rows → سيدى برانى, 18/18) and `شالتيى` (1 row → شلاتين, 6/6). Three ESA cities are simply absent from the PDF — `العلمين`, `المنصورة الجديدة`, `بورسعيد الجديدة سلام` — the newest entries on the list, which dates the table.

**Clone check** (`scripts/_check_clones.mjs` → `data/_check_clones.txt`): the three clerical defects found by the model are in the Authority's own published output, not introduced by the leak. **الحمام and الفيوم are identical in all 2,190 values of 2027** and agree on under 8 % of values in 2022, 2024, 2025 and 2026 — so the duplication happened while the 2027 table was assembled. طابا (50.50 %) and بلطيم (46.48 %) are **not** clones; they are wrong-coordinate computations.

**Second, the rebuild.** `scripts/gen_2027_cairo.mjs` regenerates Cairo 2027 from fitted coordinates + 19.5°/17.5° + Shafi Asr + the per-prayer rounding bias, with the summer-time window derived from the calendar (last Friday of April → last Thursday of October).

| | Result |
|---|---|
| Values compared (365 days × 6 prayers) | **2,190** |
| Exact | **1,843 = 84.16 %** |
| Within ±1 min | **2,190 = 100.00 %** |
| Days matching on all six prayers | **129 of 365** |
| Largest difference anywhere | **1 minute** |
| Mean offset, every prayer | **inside ±0.08 min** |

Deliverables: `data/esa_2027_cairo.xlsx` (6 sheets incl. colour-coded comparison), `data/esa_2027_cairo.sql` (2 tables + view, 365 rows each), `data/esa_2027_cairo.json`.

**Imsakiyya forward check:** the 29 Ramadan days score **80.46 % exact / 100.00 % within ±1 min** (174 Cairo values); its Fajr equals the daily-table Fajr on all 29 dates, and the −20/−120 margins are exact on **all 2,262 rows** — the §14 Cairo-1447 convention is national policy, not a Cairo habit.

---

## 5. Open questions

1. ~~**2022 single-city key**~~ **ANSWERED 2026-12-13: `منوف`.** Verified live — the site itself returns one row for any Feb–Dec 2022 date.
2. ~~**Maghrib/Isha positive skew**~~ **ANSWERED 2026-12-13, then superseded 2026-12-20: there is no constant offset.** The 2026-12-13 reading ("~8 s bias") was fitted on a partially in-sample residual; D-027 measured the shipped engine's fitted means at maghrib −0.0085 and isha +0.0004 min over 696,894 values. The original bias hypothesis is **withdrawn** — see §12.16.
3. **Geodetic points vs city centres** — the recovered longitude offsets are systematic and eastward for Cairo. Test by comparing recovered coordinates with the official geodetic station list, if obtainable.
4. ~~`esa.gov.eg/printingmain.aspx`~~ **CLOSED 2026-12-14** — the three sibling pages were read: presses-sector content only (machine list, printing history, directorate remit), no prayer-time material. See FINDINGS §13.4.1.
5. ~~Does Mihrab's correction table generalise?~~ **Answered 2026-12-08: no.** See §4b.
6. ~~**The remaining ~8 s PM bias**~~ **ANSWERED 2026-12-20: not a constant offset, and not a bias at all (D-027, §12.16).** The fitted residual means are maghrib −0.0085 and isha +0.0004 min on 696,894 values, morning/evening asymmetry ≤ 0.07 min that changes sign between tiers, and no clock-hour structure within ±0.08 min. What created the impression was the 0.044 % tail plus rounding-boundary mass, not a shift in the evening. Forward-tested as well: the 2026 out-of-sample means are +0.008 / −0.011 min. **Withdrawn.**
7. **The 2023 wrong-coordinate table** — does it match a specific published gazetteer or a projected/planned-town location? Would explain the `الجديدة` pattern.
8. ~~**Which 2027 table is right for طابا, الحمام and مرسى مطروح**~~ **ANSWERED 2026-12-18 (ARENA-006, §19.11):** neither page is right for all three. Ramadan grid sound for طابا and الحمام, daily grid sound for مرسى مطروح; two whole rows copied, one on each side. Three predictions (printed 1448 booklet, 2028 daily pages, the Ramadan block as a whole) are falsifiable.
9. **−0.833° or −0.845° for the horizon?** §12.8: the archive **cannot discriminate** them — a five-parameter fit returns −0.825° with a ±0.24° width for a 0.05-minute RMSE rise. Recorded as open so no card claims one was measured; needs unrounded seconds from the Authority.
10. ~~**Is whole-row substitution a recurring workbook defect?**~~ **ANSWERED 2026-12-18 (ARENA-007, §19.12, 12/12): yes.** 15,330 city-pairs over 2022–2027; whole-year equality finds one duplicate, but longest-run scanning finds four spans in three distinct pairs across two products (including كاترين ≡ الطور Q4 2023/2024), confirmed in raw served HTML.
11. **What causes the Q4 كاترين ≡ الطور row copy?** ARENA-007 found كاترين carrying الطور's exact values for 92 days in Q4 2023 and 91 days in Q4 2024, in the Authority's served HTML. **ARENA-008 closed A8 (11/12):** exact boundary switching all six columns (2023-09-30 0/6 → 2023-10-01 6/6; 2024-10-01 5/6 → 2024-10-02 6/6), **4 copies among 36 runs ≥5 d** over 15,330 pair-years (plus a 9-day run 2023-06-07 → 06-15; 557 city-days), **0/81 and 0/79** cities show a ≥1 min sunrise discontinuity at the Q4 boundaries (row-confined, not a table regeneration), and mechanism undecided among per-row state, quarter-batch fill and seasonal fallback. **ARENA-009 (11/12) dated the service externally:** Internet Archive captures show 6/6 in-window captures identical vs 0/44 outside; brackets 2023 onset 146 d (2023-07-13 distinct → 2023-12-06 identical), 2024 onset 11 d (2024-09-26 distinct → 2024-10-07 identical), stop 23 d (2024-12-16 identical → 2025-01-08 distinct), with 44/44 comparable captures agreeing with the export. Generation/authorship is still undatable from the archive (731 fetch timestamps all 2026-12-07; hijri frozen as served in 2026). Closing the cause still needs an external generation record or a fresh copy captured with its boundary page.
12. **What produced the one-date national Maghrib band on 2023-06-06?** ARENA-012's invariant scan (31 failing rows / 144,953) finds 18 rows whose printed Maghrib lies in a 19:55–20:00 band while implied sunsets span 19:15–20:22; one column only, the next day begins the 9-day كاترين ≡ الطور copy. Same-batch cause not established.

---

## 6. Next tasks, in order

**Current next steps (2026-12-25):**
1. **Editorial Arabic translation** — translate the homepage and executive summary first, replacing the `/ar/...` pending-translation placeholders with proper Arabic prose; do not mechanically translate the full technical reports.
2. **Repeat browser visual QA after translation** — check real Arabic tables, formulas and mixed Arabic-English content in RTL at desktop, tablet, mobile and 200 % zoom; the current browser checks only validated the shell and placeholder pages.
3. **Keep research scope separate** — salatcalendar.com comparison remains deferred pending the owner's export and declared site settings; the 2028 calendar is the next genuinely untouched validation opportunity. Do not reopen v2.1 merely because the website release completed.
4. **Workbook maintenance** — if a harvest refreshes the archive, regenerate all six workbooks with `python scripts/make_workbooks.py --all`, update the SHA-256 block on `downloads.md`, and let the CI part-level guard verify them.

Historical task list (completed items retained for the record):
1. ~~QC refetch of the 2023 incident~~ **DONE 2026-12-13** — passed, zero cell differences; the incident is publishable.
2. ~~Write `reports/qc.md` and `reports/reverse-engineering.md`~~ **DONE 2026-12-13** — plus `reports/dar-alifta.md`; all three written for a stranger reader.
3. ~~Check `printingmain.aspx`~~ **CLOSED 2026-12-14** — three sibling pages read from `sources/`; printing-sector content only, no calculation material (FINDINGS §13.4.1).
4. ~~Resolve the 2022 single-city key~~ **DONE** — `منوف`.
5. ~~Watch for January 2027~~ **ANSWERED 2026-12-17, and it over-delivered** — ESA now serves **every day of 2027** for all 78 cities through the `praytimes.aspx` postback (2028 returns 0 rows). No watch is needed for the rest of the year. Harvested to `data/esa.sqlite`.
6. ~~Compare the printed 2027 calendar vs the site~~ **DONE 2026-12-17 — and the answer is unambiguous.** Direct comparison, no model: `scripts/leak_vs_esa_2027_all.mjs` → `data/leak_vs_esa_2027_all.txt`. **157,314 / 157,320 values identical = 100.00 %**, 73 whole-city blocks × 365 days, all six prayers at 100.00 %; the 6 remaining differences are one contaminated row on 2027-01-01. The PDF's custody question is answered in practice: the table is the Authority's own calendar. The only test still worth running is the printed-book vs website check for the three defective cities (§7).
7. ~~**Optional, high value:** extract the remaining ~80 city Ramadan 1447 insakiyyas in `1447/`~~ **OUT OF SCOPE 2026-12-19 (D-015)** — owner ruled imsak/suhoor are not needed; Cairo extraction (§14) remains, do not pursue.
8. **Optional:** mine the 1975 Al-Azhar article's Riyadh worked example as a third independent numeric cross-check.
9. ~~Make the repository publishable~~ **DONE 2026-12-17** — `git init`, first commit, 291 files / 76 MB. The archive travels as `data/export/*.csv.gz` and rebuilds to an identical database (`--verify` → `IDENTICAL`); the photographed sheets travel as `data/scan/1447/`. See §2b.
10. ~~Push the repository~~ **DONE 2026-12-17** — live at **https://github.com/abdo2048/testing1**, public, `main`, 291 files. `.github/CODEOWNERS` was **deleted before the push** (see §6 of `collab/PROTOCOL.md`): it does not restrict who may push, only who must review a pull request, and Arena and Qwen have no GitHub accounts — every review would have been the owner approving himself. R1 is enforced instead by the owner being the only committer.
11. **Invite Arena and Qwen.** They do not need GitHub accounts. Give each a checkout of the same working directory and tell it which folder is writable. Their writes land in `collab/arena/` and `collab/qwen/`; the owner reviews the diff and commits with an agent-prefixed message (`arena: ARENA-004 …`). No branches, no pull requests.

**Done:** `mihrab-methods` vs our archive — 100.000 % (2026 certified) / 88.648 % exact, 99.82 % ±1 (2024–2025). Script: `scripts/compare_mihrab.mjs`. **Source review (§20)** — the four public "how does Egypt compute it" sources read and scored: praytimes.org, astronomycenter.net (IAC), `mohamoud_2017.pdf`, salatcalendar.com.

---

## 7. How to resume

```
Read RESUME.md and FINDINGS.md in E:\egyptian general authority of survey prayer time,
then continue with collab/STATE.md open questions and collab/TASKS.md
(A4 closed by ARENA-010; X1 closed by ARENA-011; X2 closed by ARENA-012; Qwen Q7 closed by QWEN-006/QWEN-008;
imsak/suhoor extraction is out of scope, D-015).
The reports in reports/ are complete and self-contained; `reports/README.md` indexes
the four reports plus the `claims.md` and `sources-registry.md` lookup files — read that
first, or `reports/executive-summary.md` for the one-page result. `FINDINGS.md` has the
full evidence trail. The public site is https://abdo2048.github.io/testing1/ (PR #1,
merge `72814b7`); Arabic pages are placeholders awaiting editorial translation.
```

Environment: Windows, Node **v26.13.1** (built-in `node:sqlite`, no native deps), ESM `.mjs`, working dir `scripts/`, DB at `../data/esa.sqlite`.

**First thing after a fresh clone:** `data/esa.sqlite` is not in the repository. Run
`node scripts/rebuild_db.mjs` before any script that reads the database. It takes about
15 s and prints a row count; anything less means the export did not load.

---

## 8. Session log

- **2026-12-06** — Site recon: postback protocol, monthly page, image archive, publication calendar, coverage, first adhan comparison, Aladhan `method=5` test.
- **2026-12-07 (am)** — Dar al-Ifta mirror proven; radio API discovered; harvest tooling built and validated.
- **2026-12-07 (pm)** — Full harvest (1,804 dates). Solar inversion → textbook method; Asr claim retracted. Era analysis → 2023 coordinate incident; accuracy 80.24 % / 99.667 %.
- **2026-12-07 (night)** — Read Gemini report; verified Mihrab Methods claim from its own certification record; this handoff rewritten; next task = test Mihrab against the archive.
- **2026-12-08** — Tested Mihrab against our 520,668-value archive: 100.000 % on certified 2026, 88.648 % exact / 99.82 % ±1 for 2024–2025, 82.077 % for 2022–2025. Corrections proven non-generalisable. `FINDINGS.md` §13.6 written; next task = 2023 incident QC refetch.
- **2026-12-13** — Read second Gemini chat (all retractions confirmed); **QC-passed the 2023 incident** (1,944/1,944 live rows identical, 0 cells differ); **extracted the Ramadan 1447 insakiyya** and validated it against the archive — **174/174 = 100 %**, imsak = fajr − 20, suhoor = imsak − 120; **read and reproduced the Bolbol 2015 paper** (6/6 exact; its Asr/sunrise errors are its own); **fast-passed the other Arabic papers** (Hussein Kamal al-Din 1975 = Fajr 19°, the historical 5-min Maghrib تحقيق/تمكين, "nearest minute"); **resolved the 2022 key = منوف** (site-side, verified live); built `scripts/city_fit.mjs` → 79-city table, all 19.5°/17.5°, 81.20 % exact / 99.778 % ±1; **wrote `reports/qc.md`, `reports/reverse-engineering.md`, `reports/dar-alifta.md`**. Next: watch January 2027 from 2026-12-15.
- **2026-12-14** — Closed `printingmain.aspx` permanently: saved and read all three sibling pages (sources/), all presses-sector content with **no prayer-time material** (FINDINGS §13.4.1); by-product: printing is a separate sector from the geodesy/calendar directorate, explaining print≡web to the minute. Promoted the **1975 Al-Azhar article** to its own section (FINDINGS §16): Egyptian convention then was **Fajr 19° / Isha 17.5°** (angle changed by 2015), **nearest-minute** rounding, and a deliberate **+5 min Maghrib / −5 min Sunrise تمكين** — which the modern 8-second skew shows is no longer applied. Also: read ESA's two **Facebook prayer cards** — 31 Dec 2024 gives **30/30 identical to the archive**, 14 Dec 2026 is **five days past the archive end** and is therefore the first true out-of-sample test: our inversion scores **27/30 = 90 % exact / 30/30 ±1** (and beats Egyptra's 25/30 on the same card). Found the archive's **`hijri` column is a page-timestamp artefact** — 89,809 of 116,483 rows (77 %) all say «30 ربيع الأول 1448» because the page prints *today's* Hijri, so it must never key a date. Assessed **egyptra.pro** at the user's request: a travel operator's SEO pages (31 cities, no history, `?date=` ignored, no API) that nonetheless declare our exact recovered parameters (19.5°/17.5°/Shafi/−0.833°) and still land **83.3 %** exact against ESA — the thesis in miniature; its insakiyya uses imsak = fajr − 10, not ESA's −20. Written up as **FINDINGS §17–§18**. Next: January 2027 watch (starts 2026-12-15).
- **2026-12-14 (source review)** — Read the four public sources normally cited as the answer to "does anyone else compute Egypt's times", and wrote **FINDINGS §20**. **astronomycenter.net** is the International Astronomical Center (IAC, UAE); its 2001 article is by **محمد شوكت عودة** (head of ICOP, head of the Jordanian Astronomical Society's crescent/prayer-time committee, member of the Jordan and UAE official crescent committees). Its §7-3 **independently names Egypt's convention as 19.5° Fajr / 17.5° Isha** — corroborating our inversion from outside — **and simultaneously argues no real study justifies any angle but 18°**, i.e. an explicit outside critique of the Authority. IAC's own method is **18°/18°**, horizon **90.83333°**, an Asr with a refraction correction, elevation-dip support (1000 m → 91.948°), advice to compute Fajr/sunrise at a city's **east** edge and the rest at its **west** edge (opposite of ESA's single point), and **no rounding rule at all**. **praytimes.org** gives `Egypt | 19.5° | 17.5° | = Senset | mid Sunset to Sunrise` — no coordinates, no rounding, no accuracy claim, and assigns that "Egyptian" method to "Africa, Syria, Lebanon, Malaysia" as a *regional default*. **`sources/literature/2017-mohamoud.pdf`** (Mohamoud, *Middle-East Journal of Scientific Research* 25(8):1650–1663, 2017, DOI 10.5829/idosi.mejsr.2017.1650.1663) studies East-African capitals + Mecca, contains **no Egyptian data**, and its Table 1.0 cites Egypt at 19.5/17.5 — but that table is byte-for-byte the **same convention census** (ISNA 15/15, MWL 18/17, Karachi 18/18, Qum 16/14), so the three sources are **one witness repeating itself, not three**. **salatcalendar.com** is the IAC's own consumer calculator (`og:description: Prayer Times by IAC`, CodeIgniter, co-branded with an Islamic-affairs logo). Reverse-engineered its unauthenticated endpoints — `POST index.php/app/set_location` (bracketed `geoData[...]` fields; it snaps your coordinate onto IAC's own city record and echoes IAC's lat/lng/altitude back, ~1 km radius, otherwise invents an `id:null` ad-hoc location with `TimeZone:"A"`) and `POST index.php/app/get_period` with `from`/`to` + session cookie → HTML table. Scored 2026, 343 days, 14 snapped cities: **54–64 % exact, nothing near a match**; 10 cities excluded rather than reported as zeros. Then **proved the mechanism instead of guessing it**: our model on IAC's own coordinates with elevation OFF reproduces Fajr/Dhuhr/Asr/Isha at 100 % ±1 but is systematically wrong on sunrise/sunset (0.00 %); adding the standard dip `acos(R/(R+h))` = **0.644° at 402.5 m** lifts sunrise to 64.72 % and maghrib to 58.31 % exact and the whole table to **100.00 % ±1 / 75.27 % exact**. So **the entire ESA-vs-IAC residual is the elevation term plus which point each calls the city centre — not the angle, not the Asr school, not rounding.** Also recorded that IAC's article recommends 18°/18° while IAC's own product runs 19.5/17.5 (the angle it publicly argued was unjustified), and quantified the angle's real cost: switching Cairo to 18° moves **Fajr +7.1 min (+9.5 in June)** and **Isha +2.4 to +3.1 min**. Wrote `reports/salatcalendar-vs-esa.md` and `scripts/salatcalendar_harvest.mjs`.
- **2026-12-14 (2027 table)** — Validated the **leaked 2027 annual table** against a genuine forward prediction. Provenance nailed (Vetogate `5786988`; PDF = Excel 2019 → iLovePDF, author `shimaa`, created 6 min before publication, no letterhead). Extraction defeated three defects (`#` = narrow-column placeholder on the date column; `M/D/YYYY`; numeric cells in visual RTL order) and fixed a **12-hour-clock bug in our own scorer** that turned Dhuhr 13:05 into 01:05. Definitive label-free assignment (`scripts/pdf685_final.mjs`): **69/72 blocks, 150,636 values, 84.91 % exact / 99.99 % within ±1 min** — the model's own noise floor. Rounding proven (`floor`/`ceil` ≈50 %, `round` 77–98 %), so ESA **rounds, never truncates**. All three failing blocks solved: **الحمام = byte-copy of الفيوم 365/365**; **طابا correct at 30.95 °E not 34.39 °E** (13.8 min, longitude only); **بلطيم correct at (31.54, 31.10)**, a partly-swapped coordinate pair. Written up as **FINDINGS §19**; egyptra.pro (§18) downgraded to a closed footnote at the owner's request.
- **2026-12-16 (2027 rebuild)** — The owner converted the leaked PDF to `prayer_times_2027_egypt.xlsx` (10 sheets: 12h/24h daily grids, by-city, Ramadan imsakiyya 1448, Eid prayers, QA, city directory, sanity check, method). Reading it corrected four §19 claims and produced the first **generated** deliverable. **Corrections:** (a) the PDF **does** carry the **Ramadan imsakiyya, pp. 731–811** — a separate 8-column table, one page per city, **29 days from 8 Feb 2027**, headers split into `Assr_H/Assr_M … Mghrb_H/Mghrb_M` with an eighth column that is **Suhoor** printing under a header mangled to `ohor_`; (b) it **does** carry the **Eid prayers, pp. 812–814**; (c) **`15-May` is the town of 15 مايو**, romanised, a genuine 19-row block — not a misread date cell; (d) the **missing AM/PM is not a defect** for a human reader, only a parser trap. Custody was upgraded from "unproven" to "consistent, and best explained by one path": a government office's working spreadsheet handed to a reporter, which is why it has no letterhead and a `shimaa` author field. **Verification:** the workbook's 2,262 imsakiyya rows satisfy `Fajr − Imsak = 20` and `Imsak − Suhoor = 120` with **zero exceptions across all 78 cities**, so the §14 Cairo-1447 margin is national policy. **New deliverable:** `scripts/gen_2027_cairo.mjs` regenerates all 365 Cairo days with the summer-time window derived from the calendar, and writes `data/esa_2027_cairo.{json,sql,xlsx}`. Score against the leaked Cairo block: **1,843/2,190 = 84.16 % exact, 2,190/2,190 = 100.00 % within ±1 min, 129 of 365 days perfect, largest difference 1 minute, every mean offset inside ±0.08 min.** The 29 Ramadan days score **80.46 % / 100.00 %**, and the imsakiyya Fajr equals the daily-table Fajr on all 29 dates. **Also established:** the PDF **renders correctly** — only its embedded text layer is broken (page 1 reads `قسقسقسقسقسقس` where the header should be and fuses each row into `city + digits + M/D/YYYY`), so Arabic garbling in extraction is our tooling's fault, not the document's. Written up as **FINDINGS §19.7**; `reports/reverse-engineering.md` line 455 corrected and checked for self-correction narration.
- **2026-12-17 (the decisive comparison)** — With ESA serving the whole of 2027, the leaked table was scored **against the Authority's own published rows with no model in between** (`scripts/leak_vs_esa_2027_all.mjs` → `data/leak_vs_esa_2027_all.txt`): **157,314 / 157,320 values identical = 100.00 % exact**, 157,320/157,320 within ±1 min, **73 whole-city blocks × 365 days, every prayer at 100.00 %**. All six non-zero differences are **2027-01-01 in the column labelled `رى`** (+37 Fajr, +43 Sunrise, +27 Dhuhr, +12 Asr, +11 Maghrib, +16 Isha) — one foreign row at the head of the شلاتين column; 364/364 days after it are exact. Two of the 75 blocks are page-continuation debris rather than cities (`سيدي بر ي` 3 rows → سيدى برانى 18/18; `شالتيى` 1 row → شلاتين 6/6) and are excluded from the totals but reported. Three ESA cities are absent from the PDF (`العلمين`, `المنصورة الجديدة`, `بورسعيد الجديدة سلام`) — the newest on the list, which dates the table. **Frame shift:** the 84.91 % model figure is now a statement about *our reconstruction*, not about the leak's quality; the leak **is** the Authority's calendar. **Clone check** (`scripts/_check_clones.mjs` → `data/_check_clones.txt`): the three clerical defects are upstream — **الحمام and الفيوم are byte-identical across all 2,190 values of 2027** while agreeing on under 8 % of values in 2022/2024/2025/2026 (the duplication happened while the 2027 table was assembled); طابا (50.50 %) and بلطيم (46.48 %) are not clones but wrong-coordinate computations. FINDINGS §19 restructured into §19.1–§19.10 with the direct result as the headline; RESUME §1/§4d/§6/§8 synced.
- **2026-12-17 (repository)** — Turned the working directory into a git repository without putting 337 MB of binaries into it. **`data/esa.sqlite` (58.3 MB) is not tracked**; it is re-expressed as `data/export/{observations,days,runs}.csv.gz` + `data/schema.sql` (2.8 MB, text, greppable), and `scripts/rebuild_db.mjs --verify` rebuilds the database from those files and compares a SHA-256 over all 144,953 rows — **IDENTICAL**. The approach was proven in Python before any Node tooling was written. Two bugs in my own CSV reader were caught by the verify step and fixed: chunk-boundary UTF-8 splitting (`chunk.toString('utf8')` per chunk mangled 512 Arabic `city_key` values — fixed with `StringDecoder`) and unstripped `\r` on CRLF exports. `data/raw/` (36.7 MB) is left out as a re-fetchable cache; `1447/` (223.7 MB of photos) is left out in favour of `data/scan/1447/` — 81 greyscale half-resolution reading copies at **29.3 MB (13 %)**, legibility confirmed by opening the derivatives rather than assuming, with `scripts/compress_1447.py` and a manifest recording both sizes and both pixel dimensions. `.gitignore` first draft used `1447/`, which matched at any depth and silently swallowed `data/scan/1447/`; caught with `git check-ignore -v` and fixed by anchoring to `/1447/`. `.gitattributes` (`eol=lf`, binary marks) was verified at the blob level, not the worktree: all 81 JPEG blobs matched the working tree byte-for-byte. Also written: `README.md` (stranger-facing), `data/README.md` (the round-trip proof and rebuild instructions), `data/scan/1447/README.md`, and a §7 addition to `collab/PROTOCOL.md` requiring any card whose script reads the database to state that it ran after `rebuild_db.mjs`. First commit `59c97e1`: **291 files, 76 MB of working tree**, 61 MB once packed. Next: owner supplies the three GitHub usernames, then `CODEOWNERS` and push.

---

## 9. Scripts added for the 2027 validation and the source review

All read `data/pdf685.json` + `data/city_fit.json`; none touch sqlite, so they run freely in parallel.

| Script | Output | What it decides |
|---|---|---|
| `pdf685_extract2.py` | `data/pdf685.json` | The working extractor (M/D/YYYY + visual-RTL order + forward/backward date fill). **Use this one.** |
| `pdf685_labels.mjs` | `data/pdf685_labels.txt` | 75-label inventory with row counts. |
| `pdf685_score2.mjs` | `data/pdf685_score2.txt` | DST-aware scoring + Levenshtein label pairing (68/72 paired). |
| `pdf685_identity.mjs` | `data/pdf685_identity.txt` | Label-ignoring block×city ranking. **Superseded by `pdf685_final`** — its subsampling mis-ranked Delta cities. |
| `pdf685_verify.mjs` | `data/pdf685_verify.txt` | Literal side-by-side times per candidate city — the audit trail. |
| `pdf685_final.mjs` | `data/pdf685_final.txt`, `data/pdf685_mapping.json` | **The authoritative assignment + headline.** Full 72×79 matrix, exact% greedy, w1 ≥ 95 % gate. |
| `pdf685_rounding.mjs` | `data/pdf685_rounding.txt` | floor/round/ceil test + 1-D longitude sweep. |
| `pdf685_solve2d.mjs` | `data/pdf685_solve2d.txt` | Closed-form longitude + latitude sweep for the three bad blocks. |
| `pdf685_hypotheses.mjs` | `data/pdf685_hypotheses.txt` | Named hypotheses (الحمام≡الفيوم, طابا longitude, بلطيم transposition). |
| `pdf685_balteem.mjs` | `data/pdf685_balteem.txt` | بلطيم coordinate-pair ladder. |

**Superseded (do not re-run):** `pdf685_extract.py`, `pdf685_vs_model.mjs`, `pdf685_anomaly.mjs`, `pdf685_implied.mjs`.

**Two traps to remember:** `data/pdf685.json` label keys contain invisible bidi/zero-width marks, so all lookups must go through `norm()`; and **never pass Arabic as a command-line argument** from pwsh to node — it arrives as mojibake and the script silently solves garbage.

### Source-review scripts (§20)

| Script / file | What it does |
|---|---|
| `scripts/salatcalendar_harvest.mjs` | IAC per-city harvest: `POST /app/set_location` (bracketed `geoData[...]`) → `POST /app/get_period` → score vs ESA → `reports/_salatcalendar_multi.json`. `--elev` adds the horizon dip. |
| `reports/salatcalendar-vs-esa.md` | Rendered per-city comparison tables for all snapped cities + the elevation forward-model proof. |

**Traps:** `geoData` must be sent as separate bracketed fields, not as a JSON blob (the server reads `{` as each value). The dead routes `/countries/select_city/<id>` and `/app/change_city/city/<id>` return 307/404 — an earlier multi-city table built on them was garbage and must never be quoted. A no-snap response is identifiable by `id:null` + empty `Altitude` + `TimeZone:"A"`.

### The 2027 Cairo generator (§19.7)

| Script | Output | What it does |
|---|---|---|
| `scripts/gen_2027_cairo.mjs` | `data/esa_2027_cairo.json`, `.sql`, `.txt` | Emits all 365 Cairo 2027 days from the fitted coordinates, scores them against the leaked Cairo block, writes the SQL dump. |
| `scripts/gen_2027_cairo.mjs` + `make_xlsx.py` | `data/esa_2027_cairo.xlsx` | Six-sheet workbook with a colour-coded value-by-value comparison. |

**Design notes:** the summer-time window is *derived*, not hardcoded — last Friday of April to last Thursday of October, so the same script works for any year. Per-prayer rounding bias (seconds): `fajr −4, sunrise −4, dhuhr 0, asr +4, maghrib +8, isha +8`. The SQL uses no dialect-specific syntax (no `AUTOINCREMENT`, no `INSERT OR REPLACE`) so it loads into SQLite, PostgreSQL and MySQL unchanged.

**Traps:** when emitting SQL from a loop, never `padEnd` a string that already contains its trailing comment — the padding collapses the separator and the column name fuses onto the comment, producing a syntax error two lines later. Build the column list as `[name, type, note]` and pad `name + ' ' + type` only. Also: **never name a scratch python file `bisect.py`** (or `random.py`, `types.py`, `json.py`) in any `sys.path`-visible directory — it shadows the stdlib and breaks `openpyxl`.
- **2026-12-17 (published)** — Pushed to **https://github.com/abdo2048/testing1** (public, `main`, 291 files). .github/CODEOWNERS was **written and then deleted** before the push. The reasoning: CODEOWNERS does not restrict who may push — it only requires a review on a pull request, and with a single GitHub account every review is the owner approving himself. Checked the premise and it failed twice over: Qwen and Arena are already taken by unrelated GitHub users, and neither agent has an account at all, so a rule naming them would have been a lock on a door nobody walks through. R1 is now enforced by the thing that actually exists: the owner is the only committer. `collab/PROTOCOL.md` §6 rewritten to say so — one folder per agent, no branches, no PRs, small agent-prefixed commits straight to `main` — and R1 in §3 reworded to match. RESUME §1/§6/§7 synced.
- **2026-12-18 (published)** — **ARENA-002 and ARENA-003 adjudicated and promoted, both 11/12**, committed as `d46e9e2` and pushed. ARENA-003 (a second, independently built conversion of `685.pdf` scoring **170,820 / 170,820 identical** against the live 2027 harvest, 78 cities × 365 days, all six prayers, zero differences) was **not** verified by re-running Arena's Python — that would only repeat the same implementation — but by **re-scoring the two committed artefacts in an independent Node implementation** (`arena_685_2027_24h.csv.gz` vs `data/export/observations.csv.gz`), which reproduced the claim exactly: 69/78 names match directly, 9 aliases are needed, 0 remain unmatched, max difference 0 min. E1 was docked one point because the 5,070 `#########`-dated rows are carried as reconstructed in the committed CSV while the flag lives only in a workbook QA sheet. ARENA-002 (the 2022 June `منوف` transient) was promoted as a **withdrawal plus a mechanism**: the 325-split control ranks the 2022-06-01 split 194th on knot-proof segment offset and 215th on the model-free step, killing the “two tables” reading; the transient is then reproduced to **0.108 min rms** by **Δlon −0.423° / Δlat +0.261°**, where no single parameter gets inside 0.784 min. The displaced point (30.730 N, 30.330 E) is 21.8 km from الدلنجات and 26.0 from النوبارية الجديدة — consistent with a temporary coordinate state, not proof of a station swap. Arena's own S2 is weaker than the judge's and inflates its own rank to 1/325; the card concedes this against its own interest. **Record changes:** new `FINDINGS.md` **§12.6** (the transient, previously absent from the report entirely, with the test it leaves behind — any other city-year carrying one must show the same two-parameter signature); **§19.9** gained the second route and a sixth settled item, that the daily grid and the Ramadan grid **contradict each other inside the Authority's own document** for طابا / الحمام / مرسى مطروح (174/174 values, max 16 / 8 / 12 min) while all three daily blocks match the live site exactly; **§20.6** was added for **Accurate Times 5.7** (§20.6 was renumbered to §20.7). **§0 TL;DR** gained item 8. **Changelog** gained the 2026-12-18 entry, which says explicitly that **no reconstruction number changed**. `collab/TASKS.md` closed A2b and A3 and opened **A5** (sweep all 79 cities × 6 years for the transient signature) and **A6** (which of the Authority's two tables is right for the three cities — state as prediction, never fact). **Arena's independence constraint is lifted** (it may read `data/city_fit.json`, `FINDINGS.md` §8.1 and §15). Scratch files removed; `scripts/at_reproduce.mjs` kept as the Accurate Times reproduction.
- **2026-12-18 (ARENA-005/006)** — **ARENA-005 and ARENA-006 adjudicated and promoted, both 11/12**, and an earlier claim in §20.6 withdrawn.
  - **ARENA-005 — the transient hunt ran and the answer is one.** Sweep of **395 full-year city-year blocks** (2022:1 only, 2023:81, 2024:79, 2025:78, 2026:78, 2027:78) over **876 candidate events** with a pre-declared five-gate sentinel. **Exactly one hit: `منوف` 2022-06-03**, i.e. the *same* event §12.6 records — amplitude 3.64 min, Δlon −0.377° / Δlat +0.193°, ratio 1.95, residual 0.082 min, persistence 0.41. Eight events clear amplitude/residual/ratio and fail only persistence; **six of those eight are §12.2 wrong-coordinate cities** (بئر العبد الجديدة, غرب النوبارية, النوبارية الجديدة, رشيد الجديدة, توشكي الجديدة, سفنكس الجديدة) — the gate separating a persistent wrong table from a five-day transient. **Judge's single deduction (E1):** the sign control is **persistence-conditional** — the four quadrants score **5 / 1 / 1 / 1** without the persistence clause and **1 / 0 / 0 / 0** with it; the card presents 0/0/0 as if unconditional. 2022 being one city deep is disclosed by the card and not deducted. Written up as **§12.7**.
  - **ARENA-006 — which 2027 page is right, per city.** Neither page is right for all three: the Ramadan grid is sound for **طابا** (87 km) and **الحمام** (72 km), the daily grid is sound for **مرسى مطروح** (0.9 km). Two whole rows are copied — `الحمام` daily = `الفيوم` daily (**365/365 dates, 6 prayers, digit-identical**, pages 478–483 vs 66–71); `مرسى مطروح` Ramadan = `الاسكندرية` Ramadan (**29/29 × 8 fields**, pages 735–736 vs 732–733) — and **طابا** is neither: its own latitude (29.464 vs 29.466 = 0.002°) with a wrong longitude. Both digit-identity claims were **re-derived in the judge's own Node code from committed artefacts**, not by re-running Arena's Python. Sweep control: **median 1.20 km**, only **4 of 78** >25 km (طابا 333.9, الحمام 220.1, حلايب 66.9, بلطيم 52.4). Predictions P1–P3 on record. Written up as **§19.11**; §19.9 item 6 and its closing paragraph updated.
  - **D-007 fidelity ≠ accuracy.** ARENA-003's 170,820/170,820 proves a transcription reproduces its source; it cannot detect a copied row, because a copied row is value by value what a correct row looks like. **D-008** recorded: `exact_pct`/`pm1_pct` in card front matter describe scoring coverage unless the card says otherwise (ARENA-005 100.00 = all 876 events scored; ARENA-006 49.63 = fit residual over 5,475 values).
  - **§20.6 rewritten and the 6-of-6 Accurate Times claim withdrawn.** AT's own 2026 annual export prints `05:14 06:45 11:52 14:41 17:01 18:22` for 2026-12-18, not the transcribed `05:12 06:44 11:52 14:40 16:59 18:21`; the earlier day was a rounding coincidence. AT is a **comparator**: **504 / 2,046 = 24.63 %** exact on Cairo 2026, zero perfect days, offsets constant per prayer (Fajr +1.27, Asr +1.41, Maghrib +2.45, Isha +1.24 min, Sunrise/Dhuhr ≈0), flat across months; the recovered Fajr angle varies −19.237° winter → −19.285° summer, matching a clock offset and not an angle offset. Its moon-times export has no crescent/conjunction output and cannot answer the Ramadan question.
  - **New §12.8 — the two settings §12.3 never priced.** Flat −0.833° scores **83.96 %** against **59.68 %** with a 50 m dip (sunrise/maghrib collapse to ~5 % under the dip): the fitted latitude already absorbs the Authority's horizon, so an elevation term double-counts it. **No published number is retracted** — every committed script already used −0.833°. Iterating the declination at each event's own instant scores **83.96 %** against **77.24 %** with the declination held at noon (+6.72 points, unchanged Dhuhr, largest on Isha 69.6 → 81.4 %, rms residuals identical in both): the gain is in which side of a rounding boundary a near-miss lands. §12.3 (80.24 %, 696,894 values, 2022–2026, era-specific coordinates) was deliberately left unchanged — different sample, not the same measurement.
  - **New §20.8 — the first outside score of this project's own 2027 table.** Independent Mihrab Methods v1 (no refitting) reaches **93.65 % exact / 96.56 % within a minute** over 77 places and **98.22 %** on Cairo, against our generator's **84.16 %**; scores **0/2,190 on طابا** with every value 13–14 min early, independently confirming §19.8; errors over one minute confined to four places, three of which are the Authority's own defects. Also folded in: SalahKit's six columns (all within a minute on all 365 days), the **7,298-value** rounding test (floor/nearest/ceil = 49.10 / 97.74 / 50.89 %), the **±0.24°** horizon insensitivity that means the archive cannot discriminate −0.833° from −0.845°, Mihrab's 1,056 corrections (not adopted), NRIAG's 1984–87 ~14.7° sky observation, and Dar al-Ifta's 2017 record of an **ESA report** that its 19.5° calculation matched handwritten 1937 and 1943 Fajr tables.
  - **Files:** `collab/judge/DECISIONS.md` (+ARENA-005, +ARENA-006, +D-007, +D-008); `FINDINGS.md` (§12.7, §12.8, §19.11, §20.6 rewrite, §20.8, §19.9, §0 item 8, Changelog); `collab/STATE.md`; `collab/TASKS.md` (A5/A6 closed, **A7 opened** — run a digit-duplicate detector over 2022–2026 to see whether whole-row substitution is a recurring workbook defect or a 2027 accident). No shipped deliverable changed, and the DST rule "last Friday of April → last Thursday of October" was re-verified: clocks go back at 24:00 on the last Thursday, so the first standard day is the following Friday (2024-11-01, 2025-10-31, 2026-10-30, 2027-10-29 — all match the archive).
- **2026-12-18 (ARENA-007)** — **ARENA-007 adjudicated and promoted, 12/12**, committed after `09ef751`. Row-duplicate scan across the whole archive: **15,330 city-pairs**, 2022–2027; whole-year exact comparison finds **one** duplicate (الحمام ≡ الفيوم, 2027, 365 days) and 29 ±1-min pairs, but a **run-length scan** finds two more strips a whole-year test cannot see: **كاترين ≡ الطور, 2023-10-01 → 12-31 (92 days) and 2024-10-02 → 12-31 (91 days)**. Together with the 1448 imsakiyya strip (مرسى مطروح ≡ الاسكندرية, 29 days, ARENA-006) that is **four row-spans in three distinct city-pairs across two products**. Judge re-derived in Node: per-year pair counts (2022:1 city/0 pairs; 2023:3,240; 2024:3,081; 2025–2027:3,003 each), top runs, الحمام/الفيوم six-year history (differing 31/31, 265/365, 366/366, 365/365, 343/343, 0/365), 47.36 km separation, 5-prayer RMS (2023 own 0.616 vs other 1.213; 2024 0.564 vs 1.129), 0 same-round days/yr and max Oct–Dec diff 1.93 min, and innocent near-pairs (العاشر/بدر 19.6 km, 261 days/yr; المحلة الكبري/كفر الشيخ 14.4 km, 291 days/yr). Judge also checked committed raw HTML at two interior dates and four boundaries: the duplicate rows are in the Authority's served HTML (2023-09-30 distinct → 2023-10-01 identical → 2024-01-01 distinct; 2024-10-01 differs by 1 min in Asr → 2024-10-02 identical → 2025-01-01 distinct). Written up as **§19.12**; §19.11 and §12.2/§12.5 updated; **D-009** added (longest-identical-run QA is required; whole-year equality is not a duplicate test); **A7 closed**, **A8 opened**; new `FINDINGS.md` Changelog bullet. No shipped deliverable changed.
- **2026-12-18 (QWEN-002)** — **QWEN-002 adjudicated and promoted in part, 9/12**, committed after `adb2291`. Astronomy-free change-point scan of all six time columns (`q2_changepoints.py`, `q2_verify.py`) runs as written: 788 DST transitions, 74 candidate events in 20 cities, shared multi-city dates 2023-05-03 (12) and 2024-01-01 (16). Judge re-derived: export only `esa_daily` (144,953 rows, 82 cities), so no provider filter is harmless. What stands: the **2024-01-01** batch is exactly the 16 cities §12.2 lists as wrong through May–December 2023, mixed signs, raw jumps ±8–17 min; an astronomy-free method confirms there was no national parameter step; the scan independently picks up the June 2022 `منوف` excursion at 2022-06-01 (the first perturbed day; §12.7's 2022-06-03 is the swept peak). What does not stand: the card calls the May 2023 break one "correction" pass; the raw archive shows a **triple switch** by the same **14 cities** — wrong 3–6 May, normal 7–9 May, wrong from 10 May to 31 Dec 2023, normal 1 Jan 2024. `الحمام`/`طابا` were already wrong; `راس غارب` was wrong only Jan–Apr. The card's 14-day merge suppresses the 7 May reversal and 10 May return for the 12 cities flagged on 3 May, so its 10 May batch of 4 is an artifact plus two non-defect false positives; its "20 cities = §12.2 + منوف" is false (adds الصالحية/الفشن/شرم, omits راس غارب, and §12.2 already includes منوف); 62 cities have no event, not ~58; 44/74 events have raw jump ≤1 min (8 have 0), so "74 level shifts" overstates noise. Score: R1 pass, E1 1, F1 2, S1 2, I1 2, C1 2. **D-010** requires scanners not to merge across a reversal and to report raw jumps alongside smoothed steps. `FINDINGS.md` §12.2/§12.4/§12.6 and Changelog updated; `collab/STATE.md`, `collab/TASKS.md` (Q2 closed), `collab/judge/DECISIONS.md` updated. No shipped deliverable changed.

- **2026-12-18 (ARENA-008, QWEN-003)** — **Both cards adjudicated and promoted with corrections, 11/12**, committed after `432c616`. ARENA-008: pair-year scan 15,330 pair-years, 36 runs ≥5 d = 4 copies + 31 collisions + 1 close-pair; adds 9-day run 2023-06-07 → 06-15 (557 city-days); Q4 copy switches all six columns at exact boundaries, 0/81 and 0/79 cities show a ≥1 min sunrise discontinuity (no table-wide regeneration), mechanism undecided and generation undatable (731 fetch timestamps all 2026-12-07); prose corrections: collision base rate 25.1% not 35.5%, 9 other 5/6 days not 10, 32 non-copy long runs not 31, 233 pair-years over 92 pairs not 233 pairs, raw dir exists untracked. QWEN-003: hijri two regimes — 1,461 static dates 2022–2025 (89,731 rows) vs 708 computed dates 2026–2027 (343 present 2026 + 365 2027); 2026-09-12 computed equals the default string (1,462 modal dates, 707 transitions), 2026-01-01 boundary; cannot date a harvest. `FINDINGS.md` §17.5 rewritten, §12.2 and §19.12 extended, Changelog added; D-011/D-012; A8 and Q4 closed.

- **2026-12-18 (QWEN-004)** — **QWEN-004 adjudicated and promoted with corrections, 11/12**, committed after `69d625b`. Formula-free national-angle test (`collab/qwen/scripts/q5_angle_shape.py`) runs as written and prints the card's table exactly: 82 cities, 119 same-latitude/different-longitude pairs (summer day length within 1 min, winter Dhuhr ≥ 8 min apart, ≥ 200 shared dates — minimum 365), pair interval-difference std median 0.74 min (max 2.36), no pair mean above 1 min, seasonal slope median 0.04 / max 0.129 min per 100 days; 34 one-minute day-length bins give within-bin spread median 0.47, p90 0.50, against a √(2/12) = 0.408 min rounding floor. Judge re-ran and checked independently. **Corrections (E1 1):** the "no city deviates by > 2 min" clause is tested on **53 of 82 cities** — a bin needs ≥ 3 cities on a date (bin sizes {1:15, 2:7, 3:5, 4:2, 5:3, 7:1, 8:1}), so 29 cities are outside coverage; the spread figures are **medians** — **68 of 20,209 date×bin cells exceed 2 min, max 22.63** (2023: 31, 2024: 1, 2027: 36); `values: 119` counts pairs. **New finding from the tail:** those extremes are not angle drift but a **third defect class, single-cell displacement** — ابوزنيمة Dhuhr 2024-06-17 (−49 min) and Asr 2023-05-31 (+60), العريش Fajr 2023-05-30/31 (+60/+59), الصالحية الجديدة Dhuhr 2023-07-30 (+59), in each case five columns intact and one cell off by about an hour on one or two dates. The 36 2027 cells are small (2.3–2.6 min) bin-edge quantisation, a different thing again. No seasonal drift: 2025 vs 2026 same-day-of-year medians differ by ≤ 1 min in every month. `FINDINGS.md` §8.1 gains the formula-free confirmation with its coverage limit, new §12.9 records the single-cell class, Changelog added; D-013; Q5 closed.

- **2026-12-18 (Q6)** — **Q6 closed by the judge's direct read of the 1975 scan; no card.** Qwen reported Q6 blocked (1975 PDF text layer only on pages 1, 2, 58; body image-only; no vision channel) and declined to guess, locating the sentence at OCR offset 41783. The judge rendered PDF page 29 (journal p. 329 / 1375) and read it: «ملاحظات» item ٢ prints «جاـ١٩°» for Fajr (bare ١٩, no ٠٫٥), «جاـ١٧,٥°» for shafaq, «جاـ١٨°» general; item ١ on the same page carries the ±5 min «للتمكين للوقت» margin. OCR confirmed, §16 stands, 19 → 19.5 remains a documentary gap; D-014. Q6 closed; Q3 and Q7 remain open.

- **2026-12-19 (ARENA-009, D-015)** — **ARENA-009 adjudicated and promoted with corrections, 11/12** (`a9_wayback_copy.py`; R1 pass under `PYTHONUTF8=1`/`-X utf8`, one out-of-window capture row differs on replay; E1 1 for "82 of 82" not being the script's unit, hardcoded "all 80 rows" print and "four days" → five; F1/S1/I1/C1 2). Internet Archive holds 52 exact-URL CDX captures of `praytimes.aspx` plus a 53rd `?utm_source=chatgpt.com`; 50 usable (2 empty 2026-09-30/10-30; 2023-07-13 retried after offline notice). **6/6** in-window captures digit-identical for كاترين ≡ الطور and **0/44** outside; brackets 2023 onset 146 d (2023-07-13 distinct → 2023-12-06 identical), 2024 onset **11 d** (2024-09-26 distinct → 2024-10-07 identical), stop **23 d** (2024-12-16 identical → 2025-01-08 distinct); 44/44 comparable captures agree with export; 8 cells through 2024-01-28, 9 from 2024-05-24 (Hijri column added). Judge independently confirmed CDX list, capture rows, brackets and page shape; dates service, not authorship. Archived 2024–2025 pages show computed data-date Hijri (verified 2024-05-24, 2024-09-24, 2024-12-02, 2025-02-12, 2026-06-12), qualifying §17.5 as served in 2026 (D-016). ARENA-008 E1 corrections accepted. **D-015:** owner ruled imsak/suhoor not needed; Q3 closed as not pursued; §14.5 marked out of scope. Owner-supplied parser OCR of the 1975 PDF agrees with Q6 glyph read; §16 unchanged. `FINDINGS.md` §14.5, §17.5, §19.12 and Changelog updated; `collab/STATE.md`, `collab/TASKS.md` updated. No shipped deliverable changed.

- **2026-12-19 (ARENA-010/011/012)** — **All three Arena cards adjudicated and promoted with corrections, 11/12 each** (clean reruns: `a4_model_limits.py` ~151.7 s, `x1_headline.py`, `x2_invariants.py` ~6.6 s; outputs match card headline tables). **ARENA-010:** on 2025-01-01 → 2026-12-09 (78 cities, 708 days) baseline 85.88 % exact / 99.93 % ±1, SEASN (one national 4-term seasonal angle drift) **90.42 / 99.98** with Fajr −0.083 sin −0.014 cos, Isha +0.047 sin +0.008 cos, 2025 and 2026 agreeing to 0.01°; per-city angles and separate sunrise horizon buy nothing; free horizon 0.844° (p10 0.841, p90 0.847) implies ≤0.2 m height (0/78 above 100 m). Corrections: TWO split is vacuous (`ERA` starts 2025-01-01, `split=0`; first regime fitted on empty slice; +468 = 3-param AIC penalty), and the 6اكتوبر paragraph is not in script/output and false (85.57 % on 708 d vs `city_fit.json` 79.3 % on 1,074 d; §12.3 already Meeus, 80.24 % reproduced by independent port). **ARENA-011:** independent Meeus + pure per-era coordinate inversion gives 79 cities, 114,988 rows / 689,928 values, **81.42 % exact / 98.32 % ±1** vs §12.3 80.24/99.667 (exact within +1.18 pts; ±1 not reproduced); five worst cities 7.86 % of exact misses; Dhuhr 94.43 %. Corrections: `x1_headline.py:150` loads `city_fit.json` as 79-city membership filter (method coordinates remain pure inversion; prose false); 6,966 = 8,946 values of three cities missing from FIT (ديرب نجم 2,376, منوف 4,380, ابو تشت 2,190) − 2,004 values of 334 منوف rows outside Cairo's date set (leaving 6,942) + 24 values of four non-monotone Sallum rows included in §12.3 but dropped by x1, not a ≥100-day filter; better on 3 columns exact / worse on 3 and ±1 worse on all six. **ARENA-012:** 144,953 rows, 31 failing (0.021 %; 25 NOON, 7 TWILIGHT, 4 ORDER; 36 failures; 23 cities; 2023:26, 2024:5); 18 of 25 NOON on 2023-06-06. Card's 21/60/8 and −0.020/0.023/1.8 numbers use unstated stricter implied−printed >2 min criterion (40 rows total; 21 rows on date, 19 distinct offsets, implied 1155–1222 vs printed 1195–1200); script threshold gives 18 on date, regression −0.0131/0.0116/1.761; all-81 date regression 0.6458/0.5523/6.990 vs neighbours 0.9941/0.9955/0.797 (06-05) and 0.9897/0.9966/0.695 (06-07). Other cases verified: Sallum Isha `[720,720,721,721]` (not 720,721,721,721), Taba dates non-consecutive 05-19/21/23/24, Abu Zenima 2024-06-17 single-cell Dhuhr, Siwa twilight 42 min 2023-05-30/31, 13 non-06-06 failing rows (not 10). New §12.10–§12.12, §12.3 sample/Meeus qualification, §19.12 ARENA-008 correction (الطور +16 is one row of the national 2023-06-06 Maghrib band), D-017–D-020; A4, X1, X2 closed; §12.6/§12.7/§12.8 intact. No shipped deliverable changed.

- **2026-12-19 (QWEN-006/007/008)** — **QWEN-006 and QWEN-008 promoted 12/12; QWEN-007 promoted with corrections 11/12**, committed after `629ac51`. **QWEN-006:** `q7_margin.py` prints `Q7 values 174 nonzero 0`; Cairo's printed Ramadan 1447 imsakiyya matches the archive on all 29 dates (2026-02-19 → 03-19) × 6 prayers = **174/174**, every column min=max=mean diff 0. **QWEN-008:** `q7b_facebook.py` prints `Q7b values 30 nonzero 0`; Facebook Card 1 (2024-12-31, five cities) matches archive **30/30**, Maghrib diff 0 on every city; exact `city_key` required because substring `قاه` matches القاهرة and القاهرة الجديدة (1-min sunrise difference; judge `fb_card_check.mjs` already requires a unique match). Card 2 (2026-12-14) has no archive row (contiguous 2022–2026 archive ends 2026-12-09; 2027 rows separate). Together: no printed-vs-archive Maghrib disagreement ≥2 min in the two decoded modern printed channels; the 1975 +5/−5 margin is absent from 2022+ values and both modern sheets, dropped between 1975 and 2022; **Q7 closed**; remaining image-only sheets unread (no vision). **QWEN-007:** `x2_dhuhr_midpoint.py` prints `X2 {n:28470, mean:0.0, median:0.0, stdev:0.39, min:-1.0, max:1.0}` over all 28,470 rows of 2027 / 78 cities: `Dhuhr − (Sunrise+Maghrib)/2` median 0, histogram `{-1:401,0:27714,+1:355}`, all city medians 0, none |median|≥1; Friday n=4,134 mean 0.004 vs non-Friday n=24,336 mean 0.0 → Dhuhr = solar noon +0, **no Jumu'ah adjustment**; ±1 tail is minute rounding. Correction (E1 1, D-008): front-matter `exact_pct: null`/`pm1_pct: null` not explained in the card body. New §17.6–§17.7, **D-021/D-022**; `FINDINGS.md`, `collab/STATE.md`, `collab/TASKS.md`, `RESUME.md` updated. No shipped deliverable changed.


- **2026-12-20 (D-029)** — **ChatGPT Review #3: D-028 reporting errors corrected; the annual harmonic tested on the matched panel (Asr only, not adopted); Meeus checked against an independent NREL SPA ephemeris (sub-2 s, no score gain, Meeus retained). No canonical change.** The review found the clean-city forward table's denominator wrong (D-028 printed all-city means with the clean n), the 2026 breakpoint score fitted through 2026-12-09 (not a hold-out), the tail "93.7 % confirmed" overstated, and the harmonic amplitudes quoted on the wrong tier and an all-city 2026 panel. **Corrections** (now in `FINDINGS.md` §12.17 + §12.18.1, `data/tail_classification.{md,csv}`, `data/city_era_breakpoints.md`): 2027 all-city 78 cities = **28,470 per prayer / 170,820 total, 92.469 % exact**, clean 75 cities = **27,375 per prayer / 164,250 total, 96.120 %**; 2026 all 28,468 (170,808), clean 27,373 (164,238). True 2026 hold-out (fit ≤ 2025-12-31): fitted **96.470 → 96.472 (+3)**, physical **94.073 → 94.074 (+1)**; 2027 all 92.469 → 92.467 (−3), clean 96.120 → 96.118 (−3), definitional 88.621 → 88.649 (+198), detect fitted 85.890 → 85.928 (+207) / physical 84.833 → 84.863 (+162); 18 boundaries / 17 cities in both windows; not adopted. Tail: 304 at |e| > 5, 256+25+4 = **285/304 = 93.75 %** high-confidence source-data anomaly signature, +2 likely `source_wrong_cell` = 287/304 = 94.41 %, 17/304 = **5.59 %** unresolved; "confirmed" withdrawn; confidence labels high-confidence 281, likely 6, unresolved 17; `الحمام` pair stays a hypothesis. **Harmonic** (`probe_harmonic_transfer.mjs`, `data/harmonic_transfer.md`): fitted tier, 75 clean cities present both years, 27,373 matched city-days/year, L = 365.2422, amplitude + day-of-year phase per prayer, B = 2000 city-cluster bootstrap seed 20261220, no refit across years. Amplitudes (2026/2027): fajr 0.033/0.020, sunrise 0.024/0.014, dhuhr 0.008/0.008 (control), **asr 0.108/0.115**, maghrib 0.028/0.020, isha 0.029/0.025 min; all amplitude CIs exclude 0 including Dhuhr. Only **Asr** transfers: 26→27 RMSE 0.013 vs 0.082 (+0.069 [+0.061,+0.072], r 0.995); 27→26 0.012 vs 0.076 (+0.064 [+0.054,+0.068], r 0.994); Dhuhr gain −0.001 both ways; others overlap zero/edge. Not adopted; Asr pattern ≈ 0.11 min ≈ 6.6 s ≈ 0.025° peaking DOY 276–278 recorded as open mechanistic question. **Ephemeris** (`scripts/lib/spa.mjs`, port of NREL SPA Reda & Andreas 2004 from `34302.pdf`, self-checked against Tables A4.1/A5.1/A2.1; `probe_ephemeris_spa.mjs`, `data/ephemeris_spa.md`): 8,764 instants, declination RMS 4.199″ max 13.275″, EqT RMS 1.108 s max 2.655 s; 21,910 city-days / 131,460 events, SPA−Meeus mean −0.569 s, RMS 1.119 s, mean |Δ| 0.938 s, p95 1.994 s, max 3.267 s, flips 2,066 (1.572 %), geometry closure 11–21″ RMS, ΔT 69.2 vs 0 moves events 0.011–0.036 s. Score (`probe_ephemeris_spa_score.mjs`, `data/ephemeris_spa_score.md`, forward clean 75-city, each engine refits its own tables): 2027 Meeus 96.120 % → SPA(ΔT=0) 96.141 % (+34), 2026 Meeus 96.450 % → SPA 96.265 % (−303); ΔT=69.2 same picture (+34 / −296); ΔT=0→69.2 net 0 / +7; RMSE unchanged 0.293–0.296; mixed sign, no meaningful gain → **keep Meeus**, SPA is a verification tool. **Files:** `FINDINGS.md` (§12.17 in-place corrections + new §12.18 + Changelog), `collab/judge/DECISIONS.md` (+D-029), `scripts/README.md`, `RESUME.md`, `data/harmonic_transfer.md`, `data/ephemeris_spa.md`, `data/ephemeris_spa_score.md`, regenerated `data/city_era_breakpoints.md`, `data/tail_classification.{md,csv}`, new scripts `probe_harmonic_transfer.mjs`, `probe_ephemeris_spa.mjs`, `probe_ephemeris_spa_score.mjs`, `lib/spa.mjs`, updated `probe_residual_forward.mjs`, `probe_city_era_breakpoints.mjs`, `probe_tail_classify.mjs`. **`scripts/eras_v2.mjs`, `scripts/eras.mjs`, params, thresholds and the five CI strings untouched**; v1 80.240 / 99.667 remains its true score.

- **2026-12-20 (D-030)** — **Asr noon-shadow convention adopted as v2.1 canonical model.** The Shafi'i Asr target uses the noon shadow; its declination term is dNoon, while the hour angle is solved at the event's own declination. Implemented in `scripts/eras_v2.mjs` (lines 220-228); `scripts/eras.mjs` untouched at 80.240/99.667. CI strings updated to v2.1: `612430/696894 = 87.880%`, `695506/696894 = 99.801%`, `621974/696894 = 89.249%`, `695648/696894 = 99.821%`, `159201/164250 = 96.926%`. FINDINGS §12.19 + Changelog entry added; DECISIONS D-030 appended; README, RESUME, reports/reverse-engineering.md, PLAN.md, scripts/README.md updated to v2.1 numbers with clean/all-78 distinction. New probes: `probe_asr_convention.mjs` (`data/asr_convention.md`) and `probe_spa_selfcheck.mjs` (`data/spa_selfcheck.md`); SPA self-check A4.1 16/16 exact, A5.1 19/19 within tolerance, A2.1 sub-second. v2.1 fitted: def 89.25%/99.82%, 2027 clean 96.93%/99.998%, all 93.24%/96.61%; physical: def 87.88%/99.80%, clean 94.65%/99.998%, all 91.05%/96.60%.

- **2026-12-20 (D-031)** — **v2.1 release hardening after ChatGPT and GLM reviews of D-030. No model change.** Fixed the four stale spots both reviews found: RESUME §4 Asr row (92.0 / 99.84 / 96.58), `collab/STATE.md` canonical row (v2.1/D-030), `docs/cloud/` kit and both notebooks (v2.1 expected strings), and `reports/reverse-engineering.md` §8.5 tier mix-up (fitted Asr 88.278 → 92.049, physical 88.194 → 91.321, 2027 clean 91.75 → 96.58). Annotated FINDINGS TL;DR items 4–5 as v1-era/retracted, dated it 2026-12-20, and updated the `eras_v2.mjs` header to v2.1. Qualified 2027 as forward validation (used once for method selection), not a blind final test. **CI was structurally broken, not quota-limited:** on a fresh checkout `rebuild_db --verify` has no live database and never printed IDENTICAL, so the workflow failed with "the committed export is stale"; fixed with a committed content digest `data/export/observations.sha256` (written by `sync_db_export.mjs`, refreshable with `rebuild_db.mjs --write-digest`) that `--verify` compares against when the live database is absent, and verified both paths locally (IDENTICAL a66857e…). `probe_spa_selfcheck.mjs` now hard-asserts (A4.1 16/16, A5.1 19/19, events ≤1 s, A2.1 ≤1 s), exits nonzero on failure, and `--check` (no writes) is registered in `verify.yml` together with an Asr per-prayer grep. All-city Asr transit check: mean 0.004 min, max 0.028 min, 131/29,930 (0.44 %) rounded-minute changes → the 12:00 noon shadow stays. Filed the NREL SPA report and its OCR text under `sources/literature/`.
- **2026-12-20 (D-032)** — **CI database provisioning fixed; the verify pipeline now passes on a fresh checkout. No model change.** ChatGPT's review of D-031 found the verify job still failed on a fresh clone: `eras_v2.mjs` opens `data/esa.sqlite` (gitignored, absent from a fresh checkout) but `rebuild_db.mjs --verify` only built a throwaway `data/.esa.verify.sqlite`, so verification "succeeded" while the engine that followed failed — six "expected output missing" annotations. Fixed by building the working database first: the verify job now runs `node scripts/rebuild_db.mjs --force` before `--verify` and before `eras_v2.mjs`, and `set -euo pipefail` was added to the `tee` steps so an engine failure cannot be masked. Also fixed a latent check bug: `eras.mjs` prints `80.24%` (two decimals) but the workflow grepped `80.240`, so the v1 baseline check could never pass; it now greps `80.24%`. Proven on a fresh clone (no `data/esa.sqlite`, committed digest present): `--force` built 146669/2191/6 rows, `--verify` printed IDENTICAL (a66857e…), all six `eras_v2.mjs` greps matched, `eras.mjs` printed 80.24%, the SPA self-check passed, and the tree stayed clean. README states plainly that 2027 is a forward validation set (used once for Asr method selection, D-030), with 2028 the next untouched calendar; `observations.sha256` is documented as an observations/model-input digest, not a full DB checksum. The Asr harmonic remains an open question — no second coefficient fitted.
