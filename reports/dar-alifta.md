---
title: "Dar al-Ifta"
layout: default
nav_order: 6
permalink: /reports/dar-alifta/
lang: en
direction: ltr
translation_url: /ar/reports/dar-alifta/
translation_status: pending
---

# Dar al-Ifta al-Misriyyah and ESA: mirror, not second computation

**A self-contained verdict. No prior reading required.**

*Written 2026-12-13. Evidence: 20 archived snapshots plus a live endpoint test.*

---

## 0. The question

Egypt's **Dar al-Ifta al-Misriyyah** (دار الإفتاء المصرية) — the country's official fatwa body, and the source many people cite when they want an "official" prayer time — publishes prayer times on its website. ESA (the Egyptian General Authority of Survey) also publishes them.

Two possibilities:

1. Dar al-Ifta computes prayer times itself, in which case its times are a genuine **second opinion** and any disagreement with ESA is meaningful.
2. Dar al-Ifta republishes ESA's numbers, in which case it is **not evidence of anything** beyond ESA, and its output can be used as corroboration of ESA's data but never as a check on ESA's method.

This report settles it. The answer is **2, unambiguously**, with a specific and testable mechanism.

---

## 1. How Dar al-Ifta serves the times

The prayer table is delivered by a small server-side fragment, not by a page render:

```
GET https://www.dar-alifta.org/ar/Partial/_TimePrayer?town=<city>
```

Properties worth knowing, all confirmed by direct request:

- **No session, cookie, viewstate or authentication.** A bare GET returns the table.
- **Today only.** Passing a `date=` parameter is silently ignored; the fragment always describes the current date.
- **One city per request**, selected by the `town` query parameter.
- **Unknown town falls back to Cairo** rather than erroring, so a bad parameter produces plausible-looking output — a trap for a harvester.
- The city list itself is a `<select>` with a hardcoded option list, and one of its entries is literally **`45792`** — a leaked database ID where a place name should be. That is a small but telling sign of a hand-maintained lookup table rather than a geodetic dataset.

Sample fragment content for a Cairo request (whitespace as served):

```
5 :5      6:37      11:46      2:36      4:55      6:17
```

Six times, no AM/PM markers, colons padded inconsistently.

---

## 2. Live comparison, 2026-12-07

ESA's calendar and Dar al-Ifta's fragment were queried for the same cities on the same day.

| City | Values compared | Identical | Different |
|---|---:|---:|---:|
| القاهرة (Cairo) | 6 | 6 | 0 |
| الأسكندرية (Alexandria) | 6 | 6 | 0 |
| أسوان (Aswan) | 6 | 6 | 0 |
| الأقصر (Luxor) | 6 | 6 | 0 |
| **Total** | **24** | **24** | **0** |

Every value, every city. Not "within a minute" — **identical**.

---

## 3. Historical comparison, 2025-04 → 2026-11

A single day proves nothing; a shared upstream could drift, or a copy could go stale. So the fragment was harvested from the Internet Archive across its whole available history.

Method: `scripts/dar_wayback_discover.mjs` lists snapshots of the prayer page, `dar_wayback_harvest.mjs` requests each one through the Wayback Machine with `id_` (raw, un-rewritten) delivery, parses the six times, and `--compare` joins each against the ESA archive row for that date and city.

**Result: 20 snapshots, spanning 2025-04 to 2026-11 → 20 identical, 0 differing.** Stored at `data/dar_wayback.json`.

Sixteen months, no drift, no stale copy, no divergence. A separately maintained computation would not stay bit-identical to another organisation's output across sixteen months, including a DST change and a leap-year boundary.

---

## 4. Why people think the two disagree

Three concrete presentation bugs on Dar al-Ifta's side create the *impression* of difference while the numbers agree. All three were reproduced.

**(1) Dhuhr is printed with a PM marker.** The full-page render shows Cairo's Dhuhr as `11:46 م` — 11:46 **PM** — where it should be `11:46 ص` (AM). Anyone reading the page sees an obviously impossible noon prayer, and reasonably concludes the source is different or broken.

**(2) The fragment omits the markers entirely.** `_TimePrayer` returns `5 :5`, `2:36` — no `ص`/`م` at all. A consumer that assumes PM gets Asr at 02:36 and Maghrib at 04:55, i.e. a table shifted by twelve hours in four places. This is the most common way a downstream app ends up "disagreeing with ESA" while using ESA's numbers.

**(3) The "next prayer" highlight is wrong from noon onward.** The page's `highlightNextPrayer()` compares against a hardcoded `{asr: hour 2}` in what is otherwise a 24-hour comparison. So from midday the highlight points at the wrong row. It is cosmetic, but it makes the table *look* internally inconsistent, which invites the conclusion that the times themselves are unreliable.

None of the three is an astronomical disagreement. All three are display logic.

---

## 5. Verdict

> **Dar al-Ifta al-Misriyyah republishes ESA's prayer times. It is a mirror, not a second computation.**

Consequences, stated carefully:

- **As corroboration:** Dar al-Ifta's output is independent *evidence about ESA's data* — it confirms that ESA has served the same numbers continuously since at least 2025-04, from a second host, through a second code path. That is genuinely useful for the archive's integrity case.
- **As a check on ESA's method:** it is worth **nothing**. A mirror cannot disagree with its source, so agreement tells you nothing about whether the method is right.
- **As an authority:** citing Dar al-Ifta as an independent confirmation of ESA's times is a category error, even though the numbers are correct. It is the same number, twice.
- **As a fallback data source:** it is unusable for history — the endpoint serves today only, and the Wayback coverage is sparse (20 snapshots over 16 months).

---

## 6. Reproduction

```bash
cd scripts
node dar_wayback_harvest.mjs --compare   # 20 snapshots vs the archive: 20 identical, 0 differ
```

The live endpoint can be checked by hand in one request:

```bash
curl "https://www.dar-alifta.org/ar/Partial/_TimePrayer?town=%D8%A7%D9%84%D9%82%D8%A7%D9%87%D8%B1%D8%A9"
```

and compared against `https://www.esa.gov.eg/praytimes.aspx` for the same day.

---

## 7. One-line summary

Twenty-four values on one day, twenty snapshots over sixteen months, zero differences, plus three display bugs on the republisher's side — **one source, one buggy mirror.**
