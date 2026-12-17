# STATE

Updated only by the judge. If this file is stale, say so in a card.

Last updated: 2026-12-17

---

## Cards

| ID | Agent | Claim | Score | Status |
|---|---|---|---|---|
| ARENA-000 | Arena | scope statement + honest disclosure of a non-blind prior | — | **noted**, not scored (kind: method) |
| ARENA-001 | Arena | blind recovery of five parameters; plus "the block is two tables" | **10/12** | **promoted in part** — angles yes, defect no |
| ARENA-002 | Arena | *(required)* split test as a distribution | — | **outstanding** |

## Open contradictions

None. ARENA-001's angle values agree with §8.1 within their own widths, and its
defect claim was rejected on method rather than on disagreement with a recorded
number, so nothing is left standing against the record.

## Where the canonical record stands

| Claim | Number | Section |
|---|---|---|
| Angles | Fajr 19.5°, Isha 17.5°, national constant | `FINDINGS.md` §8.1, §12.3 |
| Angles, independent confirmation | Fajr **19.492°**, Isha **17.491°** — blind five-parameter recovery, 32 random restarts, one city-year | ARENA-001 |
| Asr | Standard Shafi'i (shadow factor 1) | §8.1, §8.4 |
| Horizon | −0.833° (independently recovered: −0.825°, agree to 0.008°) | §15, §18, ARENA-001 |
| Rounding | Nearest minute, never truncate | §8.2 |
| Reconstruction over the archive | 80.24 % exact, 99.667 % ±1 min (696,894 values) | §12.3 |
| Per-city fit, clean era | 81.20 % exact, 99.778 % ±1 (79 cities) | §12.3, §19.7 |
| Leak vs Authority, direct | **157,314 / 157,320 identical** | §19.3–§19.4 |
| Leak vs model, forward prediction | 84.91 % exact, 99.99 % ±1 | §19.7 |
| 2022 June perturbation | real, in the source, ~1–1.5 min, **one city-year only**, cause unknown | ARENA-001 (defect half rejected) |

## What is genuinely open

1. **The residual ~8-second afternoon bias.** Low value, no accessible ground
   truth finer than a minute exists. §4a of `RESUME.md`.
2. **The 2023 wrong-coordinate table** — does it correspond to a published
   gazetteer, or to projected/planned-town coordinates? Would explain why the
   `الجديدة` new towns are over-represented in it.
3. **Geodetic station list.** The recovered longitudes are systematically east
   of city centres. If the Authority's survey-point list can be obtained, the
   recovery could be confirmed against names rather than fitted numbers.
4. **Whether the "independent" sources naming Egypt at 19.5°/17.5° are
   independent.** The judge suspects one convention census quoted repeatedly.
   Unexamined; Q1 territory.
5. **77 of the 78 cities' printed Ramadan 1447 margins.** Cairo is done; the
   rest of `1447/` is photographed and unread. Q3 territory.
