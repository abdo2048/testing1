# Running this project in the cloud

This repository needs **no GPU, no API key, and no service account**. The whole
reconstruction is `node` plus arithmetic. That makes the cloud question easy:
you are not shopping for compute, you are shopping for a *shell that survives
long enough to finish a run*.

Three surfaces are supported, and each has one honest limitation:

| Surface | Good for | The catch |
|---|---|---|
| **Google Colab** | reading the code in a notebook, plotting, sharing a link | the VM is wiped when you close the tab; Node must be installed each session |
| **Kaggle** | long sweeps, keeping output files, the most generous free quota | internet is off by default; the running image changes under you |
| **GitHub Actions** | scheduled re-harvests, reproducible "did the numbers move" checks | no interactive work; minutes are metered on private repos |

None of them is needed to *read* the result. `node scripts/eras_v2.mjs` runs in
29 s on a laptop. Use the cloud when you want the run recorded somewhere you can
link to, or when you want a 6-hour parameter sweep that outlives your laptop lid.

---

## First, the one number that matters

Whichever surface you pick, the first command is the same, and it either works or
it does not:

```sh
node scripts/rebuild_db.mjs --verify
```

It must print:

```
  observations   146669 rows
  days             2191 rows
  runs                6 rows
  live    <sha256>
  rebuilt <sha256>
  IDENTICAL
```

If that prints `IDENTICAL`, the tracked gzip archive in `data/export/`
reproduces the 59 MB working database byte for byte, on any machine, with no
network. Everything else in the repo is downstream of that fact. If it prints
`MISMATCH`, the clone is fine but someone committed a stale export — see
`data/README.md`, "One caution".

---

## The bootstrap script

`docs/cloud/bootstrap.sh` does steps 1–3 for you on any Debian/Ubuntu-flavoured
box: installs Node 22 if the image is too old, clones the branch, rebuilds the
database. It is idempotent, so after a dropped session you paste the same cell
again.

```sh
bash docs/cloud/bootstrap.sh          # inside a clone
# or from anywhere:
curl -fsSL https://raw.githubusercontent.com/abdo2048/testing1/judge/feedback-adjudication/docs/cloud/bootstrap.sh | bash
```

Overrides, all optional:

| Variable | Default | Meaning |
|---|---|---|
| `REPO_DIR` | `/content/esa` on Colab, `~/esa` elsewhere | where to clone |
| `BRANCH` | `judge/feedback-adjudication` | branch to check out |
| `NODE_VER` | `22` | major version to install if needed |

Then read the per-surface guide:

- [`colab.md`](colab.md) — cell-by-cell, including how to mount Drive and survive a wipe
- [`kaggle.md`](kaggle.md) — cell-by-cell, including turning on internet and saving output
- [`github-actions.md`](github-actions.md) — a workflow that re-harvests monthly and fails loudly if the numbers move

`notebooks/` holds the same content as `.ipynb` files you can upload directly:

| File | Surface |
|---|---|
| [`notebooks/esa-colab.ipynb`](notebooks/esa-colab.ipynb) | Colab — 18 cells, including the optional Drive mount |
| [`notebooks/esa-kaggle.ipynb`](notebooks/esa-kaggle.ipynb) | Kaggle — 14 cells, including a horizon/latbias sweep |

Both are generated from the same cell text as `colab.md` and `kaggle.md`, so if a
number moves, the fix goes in one place and the guide and the notebook are
corrected together.

---

## Why Node 22.5 and not the distro's node

48 of the 89 scripts use the built-in `node:sqlite` module. It is stable from
Node **22.5.0** and does not exist before 22. Colab ships Node 18; Ubuntu 22.04
ships Node 12. Both fail on the first database read with
`ERR_UNKNOWN_BUILTIN_MODULE`. The bootstrap script checks the actual version
rather than trusting the image.

Nothing else is exotic. Python is used only by the one-off OCR and PDF
forensics scripts, and those need `numpy` and `Pillow` only — not `scipy`, not
`astropy`.

```sh
# the only optional dependency install in the repo, and it is for Tier-4
# external comparisons only:
cd scripts && npm install      # adhan, mihrab-methods
```

---

## What is worth running in the cloud, and what is not

Worth it:

- `node scripts/eras_v2.mjs` — 29 s, and the output is the headline. Cheap
  enough for a laptop, but a cloud run gives you a link.
- Anything under `scripts/probe_*.mjs` that takes minutes — those are the
  parameter sweeps.
- `node scripts/harvest_esa.mjs --from=… --to=…` — the Authority responses are
  slow (350 ms delay by default, 3 workers); a year of harvesting is a
  background job, not something to run in a foreground terminal.

Not worth it:

- `scripts/rebuild_db.mjs` — 15 s locally, 15 s in the cloud, no advantage.
- `scripts/eras.mjs` — the v1 baseline, 20 s, prints a constant.
- The `pdf685_*`, `iac_*`, `emskaya_*` families — one-off forensics that already
  produced their file in `data/`. They depend on `1447/` originals or external
  OCR output that is not in the clone; see `scripts/README.md` Tier 5.

---

## Cost

Colab free tier and Kaggle free tier are both $0 and both sufficient. GitHub
Actions is $0 for public repositories. If you are on a private repo and schedule
a monthly harvest, that is a few metered minutes a month — well inside the free
allowance for any plan, because the job is CPU-only and finishes in under ten
minutes.

There is no reason to rent a GPU for anything in this repository.
