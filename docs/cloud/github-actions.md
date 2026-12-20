# GitHub Actions

This is the surface that fits the repository's shape best. Not because it is
powerful — the job is CPU-only and finishes in minutes — but because it is the
only one that can **commit its own result and fail the build when a number
moves**. That turns "the numbers are still the numbers" from a habit into a
check.

The workflow is at [`.github/workflows/verify.yml`](../../.github/workflows/verify.yml).
Two jobs:

| Job | When | What it proves |
|---|---|---|
| `verify` | every push and pull request | the committed export reproduces the database, and the model still prints the recorded numbers |
| `harvest` | monthly, manual, or scheduled | new Authority data can be fetched and exported without breaking the archive |

---

## Why the verification job exists

The repository makes a specific factual claim, in public, in `README.md`:

> reproduces **89.25 % of the 696,894 values in the era-scored sample exactly
> and 99.82 % within one minute**

A claim like that decays silently. Someone edits `scripts/lib/sun.mjs` to "clean
it up", the number becomes 87.1, and the README is now a lie that nobody
notices. The `verify` job makes that edit fail before it merges.

It checks four things, in order, and each has a different failure meaning:

1. **The working database is built and `rebuild_db.mjs --verify` prints
   `IDENTICAL`.** The engine opens `data/esa.sqlite`, which is not tracked, so
   the job first materialises it with `rebuild_db.mjs --force`, then verifies
   that this just-built database reproduces the committed export byte-for-byte
   (a throwaway rebuild is compared against the live database and the committed
   `data/export/observations.sha256`). Failure here means the exported CSVs and
   the recorded digest have diverged, usually because someone harvested and
   committed without running `sync_db_export.mjs`.
2. **`eras_v2.mjs` prints the recorded numbers** (including the Asr noon-shadow
   line, D-030) — the method is unchanged. Failure here means the physics moved,
   which is a finding, not a build hiccup.
3. **`eras.mjs` still prints 80.24%** — the v1 baseline has not moved.
4. **`probe_spa_selfcheck.mjs --check` passes and the working tree is clean
   after the run** — the SPA port still matches the NREL reference tables, and
   the scripts are deterministic readers that must not write (the built
   `data/esa.sqlite` is gitignored, so a clean checkout stays clean). Failure
   here means a numerical regression or a script gained a side effect.

---

## Reading the failure you actually get

**`MISMATCH`** — the loud, intended failure described in `data/README.md`. Fix:

```sh
node scripts/sync_db_export.mjs
node scripts/rebuild_db.mjs --verify     # must print IDENTICAL
git add data/export && git commit -m "data: resync export"
```

**A number changed** — do not "fix" the workflow to match the new number. That
is the one thing the check exists to prevent. Instead: find which commit changed
it, and write down why. If the change is an improvement, it goes in `FINDINGS.md`
with a new decision in `collab/judge/DECISIONS.md`, and *then* the expected value
in the workflow and in `README.md` is updated together. Two numbers in two places
disagreeing is how this repository would lose its credibility.

**`ERR_UNKNOWN_BUILTIN_MODULE: node:sqlite`** — `actions/setup-node` was given a
version below 22.5. The workflow pins 22; do not lower it.

**On a fresh checkout everything runs** because the verify job first materialises
`data/esa.sqlite` with `node scripts/rebuild_db.mjs --force`, then verifies it
reproduces the committed export before handing it to the calculation engine.
Previously the engine failed on `data/esa.sqlite` missing after verification
succeeded on a throwaway temp file; that is fixed.

---

## Running the harvest by hand

The `harvest` job takes two inputs:

| Input | Default | Meaning |
|---|---|---|
| `from` | `2022-01` | first month to fetch, `YYYY-MM` |
| `to` | *(empty)* | last month to fetch; empty means "through the previous month" |

From the Actions tab: **verify → Run workflow**. It ends by running
`sync_db_export.mjs` and committing the result back with a `[skip ci]` marker, so
the export commit does not loop.

Two things it deliberately does **not** do:

- It does not commit `data/esa.sqlite`. That binary is not tracked, and the
  export is the archive.
- It does not commit `data/raw/`. That is a re-fetchable cache.

If a harvest finds no new dates it exits without a commit rather than making an
empty one.

---

## The schedule

```yaml
schedule:
  - cron: '0 4 1 * *'
```

First of the month, 04:00 UTC — after the Authority has published the new month,
and at an hour when a slow ASP.NET postback is least likely to time out. The
harvest is resume-safe, so a partial run is not lost: the next run starts at the
first date missing from the `days` ledger.

If the Authority is unreachable the job fails; it does not retry forever and it
does not silently succeed. A month with no new data is worth knowing about.

---

## Cost and permissions

Public repository: **$0**. The job is a few metered minutes a month on a
CPU-only runner, well inside the free allowance.

If your plan's Actions minutes are exhausted (private repositories only; the
Free plan includes 2,000 minutes a month, renewed on the billing cycle, not on
1 January), pushes still work and no data is lost: the workflow simply does not
run. Run the same checks locally in the meantime:

```sh
node scripts/rebuild_db.mjs --force        # build data/esa.sqlite (idempotent)
node scripts/rebuild_db.mjs --verify       # must print IDENTICAL
node scripts/eras_v2.mjs                   # compare with the expected strings
node scripts/eras.mjs                      # must print 80.24%
node scripts/probe_spa_selfcheck.mjs --check
```

When minutes return, trigger the workflow from the Actions tab
(`workflow_dispatch`) and it re-checks the same commit.

It needs one permission:

```yaml
permissions:
  contents: write
```

That is the default `GITHUB_TOKEN`, scoped to this repository. No secret has to
be created, no deploy key, no personal access token. If you fork the repository
and want the harvest to commit to your fork, nothing needs changing — the token
is per-repository.

If you would rather the job never write, delete the `harvest` job and keep
`verify`. The repository still works; you just run harvests locally and commit
by hand, which is what happened for most of this project's history.

---

## What this does not do

It does not run the Tier-4 external comparisons (`compare_mihrab.mjs` and
friends). Those hit third-party services, and a CI job that depends on someone
else's uptime reports *their* outages as *our* failures. Run them by hand when
you want the comparison, and record the date.

It does not run the forensics scripts under `pdf685_*`, `iac_*`, `emskaya_*`.
Those depend on the `1447/` page scans or on OCR output that is not in the
clone, and they already produced their files in `data/`. `scripts/README.md`
Tier 5 explains why they stay one-off.

It does not score. Scoring is `eras_v2.mjs`, which the `verify` job runs and
whose output it compares. There is no separate scoring service to keep in sync.
