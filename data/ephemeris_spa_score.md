=== would SPA improve agreement with the published tables? (forward, clean 75-city panel) ===
tier fitted (horizon -0.845, latitude bias +0.02); residual e = model - published (min)
coordinate tables are fitted with the same engine that is scored;
2026 fit 2022-01-01..2025-12-31; 2027 fit 2022-01-01..2026-12-09.
SPA primary Delta T = 0 matches sun.mjs time-scale convention; Delta T = 69.2 s shown as sensitivity.

--- forward 2027, clean 75 cities ---
engine            prayer    n        mean      median    RMSE(<2)   |e|<=0.5     exact
Meeus             fajr             27375     0.005    0.003    0.295     96.88%   96.880%
Meeus             sunrise          27375    -0.011   -0.009    0.295     96.89%   96.891%
Meeus             dhuhr            27375    -0.005   -0.007    0.291     97.66%   97.662%
Meeus             asr              27375    -0.006   -0.007    0.306     91.75%   91.748%
Meeus             maghrib          27375    -0.002   -0.002    0.294     96.83%   96.826%
Meeus             isha             27375    -0.016   -0.016    0.297     96.71%   96.712%
Meeus             ALL             164250    -0.006   -0.006    0.296     96.12%   96.120%
  cities fitA 79  fitB 79

SPA (ΔT=0)        fajr             27375    -0.003   -0.005    0.295     97.00%   96.997%
SPA (ΔT=0)        sunrise          27375    -0.019   -0.017    0.295     96.76%   96.756%
SPA (ΔT=0)        dhuhr            27375    -0.012   -0.015    0.291     97.67%   97.666%
SPA (ΔT=0)        asr              27375    -0.013   -0.014    0.306     91.86%   91.861%
SPA (ΔT=0)        maghrib          27375    -0.009   -0.008    0.294     96.94%   96.939%
SPA (ΔT=0)        isha             27375    -0.022   -0.023    0.297     96.62%   96.625%
SPA (ΔT=0)        ALL             164250    -0.013   -0.013    0.296     96.14%   96.141%
  cities fitA 79  fitB 79

SPA (ΔT=69.2s)    fajr             27375    -0.003   -0.005    0.295     96.99%   96.986%
SPA (ΔT=69.2s)    sunrise          27375    -0.019   -0.017    0.295     96.78%   96.782%
SPA (ΔT=69.2s)    dhuhr            27375    -0.012   -0.015    0.291     97.66%   97.662%
SPA (ΔT=69.2s)    asr              27375    -0.013   -0.014    0.306     91.87%   91.868%
SPA (ΔT=69.2s)    maghrib          27375    -0.009   -0.008    0.294     96.92%   96.917%
SPA (ΔT=69.2s)    isha             27375    -0.022   -0.023    0.297     96.63%   96.628%
SPA (ΔT=69.2s)    ALL             164250    -0.013   -0.013    0.296     96.14%   96.141%
  cities fitA 79  fitB 79

--- forward 2026, clean 75 cities ---
engine            n        mean      RMSE(<2)   |e|<=0.5     exact
Meeus             164238     0.003    0.293     96.45%   96.450%
SPA (ΔT=0)        164238    -0.007    0.293     96.27%   96.265%
SPA (ΔT=69.2s)    164238    -0.007    0.293     96.27%   96.269%

--- paired minute agreement on identical values (switching engine A -> B) ---
window   comparison                          n        both  A only  B only  neither   net(B-A)  mean|e| A  mean|e| B
2027     Meeus -> SPA (ΔT=0)               164250  157256     621     655    5718        34    0.25439    0.25444
2027     Meeus -> SPA (ΔT=69.2s)           164250  157269     608     642    5731        34    0.25439    0.25444
2027     SPA (ΔT=0) -> SPA (ΔT=69.2s)      164250  157866      45      45    6294         0    0.25444    0.25444
2026     Meeus -> SPA (ΔT=0)               164238  157190    1217     914    4917      -303    0.25253    0.25284
2026     Meeus -> SPA (ΔT=69.2s)           164238  157205    1202     906    4925      -296    0.25253    0.25283
2026     SPA (ΔT=0) -> SPA (ΔT=69.2s)      164238  158051      53      60    6074         7    0.25284    0.25283
  net(B-A) = values newly correct with B minus values lost relative to A; positive favours B.

--- conclusion ---
Meeus -> SPA (Delta T=0) changes the number of exact matches by 34 on 2027 (n=164250) and -303 on 2026 (n=164238).
That is 0.0207 pp of the 2027 clean panel and -0.1845 pp of the 2026 panel.
No canonical code, parameter or threshold is changed by this experiment.
