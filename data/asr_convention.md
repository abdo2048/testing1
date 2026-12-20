=== asr convention probe: the Authority computes the asr altitude from the noon declination ===
tier fitted (horizon -0.845, latitude bias +0.020); variants: event / noonAlt / noonAll / v1asr

--- 1. matched panel: 75 clean cities, 27373 matched city-days per year ---
variant    year   amp (min)   peak DOY    exact %
event     2026       0.108      277.5   92.423%  (n=27373)
event     2027       0.115      275.6   91.751%  (n=27373)
noonAlt   2026       0.035       27.9   96.723%  (n=27373)
noonAlt   2027       0.029       15.5   96.584%  (n=27373)
noonAll   2026       0.158      272.8   89.449%  (n=27373)
noonAll   2027       0.166      271.7   88.646%  (n=27373)
v1asr     2026       0.165      268.1   88.712%  (n=27373)
v1asr     2027       0.173      267.4   87.890%  (n=27373)
midnightAlt 2026       0.425       77.6   71.658%  (n=27373)
midnightAlt 2027       0.415       78.0   72.301%  (n=27373)

--- 1b. cross-year transfer of the 12 monthly means (no refit; bootstrap B=2000) ---
variant    dir       harm RMSE   const RMSE   gain        95% CI
event     26->27      0.013       0.082     +0.069  [+0.061, +0.072]
noonAlt   26->27      0.014       0.024     +0.010  [-0.001, +0.016]
noonAll   26->27      0.029       0.120     +0.091  [+0.084, +0.096]
v1asr     26->27      0.045       0.130     +0.085  [+0.078, +0.090]
midnightAlt 26->27      0.039       0.293     +0.255  [+0.248, +0.260]

--- 2. forward panels per year (table fitted through the previous year) ---
year   variant    n       exact %     mean e     rmse(|e|<=2)   amp (min)
2024  event          28548    58.883% (n_exact 16810)     -0.532      0.571      0.135
2024  noonAlt        28548    58.764% (n_exact 16776)     -0.536      0.574      0.146
2024  noonAll        28548    58.915% (n_exact 16819)     -0.531      0.571      0.162
2024  v1asr          28548    59.812% (n_exact 17075)     -0.527      0.568      0.176
2024  midnightAlt    28548    48.399% (n_exact 13817)     -0.536      0.657      0.497

2025  event          28469    89.828% (n_exact 25573)     -0.014      0.316      0.144
2025  noonAlt        28469    92.230% (n_exact 26257)     -0.018      0.309      0.109
2025  noonAll        28469    87.119% (n_exact 24802)     -0.013      0.328      0.183
2025  v1asr          28469    86.677% (n_exact 24676)     -0.010      0.330      0.184
2025  midnightAlt    28469    70.368% (n_exact 20033)     -0.018      0.434      0.441

2026  event          28468    92.402% (n_exact 26305)     +0.001      0.301      0.108
2026  noonAlt        28468    96.737% (n_exact 27539)     -0.003      0.292      0.035
2026  noonAll        28468    89.371% (n_exact 25442)     +0.002      0.314      0.158
2026  v1asr          28468    88.629% (n_exact 25231)     +0.006      0.317      0.165
2026  midnightAlt    28468    71.607% (n_exact 20385)     -0.003      0.421      0.425

2027  event          27375    91.748% (n_exact 25116)     -0.006      0.306      0.115
2027  noonAlt        27375    96.584% (n_exact 26440)     -0.010      0.296      0.029
2027  noonAll        27375    88.643% (n_exact 24266)     -0.005      0.319      0.166
2027  v1asr          27375    87.887% (n_exact 24059)     -0.001      0.323      0.173
2027  midnightAlt    27375    72.300% (n_exact 19792)     -0.010      0.419      0.415

--- 2b. adjacent-year transfer of the asr monthly means (canonical vs noonAlt) ---
pair          variant    dir       harm RMSE   const RMSE   gain
2024->2025  event      2024->2025      0.543       0.527     -0.016
2024->2025  event      2025->2024      0.560       0.544     -0.016
2024->2025  noonAlt    2024->2025      0.544       0.524     -0.020
2024->2025  noonAlt    2025->2024      0.561       0.544     -0.016

2025->2026  event      2025->2026      0.057       0.078     +0.020
2025->2026  event      2026->2025      0.056       0.102     +0.046
2025->2026  noonAlt    2025->2026      0.058       0.030     -0.027
2025->2026  noonAlt    2026->2025      0.057       0.078     +0.021

2026->2027  event      2026->2027      0.013       0.082     +0.069
2026->2027  event      2027->2026      0.012       0.076     +0.064
2026->2027  noonAlt    2026->2027      0.014       0.024     +0.010
2026->2027  noonAlt    2027->2026      0.014       0.027     +0.013

--- 3. definitional window 2022-01-01..2026-12-09, Cairo date set (section 12.3 sample) ---
variant         n        exact %     mean e     rmse(|e|<=2)
event          116149    88.278% (n_exact 102534)     -0.013      0.331
noonAlt        116149    92.049% (n_exact 106914)     -0.015      0.322
noonAll        116149    85.785% (n_exact 99639)     -0.013      0.343
v1asr          116149    85.414% (n_exact 99207)     -0.009      0.346
midnightAlt    116149    70.695% (n_exact 82111)     -0.010      0.439

--- 4. does it matter whether the Authority took the noon declination at 12:00 or at the transit? ---
asr event-time difference between altitude(decl@12:00) and altitude(decl@transit),
  all 82 cities x 365 days of 2026 (n=29930): mean 0.004 min, max 0.028 min,
  per-city max p50 0.015 / p95 0.020 min, rounded-minute changes 131 of 29930.

--- 5. physical tier (horizon -0.833, latitude bias 0): the convention advantage is not tier-dependent ---
window                     variant    n        exact %
definitional (Cairo dates)  event       116149    88.194%
definitional (Cairo dates)  noonAlt     116149    91.321%
2027 clean forward          event        27375    90.981%
2027 clean forward          noonAlt      27375    94.813%

--- 6. exact-count delta: asr harmonic correction (D-029 path) vs convention fix ---
apply 2026-fitted asr harmonic to 2027 asr: exact 25115 -> 26451 (delta +1336 of 27373)
apply 2027-fitted asr harmonic to 2026 asr: exact 25299 -> 26685 (delta +1386 of 27373)
the convention fix (noonAlt) buys +4.83 points on 2027 asr (25,124 -> 26,445 of 27,375).
the first-harmonic correction and the convention fix buy the SAME count (+1,336 vs +1,321),
so the D-029 harmonic was the first-harmonic shadow of this convention difference:

- v0 self-check: matched-panel row must reproduce D-029 (amp 0.108/0.115,
  peak 277.5/275.6, exact 92.423/91.751, gain +0.069 [+0.061,+0.072]);
  the definitional v0 row must reproduce eras_v2 asr 88.278% / mean -0.013.
- Forward fallback: a year scored with a table whose era offset for that
  year is unfitted (2024 vs fit<=2023) uses the reference coordinates; the
  2024-01-01 coordinate batch switch therefore penalises the 2024 panel
  for all variants equally and does not affect the convention comparison.
- The altitude-vs-declination sensitivity check: asrAlt moves ~0.4x as much
  as the declination argument, so a 12:00-vs-event declination gap of ~2 arcmin
  (about 3 h of drift) produces exactly the ~0.1 min seasonal amplitude seen
