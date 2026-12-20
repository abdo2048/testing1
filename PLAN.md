# PLAN — harvest, compare, reverse-engineer

Status: **active**. Created 2026-12-07. See `FINDINGS.md` for the evidence behind every claim here, `RESUME.md` for state.

## Goal

Three deliverables, in this order:

1. **A complete official dataset** — every ESA prayer-time row it has ever published, all cities, in SQLite.
2. **A verdict on Dar al-Ifta** — does it mirror ESA always, only recently, or never? (User reports past mismatches; our 2026-12-07 test showed 24/24 identical.)
3. **The best possible reproduction of ESA's engine** — per-city coordinates, rounding rule, and the Asr formula, measured honestly against the dataset.

## Corrections to earlier assumptions

| Assumption | Reality |
|---|---|
| "ESA data starts 2024-08" | That is the **JPEG archive**. The database goes back further: full-city from **2023-01-01** (81 cities), Cairo-only during **2022**, nothing ≤2021. |
| "Dar al-Ifta matches ESA" | True **today**, 24/24. Whether it always did is **unknown** — its endpoint is today-only, so history must come from Wayback. Could be a recent switch to mirroring. |
| "Paper ≠ web" | User checked the printed calendar for **2026-11-06** against the site: **identical**. Working assumption now: print = web. |

## Phase 0 — pilot (before any long run)

1. Verify `node:sqlite` (`DatabaseSync`) works on Node 26.13 — avoids native deps.
2. Walk the calendar **back 3 months** in one session; confirm V-nav + day posts stay stable, measure latency, catch Cloudflare throttling early.
3. Probe Wayback CDX for `dar-alifta.org/ar/prayer` and the `_TimePrayer` partial; count usable captures.
4. Confirm parser on 3 known dates (2026-12-06, 2023-01-01, 2022-11-01).

Stop and re-plan if the pilot shows >2 % failures or any block.

## Phase 1 — ESA harvest (main job)

- Range: **2022-01-01 → today**, all cities (decision pending: user may choose 2023+).
- Method: one session; for each month walk backwards, POST each day index; ~1 req/s.
- Each POST yields **all cities for that date** (up to 82 rows). ~1,800 requests ≈ 45 min.
- Hard requirements: resumable, raw HTML archived, retries with backoff, session refresh on 500.
- Cross-check: also fetch `monthlymwaket.aspx` for all 82 cities × 2026 (82 requests) and assert the two channels agree.

### Storage

```
data/
  esa.sqlite
  raw/esa/<YYYY-MM-DD>.html.gz
  raw/esa-monthly/<city>-<YYYY-MM>.html.gz
```

```sql
CREATE TABLE observations (
  provider   TEXT,   -- esa_daily | esa_monthly | dar_partial | dar_wayback | aladhan | computed
  date       TEXT,   -- YYYY-MM-DD
  city_key   TEXT,   -- normalized (no tatweel, no spaces)
  city_label TEXT,
  fajr, sunrise, dhuhr, asr, maghrib, isha TEXT,  -- 'HH:MM' 24h
  hijri      TEXT,
  source_url TEXT,
  fetched_at TEXT,
  meta       TEXT,
  PRIMARY KEY (provider, date, city_key)
);
CREATE TABLE pages (url, method, fetched_at, status, bytes, sha256, path);
CREATE TABLE runs  (id, started_at, finished_at, phase, note);
```

## Phase 2 — Dar al-Ifta history

The endpoint takes **no date**: it always returns "today". So history has exactly two sources:

1. **Wayback Machine** — each capture of `/ar/prayer` contains the times for the capture date (server-rendered). Parse capture date from the page header, compare with ESA for that date.
2. **Daily snapshots from now on** — a scheduled job storing today's Dar + ESA rows, so the question is settled going forward even where Wayback is empty.

Deliverable: a table `date | esa | dar | identical?` and the **first date Dar diverges** (or proof that it never does).

## Phase 3 — other providers (cheap, spot-check only)

- **Local `adhan`** computed for every city/date → the main comparison baseline (free, instant).
- **Aladhan API `method=5`** → ~30 random city-days only, to confirm the service behaves like the library (already true for Cairo/Dec).
- No mass Aladhan calls: same math, no new information.

## Phase 4 — reverse-engineering ESA (the interesting part)

Ordered by expected payoff:

1. **Fit coordinates per city.** Dhuhr pins longitude; sunrise/sunset pin latitude. Solve least-squares over a full year of data → effective (lat, lon) to ~0.01°. This alone should kill most ±1 min errors and reveal whether ESA uses city-centre points or something else.
2. **Rounding rule.** Test floor / ceil / nearest / nearest-with-offset per prayer; fit a single global time bias in seconds.
3. **Asr hypotheses** (the known outlier): iterated declination (adhan) vs noon-declination approximation vs fixed seasonal offsets. Find the formula whose residuals collapse to zero.
4. **Elevation / horizon dip.** Sunrise and sunset are the only prayers sensitive to observer height; fit a per-city elevation offset.
5. **DST/leap-year check.** Residuals around April/October transitions and Feb 29.

Target: state exactly how ESA computes each prayer, with residual histograms — and, if not 100 %, quantify what remains and why.

## Phase 5 — deliverables

- `reports/qc.md` — coverage, gaps, duplicate cities, anomalies.
- `reports/dar-alifta.md` — the mirror verdict with dates.
- `reports/reverse-engineering.md` — fitted parameters, accuracy tables, the Asr answer.
- Updated `FINDINGS.md` + `RESUME.md`.

## Risks

| Risk | Mitigation |
|---|---|
| Cloudflare / WAF throttle | 1 req/s, exponential backoff, resumable, raw archive |
| Session/viewstate expiry | re-GET on 500, re-nav, continue |
| Site changes mid-run | strict parser + raw HTML kept |
| Wayback sparse or blocked | rely on forward snapshots; lower expectations, say so |
| Empty months (2021) | treat 0 rows as data, not failure |

## Success criteria

1. ≥ 99 % of published dates captured, with row counts matching expectations.
2. A dated verdict on Dar al-Ifta.
3. Exact reproduction ≥ 95 % overall and ≥ 99 % within ±1 min, **or** a documented explanation of the irreducible residue.

---

## STATUS — 2026-12-07 (superseded by RESUME.md)

- Phase 0 pilot — DONE.
- Phase 1 ESA harvest — **DONE**: 1,804 dates, 116,483 values, 82 cities, 2022-01-01 → 2026-12-09, zero gaps.
- Phase 2 Dar al-Ifta history — **DONE**: 20 Wayback snapshots, 20/20 identical to ESA.
- Phase 3 provider spot-checks — **DONE**: Aladhan 64.5-90.3%, adhan 84-88%, misrquran 86.1%, all +/-1 min.
- Phase 4 reverse-engineering — **DONE**: Meeus inversion, textbook method confirmed (19.50/17.49, Shafi), accuracy 88.62% exact / 99.82% within +/-1 min with the declination and equation of time taken at each prayer's own instant — the canonical model since D-025 (v1, noon-evaluated: 80.24% / 99.667%) — and 96.12% / 99.998% held out on the 2027 calendar; 2023 coordinate incident found.
- Phase 5 deliverables — **DONE 2026-12-13**: `reports/qc.md`, `reports/reverse-engineering.md`, `reports/dar-alifta.md` all written (stranger-readable, self-contained); `FINDINGS.md` §0–§15; `RESUME.md` current.
- NEW TASK: test mihrab-methods against 2022-2025 archive — **DONE 2026-12-08**, see RESUME.md §4b.
