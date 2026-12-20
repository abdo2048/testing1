# ESA Facebook prayer cards

Two prayer-time cards published by the Authority on its own Facebook page, saved
as screenshots. Neither is derived from `685.pdf`; they are independent
publications, which is what makes them useful.

| File | Published | Why it matters |
|---|---|---|
| `2024-12-31-esa-facebook.jpg` | 2024-12-31 | Inside the archive span. Scores **30/30 identical** — the card is a true positive control, not a test. |
| `2026-12-14-esa-facebook.jpg` | 2026-12-14 | **Five days past the archive end.** The first genuine out-of-sample test in the project: 27/30 exact, 30/30 within ±1 min. |

## What it cannot support

- **One card is one day.** §17 uses these to show the model generalises forward
  in time, not to fit anything. They are not in any scoring sample.
- **The dates on the card are not dates of calculation.** The card is a
  page-timestamped artefact; its Hijri companion line prints *today's* Hijri
  rather than the row's, which is the same defect that makes the archive's
  `hijri` column unusable (FINDINGS §17).
- **Do not crop the source.** `scripts/fb_card_crop.py` writes crops to a temp
  folder for reading; the tracked JPEGs are the original captures.

## Positioning

`scripts/fb_card_check.mjs` reads these against the reconstruction. The crops are
read by eye — the OCR is not trusted for two-line cards.
