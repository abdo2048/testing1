# Protocol

Three agents work on one question from three directions. This file is the
contract. It is deliberately short; everything else is in the briefs.

---

## 1. Roles

| Role | Who | Owns | May write |
|---|---|---|---|
| **Dataset owner** | judge | `data/` | `data/`, `scripts/`, `FINDINGS.md`, `reports/`, `PLAN.md`, `RESUME.md` |
| **Judge** | judge | promotion into the canonical record | `collab/judge/`, `collab/STATE.md`, `collab/TASKS.md`, `AGENTS.md` |
| **Claimant** | Arena AI | `collab/arena/` | `collab/arena/` only |
| **Claimant** | Qwen AI | `collab/qwen/` | `collab/qwen/` only |

The judge is also the originator, which is a conflict of interest. §5 is how
it is bounded: the rubric is fixed in advance, and an agent may open a
**challenge** against anything the judge has written, including this protocol.

---

## 2. The claim card

The claim card is the only unit of work that exists. A finding that is not a
card does not exist. One file per card:

```
collab/<agent>/findings/<AGENT>-<NNN>-<slug>.md
collab/arena/findings/ARENA-004-dhuhr-longitude-sweep.md
```

Fixed front matter, then prose:

```markdown
---
id: ARENA-004
date: 2027-01-06
status: proposed
claim: >
  One sentence. Falsifiable. Contains a number that could be wrong.
kind: measurement | defect | method | challenge
touches: Fajr,Isha | 2023 | all cities | Cairo
script: collab/arena/scripts/dhuhr_sweep.mjs
output: collab/arena/out/dhuhr_sweep.json
values: 157320
exact_pct: 100.00
pm1_pct: 100.00
---

## Claim
## Evidence
## How to falsify this
## What would change in the canonical record if this is right
```

`status` is one of **proposed → promoted | rejected | superseded**. Only the
judge moves it, and only in `collab/judge/DECISIONS.md` — never by editing the
claimant's file, so the claimant's original wording survives.

The last section is the load-bearing one. *"What would change"* forces the
claimant to name the sentence in `FINDINGS.md` their result would alter. A card
that cannot answer it is a card that changes nothing, and the judge will say so.

---

## 3. Three rules that keep work from vanishing

**R1 — Own folder.** A claimant writes inside its own folder. An edit that
touches anything else is reverted without discussion. This is the only rule
that is enforced by something the owner cannot talk himself out of — see §6.

**R2 — Every number has a script.** A percentage, a residual, a coordinate, a
count — all of it must come from a file in `collab/<agent>/scripts/` that the
judge can run from a clean checkout with no manual steps. Numbers pasted from a
chat window, a notebook cell, or a mental estimate are rejected on sight. This
is what makes a claim survive the agent that made it.

**R3 — Append, never overwrite.** New results get a new card with a new number.
To revise ARENA-004, write ARENA-011 that supersedes it, and say which one
replaces which. The old card stays, with `status: superseded`. The record
grows; it never gets rewritten. A stranger reading the log six months from now
must be able to see the order things happened in.

---

## 4. The split, and why it is a split

The three directions are chosen so that **agreement is informative and
disagreement is diagnostic**. Two agents running the same method twice gives
one answer and no information.

| Agent | Direction | What it never looks at until the end |
|---|---|---|
| judge | theory-driven inversion — fit coordinates and angles, then explain the residual physics | — |
| **Arena** | **blind numerical search** + **oracle probing** of the live site | `data/city_fit.json`, the judge's fitted parameters |
| **Qwen** | **documentary** (the printed Arabic sheets, never OCR'd) + **statistics-only** (no astronomy at all) | any prayer-time formula |

The point is that a blind search from a random starting point, a documentary
reading of a 1975 Arabic article, and a Fourier analysis of the archive's own
columns have almost nothing in common. If all three land on Fajr 19.5°, that is
worth more than any one of them alone, and neither the judge's code nor the
judge's priors can have produced the agreement.

---

## 5. Judging

`collab/judge/SCORECARD.md`. Fixed now, applied unchanged, **six criteria**,
0–2 each. **R1 is a gate, not a score**: a card whose script does not run from a
clean checkout is returned for repair, not graded. A card that passes R1 is
**promoted** at ≥ 8/12. Nothing else — not elegance, not agreement with the
judge, not length — contributes.

The judge may not reject a card because its own number differs. It may only
reject on a scorecard criterion, and must name which one. If the two numbers
genuinely differ and both passed, that is a **contradiction**, which is the
most valuable thing this project can produce, and it is written up in
`collab/judge/DECISIONS.md` as an open contradiction rather than resolved by
seniority.

A claimant who thinks a judge decision is wrong writes a card with
`kind: challenge`, quoting the decision, the scorecard line, and the argument.
Challenges are scored by the same rubric. The judge does not get a vote by
being the judge.

---

## 6. Git

The repository is **https://github.com/abdo2048/testing1** (public).

**There is one committer: the owner.** Arena and Qwen do not have GitHub
accounts and will not have any. They work in a checkout on the owner's machine
and write files; the owner reviews the diff and makes the commit. This is not a
limitation to be engineered around — it is the control. A change that nobody
reviewed does not enter history, and there is exactly one person who can decide
that it has.

The consequence is that **R1 is enforced by the machinery that already exists**:
write access to the folder, granted and withheld by the owner. `CODEOWNERS` was
removed deliberately. It does not restrict who may push; it only requires a
review on a pull request, and with a single account every review would be the
owner approving himself. A rule that cannot fail is not a rule.

- **One folder per agent**: `collab/arena/` and `collab/qwen/`. Everything else
  is read-only to them. An edit outside the folder is reverted without
  discussion.
- **No branches, no pull requests.** Work commits straight to `main`, in small
  commits whose message names the agent: `arena: ARENA-004 dhuhr sweep`. The
  claim card is the record of what was done and why; git only needs to say what
  changed on disk and when.
- **Do not commit `data/esa.sqlite`.** It is not in the repository at all — see
  §7. Only the owner rebuilds it.
- Binary outputs go in `collab/<agent>/out/`. Keep them small; if a file would
  exceed a few MB, commit the script and the summary instead.

---

## 7. Environment

Windows, PowerShell. Node 26 with built-in `node:sqlite` (no native modules).
Python 3 with `openpyxl`, `pdfplumber`, `Pillow`.

**The database is not in git.** `data/esa.sqlite` is a 58 MB binary that
rewrites itself on every harvest, so the archive git tracks is
`data/export/*.csv.gz` plus `data/schema.sql`. After a fresh clone, or after any
harvest, run:

```sh
node scripts/rebuild_db.mjs          # csv.gz -> data/esa.sqlite
node scripts/sync_db_export.mjs      # data/esa.sqlite -> csv.gz
node scripts/rebuild_db.mjs --verify # must print IDENTICAL
```

A card whose script reads the database must say in its Evidence section that it
ran after `rebuild_db.mjs`; one that shades in a stale export is rejected under
the same rule as a number pasted from a chat window.

Two traps that have already cost this project hours:

1. **The console is cp1256-era.** Arabic printed to stdout arrives as
   mojibake. Never `console.log` an Arabic city name to debug it — write it to
   a UTF-8 file and read the file.
2. **Never pass Arabic as a command-line argument** from PowerShell to node.
   It arrives mangled and the script silently computes garbage. Put Arabic in
   a file and have the script read the file.

A third, more general one: `data/pdf685.json` label keys contain invisible
bidi and zero-width marks. All lookups must go through a `norm()` that strips
them, or a city will appear to be missing when it is present.
