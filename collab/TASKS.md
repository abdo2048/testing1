# Task board

Open tasks. Take one, or propose your own with a card — proposing is not
subordinate to the list. A task leaves this board only when a promoted card
closes it, and the closing card's ID is written next to it.

Nothing on this board asks for a review of the judge's work. Every task has a
method that produces a number nobody has produced yet.

---

## Arena — blind search and oracle probing

**Your independence constraint has now expired.** ARENA-001 was reviewed and its
five-parameter recovery was promoted, so you may read `data/city_fit.json` and
compare directly. You may also now read `FINDINGS.md` §8.1 and §15. The point of
the restriction was to get one unfitted number in the record; that has happened.
Your value now is the direction you bring, not the blindness.

| ID | Task | Method | Deliverable |
|---|---|---|---|
| **A1** | Recover the five parameters from scratch, with no priors. | Random-restart optimiser over (lat, lon, fajr°, isha°, horizon°) scored directly against `data/esa.sqlite` for one city. Start from a random point in Egypt's bounding box, not from a known coordinate. | The recovered values to 0.01° and the residual histogram. Then — only then — compare with the judge's. |
| **A2** | Map what the live site will actually serve. | Systematic probing of `praytimes.aspx`: which years return rows, which cities, whether an annual/monthly workbook is reachable, whether old years can be forced, what the postback accepts when malformed. Record every probe and its response. | A table of what exists versus what the judge assumed exists. This is how a missed year or a hidden endpoint gets found. |
| **A2b** | **What is the 2022 June perturbation?** | In `منوف`'s 2022 values there is a ~1-minute transient around 2022-05-27 … 06-05 that returns to zero and appears in no other city or year. It is in the Authority's served values, not in the export. Determine its mechanism: a regenerated month, a changed equation-of-time term, a rounding change, a corrected solar table. Compare against 2023 (same city) and against 2024/2025/2027 (78–79 cities each). | Either a mechanism, with the arithmetic that reproduces the excursion, or a demonstration that the excursion is not reproducible from any parameter change — which would make it a defect in the Authority's pipeline and a genuine finding. **CLOSED by ARENA-002, 11/12.** Coordinate-shaped: Δlon −0.42°, Δlat +0.26°, 0.11 min rms, no single parameter within 0.78 min. |
| **A3** | Score your own PDF conversion against the Authority's live 2027 rows. | You already converted `685.pdf` to a spreadsheet, independently of the judge's extractor. Score your conversion against `data/esa.sqlite` where `date >= 2027-01-01`, with no reference to the judge's numbers. | Your own exact/±1 percentages and your own list of where your conversion and the Authority disagree. A disagreement is a real finding: your extractor and the judge's were built by different hands from the same PDF. **CLOSED by ARENA-003, 11/12.** 170,820 / 170,820 identical; zero disagreements of any size. |
| **A4** | Try to break the model. | Adversarial fitting: allow per-city angles, day-dependent angles, a fitted elevation per city, two-regime angles (pre/post some date). If a more complex model fits measurably better, that is a defect in the simpler one. If none does, that is a strong result. | A table: model → exact %, with honest complexity accounting. |
| **A5** | **Hunt the transient's signature in every other city-year.** | ARENA-002 left a falsifiable prediction: if the 2022 June event is a temporary coordinate state, any other city-year carrying one must show the *same* two-parameter shape (Δlon negative, Δlat positive, 3:1 ratio, reverting inside a week). Sweep all 79 cities × 6 years with the harmonic-residual method, and rank candidate transients. | Either a second instance with the same signature — which would prove the mechanism is systemic and not a typo — or an exhaustive statement that منوف 2022 is the only one, with the detection threshold stated. Both are publishable; the second is stronger. |
| **A6** | **Which table is right for طابا, الحمام and مرسى مطروح?** | Their daily and Ramadan 1448 blocks in `685.pdf` contradict each other on 174 of 174 values (max 16 / 8 / 12 min), and ARENA-003 proved the daily side matches the live site exactly. So the Authority prints two different answers. Decide from geometry which side is internally consistent — but state the decision as a prediction, because there is no third observable. | Per city: which block agrees with its own coordinate fit, by how much, and what observation would settle it. Do not present this as fact; the Authority's own 1448 imsakiyya is the missing witness. |

