# `sources/` — material from outside the repository

Everything in this folder came from outside the project. It is **input**, not
evidence: nothing here is a result of our analysis. Results live in `data/` and
the argument lives in `FINDINGS.md`.

The rule for this folder is one sentence: **a source is filed under what it is,
and named for who made it and when — never for what we concluded from it.**
A file called `final_angles.pdf` is unusable in six months; `1975-hussein-
kamal-al-din-majallat.pdf` is usable forever.

Each collection has its own `README.md` carrying what a future reader needs and
cannot recover from the file itself: where it came from, when it was captured,
what it is cited for, and what it cannot support.

| Folder | What it holds | Read it for |
|---|---|---|
| `esa-2027-table/` | The Authority's own 2027 calendar, as PDF and XLSX | Forward-validation data. It was excluded from numerical parameter fitting but consulted once for D-030 Asr method selection; it is not an untouched blind test (§12). |
| `accurate-times-5.7/` | Eight screenshots of the Accurate Times 5.7 settings screens | The only source whose *parameters* we can read rather than infer (§20.6) |
| `esa-facebook/` | Two prayer cards published by ESA on Facebook | The two out-of-sample checks that are not the PDF (2024-12-31, 2026-12-14) |
| `esa-press-pages/` | Three HTML captures of ESA's print-sector pages | The closed lead: proof that printing and calculation are different sectors (§13.4.1) |
| `literature/` | The peer-reviewed and traditional material, plus OCR derivatives | The documentary trail: what the Authority and its critics have *said* (§16, §20) |

## What is deliberately *not* here

- **Harvested web pages.** Those are a cache, not evidence; `data/raw/` is
  gitignored and re-fetchable with `harvest_esa.mjs --from X --to Y`.
- **The 1447 Ramadan sheets.** 224 MB of camera output; the reading copy is
  tracked at `data/scan/1447/` and the originals stay off-repo. See `.gitignore`.
- **Our own derived tables.** `data/` holds those.

## Adding something new

1. Put it in the collection that matches what it *is*, not which section cites it.
2. Name it `<year>-<author-or-publisher>-<subject>.<ext>`; keep the original
   Arabic filename only when the filename *is* the identification.
3. Add one row to that collection's `README.md`: origin, capture date, what it is
   cited for, and the one thing it must not be used to support.
4. If it is a scan with no text layer, file the OCR output beside it under
   `<collection>/ocr/` and say which engine produced it. Never silently replace
   an original with its OCR text.
