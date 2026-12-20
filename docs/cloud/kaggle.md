# Kaggle Notebooks

Kaggle is the right surface for a **long job**: a parameter sweep, a multi-year
re-harvest, anything that needs to survive longer than a Colab tab. The free
quota is more generous than Colab's and the session limit is longer, and output
written to `/kaggle/working` is saved with the notebook version.

The catch is that Kaggle is opinionated in two ways that will silently produce a
wrong answer if you ignore them:

1. **Internet is off by default.** `git clone` fails until you turn it on.
2. **The image changes.** Kaggle updates its base image, so "it worked last
   month" is not a guarantee about `node`.

Both are handled below.

---

## Step 0 — create the notebook and turn on internet

1. <https://www.kaggle.com/code> → **New Notebook**.
2. Right sidebar → **Session options** → **Internet** → **On**.
3. **Accelerator** → **None**. This repository has no GPU work. Selecting a GPU
   wastes quota and changes nothing about the result.
4. **Persistence** → **Files only** is enough.

If internet is off, Cell 1 fails with `Could not resolve host: github.com` — that
is the tell, not a network outage.

---

## Cell 1 — check Node, install only if needed

Kaggle images have historically shipped Node, but the version is not guaranteed
to be ≥ 22.5, and `node:sqlite` needs that. Test rather than assume:

```python
%%bash
set -e
if node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=5)?0:1)' 2>/dev/null; then
  echo "node $(node -v) is new enough, nothing to do"
else
  echo "installing Node 22"
  base="https://nodejs.org/dist/latest-v22.x"
  tarball=$(curl -fsSL "$base/SHASUMS256.txt" | grep -o 'node-v[0-9.]*-linux-x64\.tar\.gz' | head -n1)
  curl -fsSL "$base/$tarball" -o /tmp/node.tar.gz
  mkdir -p "$HOME/.local/node"
  tar -xzf /tmp/node.tar.gz -C "$HOME/.local/node" --strip-components=1
  export PATH="$HOME/.local/node/bin:$PATH"
  # Later cells run in a fresh shell, so persist it. Append, never replace.
  grep -q '.local/node/bin' "$HOME/.bashrc" 2>/dev/null || \
    printf '\nexport PATH="$HOME/.local/node/bin:$PATH"\n' >> "$HOME/.bashrc"
fi
node -v
```

Note the `$HOME/.local/node` target rather than a `sudo` install. Kaggle gives
you a writable home and no useful root, so a user-local Node is the only
portable option — and it is also why the PATH has to be written to `.bashrc`:
each `%%bash` cell is a new shell.

---

## Cell 2 — clone, and pin the commit

```python
%%bash
set -e
cd /kaggle/working
if [ -d esa/.git ]; then
  git -C esa fetch --quiet origin
  git -C esa checkout --quiet judge/feedback-adjudication
  git -C esa pull --quiet --ff-only || true
else
  git clone --quiet --branch judge/feedback-adjudication \
    https://github.com/abdo2048/testing1.git esa
fi
cd esa
echo "HEAD: $(git rev-parse --short HEAD)  branch: $(git rev-parse --abbrev-ref HEAD)"
```

**Write the HEAD hash into the notebook title or a markdown cell.** A notebook
that reports a number without recording the commit it ran is not reproducible,
and this repository's entire claim structure depends on numbers being traceable
to a state of the tree.

---

## Cell 3 — build and verify the database

```python
%%bash
cd /kaggle/working/esa
node scripts/rebuild_db.mjs --verify | tail -n 3
```

Must print `IDENTICAL`, with `146669 / 2191 / 6` rows. This is the R1 gate. If it
says `MISMATCH`, the committed export is stale:

```python
%%bash
cd /kaggle/working/esa
node scripts/sync_db_export.mjs
node scripts/rebuild_db.mjs --verify | tail -n 3
```

The rebuild writes `data/esa.sqlite` — 59 MB — into `/kaggle/working`. If you
save a notebook version, that binary goes into the output. It is usually better
to leave it out: see Cell 6.

---

## Cell 4 — the model

```python
%%bash
cd /kaggle/working/esa
time node scripts/eras_v2.mjs
```

29 s. Expect, in order:

