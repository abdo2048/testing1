# Scorecard

Fixed 2027-01-01. Applied unchanged to every card by every agent. Changing it
requires a promoted `kind: challenge` card, so the rubric cannot be bent around
a particular result.

Six criteria, 0–2 each. **A card is promoted at ≥ 8/12 with R1 passed.**

| # | Criterion | 0 | 1 | 2 |
|---|---|---|---|---|
| **R1** | **Reproducible** | script missing, or will not run from a clean checkout | runs, but needs a manual step or a file not in the repo | runs as written and prints the card's numbers |
| **E1** | **Evidence** | assertion only | numbers given, provenance vague | every number traceable to a named file and line, with its sample size |
| **F1** | **Falsifiable** | cannot be wrong | could be wrong in principle | names the observation that would refute it |
| **S1** | **Separated** | mixes measurement with interpretation without marking where | one of the two | the measurement and the reading of it are visibly distinct |
| **I1** | **Independence** | restates the judge's result | checks it with the same method | checks it with a different method, data, or starting point |
| **C1** | **Consequence** | changes no sentence in the record | sharpens a number | would add, remove or reverse a claim in `FINDINGS.md` |

R1 is a gate, not a score: failing it means the card is returned for repair
rather than scored, because a number the judge cannot re-run is not evidence.

C1 at 2 is what separates research from commentary. A card that finds nothing
*new* but makes an existing claim stronger or weaker is a real result; a card
that agrees with a sentence already in `FINDINGS.md` and changes nothing in it
scores 0 and is closed as **redundant**.

---

## What is not scored

- Length, prose quality, formatting.
- Agreement with the judge.
- Confidence, emphasis, or how sure the author says it is.
- The reputation of the source, except as it bears on E1.

---

## Contradictions

If a card passes at ≥ 8/12 and its number disagrees with a number already in
the record, the judge does **not** pick a winner. `collab/judge/DECISIONS.md`
records it as an **open contradiction** with both values, both scripts, and
what observation would settle it. An unresolved contradiction is an honest
state; a silently averaged one is not.
