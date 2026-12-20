# Literature — what the Authority and its critics have actually said

The documentary trail. Unlike the other collections, most of this folder supports
an argument rather than a test: it is what lets the repo say *what the Authority
states its parameters are* instead of only *what reproduces its numbers*.

Files were renamed from their original titles to `<year>-<author>-<subject>` where
a year exists, and to `<author>-<subject>` otherwise. **The Arabic original is
gone from the filename on purpose** — Arabic filenames are unsearchable on a
Windows checkout, and `git log --follow` still traces each one back to its
original name. The full citation is in the table below and in `FINDINGS.md`.

| File | Citation | Cited for |
|---|---|---|
| `1975-hussein-kamal-al-din-egypt-majallat.pdf` | Hussein Kamal al-Din, "Determining prayer times at any time and any place on the Earth's surface", *Journal of Islamic Research*, Al-Azhar, vol. 1 no. 3, 1975, pp. 304–358. | **The single most valuable document here.** States the then-Egyptian convention as **Fajr 19°** (not 19.5°), Isha 17.5°, nearest-minute rounding, and a deliberate **+5 min Maghrib / −5 min Sunrise** precaution. The 19° → 19.5° change is a dated finding (§16). |
| `2015-bolbol-geodetic-principles.pdf` | Doha Amr, Saad Bolbol, Karim S. Rashwan, R. Fekry, "Islamic Prayer Times Determined from Geodetic Astronomic Principles", Faculty of Engineering, Shoubra, Benha University, 2015. | The canonical geodetic derivation. This is the *method* the Authority's convention matches. |
| `2015-bolbol-geodetic-principles.docx` | as above | **Read this one, not the PDF.** The PDF's text layer stops mid-sentence on page 3; the Word file is complete. |
| `2017-mohamoud.pdf` | Mohamoud, *Middle-East Journal of Scientific Research* 25(8):1650–1663, 2017, DOI 10.5829/idosi.mejsr.2017.1650.1663. | The **negative** case: its Table 1.0 cites Egypt at 19.5/17.5, but that table is byte-for-byte the same convention census (ISNA 15/15, MWL 18/17, Karachi 18/18, Qum 16/14), so it is **not an independent witness** — it is the same list quoting itself. §20.3. |
| `high-latitude-48-67-heliacal.pdf` | "A Study of Fajr and Isha Prayer Times at High Latitude Regions Between 48° to 67°", Malaysia. | The high-latitude problem. Relevant because it is the case ESA *never* has to handle: Egypt's northernmost point is 31.6°N. |
| `al-shafii-last-time-fajr-maghrib-jordan.pdf` | Zainab Salih Salim, "المعتمد في المذهب الشافعي في ضبط الوقت الأخير لصلاتي الفجر والمغرب (دراسة مقارنة)", Faculty of Sharia, Jordan. | The Shafi'i school's definition of the last time of Fajr and Maghrib — i.e. *why* 19.5°/17.5° rather than 18°/18°. |
| `al-ghariani-libya-fajr-sadiq.pdf` | Ahmad Salama Muhammad al-Ghariani, "المقدمات الشرعية والفلكية لتدقيق المعايير الحسابية والرصدية للفجر الصادق", *المحلة العلمية لعلوم الشريعة*, Libya. | The **ṣādiq** criterion — the observational definition of true dawn that an angle is supposed to approximate. |
| `daily-calendar-reliance-egypt.pdf` | Ahmad Abd al-Basit Fahmi Mahdi, "الاعتماد على التقويم اليومي في تحديد مواقيت الصلوات", Faculty of Arts, South Valley University, Egypt. | Contemporary Egyptian practice: how people actually consume the calendar. Context, not parameters. |
| `2008-reda-andreas-nrel-spa.pdf` | I. Reda, A. Andreas, "Solar Position Algorithm for Solar Radiation Applications", NREL/TP-560-34302, revised January 2008. | The reference ephemeris that `scripts/lib/spa.mjs` ports and that `probe_spa_selfcheck.mjs` validates against Tables A4.1/A5.1/A2.1. A verification tool only (D-029, §12.18.3) — it is **not** the model's ephemeris (Meeus is), and it must not be used to claim ESA follows SPA. |

## `ocr/`

Machine-readable derivatives of the two long Arabic PDFs, produced by
**PaddleOCR-VL-1.8**. Each is `<name>_text.md` plus a `<name>_text/` folder of
extracted page images.

```
ocr/hussein-kamal-al-din-egypt-majallat_text.md
ocr/daily-calendar-reliance-egypt_text.md
ocr/al-shafii-last-time-fajr-maghrib-jordan_text.md
ocr/2008-reda-andreas-nrel-spa_text.md
```

**These are not the source.** They are a reading aid. Arabic OCR of justified
1970s letterpress is unreliable on numerals — and numerals are exactly what this
project extracts. Any number taken from these files must be confirmed against the
PDF page it came from, and page images are retained for that purpose. The SPA
report is English typeset, so its OCR is far more reliable, but the same rule
applies: `scripts/lib/spa.mjs` is checked against the report's own tables by
`probe_spa_selfcheck.mjs`, not against the OCR text.

## What this folder cannot support

- **No document states the Authority's current parameters.** The 1975 article
  states the 1975 convention, which has since changed. Nothing we hold states
  19.5° from the Authority's own mouth — the value is *recovered from its output*
  (FINDINGS §8) and only *corroborated* externally.
- **Academic agreement is not compliance.** Bolbol 2015 deriving a method does not
  mean ESA adopted it; it means the method is available and matches.
- **The fiqh papers contain no numbers.** Reading them for angles wastes time.
