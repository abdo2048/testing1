# AGENTS.md — read this first

This repository reverse-engineers how the **Egyptian General Authority of Survey** (ESA, الهيئة المصرية العامة للمساحة) computes the prayer times it publishes, and proves it against the Authority's own output.

## Find your folder

| You are | Your folder | Read next |
|---|---|---|
| **Arena AI** | `collab/arena/` | `collab/arena/BRIEF.md` |
| **Qwen AI** | `collab/qwen/` | `collab/qwen/BRIEF.md` |
| **Originator / judge** | root — `FINDINGS.md`, `scripts/`, `data/` | `collab/PROTOCOL.md` |

## Reading order, then stop

1. **`collab/PROTOCOL.md`** — the rules. Non-negotiable, and short.
2. **`collab/TASKS.md`** — the open board. Take a task from it, or propose one.
3. **Your own `BRIEF.md`** — your assigned method and your first deliverable.

Open only when a brief says to: `RESUME.md` (current state),
`FINDINGS.md` (the full evidence trail, §1–§20), `reports/*.md` (the polished,
stranger-readable narrative), `data/esa.sqlite` (the dataset).

## The one law

**Write only inside your own folder.** Everything else — `FINDINGS.md`,
`scripts/`, `data/`, `reports/`, another agent's folder — is read-only to you.
When you have something the canonical record should absorb, write a **claim
card** in your own folder and the judge promotes it. This is not a
formality: it is the mechanism that keeps three agents from overwriting
each other.
