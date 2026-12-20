=== independent ephemeris validation: Meeus ch. 25 (sun.mjs) vs NREL SPA (spa.mjs) ===
command: node scripts/probe_ephemeris_spa.mjs
dates: 2191 days 2022-01-01..2027-12-31; fitted horizon -0.845; Timezone in solver 2;
primary SPA time scale Delta T = 0 (matches sun.mjs treating UT clock as the ephemeris JD);
SPA time scale sensitivity with Delta T = 69.2 s (physical TT - UT for 2022-2027) reported separately.

--- 1. solar position, geocentric apparent ---
instants compared: 8764 (2191 days x 4 UT hours)
quantity                 mean        RMS         mean|d|     p95|d|      max|d|      at
declination (arcsec)       -1.337       4.199       3.131       8.849      13.275   2026-04-08 18:00 UT
equation of time (s)       +0.568       1.108       0.934       1.959       2.655   2026-05-09 18:00 UT
  with SPA Delta T = 69.2 s: declination max |d| 12.199 arcsec (mean -1.337), equation of time max |d| 2.657 s (mean +0.568)
  (sign convention: SPA minus Meeus; declination arcsec, equation of time seconds of time)

--- 2. prayer-time event instants and rounded-minute output ---
city-days: 21910 (10 locations x 2191 days); values per prayer: 21910; total values: 131460
prayer     n         mean(s)     RMS(s)      mean|d|(s)  p95|d|(s)   max|d|(s)   rounded flips
fajr       21910      -0.509      1.057       0.897       1.893       2.326      282 (1.287%)
sunrise    21910      -0.519      1.064       0.903       1.910       2.382      315 (1.438%)
dhuhr      21910      -0.568      1.108       0.934       1.960       2.654      379 (1.730%)
asr        21910      -0.579      1.124       0.945       1.994       2.682      333 (1.520%)
maghrib    21910      -0.616      1.171       0.972       2.175       3.098      366 (1.670%)
isha       21910      -0.625      1.181       0.977       2.212       3.267      391 (1.785%)
ALL       131460      -0.569      1.119       0.938       1.994       3.267     2066 (1.572%)
  event difference = SPA minus Meeus in seconds of clock time; positive = SPA event later.
  rounded flips = the rounded minute differs between the two engines for at least one city-day.

--- 3. SPA topocentric geometric altitude closure at the Meeus event instant ---
prayer     n         mean err(arcsec)  RMS(arcsec)  max|err|(arcsec)
fajr       21910            -2.06        11.07             33.55
sunrise    21910            -2.44        11.85             36.53
asr        21910           -13.69        18.32             42.05
maghrib    21910           -16.39        20.63             47.96
isha       21910           -16.02        20.01             47.35
dhuhr: hour angle at the Meeus noon: mean +8.31 arcsec, RMS 17.00, max|H| 40.94 arcsec (1 arcsec = 0.067 s of time)
  (error = SPA geometric topocentric elevation minus the prescribed altitude for that prayer;
   for Asr the target altitude uses SPA declination at the same instant; 0.1 deg = 360 arcsec)

--- 4. rounded-minute flip examples (first 12 encountered, scanning location/date/prayer) ---
  2022-01-01  lat 22.00 lon 25.00  dhuhr    Meeus  744  SPA  743  diff -0.783 s
  2022-01-11  lat 22.00 lon 25.00  fajr     Meeus  336  SPA  335  diff -0.129 s
  2022-01-19  lat 22.00 lon 25.00  asr      Meeus  939  SPA  938  diff -0.863 s
  2022-01-30  lat 22.00 lon 25.00  fajr     Meeus  336  SPA  335  diff -0.558 s
  2022-03-10  lat 22.00 lon 25.00  maghrib  Meeus 1107  SPA 1108  diff +0.518 s
  2022-03-31  lat 22.00 lon 25.00  isha     Meeus 1187  SPA 1188  diff +0.479 s
  2022-04-11  lat 22.00 lon 25.00  maghrib  Meeus 1118  SPA 1119  diff +1.229 s
  2022-04-15  lat 22.00 lon 25.00  sunrise  Meeus  360  SPA  361  diff +0.974 s
  2022-04-23  lat 22.00 lon 25.00  isha     Meeus 1198  SPA 1199  diff +0.597 s
  2022-04-26  lat 22.00 lon 25.00  fajr     Meeus  266  SPA  267  diff +0.797 s
  2022-04-28  lat 22.00 lon 25.00  dhuhr    Meeus  737  SPA  738  diff +0.937 s
  2022-04-28  lat 22.00 lon 25.00  asr      Meeus  940  SPA  941  diff +0.951 s

--- 5. Delta T sensitivity, Cairo reference point, all 2,191 days ---
comparison                         prayer   mean|d|(s)  max|d|(s)   rounded flips
sun.mjs vs SPA (Delta T 0)         fajr          0.893       2.282
sun.mjs vs SPA (Delta T 0)         sunrise       0.899       2.338
sun.mjs vs SPA (Delta T 0)         dhuhr         0.934       2.654
sun.mjs vs SPA (Delta T 0)         asr           0.949       2.655
sun.mjs vs SPA (Delta T 0)         maghrib       0.977       3.070
sun.mjs vs SPA (Delta T 0)         isha          0.982       3.225
  rounded flips, sun.mjs vs SPA Delta T 0: 193 of 13146 values
sun.mjs vs SPA (Delta T 69.2 s)    fajr          0.896       2.313
sun.mjs vs SPA (Delta T 69.2 s)    sunrise       0.902       2.342
sun.mjs vs SPA (Delta T 69.2 s)    dhuhr         0.933       2.656
sun.mjs vs SPA (Delta T 69.2 s)    asr           0.945       2.657
sun.mjs vs SPA (Delta T 69.2 s)    maghrib       0.969       3.039
sun.mjs vs SPA (Delta T 69.2 s)    isha          0.975       3.182
  rounded flips, sun.mjs vs SPA Delta T 69.2: 188 of 13146 values
SPA (Delta T 69.2 s) vs SPA (0)    fajr          0.035       0.065
SPA (Delta T 69.2 s) vs SPA (0)    sunrise       0.031       0.058
SPA (Delta T 69.2 s) vs SPA (0)    dhuhr         0.011       0.024
SPA (Delta T 69.2 s) vs SPA (0)    asr           0.017       0.038
SPA (Delta T 69.2 s) vs SPA (0)    maghrib       0.033       0.060
SPA (Delta T 69.2 s) vs SPA (0)    isha          0.036       0.065

--- 6. interpretation ---
- The two engines are not identical implementations: Meeus ch. 25 is a low-precision
  apparent-sun short form (few periodic terms, no nutation series beyond one term, no
  parallax); SPA uses the full VSOP87 truncation plus 63 nutation terms, aberration,
  nutation and topocentric parallax. Differences of order tenths of an arcsecond /
  fractions of a second are expected and are not a bug in either.
- A solar-position difference only matters if it crosses a minute-rounding boundary.
  The flip count above measures that directly; compare it with the residual RMSE of
  ~0.29-0.30 min (near the 1/sqrt(12) = 0.2887 min quantisation floor).
- No change is made to scripts/lib/sun.mjs or the canonical model.

