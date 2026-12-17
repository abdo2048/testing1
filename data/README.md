# Why data/esa.sqlite is not in git

`data/esa.sqlite` is the working database: 144,953 city-days, 58 MB, and it
rewrites itself on every harvest. Committing it would mean a 58 MB binary in
every clone and a diff nobody can read on every change.

What git tracks instead:

| File | Size | What it is |
|---|---|---|
| `data/export/observations.csv.gz` | 2.8 MB | All 144,953 rows, 15 columns, UTF-8 CSV gzipped. |
| `data/export/days.csv.gz` | 22 KB | The fetch ledger: one row per calendar date fetched. |
| `data/export/runs.csv.gz` | <1 KB | Harvest runs and their stats. |
| `data/schema.sql` | <1 KB | Table definitions, index included. |

That is 8.4 MB → 2.8 MB of gzipped text, and it is a **lossless** round trip.
Verify it yourself:

```sh
node scripts/sync_db_export.mjs    # write the export from the live database
node scripts/rebuild_db.mjs --verify
#   observations   144953 rows
#   days             2169 rows
#   runs                5 rows
#   live    <sha256>
#   rebuilt <sha256>
#   IDENTICAL
```

`--verify` builds a throwaway database from the export and compares a SHA-256
digest of the eight identifying columns of every row against the live file. If
the export is stale the script exits non-zero and says so.

## Rebuilding from nothing

On a fresh clone there is no `data/esa.sqlite` at all. Build it:

```sh
node scripts/rebuild_db.mjs          # -> data/esa.sqlite, ~30 s
```

Then everything that reads the archive works unchanged, because it all opens
`data/esa.sqlite` by that path.

## If you need the raw HTML

`data/raw/` held one gzipped page per date — 2,169 files, 37 MB — and is not
tracked either. It is a cache, not evidence: every page is re-fetchable because
the Authority still serves any date through the calendar postback. The parsed
result is what the export contains. To regenerate:

```sh
node scripts/harvest_esa.mjs --from 2024-01 --to 2024-12
```

Harvesting is resume-safe, so an interrupted run picks up where it stopped.

## One caution

The export is a *derived* artifact. If you harvest new rows and then commit
without running `sync_db_export.mjs`, the repository will hold an older archive
than your disk does, and `--verify` will tell you so. That is the intended
behaviour — the failure is loud, not silent.
