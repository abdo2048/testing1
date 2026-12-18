---
id: QWEN-003
date: 2026-12-18
status: proposed
claim: >
  The hijri field is a date-only page column (0 of 2169 dates vary across
  cities). 1462 dates (2022-2025) carry one static default, 30 Rabi' I 1448;
  707 dates (2026-2027) carry a proper Hijri date advancing one per Gregorian
  day. It never tracks fetched_at, so it cannot date the harvest; the
  2026-01-01 default-to-computed switch is a site-behaviour boundary.
kind: measurement
touches: hijri | 2022,2023,2024,2025,2026,2027
script: collab/qwen/scripts/q4_hijri.py
output: collab/qwen/out/q4_hijri.json
values: 2169
exact_pct: null
pm1_pct: null
---

## Claim

The hijri column is **not a harvest timestamp**. It is a page-level field keyed
only to the Gregorian data date, and it behaves in two regimes split at
2026-01-01.

## Evidence (`q4_hijri.py`, full 144,953-row scan)

- **2169 dates, 0 with more than one hijri value across cities** -> hijri is a
  function of the date alone (page-level), never of the city.
- **1462 dates carry the single static value `30 ربيـــــــع الأول 1448`**
  (30 Rabi' I 1448). These are exactly the 2022-2025 dates. All were fetched
  2026-12-07. The value is constant across four years of Gregorian dates, so it
  encodes neither the data date nor the harvest date.
- **707 dates carry a proper sequential Hijri** (342 in 2026, 365 in 2027),
  advancing one Hijri day per Gregorian day: 2026-01-01 = 12 Rajab 1447,
  2026-01-02 = 13 Rajab 1447, ... So for 2026+ the field is the **Hijri
  equivalent of the data date**, not of the render date (all 2026 dates were
  fetched the same day, 2026-12-07, yet their hijri differs daily).
- **Harvest batches:** fetched 2026-12-07 covers 2022-2026 (343 distinct hijri =
  342 computed 2026 + the one static default); fetched 2026-12-16 covers 2027
  (365 distinct hijri). The hijri set within each batch tracks the *data* dates,
  not the batch date.
- 708 distinct hijri values total; 707 transition dates = precisely the
  2026-2027 dates.

## Interpretation (marked separate, S1)

- **Cannot date the harvest.** On the static rows the value is a fixed default
  (and not the Hijri of 2026-12-07, which the site elsewhere shows as 26 Jumada
  II 1448); on the computed rows it tracks the data date, not fetched_at. Either
  way it is independent of when the page was harvested.
- **It is a usable Hijri calendar for 2026-2027** (cross-checkable against the
  site's UmAlQuraCalendar, FINDINGS section 8), and a **static default before
  2026**.
- The **2026-01-01 boundary** (default -> computed) is a real, datable change in
  the Authority's page behaviour: per-date Hijri is computed for 2026+ but a
  fixed header is served for older years.

## How to falsify this

1. Find one Gregorian date whose hijri differs between two cities -> refutes
   "date-only".
2. Show the static value equals Hijri(fetched_at) on the 2022-2025 rows -> would
   make it a harvest timestamp after all.
3. Show the 2026 hijri does not advance one per Gregorian day -> refutes
   "proper Hijri of the data date".

## What would change in the canonical record if this is right

- Closes Q4: the hijri field is **worthless for dating the harvest**, is a
  proper data-date Hijri for 2026-2027, and a static default for 2022-2025.
- Corrects the "page-timestamp artefact" wording: it is not a render timestamp
  (it does not track fetched_at); it is a data-date Hijri / static default, with
  a site-behaviour boundary at 2026-01-01.
