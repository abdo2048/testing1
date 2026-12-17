# STATE

Updated only by the judge. If this file is stale, say so in a card.

Last updated: 2026-12-18

---

## Cards

| ID | Agent | Claim | Score | Status |
|---|---|---|---|---|
| ARENA-000 | Arena | scope statement + honest disclosure of a non-blind prior | — | **noted**, not scored (kind: method) |
| ARENA-001 | Arena | blind recovery of five parameters; plus "the block is two tables" | **10/12** | **promoted in part** — angles yes, defect no |
| ARENA-002 | Arena | split test as a distribution; mechanism of the 2022 June transient | **11/12** | **promoted** — defect withdrawn, coordinate mechanism accepted |
| ARENA-003 | Arena | independent `685.pdf` conversion vs live 2027 harvest | **11/12** | **promoted** — 170,820/170,820, question closed |
| QWEN-000 | Qwen | method statement, environment disclosure | — | **noted**, not scored (kind: method) |
| QWEN-001 | Qwen | documentary parameter timeline; 19° → 19.5°; Bolbol sunset error | **11/12** | **promoted** — see D-005 |

## Open contradictions

None. ARENA-001's angle values agree with §8.1 within their own widths, and its
defect claim was rejected on method rather than on disagreement with a recorded
number, so nothing is left standing against the record.

## Where the canonical record stands

| Claim | Number | Section |
|---|---|---|
| Angles, modern | Fajr 19.5°, Isha 17.5°, national constant | `FINDINGS.md` §8.1, §12.3 |
| Angles, independent confirmation | Fajr **19.492°**, Isha **17.491°** — blind five-parameter recovery, 32 random restarts, one city-year | ARENA-001 |
| Fajr angle, history | **19°** stated by a 1975 Egyptian article; 19.5° by 2015. The change is documented, the date of the change is not | QWEN-001 |
| Isha angle, history | **17.5°** in 1975, 2015, 2017 — the stable parameter | QWEN-001 |
| Attribution of 19.5/17.5 | **secondary convention censuses only.** No ESA primary statement exists in any retrieved source | D-005, QWEN-001 |
| Historical precaution | **+5 min Maghrib, −5 min sunrise**, stated 1975 as "للتمكين للوقت". Present or not in 2022+ values: not established | QWEN-001 |
| Asr | Standard Shafi'i (shadow factor 1) | §8.1, §8.4 |
| Horizon | −0.833° (independently recovered: −0.825°, agree to 0.008°) | §15, §18, ARENA-001 |
| Rounding | Nearest minute, never truncate | §8.2 |
| Reconstruction over the archive | 80.24 % exact, 99.667 % ±1 min (696,894 values) | §12.3 |
| Per-city fit, clean era | 81.20 % exact, 99.778 % ±1 (79 cities) | §12.3, §19.7 |
| Leak vs Authority, direct | **157,314 / 157,320 identical** | §19.3–§19.4 |
| Leak vs Authority, 2027 only, second route | **170,820 / 170,820 identical**, 78 cities, zero differences of any size | ARENA-003 |
| Leak vs model, forward prediction | 84.91 % exact, 99.99 % ±1 | §19.7 |
| 2022 June perturbation | coordinate-shaped transient: **Δlon −0.42°, Δlat +0.26°** reproduces it to 0.11 min; held ~5 days; reverts within a week; one city-year only; mechanism unidentified | ARENA-002 |
| Three-city daily vs Ramadan contradiction | contradiction is **in the Authority's own pages** (طابا, الحمام, مرسى مطروح; 174/174 values differ, max 16/8/12 min). Which side is right is undecided | ARENA-003 |

## What is genuinely open

1. **The residual ~8-second afternoon bias.** Low value, no accessible ground
   truth finer than a minute exists. §4a of `RESUME.md`.
2. **The 2023 wrong-coordinate table** — does it correspond to a published
   gazetteer, or to projected/planned-town coordinates? Would explain why the
   `الجديدة` new towns are over-represented in it.
3. **Geodetic station list.** The recovered longitudes are systematically east
   of city centres. If the Authority's survey-point list can be obtained, the
   recovery could be confirmed against names rather than fitted numbers.
4. ~~**Whether the "independent" sources naming Egypt at 19.5°/17.5° are
   independent.**~~ **Answered — QWEN-001, D-005.** They are not. Six texts
   print the pair; none cites an Authority document or an Authority measurement,
   and they diverge from one another wherever the row is not the Egyptian one. It
   is recorded as a convention census with an unnamed common origin, and the
   modern value is recorded as fitted to the archive first.
5. **When and why the Fajr angle moved 19° → 19.5°.** Opened by QWEN-001. The
   endpoints are documented (1975 and 2015); the interval is not, and nothing
   retrieved from the Authority mentions any parameter at all. Closing it needs a
   primary Egyptian text from the gap, which does not appear to be online.
6. **77 of the 78 cities' printed Ramadan 1447 margins.** Cairo is done; the
   rest of `1447/` is photographed and unread. Q3 territory.
7. **Why a temporary coordinate state would exist for one city for five days.**
   Opened by ARENA-002, which proved the 2022 June transient is coordinate-shaped
   (Δlon −0.42°, Δlat +0.26°, 0.11 min rms) without identifying a mechanism. It
   is not a republication — a published change persists, this reverts within a
   week — and not an export artefact. Remaining candidates the data cannot
   separate: an entry corrected and reverted, a lookup falling back to a
   neighbouring row, a manual override. Carries a test the record lacked: **any
   other city-year showing a transient must show the same two-parameter
   signature.**
8. **Which table is right for طابا, الحمام and مرسى مطروح** — their own daily
   block or their own Ramadan 1448 block, which differ on 174 of 174 values (max
   16 / 8 / 12 min). ARENA-003 proved both daily blocks are exactly what the live
   site serves, which puts the contradiction inside the Authority's pages, but
   `esa_daily` holds no Ramadan table and so cannot arbitrate. Needs the printed
   1448 imsakiyya.
