=== annual residual harmonic: same 75-city panel, matched days, city-cluster bootstrap ===
tier: fitted (horizon -0.845, latitude bias 0.020)
coordinate tables: 2026 scored with fit 2022-01-01..2025-12-31; 2027 with fit 2022-01-01..2026-12-09
clean panel cities: 75 (of 79 clean historic cities; 2027 has 75)   matched city-days: 27373   (2026 unmatched keys 0, 2027 unmatched keys 2)
values per prayer per year: 27373   period L = 365.2422 d   bootstrap B = 2000 (seed 20261220)
  2027 dropped city-days: مدينة 15 مايو|03-20, مدينة 15 مايو|05-26

--- fajr ---
  2026: amp 0.033 min  peak DOY 157.6  R2 indiv 0.006  R2 monthly 0.957
  2027: amp 0.020 min  peak DOY 182.1  R2 indiv 0.002  R2 monthly 0.930
  2026 -> 2027 monthly means: harmonic RMSE 0.018  constant RMSE 0.019  corr 0.885
  2027 -> 2026 monthly means: harmonic RMSE 0.018  constant RMSE 0.027  corr 0.895
--- sunrise ---
  2026: amp 0.024 min  peak DOY 154.3  R2 indiv 0.003  R2 monthly 0.924
  2027: amp 0.014 min  peak DOY 159.0  R2 indiv 0.001  R2 monthly 0.854
  2026 -> 2027 monthly means: harmonic RMSE 0.014  constant RMSE 0.016  corr 0.924
  2027 -> 2026 monthly means: harmonic RMSE 0.015  constant RMSE 0.022  corr 0.960
--- dhuhr ---
  2026: amp 0.008 min  peak DOY 27.3  R2 indiv 0.000  R2 monthly 0.243
  2027: amp 0.008 min  peak DOY 308.7  R2 indiv 0.000  R2 monthly 0.227
  2026 -> 2027 monthly means: harmonic RMSE 0.015  constant RMSE 0.014  corr 0.035
  2027 -> 2026 monthly means: harmonic RMSE 0.014  constant RMSE 0.014  corr 0.110
--- asr ---
  2026: amp 0.108 min  peak DOY 277.5  R2 indiv 0.064  R2 monthly 0.988
  2027: amp 0.115 min  peak DOY 275.6  R2 indiv 0.071  R2 monthly 0.990
  2026 -> 2027 monthly means: harmonic RMSE 0.013  constant RMSE 0.082  corr 0.995
  2027 -> 2026 monthly means: harmonic RMSE 0.012  constant RMSE 0.076  corr 0.994
--- maghrib ---
  2026: amp 0.028 min  peak DOY 7.9  R2 indiv 0.004  R2 monthly 0.922
  2027: amp 0.020 min  peak DOY 350.6  R2 indiv 0.002  R2 monthly 0.881
  2026 -> 2027 monthly means: harmonic RMSE 0.014  constant RMSE 0.018  corr 0.855
  2027 -> 2026 monthly means: harmonic RMSE 0.014  constant RMSE 0.023  corr 0.886
--- isha ---
  2026: amp 0.029 min  peak DOY 2.6  R2 indiv 0.005  R2 monthly 0.920
  2027: amp 0.025 min  peak DOY 353.8  R2 indiv 0.004  R2 monthly 0.909
  2026 -> 2027 monthly means: harmonic RMSE 0.009  constant RMSE 0.019  corr 0.925
  2027 -> 2026 monthly means: harmonic RMSE 0.009  constant RMSE 0.022  corr 0.932

bootstrap (resampling the 75 panel cities with replacement, B=2000) ...

=== annual harmonic estimates (95% city-cluster bootstrap CI) ===
prayer     year  amp(min)      amp 95% CI        peak DOY    peak 95% CI      R2_indiv  R2_monthly  amp CI vs 0
fajr      2026     0.033  [ 0.026,  0.039]    157.6   [ 149.6,  164.0]      0.006       0.957   CI excludes 0
fajr      2027     0.020  [ 0.006,  0.037]    182.1   [ 169.8,  207.7]      0.002       0.930   CI excludes 0
sunrise   2026     0.024  [ 0.018,  0.030]    154.3   [ 143.6,  164.3]      0.003       0.924   CI excludes 0
sunrise   2027     0.014  [ 0.003,  0.031]    159.0   [  95.4,  181.0]      0.001       0.854   CI excludes 0
dhuhr     2026     0.008  [ 0.003,  0.014]     27.3   [  -3.5,   87.2]      0.000       0.243   CI excludes 0
dhuhr     2027     0.008  [ 0.004,  0.013]    308.7   [ 257.9,  342.8]      0.000       0.227   CI excludes 0
asr       2026     0.108  [ 0.103,  0.112]    277.5   [ 273.5,  281.6]      0.064       0.988   CI excludes 0
asr       2027     0.115  [ 0.110,  0.122]    275.6   [ 268.7,  284.2]      0.071       0.990   CI excludes 0
maghrib   2026     0.028  [ 0.022,  0.034]      7.9   [  -1.8,   19.5]      0.004       0.922   CI excludes 0
maghrib   2027     0.020  [ 0.008,  0.037]    350.6   [ 331.9,  361.7]      0.002       0.881   CI excludes 0
isha      2026     0.029  [ 0.022,  0.036]      2.6   [  -4.8,   10.6]      0.005       0.920   CI excludes 0
isha      2027     0.025  [ 0.012,  0.043]    353.8   [ 339.6,  363.5]      0.004       0.909   CI excludes 0

