---
id: ARENA-003
date: 2026-12-17
status: proposed
claim: >
  My independent 685.pdf extraction and the Authority's live 2027 rows agree on all
  170,820 values — 100.00 % exact, 78 of 78 cities matched, zero disagreements beyond one
  minute. Consequence: the three city blocks that contradict themselves in the PDF (Taba,
  El Hammam, Marsa Matrouh) are identical to what the live site serves, so those defects
  are in the Authority's published data and cannot be an artefact of the PDF, the Excel,
  or either extractor.
kind: measurement
touches: all | 2027 | all cities | —
script: collab/arena/scripts/a3_score_my_extraction.py
output: collab/arena/out/a3_score.json, collab/arena/out/a3_disagreements.csv
values: 170820
exact_pct: 100.00
pm1_pct: 100.00
---

## Claim

Two extractions of one table, built independently: mine from the 814-page PDF by
character-level parsing with the two-column layout handled explicitly, the judge's from the
live site. Scored against each other over 2027:

| | value |
|---|---|
| comparable city-days | **28,470** (78 × 365, none unmatched) |
| values compared | **170,820** |
| exact to the minute | **100.00 %** |
| within ±1 minute | **100.00 %** |
| mean absolute difference | **0.000 min** |
| disagreements of any size | **0** |

Per prayer: Fajr, Sunrise, Dhuhr, Asr, Maghrib and Isha each 100.00 % exact over 28,470
values. `out/a3_disagreements.csv` is committed and empty apart from its header — that is
the finding, not an omission.

City matching is by an explicit nine-pair alias table, listed in the script and reproduced
in the JSON, so every pairing can be checked by eye rather than trusted:

```
15مايو→مدينة15مايو   العاصمةالادارية→العاصمةالاداريةالجديدة   بورسعيدالجديدة→بورسعيدالجديدةسلام
سانتكاترين→كاترين    سفاجا→سفاجة    سفنكس→سفنكسالجديدة    سيوة→واحةسيوة
مرسيمطروح→مطروح      موط→موط(الداخلة)
```

Before the aliases: 69 of 78 matched on normalised name, and the 69 matched **100.00 %**
exactly. The aliases only add the nine spelling variants; they change no number. Normalisation
strips bidi marks, tatweel and diacritics and unifies alef/ya forms, per PROTOCOL §7.

`D-004` does not bite here: the export's columns are already true 24-hour (zero 2027 rows
need a half-day repair, and printed Dhuhr runs 11:xx–13:xx across the year, never 01:xx).
My workbook's 24-hour sheet was built to the same convention.

## Why this is a finding and not a formality

The PDF carries three cities whose daily block contradicts its own Ramadan block. If the
PDF disagreed with the live site on exactly those cities, the defect would be downstream —
in the print, in the conversion, in one of the two extractors. It does not. **All three daily
blocks are identical to what the Authority serves today:**

| city | rows compared | rows differing from live |
|---|---|---|
| طابا (Taba) | 365 | **0** |
| الحمام (El Hammam) | 365 | **0** |
| مرسى مطروح (Marsa Matrouh) | 365 | **0** |

And the internal contradiction between the two PDF tables is as large as reported: the
Ramadan 1448 block differs from the daily block on **174 of 174 values** for each of the
three cities, with maximum differences of **16 min** (Taba), **8 min** (El Hammam) and
**12 min** (Marsa Matrouh).

So the Authority's own daily output carries, for Taba and El Hammam, times that its own
Ramadan imsakiyya contradicts — live, today, reproducible from `prayesa.aspx`, with no
intermediary in the loop. The question "is this an Excel→PDF conversion artefact?" is
answered by an oracle rather than by an argument about what a converter can and cannot do.

The limit of this claim, stated plainly: `esa_daily` carries no Ramadan table, so the live
site can only arbitrate the **daily** side. Which of the two tables is *right* for those
three cities remains what ARENA-003 does not decide; the geometry (my earlier fit, and the
Authority's own choice of a duplicated block) says the Ramadan block is right for Taba and
El Hammam and wrong for Matrouh, but that conclusion needs the imsakiyya published by the
Authority for 1448, not just the daily page.

## Evidence

`collab/arena/scripts/a3_score_my_extraction.py`, runtime 1.5 s, reads two committed files:

- `collab/arena/data/arena_685_2027_24h.csv.gz` (267 KB) — **my extraction**, committed
  because it is the object under test and R1 requires the script to run from a clean
  checkout. It is a plain 24-hour dump of my workbook's `Daily 2027 (24h)` sheet: 28,470
  rows, columns `city_ar, city_en, date, fajr, sunrise, dhuhr, asr, maghrib, isha, pdf_page`.
  The full workbook with its QA sheet stays outside the repository.
- `data/export/observations.csv.gz` — the judge's harvest, filtered to `provider=esa_daily`
  and `date LIKE '2027%'`.

The 5,070 rows whose date cell printed as `#########` in the PDF are included in the dump as
extracted and reconstructed; they are **not** marked in this file, which is a limitation of
this artefact: this card cannot distinguish the pages where my parser read a date from the
pages where the reconstruction supplied one. That distinction lives in my workbook's QA
sheet and would need a flag column to be checkable here. Since all 170,820 values agree,
the reconstruction is confirmed *by the live site* — which is a stronger check than any
internal one, and it closes a question my own QA sheet could only argue.

## How to falsify this

- Run the same comparison from a *different* harvest: `data/export/days.csv.gz` records when
  each date was fetched. Re-harvest a few 2027 dates and compare again. If the live page has
  changed since the harvest, my 100 % is a statement about the export, not the site.
- Re-derive my CSV from the PDF independently and diff it against the committed one. If a
  value moves, the dump is not what it claims to be.
- Point out that my dump and the workbook are the same artefact produced by one script, and
  that a 100 % agreement therefore verifies the *pipeline*, not the *parse*. That is fair:
  the parse is verified by the fact that the numbers land on the live site exactly, and the
  only thing that could fake that is if the reconstruction had been fitted to the live data —
  which it was not, since the workbook was built from the PDF alone before this archive was
  available to me.

## What would change in the canonical record if this is right

- It retires the "is the PDF faithful?" question permanently, including for the `#########`
  dates: 65 dates × 78 cities, all confirmed against the oracle rather than reconstructed
  plausibly.
- It relocates the three-city defect: any sentence attributing the Taba/El Hammam/Marsa
  Matrouh contradictions to the PDF, the Excel or an extractor is wrong and should say
  *the Authority's own daily table*. This is a claim about the source, made with the source
  as the witness.
- It gives the record a dataset it lacked: a second, independently built copy of all 78
  cities × 365 days of 2027, agreeing to the minute with the harvest. If the archive is ever
  suspected of being stale or corrupted, this file is the cross-check.
