# `data/scan/1447/` — reading copies, not the originals

81 photographs of the Authority's printed Ramadan 1447 sheet, one city per page,
taken at 2550×3579. The originals total **224 MB** and are **not in this
repository**; they live on the dataset owner's disk. What is here is a
derivative:

- greyscale (the page is grey text on white paper, so the colour channels carry
  only sensor noise),
- half linear resolution (1275×1789),
- JPEG, quality 85, progressive.

Measured over all 81 pages: **223.6 MB → 29.3 MB**, about an eighth of the
original. The table rules and the digits are wide enough that this is still
readable — the numbers survive, and that is the test that matters.

Regenerate the whole set with:

```sh
python scripts/compress_1447.py
```

`manifest.json` records, per file, the source name, both file sizes and both
pixel dimensions, so the derivative can always be traced back to a specific
original photograph.

## The rule that goes with these

A derivative is a **reading copy**. Any figure quoted in a claim card or in the
canonical record must be traceable to the original photograph, because the
original is where the provenance lives — it is the publisher's ink, at the
resolution it was printed at. If a dispute ever turns on a pixel, the answer is
the original, not this file.

## What the page contains

Eight columns of times plus the Ramadan day number and the weekday: **Fajr,
Shuruq, Dhuhr, Asr, Maghrib, Isha**, and — the reason these pages matter —
**Imsak and Suhoor**, which appear in no other table the Authority publishes.

The Cairo page was hand-read and validated against the archive: 174 of 174
values identical, and the margins are **Imsak = Fajr − 20 minutes** and
**Suhoor = Imsak − 120 minutes**. The workbook derived from the leaked 2027
table confirms both margins on all 2,262 rows across all 78 cities, so this is
national policy rather than a Cairo habit. See `FINDINGS.md` §14 and §19.7.

`القاهرة2_ocr.html` in the original folder is machine OCR of one page and is
**known-bad**. Never use it as data.
