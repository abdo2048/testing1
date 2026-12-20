# ESA press-sector pages

Three sibling pages captured from the Authority's website, originally reached by
following links out of `printingmain.aspx`. Saved as raw HTML so the text is not
re-fetched — the Authority's site is a stateful ASP.NET postback and the pages
are not stable.

| File | Original name |
|---|---|
| `esa-presses-1.html` | `الهيئة المصرية العامة للمساحة.html` |
| `esa-presses-2.html` | `الهيئة المصرية العامة للمساحة2.html` |
| `esa-presses-3.html` | `الهيئة المصرية العامة للمساحة3.html` |

## Why it is here: a negative result worth keeping

This was a live hypothesis — that the Authority publishes its calculation
parameters on a public page — and it was **closed as false** on 2026-12-14. All
three pages are content of the **presses sector** (قطاع المطابع): machine
inventories, printing history, directorate remit. **Zero prayer-time material.**

The by-product is a real finding (FINDINGS §13.4.1): printing is executed by a
separate sector from the geodesy/calendar directorate that computes the times.
That is *why* the printed and web calendars agree to the minute — same upstream
numbers, two downstream channels.

Keeping the captures is the point. A future reader who re-opens this question
should not have to re-fetch a page whose ASP.NET state may no longer resolve.

## What it cannot support

- **Nothing about the calculation.** No angles, no rounding rule, no coordinates.
- **Not evidence the Authority hides anything.** It shows three pages that turned
  out to be about presses. Absence of parameters here is not absence anywhere.

## Handling

These are 1.8–3.4 MB HTML captures and are marked `linguist-generated` in
`.gitattributes` only if under `data/scan/**` — they are not, so they do appear in
language statistics. Read `FINDINGS.md` §13.4.1 for the extracted text rather than
parsing the HTML again.
