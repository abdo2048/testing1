# Google Colab

Colab is the fastest way to get a shareable link to a working run. It is also
the most fragile: **the VM is destroyed when you close the tab**, taking Node,
the clone, and the rebuilt database with it. Two of the cells below exist purely
to survive that.

Open a blank notebook at <https://colab.research.google.com> and run these cells
in order. Each cell is self-contained enough that re-running it after a wipe is
harmless.

---

## Cell 1 — install Node 22

Colab's base image ships Node 18. The first database read will fail with
`ERR_UNKNOWN_BUILTIN_MODULE` because `node:sqlite` does not exist before 22.5.
So install Node and make the change permanent for this session's PATH.

```python
%%bash
set -e
if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=5)?0:1)' 2>/dev/null; then
  base="https://nodejs.org/dist/latest-v22.x"
  tarball=$(curl -fsSL "$base/SHASUMS256.txt" | grep -o 'node-v[0-9.]*-linux-x64\.tar\.gz' | head -n1)
  curl -fsSL "$base/$tarball" -o /tmp/node.tar.gz
  sudo mkdir -p /usr/local/lib/node22
  sudo tar -xzf /tmp/node.tar.gz -C /usr/local/lib/node22 --strip-components=1
  sudo ln -sf /usr/local/lib/node22/bin/node /usr/local/bin/node
  sudo ln -sf /usr/local/lib/node22/bin/npm  /usr/local/bin/npm
fi
node -v
```

Expect `v22.x.y`. If you see `v18`, the `ln -sf` did not take — restart the
runtime and run the cell again, do not proceed.

---

## Cell 2 — clone the branch

```python
%%bash
set -e
if [ -d /content/esa/.git ]; then
  git -C /content/esa fetch --quiet origin
  git -C /content/esa checkout --quiet judge/feedback-adjudication
  git -C /content/esa pull --quiet --ff-only || true
else
  git clone --quiet --branch judge/feedback-adjudication \
    https://github.com/abdo2048/testing1.git /content/esa
fi
cd /content/esa
git rev-parse --short HEAD
git rev-parse --abbrev-ref HEAD
```

The branch matters. `main` is at `f5d4a00` and still ships the v1 model; the
event-instant model and every number in the guides live on
`judge/feedback-adjudication`. Cloning `main` silently gives you the older,
worse answer — which is why the cell checks out explicitly rather than trusting
a default.

---

## Cell 3 — build the database

`data/esa.sqlite` is 59 MB and is **not in git**. The tracked archive is
`data/export/{observations,days,runs}.csv.gz` plus `data/schema.sql`, and
rebuilding from it takes about 15 s.

```python
%%bash
cd /content/esa
if [ -f data/esa.sqlite ]; then
  node scripts/rebuild_db.mjs --verify | tail -n 3
else
  node scripts/rebuild_db.mjs
fi
```

You must see `IDENTICAL`. This is the R1 gate: if the export in the repository
does not reproduce the working database, nothing downstream is trustworthy and
you should stop and report it rather than continue.

If instead you see `MISMATCH`, the clone is intact but the committed export is
stale. Regenerate it, then verify again:

```python
%%bash
cd /content/esa
node scripts/sync_db_export.mjs
node scripts/rebuild_db.mjs --verify | tail -n 3
```

---

## Cell 4 — run the model

```python
%%bash
cd /content/esa
time node scripts/eras_v2.mjs
```

Twenty-nine seconds. The first block it prints is the physical tier and the
second is the fitted tier. The four numbers to check against the record:

| | definitional exact | definitional ±1 min | 2027 held-out exact | 2027 held-out ±1 min |
|---|---|---|---|---|
| physical (horizon −0.833°, bias 0) | 87.880 % | 99.801 % | 94.645 % | 99.998 % |
| fitted (horizon −0.845°, bias +0.020°) | 89.249 % | 99.821 % | 96.926 % | 99.998 % |

The 2027 columns are the ones computed **after removing the three label-swapped
cities** (طابا, بلطيم, الحمام — see `FINDINGS.md` §12.12). Before removing them,
the same numbers read 91.047 / 96.602 physical and 93.244 / 96.613 fitted: lower,
and lower for one reason only, three rows whose published values belong to
different cities.

If your numbers differ from this table, stop. A changed number means a changed
method, and the repository's whole claim is that the method is stable.

---

## Cell 5 — the v1 baseline, for contrast

```python
%%bash
cd /content/esa
node scripts/eras.mjs | tail -n 6
```

This prints `80.240 %` exact / `99.667 %` within a minute. It is the model with
the declination evaluated once at noon. Running it after Cell 4 is the entire
argument in two commands: the same data, the same constants, one changed
assumption, 9.0 points of exactness.

---

## Cell 6 — survive the wipe

Free Colab disconnects after a period of idleness and deletes the VM. If you want
the next session to skip Cell 1 and Cell 3, keep the repository on Drive:

```python
from google.colab import drive
drive.mount('/content/drive')
```

```python
%%bash
set -e
if [ ! -d /content/drive/MyDrive/esa/.git ]; then
  git clone --quiet --branch judge/feedback-adjudication \
    https://github.com/abdo2048/testing1.git /content/drive/MyDrive/esa
fi
ln -sfn /content/drive/MyDrive/esa /content/esa
node -e 'console.log("linked:", require("fs").realpathSync("/content/esa"))'
```

Two things to know about this:

- **Drive is slow.** A database rebuild onto Drive takes minutes rather than
  seconds, and SQLite over the Drive FUSE mount can corrupt if two sessions
  write at once. Use it to keep the *clone*, not to run the model — run in
  `/content/esa` after copying, as Cell 2 does.
- **Node is not saved.** `/usr/local` lives in the VM, not on Drive. Cell 1 runs
  every session regardless.

The honest summary: if a run is going to take more than ten minutes, use Kaggle
instead. Colab is for reading and sharing, not for long jobs.

---

## Cell 7 — optional, external comparisons

Only needed if you want to reproduce the comparison sections (§11, §20.5, §20.6).
These are the only two third-party packages in the repository.

```python
%%bash
cd /content/esa/scripts
npm install --silent
cd /content/esa
node scripts/compare_mihrab.mjs | tail -n 20
```

`compare_mihrab.mjs` reports the Mihrab Methods engine at 100.000 % on the 2026
span it was tuned on, and 88.6 % exact on our archive, which it never saw. That
contrast is `FINDINGS.md` §20.4.

---

## Troubleshooting

**`ERR_UNKNOWN_BUILTIN_MODULE: node:sqlite`** — Node is below 22.5. Re-run Cell
1 and check `node -v` prints 22.

**`Error: Cannot find module 'adhan'`** — you ran a Tier-4 comparison script
without Cell 7. The model scripts do not need it.

**`database is locked`** — a previous cell's `node` process is still running, or
you are running the database off a Drive mount. `Runtime → Restart runtime`,
then re-run from Cell 1.

**`MISMATCH` on Cell 3** — the committed export is stale. The `sync_db_export`
remedy is in Cell 3 above. Do not paper over it by skipping the verify; the
verify exists because that failure once went unnoticed.

**Numbers close but not identical to the table** — check `git rev-parse --short
HEAD`. If you are on `main`, you are running v1. That is the single most likely
cause of a 80.24 instead of 88.62.
