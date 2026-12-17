---
id: QWEN-001
date: 2026-12-18
status: proposed
claim: >
  The printed documentary record states ESA's Fajr angle as 19 degrees in 1975
  and 19.5 degrees in 2015 and 2017, with Isha at 17.5 degrees in all three;
  the 19.5/17.5 attribution rests on secondary convention censuses, and none of
  the Authority's three saved own-site pages contains any parameter statement.
kind: measurement
touches: Fajr,Isha,Maghrib,rounding,horizon | 1975,2015,2017
script: collab/qwen/scripts/q1_extract_sources.py
output: collab/qwen/out/q1_source_hits.json
values: 3
exact_pct: null
pm1_pct: null
---

## Claim

A dated, page-cited timeline of what the documents *state* (not what anyone
computes). Headline: **Fajr 19° (1975) → 19.5° (2015, 2017); Isha 17.5°
throughout.** The modern 19.5/17.5 pair is carried by secondary convention
tables, not by any statement on the Authority's own saved pages.

## Evidence

All numbers below are produced by `collab/qwen/scripts/q1_extract_sources.py`
(outputs `out/q1_source_hits.json`, `out/bolbol_text.txt`,
`out/mohamoud_2017_text.txt`, `out/esa_html_hits.json`,
`out/ocr_companion_hits.json`), `q1_mohamoud_table.py`
(`out/mohamoud_p8_lines.json`) and `q1_bolbol_diffs.py`
(`out/bolbol_validation_diffs.json`). No prayer time is computed anywhere.

### Measurement — what each document states

| Year | Document (file) | Locus | Stated parameter |
|---|---|---|---|
| 1975 | Hussein Kamal al-Din, *Ta'yin mawaqit al-salat…*, Majallat al-Buhuth al-Islamiyya (`some resources/تعيين…مصر.pdf`; OCR aid `…_text.md`, char offset 41783) | prose on Fajr/shafaq constant k | general k=18°; **Egyptian results: k=17.5° for shafaq (Isha), k=19° for Fajr**; notes both vary seasonally |
| 1975 | same file, preceding sentence | prose on precaution | customary **+5 min to Maghrib, −5 min from sunrise** "للتمكين للوقت" (precaution) |
| 2015 | Saad Zaki Bolbol (Benha), `Saad Zaki Bolbol_prayer times.docx` / `_pdf.pdf` | Table (1) "Several conventions…", row *Egyptian General Authority of Survey* | **Fajr 19.5°, Isha 17.5°** |
| 2015 | same | prose, Asr section | "the calculation mentioned in the table above are **not accurate** relative to the calculations of the Egyptian Surveying Authority (ESA) published every year in the calendar" |
| 2015 | same | Application, Cairo 20 Apr 2015 | coordinates used: **φ=30°03′N, λ=31°14′E**, δ=11°19′51.1″; Fajr/Isha computed at **18°** |
| 2017 | mohamoud, *Middle-East J. Sci. Res.* 25(8):1662–1663 (`mohamoud_2017.pdf`) | **p.8, Table 1.0**, row *Egyptian General Authority of Survey* | **Fajr 19.5°, Isha 17.5°** |
| 2017 | same | p.8, sunrise equation | horizon term **sin(0.833°)**; Asr factor **1** (Hanafi 2) |
| n.d. | Authority's own pages, `الهيئة المصرية العامة للمساحة.html` / `2.html` / `3.html` | whole raw file | **0** occurrences of زاوية / درجة / ١٩ / ١٧ / 19.5 / 17.5 / احتياط / تقريب / الفجر / العشاء |

mohamoud p.8 Table 1.0, reconstructed from word positions (q1_mohamoud_table.py):
MWL 18/17 · ISNA 15/15 · **ESA 19.5/17.5** · Umm al-Qura 18.5 / 90 min (120 in
Ramadan) · Karachi 18/18 · Tehran 17.5 / undefined · Qom (Leva) 16/14.