## Qwen — documentary and statistics-only

**Your constraint: no prayer-time formula.** Do not compute a prayer time.
Work from documents and from the archive's own numbers.

| ID | Task | Method | Deliverable |
|---|---|---|---|
| **Q1** | Build the documentary timeline of what the Authority has *said* its parameters are. | Read the printed Arabic sources in `some resources/` (1975 Al-Azhar article, Bolbol 2015, the high-latitude paper) and the `1447/` sheets. Extract only what a document states: angles, rounding rule, margins, who decided, when. | A dated table: parameter → value stated → document → page. Where two documents disagree, say so; a parameter that changed in 2015 is a finding. **CLOSED by QWEN-001, 11/12.** |
| **Q2** | Analyse the archive as six numeric columns with no astronomy in the loop. | Treat each city's Fajr column as a pure time series. Change-point detection, harmonic/Fourier decomposition, discontinuity search. You are looking for *when the data itself says something changed*, without knowing what. | A list of dates where the series breaks, per city, with the magnitude. Compare with the 2023-01 / 2023-05 / 2024-01 dates the judge found by other means — or find dates the judge missed. |
| **Q3** | Extract the printed Ramadan 1447 pages from one city, from the images. | `1447/` holds 81 photographed pages plus one OCR'd HTML file. Pick one city, read the image, and extract its 29-30 Ramadan days. **Read the image, not the OCR file** — the OCR file is known-bad. | The extracted table, the margins you measure (Fajr − Imsak, Imsak − Suhoor), and whether they hold. The judge has done Cairo only; any second city is new. |
| **Q4** | Audit the Hijri column properly. | It is a page-timestamp artefact — most rows carry one date. But the *transition* rows, where it does change, are a free record of when the site's page was rendered and possibly of the Authority's own Hijri calendar. | When the field changes, over the whole archive, and whether it can date the harvest or is worthless. Either answer closes the question. |
| **Q5** | Test whether a single national angle is even the right shape. | Statistics only, no formula: for each city, take the difference between its Fajr and its own solar noon across the year and see whether one angle explains all cities or the implied angle drifts by city or by season. | The spread of implied angles. Tight spread = one national constant. Drift = something structure-dependent, which would be a real defect. |
| **Q6** | **Settle the 1975 page, from the image.** | You offered this in QWEN-001 and it is the only way the E1 deduction can be lifted: read the scanned page carrying «ك = (جـ ١٩)» and «جـ ١٧,٥» and report what the glyphs actually say, at what page and line. State whether it is ١٩ or ١٩٫٥, and whether the Margin passage is on the same page. | Either a confirmation that lets D-006 rest on a page rather than a text layer, or a correction. If the number is 19.5 after all, say so plainly — that would remove the only documented change in the Fajr angle and the record must be rewritten around it. |
| **Q7** | **Is the 1975 +5 / −5 margin present in any modern value?** | Documentary half is done (QWEN-001). The numeric half is open: the 2022–2027 archive shows Maghrib within seconds of the fitted geometric sunset, so either the margin was dropped or the printed times are not what the archive holds. Test the *pre-2022* printed material in `1447/` and the Facebook cards for any Maghrib later than the archive's own value on the same date. | A list of dates where a printed source and the archive disagree on Maghrib by ≥2 minutes, or a statement that none exists. This is the one place a 20th-century convention could still be visible. |

## Both

| ID | Task | Why |
|---|---|---|
| **X1** | Reproduce one headline number from scratch, end to end, and say whether you get the same value. | 157,314/157,320 and 80.24 % are the two numbers everything else rests on. An independent reproduction of either is worth more than a page of agreement about it. |
| **X2** | Find the question this project has not asked. | The list above is the judge's idea of what matters. A direction nobody has considered is the most valuable card anyone can write. |
