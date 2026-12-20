# Why data/esa.sqlite is not in git

`data/esa.sqlite` is the working database: 146,669 city-days across 2,191 dates
and 6 harvest runs, 59 MB, and it rewrites itself on every harvest. Committing
it would mean a 59 MB binary in every clone and a diff nobody can read on every
change.

What git tracks instead:

| File | Size | What it is |
|---|---|---|
| `data/export/observations.csv.gz` | 2.9 MB | All 146,669 rows, 15 columns, UTF-8 CSV gzipped. |
| `data/export/days.csv.gz` | 22 KB | The fetch ledger: one row per calendar date fetched (2,191). |
| `data/export/runs.csv.gz` | <1 KB | Harvest runs and their stats (6). |
| `data/export/observations.sha256` | <1 KB | Observations / model-input digest (the six prayer-time columns of every row), compared by `--verify` when no live database exists (CI, fresh clone). Refreshed by `sync_db_export.mjs`. |
| `data/schema.sql` | <1 KB | Table definitions, index included. |

That is 8.4 MB → 2.9 MB of gzipped text, and it is a **lossless** round trip.
Verify it yourself:

```sh
node scripts/sync_db_export.mjs    # write the export from the live database
node scripts/rebuild_db.mjs --verify
#   observations   146669 rows
#   days             2191 rows
#   runs                6 rows
#   live    <sha256>
#   rebuilt <sha256>
#   IDENTICAL
```

`--verify` builds a throwaway database from the export and compares a SHA-256
digest of the six time columns of every row against the live file. If the
export is stale the script exits non-zero and says so. On a machine without the
live database it compares against `data/export/observations.sha256` instead;
`node scripts/rebuild_db.mjs --write-digest` refreshes that file from the live
database if you ever need to rebuild it by hand.

That digest covers exactly the columns the calculations read (`date`,
`city_key`, and the six prayer times) — an **observations / model-input
digest**, not a full database-integrity checksum. It deliberately ignores the
`days` and `runs` ledgers and any other column, because those are harvesting
metadata rather than model inputs. A whole-archive checksum can be added later
if you also want to guarantee metadata and provenance reproducibility.

## Rebuilding from nothing

On a fresh clone there is no `data/esa.sqlite` at all. Build it:

```sh
node scripts/rebuild_db.mjs          # -> data/esa.sqlite, ~30 s
```

Then everything that reads the archive works unchanged, because it all opens
`data/esa.sqlite` by that path.

## If you need the raw HTML

`data/raw/` held one gzipped page per date — 2,191 files, 37 MB — and is not
tracked either. It is a cache, not evidence: every page is re-fetched from the
Authority's calendar postback, which still serves any date. The parsed result is
what the export contains. To regenerate:

```sh
node scripts/harvest_esa.mjs --from 2024-01 --to 2024-12
```

Harvesting is resume-safe, so an interrupted run picks up where it stopped.

## One caution

The export is a *derived* artifact. If you harvest new rows and then commit
without running `sync_db_export.mjs`, the repository will hold an older archive
than your disk does, and `--verify` will tell you so. That is the intended
behaviour — the failure is loud, not silent.
