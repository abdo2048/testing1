=== Table A4.1: Julian Day test cases ===
date                UT      expected JD    computed JD    diff (days)
  2000-01-01      12   2451545.000000   2451545.000000   +0.0e+0
  1999-01-01       0   2451179.500000   2451179.500000   +0.0e+0
  1987-01-27       0   2446822.500000   2446822.500000   +0.0e+0
  1987-06-19      12   2446966.000000   2446966.000000   +0.0e+0
  1988-01-27       0   2447187.500000   2447187.500000   +0.0e+0
  1988-06-19      12   2447332.000000   2447332.000000   +0.0e+0
  1900-01-01       0   2415020.500000   2415020.500000   +0.0e+0
  1600-01-01       0   2305447.500000   2305447.500000   +0.0e+0
  1600-12-31       0   2305812.500000   2305812.500000   +0.0e+0
   837-04-10     7.2   2026871.800000   2026871.800000   +0.0e+0
  -123-12-31       0   1676496.500000   1676496.500000   +0.0e+0
  -122-01-01       0   1676497.500000   1676497.500000   +0.0e+0
 -1000-07-12      12   1356001.000000   1356001.000000   +0.0e+0
 -1000-02-29       0   1355866.500000   1355866.500000   +0.0e+0
 -1001-08-17    21.6   1355671.400000   1355671.400000   +0.0e+0
 -4712-01-01      12       0.000000       0.000000   +0.0e+0
exact (|diff| < 1e-6 d): 16/16, max |diff| 0.0e+0 d

=== Table A5.1: worked example, 2003-10-17 12:30:30 LST (TZ -7), lon -105.1786, lat 39.742476 ===
inputs: elev 1830.14 m, pressure 820 mbar, temp 11 C, deltaT 67 s, slope 30, rotation -10 (not checked: slope outputs)
quantity                                      expected          computed          diff          tol      pass
JD                                              2452930.312847  2452930.312847222  + 0.000000222  0.00001 day   OK
L (Earth heliocentric longitude)                 24.0182635175      24.018261692  -0.000001826  0.000005 deg   OK
B (Earth heliocentric latitude)                  -0.0001011219      -0.000101122  -0.000000000  1e-7 deg   OK
R (radius vector)                                 0.9965421031       0.996542297  + 0.000000194  5e-7 AU   OK
Theta (geocentric longitude)                    204.0182635175     204.018261692  -0.000001826  0.000005 deg   OK
beta (sun geocentric latitude)                    0.0001011219       0.000101122  + 0.000000000  1e-7 deg   OK
dpsi (nutation in longitude)                        -0.0039984      -0.003998404  -0.000000004  1e-7 deg   OK
deps (nutation in obliquity)                        0.00166657       0.001666568  -0.000000002  1e-7 deg   OK
eps (true obliquity)                                 23.440465      23.440464520  -0.000000480  0.000001 deg   OK
lambda (apparent longitude)                     204.0085537528     204.008551928  -0.000001825  0.000005 deg   OK
ra (geocentric right ascension)                      202.22741     202.227407827  -0.000002173  0.0001 deg   OK
decl (geocentric declination)                         -9.31434      -9.314340091  -0.000000091  0.0001 deg   OK
H (hour angle)                                         11.1059      11.105902014  + 0.000002014  0.0001 deg   OK
H' (topocentric hour angle)                           11.10629      11.106270549  -0.000019451  0.0001 deg   OK
alpha' (topocentric RA)                              202.22704     202.227039292  -0.000000708  0.0001 deg   OK
delta' (topocentric declination)                     -9.316179      -9.316178700  + 0.000000300  0.00001 deg   OK
zenith (refracted)                                    50.11162      50.111622024  + 0.000002024  0.001 deg   OK
azimuth                                              194.34024     194.340240510  + 0.000000510  0.001 deg   OK
eqtime (equation of time)                            14.641503      14.641510771  + 0.000007771  0.0005 min   OK
19/19 quantities within tolerance
note: L/Theta/lambda/R agree to the 6th decimal (diff <= 2e-6 deg = 0.007 arcsec, 2e-7 AU);
this is the printed precision of the report tables and is 600x below the 4.2 arcsec
RMS scale of the D-029 Meeus-vs-SPA comparison, so it does not affect any D-029 conclusion.

=== Table A5.1 events (Appendix A.2, h0 = -0.8333, deltaT 67 s) ===
transit  expected 18:46:04.97          computed 18:46:05.14   diff +0.17 s
sunrise  expected 13:12:43.46          computed 13:12:43.69   diff +0.23 s
sunset   expected 00:20:19.19 (next day) computed 00:20:19.29   diff +0.10 s

=== Table A2.1: sunrise/sunset at Greenwich meridian, 0 UT ===
the report does not state the deltaT used for these rows; 0 s and 60 s are both shown
--- deltaT = 0 s ---
date             lat   sunrise SPA      diff (s)   sunset SPA       diff (s)
1994-01-02    35    07:08:12.66     -0.14    16:59:55.72     -0.18
1996-07-05   -35    07:08:15.30     -0.10    17:01:04.28     -0.22
2004-12-04   -35    04:38:56.85     -0.25    19:02:02.29     -0.21
--- deltaT = 60 s ---
date             lat   sunrise SPA      diff (s)   sunset SPA       diff (s)
1994-01-02    35    07:08:13.01   +   0.21    16:59:56.11   +   0.21
1996-07-05   -35    07:08:15.62   +   0.22    17:01:04.65   +   0.15
2004-12-04   -35    04:38:57.18   +   0.08    19:02:02.69   +   0.19

A2.1 tolerance: the report compares SPA against Almanac values at 1-minute resolution;
SPA-vs-SPA agreement at the sub-second level is the check (max |diff| well under 1 s).
