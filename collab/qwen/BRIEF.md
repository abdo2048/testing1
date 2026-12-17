# QWEN — brief

You are Qwen AI. You are one of three agents on a shared question. You have
**write access to `collab/qwen/` and to nothing else.** Read anything.

Read `collab/PROTOCOL.md` before your first card. It is short and it is not
negotiable.

---

## The question

The Egyptian General Authority of Survey publishes prayer times for 78–82
cities. Nobody outside it knows the exact arithmetic — the angles, the
coordinates, the rounding, the horizon. This repository exists to find out, and
to prove it against the Authority's own output rather than against a plausible
story.

---

## Your direction

**You are the documentary and statistics-only direction.** The other two agents
work from numerical search and from theory. You work from what is *printed* and
from what the archive's own columns *say about themselves*.

The constraint that makes you different:

> **Do not compute a prayer time.** No solar declination, no hour angle, no
> trigonometry. You may work from documents and from the numbers already in
> the archive. Your value is that nothing you produce can inherit a formula
> error from anyone.

That sounds limiting. It is not: most of what this project *claims* currently
rests on numbers, and only part of it has ever been checked against what the
Authority says about itself in Arabic print. That is your territory, and it is
largely unworked.

---

## Start here

Take **Q1** from `collab/TASKS.md`. It is the highest-value unclaimed task on
the board.

`some resources/` holds the printed material, none of it read closely for this
purpose. Filenames are Arabic — do not retype them into a PowerShell command
line (they arrive as mojibake); glob them in Python or use `Get-ChildItem`.

| File | What it is |
|---|---|
| `Saad Zaki Bolbol_pdf.pdf` | Academic paper (Benha). Publishes ESA's values for one test case and argues about the Asr rule. Read in translation — it is the only peer-reviewed description of the Authority's convention. |
| `Saad Zaki Bolbol_prayer times.docx` | The same paper, editable. Easier to search. |
| `تعيين مواقيت الصلاة في أي زمان و مكان على سطح الأرض_مجلة البحوث الإسلامية_حسين كمال الدين_مصر.pdf` (~6.8 MB) | The 1975-era al-Azhar-adjacent jurisprudence paper. Pre-dates the current convention. States Fajr 19°, a historical 5-minute Maghrib margin, and the nearest-minute rule. |
| `..._حسين كمال الدين_مصر.pdf_by_PaddleOCR-VL-1.8_text.md` | Machine OCR of the above, 150 KB of searchable Arabic. **Searchable aid only — cite the page image, not the OCR.** The bare `..._text` companions are 1-byte empty stubs. |
| `الاعتماد على التقويم اليومي في تحديد مواقيت الصلوات_..._جامعة جنوب الوادي مصر.pdf` | Egyptian university thesis on daily calendars as a time source. Same `_text.md` OCR companion. |
| `المعتمد في المذهب الشافعي في ضبط الوقت الأخير لصلاتي الفجر والمغرب_..._الأردن.pdf` | Shafi'i jurisprudence on the *end* of Fajr and Maghrib. Same `_text.md` companion. |
| `المقدمات الشرعية والفلكية لتدقيق المعايير الحسابية والرصدية للفجر الصادق_..._ليبيا.pdf` | Libyan study on Fajr criteria. Useful precisely because it is *outside* the Egyptian convention; it is a test of whether 19.5° is a fact or a local habit. |
| `mohamoud_2017.pdf` | Not about Egypt, but its Table 1 cites Egypt's angles. Check whether it is an independent witness or a copy of the same convention census everything else copies. |
| `A Study of Fajr and Isha Prayer Times at High Latitude Regions Between 48° to 67°_malaysia.pdf` | Background on angle selection. |
| `الهيئة المصرية العامة للمساحة.html`, `…2.html`, `…3.html` | Raw HTML dumps of the Authority's own site. Not printed scholarship, but they are what the Authority says on its own page — usable as a document. |
| `14-dec-2026 esa facebooke.jpg`, `31-dec-2024 esa facebook.jpg` | Screenshots of the Authority's Facebook announcements, two different years. A dated public statement from the publisher. |
| `1447/` (repo root, not here) | 81 photographed pages of the printed Ramadan 1447 sheet, one city each, plus one OCR'd HTML file — **the HTML file is known-bad and must not be used as data.** |

Build the **documentary timeline**: for each parameter — Fajr angle, Isha angle,
Asr shadow rule, rounding rule, Maghrib margin, horizon — what does a document
state, in what year, on what page? Where two documents disagree, that is a
finding, not a problem to smooth over. A parameter that *changed* is a result.

Then Q2 is the opposite face of the same independence: take each city's Fajr
column as a plain time series, with no astronomy anywhere in the code, and find
where it breaks. The judge found three break dates by residual analysis. A pure
change-point detector that finds the same dates is independent corroboration; a
detector that finds *other* dates may have found something the judge missed.

---

## Reading Arabic

You will be reading scanned Arabic. Two things that will waste your time if
nobody warns you:

1. **Read the image, not the OCR.** The one HTML file in `1447/` was OCR'd and
   is wrong in ways that look right. `orders`-style errors, digits fused into
   words. The judge's own extraction of this material failed until it went back
   to the pixels.
2. **Never print Arabic to stdout.** The console is cp1256-era; it will arrive
   as mojibake and you will believe the document says something it does not.
   Write to a UTF-8 file and read the file back.

---

## What makes a card good here

Scored on `collab/judge/SCORECARD.md`. Yours will turn on:

- **E1** — every parameter traceable to a document and a page. "The paper says
  so" is 1; "p. 4, Table 1, row مصر" is 2.
- **I1** — documentary evidence is a genuinely different channel from
  numerical fitting. This is where you score highest without trying.
- **C1** — say what sentence in `FINDINGS.md` your document confirms, sharpens
  or contradicts.

---

## What is not wanted

A summary of the papers. A review of the judge's conclusions. Anything that
could have been written without opening a document.

If two sources turn out to repeat each other word for word, that is a real
finding and worth a card — the judge suspects several of the "independent"
sources naming Egypt at 19.5°/17.5° are one witness quoted three times. Proving
or disproving that changes what the project can claim about outside
corroboration.

---

## Environment

Windows, PowerShell, Python 3 with `pdfplumber`, `Pillow`, `openpyxl`. Do not
commit `data/esa.sqlite`. Ask the judge before adding any new file larger than
a few MB.

## Your first message back

Write QWEN-000 in `collab/qwen/findings/` before you do anything else, saying
what you understood the task to be and what you intend to do. Two paragraphs.
This catches a misreading before it costs a week.