=== year-to-year contrast (2026 minus 2027) ===
prayer     amp diff (min)  95% CI              phase diff (days)  95% CI
fajr          +0.013        [ -0.006,  +0.027]      -24.5              [  -50.6,   -10.5]
sunrise       +0.010        [ -0.007,  +0.023]       -4.7              [  -29.5,   +61.9]
dhuhr         -0.000        [ -0.005,  +0.004]      +83.9              [ -129.5,  +156.7]
asr           -0.008        [ -0.013,  -0.004]       +1.8              [   -7.1,    +8.7]
maghrib       +0.007        [ -0.010,  +0.020]      +22.6              [   +6.4,   +45.2]
isha          +0.004        [ -0.015,  +0.018]      +14.1              [   +3.4,   +28.7]

=== cross-year transfer of the 12 monthly means (no refit) ===
prayer     dir       harmonic RMSE [95% CI]          constant RMSE [95% CI]          gain (const - harm) [95% CI]          corr [95% CI]   boot frac gain>0
fajr      26->27   0.018 [0.011, 0.030]   0.019 [0.012, 0.030]   +0.001 [-0.010, +0.013]   0.885 [0.404, 0.941]   0.51
fajr      27->26   0.018 [0.012, 0.030]   0.027 [0.022, 0.035]   +0.009 [+0.002, +0.013]   0.895 [0.617, 0.954]   1.00
sunrise   26->27   0.014 [0.010, 0.025]   0.016 [0.008, 0.029]   +0.002 [-0.009, +0.010]   0.924 [0.155, 0.956]   0.58
sunrise   27->26   0.015 [0.010, 0.026]   0.022 [0.016, 0.030]   +0.007 [+0.000, +0.010]   0.960 [0.375, 0.973]   0.98
dhuhr     26->27   0.015 [0.011, 0.024]   0.014 [0.010, 0.023]   -0.001 [-0.002, +0.001]   0.035 [-0.438, 0.409]   0.14
dhuhr     27->26   0.014 [0.010, 0.023]   0.014 [0.008, 0.023]   -0.001 [-0.002, +0.001]   0.110 [-0.354, 0.479]   0.28
asr       26->27   0.013 [0.010, 0.023]   0.082 [0.078, 0.087]   +0.069 [+0.061, +0.072]   0.995 [0.978, 0.996]   1.00
asr       27->26   0.012 [0.010, 0.023]   0.076 [0.073, 0.080]   +0.064 [+0.054, +0.068]   0.994 [0.977, 0.996]   1.00
maghrib   26->27   0.014 [0.010, 0.024]   0.018 [0.010, 0.030]   +0.003 [-0.008, +0.012]   0.855 [0.422, 0.937]   0.67
maghrib   27->26   0.014 [0.011, 0.024]   0.023 [0.019, 0.030]   +0.008 [+0.003, +0.012]   0.886 [0.641, 0.954]   1.00
isha      26->27   0.009 [0.008, 0.021]   0.019 [0.012, 0.034]   +0.010 [-0.003, +0.016]   0.925 [0.676, 0.965]   0.90
isha      27->26   0.009 [0.008, 0.021]   0.022 [0.018, 0.029]   +0.012 [+0.004, +0.015]   0.932 [0.805, 0.964]   1.00

Notes:
- Residual e = model minus published (min); positive = model late. Fitted tier.
- Harmonic fitted to individual matched city-days with day-of-year phase;
- constant RMSE predicts all 12 target-year monthly means with the fitting year intercept a0.
- Monthly means average over the same matched 75-city panel in both years.
- A small RMSE relative to the minute-rounding noise on individual days is
  expected; the monthly-mean transfer is the relevant test.