```
physical  definitional  exact 87.880%   within1 99.801%
fitted    definitional  exact 89.249%   within1 99.821%
2027 held-out (label-swapped removed) physical 94.645 / 99.998
2027 held-out (label-swapped removed) fitted   96.926 / 99.998
```

The 2027 rows are the out-of-sample test: the model was fitted on
2022-01-01…2026-12-09 and the Authority's 2027 calendar was never used for
fitting. That is why they are the load-bearing numbers.

---

## Cell 5 — a sweep, which is what Kaggle is actually for

This is the shape of a real job: vary the horizon and the latitude bias, score
each combination, and write a table. About four minutes for the grid below.

```python
%%bash
cd /kaggle/working/esa
out=/kaggle/working/sweep_horizon.csv
echo "horizon,latbias,tier,exact,within1" > "$out"
for h in -0.80 -0.82 -0.833 -0.84 -0.845 -0.86; do
  for b in 0 0.02; do
    node scripts/eras_v2.mjs --horizon "$h" --latbias "$b" \
      | grep -E '^ +(exact|within1)' \
      | awk -v h="$h" -v b="$b" '{gsub("%","",$3); print h","b","$1","$3","$0}' \
      >> "$out"
  done
done
cat "$out"
```

The output is a CSV you can download from the notebook's Output tab. That file
is the artifact — the notebook is just how you made it.

Two cautions on sweeps:

- `--horizon` and `--latbias` change what is fitted, so a sweep over them is a
  sweep over the *definition* of the model, not over its inputs. Do not report
  the best grid point as a discovery; the −0.845 / +0.020 pair is already the
  answer, and the sweep exists to show the surface is shallow around it.
- Every sweep must be re-run against the same HEAD. A sweep that mixes commits
  is not a sweep.

---

## Cell 6 — keep what matters, drop the 59 MB binary

```python
%%bash
cd /kaggle/working
# The rebuild artifact is regenerable; the export already encodes it.
rm -f esa/data/esa.sqlite esa/data/esa.sqlite-wal esa/data/esa.sqlite-shm
mkdir -p results
cd esa && node scripts/eras_v2.mjs > /kaggle/working/results/eras_v2.txt 2>&1
cd /kaggle/working && ls -la results esa/data/export
```

Kaggle saves everything under `/kaggle/working` into the notebook version's
output. Keeping the text report and dropping the sqlite keeps the version small
and keeps the artifact reconstructible — the export is what git tracks, so the
binary adds nothing a reader cannot rebuild.

---

## Making it a scheduled job

Kaggle has no cron. If you want a recurring run you have two options:

- **Kaggle:** use the notebook's own scheduling UI if your account has it, and
  accept that it re-clones and re-verifies each time.
- **GitHub Actions:** the better fit for anything recurring, because the job can
  commit its result and fail the build when a number moves. See
  [`github-actions.md`](github-actions.md).

---

## Troubleshooting

**`Could not resolve host: github.com`** — internet is off. Session options →
Internet → On. You must restart the session after changing it.

**`node: command not found`** in a later cell — the PATH export in Cell 1 did not
persist. Re-run Cell 1; it appends to `.bashrc`, which is what the following
cells read.

**`ERR_UNKNOWN_BUILTIN_MODULE: node:sqlite`** — Node is below 22.5. Check the
first line of Cell 1's output; if it said "new enough" while being v18, your
image has a shim on PATH ahead of the real binary. `which -a node` will show it.

**`database is locked`** — `/kaggle/working` is a network mount and SQLite over
it is slower and less forgiving than a local disk. For a long sweep, copy the
database to `/tmp` first:

```python
%%bash
cd /kaggle/working/esa
cp data/esa.sqlite /tmp/esa.sqlite
```

and set `ESADB=/tmp/esa.sqlite` — but be aware only some scripts honour that, so
check before relying on it. The simplest fix is to describe the problem rather
than fight it: run the whole job in one cell, so nothing holds a second
connection.

**Numbers differ from the table** — check the HEAD hash from Cell 2. `main` is
v1 and prints 80.240. A different HEAD on the branch means someone changed the
model, which is a finding in its own right and should be written down, not
worked around.
