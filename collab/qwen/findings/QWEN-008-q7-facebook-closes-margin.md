---
id: QWEN-008
date: 2026-12-19
status: proposed
claim: >
  Facebook Card 1 (2024-12-31, five cities) equals the served archive on all 30
  values (Maghrib difference 0 on every city), independently re-checked in Python
  from the judge's committed transcription. Together with QWEN-006 (printed Cairo
  Ramadan 1447 imsakiyya, 174/174), the 1975 +5/-5 Maghrib/sunrise margin is absent
  from every modern printed witness: no printed-vs-archive Maghrib disagreement of
  >=2 minutes exists. This closes Q7.
kind: measurement
touches: maghrib,sunrise,fajr,dhuhr,asr,isha | 2024
script: collab/qwen/scripts/q7b_facebook.py
output: collab/qwen/out/q7b_facebook.json
values: 30
exact_pct: 100.0
pm1_pct: 100.0
---

## Claim

Q7 asks whether the 1975 +5 min Maghrib / -5 min sunrise precaution survives in
any modern printed value. QWEN-006 answered it for the printed Cairo Ramadan 1447
imsakiyya (174/174 = archive). This card answers the other printed channel named
in Q7 - the Facebook cards - and closes the task.

## Evidence (`q7b_facebook.py`, independent Python re-check of FINDINGS 17.2)

- Card 1 = 2024-12-31, five cities (Cairo, Alexandria, Tanta, Asyut, Aswan), six
  prayers. Transcription taken from the judge's committed visual read
  (`scripts/fb_card_check.mjs`, CARD1); I cannot see the image myself.
- Compared with the archive on exact `city_key`: **30/30 values identical, 0
  differing; Maghrib difference 0 on all five cities.** Reproduces FINDINGS 17.2
  (the judge's Node check) by a different code path.
- **Alias-matching caution:** the substring `قاه` matches both `القاهرة` and
  `القاهرة الجديدة` (New Cairo). A substring match silently substitutes New Cairo
  for Cairo and fabricates a 1-minute sunrise difference; exact-key matching gives
  the true 30/30. (Same defect class as D-002.)
- Card 2 = 2026-12-14 is five days past the archive end (2026-12-09), so it cannot
  be compared with the archive; FINDINGS 17.3 tests it against the model only.

`exact_pct`/`pm1_pct` are agreement rates over the 30 compared values (D-008).

## Interpretation (marked separate, S1)

Both modern printed channels - the Ramadan imsakiyya and the Facebook cards -
reproduce the served archive to the minute, with **no +5-minute Maghrib margin**.
The 1975 precaution is absent from every modern printed witness and from the
served values; it was dropped between 1975 and 2022.

## How to falsify this

1. A printed source (imsakiyya page or Facebook card) whose Maghrib on a shared
   date differs from the archive by >=2 minutes.
2. A mis-transcription in CARD1 (check the original photograph
   `some resources/31-dec-2024 esa facebook.jpg`).

## What would change in the canonical record if this is right

Closes Q7: the deliverable "a statement that none exists" is satisfied across both
printed channels (QWEN-006 imsakiyya 174/174 + this card Facebook 30/30). Removes
the "Facebook cards unread" limitation stated in QWEN-006.
