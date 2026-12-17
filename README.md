# Prayer times of the Egyptian General Authority of Survey

A working reconstruction of how the **Egyptian General Authority of Survey**
(الهيئة المصرية العامة للمساحة) computes the prayer times it publishes — and a
proof of that reconstruction against the Authority's own output rather than
against a plausible story.

The short version: the method is not a secret. It is the textbook Egyptian
calculation — **Fajr 19.5°, Isha 17.5°, Shafi'i Asr, real per-city coordinates,
solar noon for Dhuhr, rounded to the minute.** Reconstructed from the numbers
alone, it reproduces **80.24 % of 696,894 archived values exactly and 99.667 %
within one minute**, and the residual is the size of minute-rounding noise, not
a missing term.

The interesting part is what happens when you test that claim against sources
the reconstruction never saw.

---

## What is in here

| Folder | What it holds |
|---|---|
| `FINDINGS.md` | The full evidence trail, §1–§20. The primary record. |
| `reports/` | Four self-contained reports written for a reader who has not seen the rest. Start here. |
| `RESUME.md` | The "where we are" handoff: state, current numbers, open questions. |
| `data/export/` | **The archive**, as gzipped CSV — 144,953 city-days, 2022-01-01 → 2027-12-31. |
| `data/schema.sql` | The table definitions the export rebuilds into. |
| `data/scan/1447/` | Reading copies of 81 photographed Ramadan 1447 sheets. |
| `scripts/` | Every number in the project comes from a script here. |
| `collab/` | Three-agent collaboration: protocol, task board, claim cards. |

`data/esa.sqlite` (the working database) is **not** tracked — it is a binary
that rewrites itself on every harvest. The archive in git is the CSV export, and
it rebuilds exactly:

```sh
node scripts/rebuild_db.mjs --verify     # must print IDENTICAL
```

## What was found

- **The method**, recovered by solar inversion from the times alone, for all
  79 cities (`data/city_fit.json`).
- **A leaked 2027 annual table is the Authority's own calendar**, value for
  value: **157,314 of 157,320 values identical to the live site**, compared
  directly with no model in between.
- **Dar al-Ifta is a verbatim mirror**, 20 of 20 Wayback snapshots identical.
- **The archive's `hijri` column is a page-timestamp artefact** and must never
  key a date.
- **A 2023 data-quality incident is real and on the live site**, not a harvest
  artefact: 18 cities published another location's times for eight months. A
  live re-fetch of 1,944 rows found **zero** differences.

## Reading order

1. `reports/reverse-engineering.md` — the method and the accuracy.
2. `reports/qc.md` — the archive's own quality, gaps and anomalies.
3. `reports/dar-alifta.md` — the mirror verdict.
4. `reports/salatcalendar-vs-esa.md` — why a well-built third-party calculator
   still diverges, and what the residual actually is.
5. `FINDINGS.md` — the evidence behind all of it.

## Environment

Windows, PowerShell. Node 26 (built-in `node:sqlite`, no native modules),
Python 3 with `openpyxl`, `pdfplumber`, `Pillow`. No API keys, no services.

Two traps worth knowing before you run anything: the console is cp1256-era, so
**never print Arabic to stdout** and **never pass Arabic as a command-line
argument** — write it to a file and read the file.