Bolbol Table (1) agrees on ESA 19.5/17.5 but lists **Umm al-Qura Fajr = 19°**
(vs mohamoud's 18.5°) — so the two censuses are **not verbatim copies** of one
another, yet both are secondary lists; neither cites an ESA primary source for
the angles in the extracted text.

### Measurement — Bolbol's ESA-validation table, re-checked

`q1_bolbol_diffs.py` recomputes each stated difference from the paper's own
ESA-time and computed-time columns (clock subtraction only):

| Prayer | ESA | Computed | Paper's diff | Recomputed | Consistent |
|---|---|---|---|---|---|
| Dhuhr | 11:54:00 | 11:54:04.49 | 4.49 s | 4.49 s | yes |
| Sunrise | 05:23:00 | 05:27:26.85 | 4 m 26.85 s | 266.85 s | yes |
| **Sunset** | **18:25:00** | **18:20:42.13** | **5 m 42.13 s** | **−257.87 s** | **NO** |
| Asr | 15:30:00 | 15:46:46.68 | 16 m 46.68 s | 1006.68 s | yes |
| Fajr | 03:51:00 | 03:59:19.66 | 8 m 19.66 s | 499.66 s | yes |
| Isha | 19:47:00 | 19:48:49.32 | 1 m 49.32 s | 109.32 s | yes |

The sunset row is wrong in **magnitude and sign**: ESA's printed sunset is
~4 m 18 s **later** than the paper's geometric sunset, not 5 m 42 s earlier.

### Interpretation (marked separate, per S1)

- The Fajr angle **changed** from the 19° stated in 1975 to the 19.5° carried by
  the 2015/2017 censuses and the judge's modern fit (~19.51°). Isha 17.5° is
  stable across ~50 years of document.
- The 1975 +5/−5 min Maghrib/sunrise precaution and the Bolbol sunset example
  (ESA later than geometric by ~4 min) are documentary hints of a historical
  Maghrib margin; whether it survives in the modern served values is a question
  for the numerical agents, not settled here.
- The "independent outside witnesses" naming 19.5/17.5 are **secondary convention
  censuses**, not measurements of ESA and not ESA's own statement. The three
  saved ESA pages carry no parameters at all (they do not even contain the words
  الفجر/العشاء, so they are not the prayer-table page).

### OCR reliability note (1975 source)

The 1975 PDF is scanned; I read its PaddleOCR companion as a **search aid** and
cite the passage by file + character offset + exact Arabic quote. The same OCR
file writes **١٩,٥** four times and **١٧,٥** five times elsewhere (tables), and
bare **١٩** twenty times — so the prose "ك = ( جـ ١٩ )" for Fajr is genuinely 19,
not a dropped ",٥". Page-image confirmation is the falsification step below; I
have no vision channel in this environment and flag that honestly.

## How to falsify this

1. Open the 1975 PDF at the page containing the quoted passage and show the
   Fajr constant reads **١٩,٥** (19.5), not ١٩ — that would erase the "changed
   parameter" claim.
2. Produce any ESA primary document (own site prayer-page, official booklet,
   the Facebook announcements) that **states** 19.5/17.5 — that would upgrade
   the attribution from secondary to primary.
3. Show Bolbol or mohamoud cites ESA directly for the angles, or that the two
   tables are word-for-word identical — either would change the
   "independent-witness" reading.

## What would change in the canonical record if this is right

- FINDINGS.md line ~15 ("the standard Egyptian method (Fajr 19.5°, Isha 17.5°,
  …)") should be qualified: **19.5° is the modern value; a 1975 Egyptian source
  states 19°**, so the angle is documented to have changed, and Isha 17.5° is
  the long-stable one.
- Any sentence treating the 19.5/17.5 pair as corroborated by independent
  outside authorities should be downgraded to "secondary convention censuses;
  no ESA primary parameter statement found in the saved own-site pages."
- The Bolbol sunset-row arithmetic error is a small documentary-defect note on
  the reliability of the one peer-reviewed description of the convention.
