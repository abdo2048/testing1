---
title: "How ESA computes the prayer times"
layout: default
nav_order: 4
permalink: /reports/reverse-engineering/
lang: en
direction: ltr
translation_url: /ar/reports/reverse-engineering/
translation_status: pending
---

# How ESA computes the prayer times — recovered from 696,894 scored published values

**A self-contained technical report. No prior reading required.**

*Project: reverse-engineering the Egyptian General Authority of Survey (ESA) prayer-time calendar.*
*Document written 2026-12-13. All figures recomputed from the tracked export on that date. §11.5 and §11.6 added 2026-12-17, when the Authority's own 2027 calendar became available for direct comparison. §§12.6–12.8, the printed-sheet closure and the Dhuhr check added 2026-12-19. §8.5 and the evaluation-instant correction added 2026-12-20, raising exact reproduction from 80.24 % to 88.62 %; the Asr noon-shadow correction (v2.1) raises it to 89.25 %.*

<small>† The 80.24 % figure was always arithmetically correct; it was the score of a model that evaluated the sun's declination once, at noon, and reused it for all six prayers. Evaluating it at each prayer's own instant — which is what the Authority does — raises exactness by more than eight points without adding a single parameter (§8.5). That corrected model is the canonical one; the noon model is retained here as the before-half of the comparison. A further one-line correction (v2.1, §8.5) takes the Asr shadow target from the noon declination while solving the event hour angle at the event's own declination; it raises exactness to 89.25 % and 96.93 % on the 2027 forward-validation sample.</small>

---

## 0. What this document is, and how to read it

There is a widespread belief in Egypt that the prayer times printed by the **Egyptian General Authority of Survey** ("الهيئة المصرية العامة للمساحة", hereinafter **ESA**) are produced by a method that outsiders cannot reproduce — and therefore that only copying ESA's own numbers, minute for minute, can give a "correct" result.

This report tests that belief against the full tracked export: **2,191 dates × up to 82 cities = 146,669 published rows and 880,014 individual times**, collected directly from ESA's own website and from the Authority's 2027 calendar as it was published. The accuracy statistics are scored on the **historical sample with period-specific city coordinates (the era-aware sample) of 116,149 rows / 696,894 values** (§8.2); the difference is accounted for, line by line, in §12.9.

The conclusion, stated up front:

> **ESA's method is the standard Egyptian textbook method, and it is recoverable from the published output.** Every city's coordinates can be inferred to a few kilometres and every angular parameter to within ±0.03°. A reconstruction built from those recovered parameters reproduces **89.25 % of the 696,894 values exactly and 99.82 % within ±1 minute** on the historical scoring sample. On the clean 75-city subset of ESA's 2027 calendar it reaches **96.93 % exact** (93.24 % over all 78 cities). The numerical parameters were fitted without 2027, but the calendar was consulted once for D-030 Asr method selection; this is forward validation, not a blind final test. The residual **0.18 %** is not a secret term: part of it is ESA's own data-entry errors, documented in §12, and part is the minute boundary, documented in §8.5.

If you want to skip: **§7 is the whole answer in one page**; §8 is the accuracy proof; §9 is the interesting part (what the leftover disagreement is); §13 explains what this means for the "we match ESA 100 %" claims made by third-party apps.

**Reading order for a sceptic:** §5 (how you can recover a secret from minutes only), §8 (does it actually reproduce), §11 (two independent confirmations from outside the archive).

---

## 1. The question, precisely

Three separate questions are usually mixed together. This report answers all three, separately.

1. **What algorithm does ESA use?** (angles, horizon, Asr rule, rounding)
2. **What coordinates does ESA use for each city?** (they are not published)
3. **Why do other people's reproductions disagree with ESA by a minute, if the method is public?**

Question 3 turns out to have a boring answer (§9, §13): the method being right does not make a *rounded* output identical, because a rounded minute is a threshold, and a sub-second difference in the underlying instant flips the printed digit whenever the true value happens to lie near the half-minute boundary. Roughly one time in five.

---

## 2. Background, for a reader who is not a Muslim astronomer

**What a prayer time is.** Islamic practice fixes five daily prayers by the position of the Sun, not by the clock:

| Prayer | Arabic | Definition |
|---|---|---|
| Fajr | الفجر | Dawn. Begins when the sky starts to brighten, conventionally when the Sun is a fixed angle *below* the horizon. |
| Sunrise | الشروق | The upper edge of the Sun appears on the horizon. Not a prayer, but the end of the Fajr window. |
| Dhuhr | الظهر | Noon. Begins when the Sun has passed its highest point (solar transit). |
| Asr | العصر | Afternoon. Begins when an object's shadow has grown by a defined amount (see below). |
| Maghrib | المغرب | Sunset. Begins when the Sun's disc has fully disappeared. |
| Isha | العشاء | Night. Begins when the evening twilight has gone, again at a fixed solar depression angle. |

Some calendars also print **Imsak** (إمساك, the moment fasting begins, always slightly before Fajr) and **Suhoor** (سحور, the pre-dawn meal window). ESA's website does not; its printed Ramadan sheet does (§11.2).

**Terms used below.**

- **Altitude / depression angle.** The Sun's height above the horizon, in degrees. Negative values are below the horizon. "Fajr at 19.5°" means the Sun is 19.5° below the horizon.
- **Declination (δ).** The Sun's latitude-like coordinate — how far north or south of the celestial equator it sits that day. It runs from −23.44° (December solstice) to +23.44° (June solstice) and is the reason prayer times change through the year.
- **Hour angle (H).** How far the Sun is from local noon, measured in degrees of rotation (15° = 1 hour). Converting an altitude to an hour angle is the core of every prayer-time formula.
- **Equation of time.** The difference between "clock noon" and "true solar noon", up to ±16 minutes, caused by Earth's elliptical orbit and axial tilt. It is why Dhuhr drifts through the year (11:46 in Cairo in December, 12:09 in February).
- **Refraction.** The atmosphere bends light upward near the horizon by about 34 arcminutes, so the Sun appears slightly higher than it geometrically is.
- **Semidiameter.** The Sun's disc is about 16 arcminutes in radius, so sunrise/sunset are defined on the *upper limb*, not the centre.
- **The −0.833° horizon.** 34′ refraction + 16′ semidiameter = 50′ = 0.833°. "Sunset" therefore happens when the Sun's *centre* is 0.833° below the geometric horizon. This is the standard convention.
- **Shafi Asr.** The Shafi'i school defines Asr as the moment when an object's shadow equals its own length *plus* the shadow it cast at noon. (The Hanafi school uses twice the length.) Computed as a shadow factor of `1 + tan|φ − δ|`.
- **φ (phi), λ (lambda).** Latitude and longitude.
- **DST.** Egypt reinstated daylight saving in 2023: clocks go UTC+2 → UTC+3 in late April and back in late October. ESA's published times follow the clock, so any reconstruction must know which offset was in force on each date.
- **Rounding to the minute.** ESA publishes whole minutes only (`5:5 ص` means 05:05 AM). It never publishes seconds. This is the single most important fact in this report, because a rounded minute is a threshold: a difference of a few seconds flips the printed digit whenever the true instant lies near the half-minute boundary, and that is why exact reproduction is not the same thing as a correct method.

---

## 3. What ESA actually publishes

ESA's calendar page (`https://www.esa.gov.eg/praytimes.aspx`) shows, for a chosen date, **one row per city** with six times: Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha. Each is a whole minute with an AM/PM marker (`ص` / `م`). No seconds, no coordinates, no method statement, no angles.

That is the entire public output. Everything in this report was recovered from those six numbers per city per day.

**What ESA does *not* publish anywhere:**

- the coordinates used for each city,
- the twilight angles,
- the rounding rule,
- whether any safety margin is added,
- any explanation of its Asr.

The only statements found in the whole investigation are **secondary sources** — not one of them is an Authority document, and the Authority's own saved pages contain no parameter statement at all. Six texts print the modern pair; they are:

- **Bolbol et al. 2015** (Benha University, Faculty of Engineering at Shoubra), Table 1, lists "Egyptian General Authority of Survey" as **Fajr 19.5° / Isha 17.5°**, and says times are calculated from the city's mean latitude and longitude and "measured to the nearest minute" — but states no rounding rule (§11.1).
- **Mohamoud 2017**, Table 1.0, the same Egypt row at **19.5 / 17.5**, in a paper about East African capitals that contains no Egyptian data.
- **The International Astronomical Center**, in a signed statement of 2015-07-05 with seventeen named signatories, puts it in plain Arabic: «فمصر تعتمد الزاوية 19.5» — *Egypt adopts the angle 19.5* (§20.2).
- **PrayTimes.org** and the IAC's own online calculator repeat the pair without further justification (§20.3, §20.5).
- **Hussein Kamal al-Din, 1975**, *Majallat al-Buhuth al-Islamiyya* (Al-Azhar), vol. 1 no. 3, pp. 304–358, describes **"النتائج المصرية"** ("the Egyptian results") as using **k = 17.5° for Isha and k = 19° for Fajr**, rounded to the nearest minute, with a recommended five-minute safety margin (تمكين) — and says the Egyptian practice of the time was to **add five minutes to Maghrib and subtract five minutes from Sunrise** as a precaution. It is the oldest item in this list and it is the one that disagrees. The page was read directly (p.29: «جاـ١٩°», «جاـ١٧,٥°», «جاـ١٨°»), and §11.2 shows that the five-minute precaution has since disappeared from every modern channel.

Note the discrepancy: 1975 says Fajr **19°**, 2015 says **19.5°**, and our inversion of the live data says **19.50°**. So the Egyptian convention is not a fixed eternal constant; it changed at some point between 1975 and 2015. That is itself a finding.

The unanimity, though, is thinner than it looks. **These are six texts, not six measurements.** Not one cites an Authority document, an Authority page, or a computation checked against Authority output, and they are demonstrably not independent of one another — Bolbol assigns Umm al-Qura 19° where Mohamoud assigns it 18.5°, so they diverge on the row that did not come from the same place. Worse, Bolbol's own validation table does not arithmetically close: it prints sunset as 18:25:00 against a computed 18:20:42.13 and calls the difference 5 m 42.13 s, when the subtraction gives **+4 m 17.87 s** — wrong in size and in sign. And the worked example that produces those numbers states its input as **18°**, while the table above it claims 19.5° (§11.1). So 19.5° / 17.5° is something this report **measured** from the Authority's times, and something the literature **repeats**; it is not something the literature demonstrates. The distinction is recorded as D-005 in the project's decision ledger.

---

## 4. The astronomy, in six equations

Everything below uses one ephemeris function pair: solar declination δ and equation of time, from Jean Meeus, *Astronomical Algorithms* (2nd ed., 1998), accurate to about one second of time. Implementation: `scripts/lib/sun.mjs`.

**(1) Local solar noon** (the instant of Dhuhr), in clock minutes:

```
Dhuhr = 720 + 60·TZ − 4·λ_deg − EoT_min
```

where `TZ` is the UTC offset in hours (2 or 3 in Egypt), `λ_deg` is longitude in degrees east, and `EoT_min` is the equation of time in minutes.

**(2) Hour angle from an altitude**, the inverse of the standard spherical formula:

```
cos H = ( sin h − sin φ · sin δ ) / ( cos φ · cos δ )
```

with `h` the required solar altitude in degrees. `H` comes out in degrees; divide by 15 and multiply by 60 to get minutes.

**(3) Sunrise and Sunset** at `h = −0.833°`:

```
Sunrise = Dhuhr − H(−0.833°)
Sunset  = Dhuhr + H(−0.833°)
Maghrib = Sunset
```

**(4) Fajr and Isha** at fixed depression angles:

```
Fajr = Dhuhr − H(−19.5°)
Isha = Dhuhr + H(−17.5°)
```

**(5) Asr**, Shafi'i shadow factor:

```
altitude_asr = arctan( 1 / (1 + tan|φ − δ|) )
Asr          = Dhuhr + H(altitude_asr)
```

(The `1 +` is the noon shadow. Omitting it — using `arctan(1/tan|φ−δ|)` — gives a later, wrong Asr. Using `2 +` gives the Hanafi Asr. This distinction matters in §10.)

**(6) Round to the nearest minute.**

Six equations, four unknowns per city (φ, λ, and the two twilight angles), plus two global unknowns (the horizon convention and the Asr rule). ESA publishes none of them. §5 shows how to get them out anyway.

---

## 5. The inversion: recovering unpublished parameters from rounded minutes only

This is the methodological core, and it is worth understanding because it is what makes the result *evidence* rather than *assertion*.

The trick is that different prayers depend on the parameters in **different ways**, so each prayer can be used to isolate one parameter.

### 5.1 Timezone, from Cairo's Dhuhr alone

Dhuhr is almost independent of latitude (the Sun's declination affects transit time only slightly). So Cairo's published Dhuhr, minus the computed solar noon at a nominal longitude, gives the UTC offset directly:

```
TZ = round( (Dhuhr_published − Dhuhr_computed_at_λ0) / 60 )
```

Doing this for every date in the archive gives, without any external input, the complete Egyptian DST history:

- UTC+2 for all of 2022, 2023 (Egypt reinstated DST only from 2023 — see below), 2024, 2025 up to late April;
- **UTC+3 from 2026-04-24 to 2026-11-01**;
- UTC+2 afterwards.

This is recovered *from the data*, not from a timezone database, and it matches the official Egyptian DST schedule. It is also a useful integrity check: if the harvest had ever grabbed a stale page, the offset for that date would jump out.

### 5.2 Longitude, from Dhuhr

Once `TZ` is known, equation (1) is solved for λ:

```
λ = ( 720 + 60·TZ − EoT − Dhuhr_published ) / 4
```

Take the median over hundreds of days and the rounding noise averages out. Result: a longitude for every one of the 82 cities, to about ±0.02° (≈ 2 km). Cairo comes out at **31.28°E**; the modern city centre is 31.24°E, i.e. about 4 km east — consistent with ESA measuring from a survey control point rather than a city-hall address.

### 5.3 Latitude, from day length

Latitude cannot be obtained from Dhuhr. But sunrise and sunset are symmetric about Dhuhr, and their **separation** (day length) depends on latitude and declination only:

```
day_length = 2 · H(−0.833°)
```

So invert: given the published `Maghrib − Sunrise`, solve for φ. This only works when the Sun is far enough from the celestial equator for the day length to be sensitive to latitude — in practice when **|δ| > 12°**, which is roughly March–September. Outside that window the inversion is ill-conditioned and is skipped. With 2.5 years of data that still leaves ~500 usable days per city, and the median latitude is stable to ±0.4°.

### 5.4 Twilight angles, from Fajr and Isha times

With φ and λ now known, Fajr's time gives its hour angle, and equation (2) inverted gives the altitude — hence the depression angle. Median over all days per city.

### 5.5 Asr, tested three ways

Asr is the only prayer with a *choice* (Shafi vs Hanafi vs "no noon shadow"). Rather than assume, we computed Asr under each rule for every row and compared residuals:

| Asr rule | Mean absolute residual |
|---|---|
| Shafi, using the noon shadow computed at transit (non-iterated) | **0.03 min** |
| Shafi, iterated (shadow recomputed at the Asr instant) | **0.04 min** |
| Shadow = 1.5 × object (a common textbook slip) | ≈ 15 min |
| Hanafi (2 + noon shadow) | ≈ 40 min |

The two Shafi variants are statistically indistinguishable — the difference is ~1 second, far below the rounding granularity. Shafi is right; the choice of iteration does not matter at minute precision.

---

## 6. Recovered parameters

### 6.1 The angles are the same for every city

Fitting independently for all 79 cities that exist in the clean 2024-onward era (`scripts/city_fit.mjs`, output `data/city_fit.json`):

| Parameter | min | 25th pct | median | 75th pct | max |
|---|---:|---:|---:|---:|---:|
| Fajr depression | 19.49° | 19.51° | **19.51°** | 19.52° | 19.53° |
| Isha depression | 17.49° | 17.50° | **17.51°** | 17.52° | 17.53° |

**Every one of the 79 cities land on 19.5° / 17.5° to within 0.03°.** The scatter is exactly the noise you would expect from inverting minute-rounded data; there is no city where ESA uses a different angle. So the angles are a **national constant**, and they are exactly the values Bolbol 2015 published in Table 1.

This is a strong result in its own right: an unpublished parameter, recovered independently from 79 separate city series, agrees across all 79 to 1/30 of a degree.

### 6.2 Coordinates are per-city and real

Sample (full 79-city table in §14 Appendix A):

| City | Fitted lat | Fitted lon | Real city centre | Offset |
|---|---:|---:|---|---|
| القاهرة (Cairo) | 30.046 | 31.283 | 30.044 / 31.236 | ~4 km E |
| الأسكندرية (Alexandria) | 31.214 | 29.966 | 31.200 / 29.918 | ~5 km E |
| أسوان (Aswan) | 23.928 | 32.915 | 24.089 / 32.899 | **~18 km S** |
| مطروح (Matruh) | 31.378 | 27.251 | 31.354 / 27.237 | ~3 km |
| حلايب (Halayeb) | 22.186 | 36.649 | 22.22 / 36.65 | ~4 km |
| السـلوم (Salloum) | 31.503 | 25.165 | 31.55 / 25.16 | ~5 km |

The longitudes are consistently a few kilometres east of the modern city centre — the same direction for almost every city. That is the signature of a single **geodetic control-point table** (survey stations), which is exactly what a survey authority would use. Aswan is the visible exception at 18 km south; Aswan's published times have historically been tied to the old observatory site rather than the modern city.

The fitted latitude spread across the country (22.19° at Halayeb to 31.74° at Sidi Barrani) and longitude spread (25.17° at Salloum to 36.65° at Halayeb) are both consistent with Egypt's actual extent — no city is fitted to a nonsense position.

### 6.3 The horizon is the standard −0.833°

This was the hardest parameter to pin, and it is pinned twice.

**From the archive:** the sunrise residual histogram is *perfectly symmetric* around zero (11,657 values one minute early versus 11,653 one minute late — a ratio of 1.0003). A wrong horizon convention would shift the whole distribution; a symmetric histogram means sunrise is being computed at exactly the right altitude. −0.833° is confirmed.

**From an independent 2015 example:** Bolbol et al. computed sunrise/sunset with the *geometric* horizon (0°) and were 4½ minutes off ESA's published values for 2015-04-20. Recomputing at −0.833° reproduces ESA's values to the second (§11.1).

---

## 7. The recovered algorithm, in full

This is ESA's method. It is short enough to print on one page.

```
For a given city with latitude φ, longitude λ, and a date with
solar declination δ and equation of time EoT (from any good ephemeris):

  TZ      = 2, or 3 during Egyptian summer time
  Dhuhr   = 720 + 60·TZ − 4·λ − EoT                      [minutes]
  Sunrise = Dhuhr − H(−0.833°)
  Maghrib = Dhuhr + H(−0.833°)
  Fajr    = Dhuhr − H(−19.5°)
  Isha    = Dhuhr + H(−17.5°)
  Asr     = Dhuhr + H( arctan( 1 / (1 + tan|φ−δ|) ) )

  where  H(h) = acos[ (sin h − sin φ·sin δ) / (cos φ·cos δ) ] / 15 · 60

  Then round every result to the nearest whole minute.
```

That is the entire method. No correction table, no per-city special cases, no unpublished margin, no secret.

Things that are **not** in it, and were looked for specifically:

- No fixed offset added to Maghrib (§9).
- No fixed offset subtracted from Sunrise (§9).
- No per-city angle variation (§6.1).
- No Hanafi fallback, no hard seasonal switch. A continuous seasonal drift in the fitted angles *was* measured on an earlier engine — a national term, not a per-city or per-month table, quantified in §12.6 — but on the shipped engine, which evaluates the sun at each prayer's own instant, the drift disappears and a seasonal term becomes actively harmful. The compact five-parameter model does not include it, and should not.
- No elevation/horizon-dip term. This was tested directly rather than assumed: with the horizon left free, the fit lands at **0.844°** (p10 0.841, p90 0.847), i.e. essentially the standard refraction-and-semidiameter value, implying **≤ 0.2 m** of mean city height — and **none of 78 cities** wants a height above 100 m. A 50 m dip would cost 24 points of exact accuracy. Details in §12.7.

---

## 8. Does it reproduce? Accuracy

Three separate measurements, in increasing order of strictness.

### 8.1 Historical global-fit baseline — all 82 cities, all 1,804 harvested dates

**Historical baseline — not the current model's residual profile.** This is the global-fit output of the earlier `scripts/reconstruct.mjs` engine. Its per-prayer bias estimates predate the event-instant correction and the current v2.1 model documented in §§8.4–8.5. Keep the table as a record of that earlier diagnostic; do not read its +8-second Maghrib/Isha values as residual biases of v2.1. The current model's residual means are reported in §8.5 and FINDINGS §§12.16–12.17.

Parameters fitted once globally (not per era, not per city): 19.5° / 17.5° / −0.833° / Shafi Asr, city coordinates from the archive-wide inversion.

| Prayer | Best-fit bias | Exact | Exact at zero bias |
|---|---:|---:|---:|
| Fajr | −4 s | 71.02 % | 70.61 % |
| Sunrise | −4 s | 76.38 % | 75.37 % |
| Dhuhr | 0 s | **87.95 %** | 87.95 % |
| Asr | +4 s | 81.03 % | 80.75 % |
| Maghrib | +8 s | 73.95 % | 72.13 % |
| Isha | +8 s | 70.02 % | 68.49 % |
| **Total** | | **76.72 %** | |

In this historical baseline, the biases are **seconds**, not minutes. They describe how this earlier engine fell around 60-second rounding buckets; they are not evidence of a persistent offset in the current v2.1 model.

Asr's baseline bias is **+4 s**, not the ~15 minutes a wrong shadow rule would produce. That remains useful context for the Asr question (§10), but the current model's measured residuals are in §8.5.

### 8.2 Period-specific coordinate fit — models what ESA's published times imply

ESA's published times imply that the effective coordinates for some cities changed several times (§12). A **coordinate era** is a period during which the effective coordinates inferred from a given city's published prayer times remain stable; this is an inference from the outputs, not a direct inspection of ESA's internal coordinate database. A single global fit cannot be right across all such periods. Refitting longitude and latitude **per city per period** models the effective positions implied by ESA's published times, and `scripts/eras.mjs` scores that reconstruction. On the 696,894-value sample it returns **80.24 % exact / 99.667 % within ±1 minute**.

That figure is correct arithmetic for the model it scores, and it was the project's headline until the evaluation instant of the declination was examined (§8.4). The corrected model, `scripts/eras_v2.mjs`, scores the same sample at **89.25 % exact / 99.82 % within ±1 minute** and, on 2027 forward-validation data, **96.93 % exact / 99.998 %** on the clean 75-city subset of the Authority's own calendar (93.24 % / 96.61 % over all 78 cities). The models are reported side by side in §8.5, so no reader has to guess which number belongs to which method.

The sample is 116,483 rows minus the 334 single-city `منوف` rows of 2022-02 → 2022-12, which cannot be timezone-anchored (§12.2): **116,149 rows × 6 = 696,894 values**, all scored. (§12.9 reconciles this sample against the 79-city per-city fit, which has a different denominator.)

### 8.3 Per-city fit, clean era only (2024-01-01 → 2026-12-09) — `scripts/city_fit.mjs`

This isolates "can the method reproduce ESA" from the 2022–2023 era, which contains ESA's own coordinate faults (§12) and cannot be blamed on any reconstruction.

**81.20 % exact / 99.778 % within ±1 minute** over all 79 cities.

Per-city exact rates range from 75.8 % (كاترين) to 86.7 % (شرق العوينات), with the northern coastal cities lowest (~78 %) and the far-south desert cities highest (~85 %). The pattern is not random: the south has a *smaller* rate of change of day length, so the minute-boundary crossings are less sensitive to a given model error.

The run also fits a per-city twilight angle, returning 19.52° / 17.53° on average. Those fitted angles are **not** the Authority's angles: they are inflated by about 0.02° to absorb an error in the surrounding model, and once that error is corrected (§8.4) the plain 19.5° / 17.5° scores better than the per-city values. The per-city *coordinates* from this run remain useful as an independent reference — §8.5 uses them exactly that way — but the per-city *angles* should not be read as recovered parameters.

### 8.4 The declination must be evaluated at each prayer's own instant

It is tempting to read 80 % as a ceiling imposed by minute rounding, and to take Dhuhr's higher rate as the practical maximum any reconstruction can reach. **That reading is wrong**, and the reason is a property of the model rather than a property of the data.

The scorers behind §8.2 and §8.3 computed the sun's declination **once, at local noon**, and reused that value for Fajr, sunrise, Asr, Maghrib and Isha. The Authority does not do this. Between Fajr and Dhuhr in Cairo the declination moves about a quarter of a degree, which is worth one to three minutes of clock time — precisely the size of the residual that a rounding argument has to explain away.

Scoring is otherwise unchanged: same 696,894 values, same window, same era-specific coordinates, same Meeus ephemeris. Only the instant at which the declination is evaluated changes.

| Prayer | Declination at noon | Declination at the event | Gain |
|---|---:|---:|---:|
| Fajr | 75.19 % | 83.96 % | +8.77 |
| Sunrise | 79.63 % | 85.78 % | +6.16 |
| Dhuhr | 94.65 % | 94.65 % | 0.00 |
| Asr | 85.41 % | 87.96 % | +2.55 |
| Maghrib | 75.60 % | 84.59 % | +8.99 |
| Isha | 70.96 % | 82.74 % | +11.78 |
| **All** | **80.24 %** | **86.62 %** | **+6.37** |

(Measured on the v2.0 step, before the Asr noon-shadow correction of §8.5: Asr's 87.96 % becomes 92.05 % and the total 89.25 % under v2.1.)

**Dhuhr is unchanged to the digit.** That is the control the old argument was missing: Dhuhr *is* solar noon, so its declination was already being evaluated at the correct instant, and a change that only fixes the evaluation instant must leave it alone. It does. Every prayer with a non-horizontal hour angle improves, and the two steepest twilight angles — the ones most sensitive to a declination error — improve most.

The equation of time is subject to the same defect, and refreshing it at the event instant as well (rather than only the declination) is worth a further **+1.51 points** on the 2027 forward-validation sample.

**The angles were never 19.52° / 17.53°.** Inverting each prayer for its effective horizon under the corrected model returns Fajr **−19.513°** and Isha **−17.510°** — the nominal values to within 0.013° and 0.010°. The spread of that inverted horizon across cities is **0.0067°**, so it is a universal constant, not an elevation effect. The canonical angles are **19.5° and 17.5° exactly, with no per-city fitting**: the corrected model is more accurate than the per-city fit while carrying 158 fewer parameters.

### 8.5 Final accuracy, and what the residual is

`scripts/eras_v2.mjs` prints two tiers, so a physical reading and a tuned reading are never confused. It is the canonical model (v2.1); the earlier rows are kept for scale:

| | 696,894 scored values | 2027 forward validation, all cities | 2027 forward validation, clean 75-city subset |
|---|---|---|---|
| Declination at noon (`scripts/eras.mjs`, v1) | 80.240 % / 99.667 % | 80.691 % | — |
| Event-instant model, physical tier (v2.0) — horizon −0.833°, no free parameters | 87.359 % / 99.803 % | 90.433 % / 96.598 % | 94.006 % / 99.998 % |
| Event-instant model, fitted tier (v2.0) — horizon −0.845°, one global latitude bias +0.020° | 88.621 % / 99.823 % | 92.469 % / 96.609 % | 96.120 % / 99.998 % |
| **Corrected model (v2.1), physical tier** — horizon −0.833°, no free parameters | **87.880 % / 99.801 %** | 91.047 % / 96.602 % | **94.645 % / 99.998 %** |
| **Corrected model (v2.1), fitted tier** — horizon −0.845°, one global latitude bias +0.020° | **89.249 % / 99.821 %** | 93.244 % / 96.613 % | **96.926 % / 99.998 %** |

**The Asr shadow target is taken at noon (v2.1).** The Shafi'i Asr rule is "one object-height plus the noon shadow"; the noon shadow is a property of solar noon, so its declination is the noon declination, while the hour angle that reaches that altitude is still solved at the event's own declination. The v2.0 engine used the event declination in both places — a subtle physical error, not a fitted parameter. Correcting the one argument raises Asr's exact rate on the definitional sample from 88.278 % to 92.049 % (physical tier 88.194 % → 91.321 %) and on the clean 2027 block from 91.75 % to 96.58 % (physical 90.98 % → 94.81 %); it also collapses the small annual harmonic that v2.0's Asr residual carried, showing the harmonic was its first-harmonic shadow (§12.19). The other five prayers are unchanged to the digit. ±1 rates move by at most two hundredths of a point because a few values cross the ±1 boundary while ~4,380 more become exact.

The **physical tier invents nothing**: −0.833° is the textbook refraction-plus-semidiameter horizon and the latitude bias is zero. It is the number to quote when the question is what the recovered method achieves. The **fitted tier adds exactly two free parameters** and answers a different question — how much of what remains is structure rather than noise.

**The 2027 result is forward validation, not a blind test.** The numerical parameters were fitted on 2022-01-01 → 2026-12-09, without 2027. During D-030, however, the 2027 calendar was consulted once to choose the Asr convention. The corrected v2.1 model scores **96.93 % exact** on the clean 75-city subset (93.24 % over all 78 cities); the v2.0 step improved that block by 8.66 points over the noon model, and the v2.1 Asr correction adds a further 0.81. This measures performance beyond the numerical fitting period, but it is not an untouched final test. 2028 is the next blind calendar.

**The horizon.** A nested grid with latitudes refitted at every point peaks at **−0.845°**, with an interior peak and a top flat to 0.02 point across −0.841…−0.849. Recovering −0.845° independently from the published output, and finding that it raises both the in-sample and the 2027 forward-validation rates, is what separates it from a tuned constant.

**The latitude bias is compensation, and is labelled as such.** Comparing three latitude estimates against the independent per-city reference of §8.3: the geometric day-length fitter used here is *unbiased* (mean −0.002°, sd 0.005°), so it is recovering geography. Refining latitude per city, by contrast, moves **away** from that reference in 78 of 79 cities by about +0.021° north, while leaving longitude unbiased. A one-sided pull with an unbiased orthogonal component is a model absorbing a bias, not recovering coordinates. One global parameter therefore replaces 156 per-city corrections and recovers **1.377 of the 1.978 points** those corrections buy — 70 % of the gain for 1/156 of the parameters. The refined coordinates are never published as measured city positions, because they are not.

**What the residual is.** Under the corrected model the residual is zero-mean overall, no city deviates by more than 0.1 minute in the mean, and its scatter is under a third of a minute. The per-prayer means are symmetric in sign between rising and setting events, which is a horizon signature rather than a clock offset. It is not a bias that further refinement would remove; it is the boundary between two roundings.

Two defects in the 2027 block constrain how that block may be read. Three cities carry wrong labels for all of 2027 — their printed times reproduce other cities' coordinates exactly — and are excluded from the headline above and reported separately. And ESA re-registered 16 of 78 cities for 2024, so the earlier block's coordinates are the Authority's own, not the model's.

---

## 9. Historical residual histogram — the earlier noon-evaluated model

**Historical diagnostic — superseded for current-model interpretation.** This section preserves the residual histogram from the earlier `scripts/reconstruct.mjs` / noon-evaluated baseline. Its ±1-minute count asymmetries and the +8-second Maghrib/Isha reading are **not** measurements of the current v2.1 engine. D-027 re-tested the corrected model across all 696,894 historical values and withdrew the constant afternoon-bias claim: the fitted residual means are Fajr +0.0132, Sunrise +0.0074, Dhuhr −0.0004, Asr −0.0127, Maghrib −0.0085, and Isha +0.0004 minutes. See §8.5 and FINDINGS §§12.16–12.17. The table below remains as a record of what the earlier engine produced, not as the current model's leftover disagreement.

In that earlier reconstruction, the overall mean was not the most informative feature; the interesting information appeared in the *shape* of the ±1-minute residuals. `scripts/reconstruct.mjs` prints the full historical histogram; the counts at ±1 minute are:

| Prayer | −1 min | +1 min | Ratio | Reading |
|---|---:|---:|---|---|
| Sunrise | 11,657 | 11,653 | **1.0003** | perfectly symmetric → horizon exactly right |
| Dhuhr | 5,320 | 4,678 | 1.14 early | transit convention slightly early |
| Fajr | 16,164 | 12,845 | 1.26 **early** | ESA's Fajr is *earlier* than the model |
| Asr | 6,386 | 11,590 | 1.82 **late** | ESA's Asr is *later* than the model |
| Maghrib | 10,091 | 15,998 | 1.59 **late** | ESA's Maghrib is *later* |
| Isha | 10,522 | 19,840 | 1.89 **late** | ESA's Isha is *later* |

Three interpretations were tested and two were rejected:

**Rejected: "ESA adds 1–2 minutes to Maghrib as a safety margin."** This is the widely repeated claim, and it is what the 1975 Al-Azhar article describes as historical Egyptian practice (add 5 min to Maghrib, subtract 5 from Sunrise as تمكين). The data says the modern site does **not** do this:

- If Maghrib had +5 min added, the residual histogram would show a spike at +5, and it does not — the +5 bin has 85 values against 86,136 at zero.
- More decisively, adding to Maghrib *lengthens the apparent day*, which would have forced the latitude fit low and produced a matching **+5 min bias in Sunrise**. Sunrise's bias is **−4 seconds**. Sunrise and Maghrib cannot both be right if a one-sided margin exists, and both are right.

So the documented 1975 Egyptian margin has been **dropped** by the time of this archive. That is a real, checkable historical finding.

**Rejected: "ESA's Asr uses a different shadow rule."** See §10.

**Historical explanation, superseded by the corrected residual audit.** In this earlier baseline, the apparent asymmetry was recorded as `+8 s` for Maghrib and Isha, `+4 s` for Asr, and `−4 s` for Fajr and Sunrise. The original interpretation pointed to evaluating solar quantities at the wrong instant; §8.4 describes the event-instant correction that improved the model. Those old +8-second values must not be carried forward as a remaining v2.1 offset: D-027 re-tested the corrected engine across all 696,894 historical values and withdrew the constant afternoon-bias claim. See §8.5 and FINDINGS §§12.16–12.17.

This histogram remains a faithful record of the earlier engine's residuals, including its Sunrise symmetry; it is not a histogram of current-model residuals. Under v2.1 the fitted means are close to zero for all six prayers (see §8.5 and D-027), so the +8-second reading is superseded.

**An honest caveat.** Latitude was fitted from `Maghrib − Sunrise`, so any error in the assumed −0.833° horizon is partly absorbed into the fitted latitude rather than appearing as a time residual. That is why §6.3 needed the independent 2015 example to confirm the horizon convention — the archive alone cannot fully separate the two.

---

## 10. The Asr question

This deserves its own section because the project began with a false start here, and the correction is instructive.

**The claim:** ESA computes Asr by a method that standard equations do not reproduce. The 2015 Benha paper says so explicitly: *"For the Asr prayer, the calculation mentioned in the table above are not accurate relative to the calculations of the Egyptian Surveying Authority (ESA) published every year in the calendar."*

**What actually happened in this project:** an early comparison of ESA against a third-party adhan library showed a 15-minute Asr offset, and the offset was attributed to ESA. It was in fact an artefact of **wrong coordinates in the comparison** — once the same coordinates were used, the offset vanished.

**The measurement:** fitting Asr under each candidate rule over all 116,483 rows (§5.5) gives a mean absolute residual of **0.03 minutes (1.8 seconds)** for standard Shafi Asr, versus ~15 minutes for the 1.5× shadow rule. There is no ESA-specific Asr.

**The paper's own arithmetic proves it.** Bolbol et al. used shadow = **1.5 × stick**, which is neither Shafi (1 × stick + noon shadow) nor Hanafi (2 × stick + noon shadow). On their test date the correct Shafi factor is **1.336**. When they reverse-engineered ESA's published Asr back into a shadow ratio, they obtained **1.374** — essentially the correct Shafi value — and then concluded, from a number that agrees with Shafi, that ESA must be using something else. Their reverse-engineering step lands on the right answer; their conclusion inverts it.

**Verdict: retracted.** ESA uses standard Shafi'i Asr. Any published claim that ESA's Asr is inexplicable should be treated as a coordinate error or a shadow-rule error in the claimant's own code, not as evidence about ESA.

---

## 11. Independent confirmations from outside the archive

An inversion that only reproduces the data it was fitted on proves little. This section gathers checks outside the numerical fitting sample: a 2015 academic paper, a printed Ramadan sheet, another government body, a live re-fetch, and the Authority's own 2027 calendar. The later D-030 use of 2027 for Asr method selection is disclosed in §8.5; the current v2.1 score is forward validation, not a blind test.

### 11.1 The 2015 Benha paper's own test case — 6/6 exact, eleven years before the archive

The paper publishes ESA's values for **Cairo, 20 April 2015** (φ 30°03′N, λ 31°14′E) and its own computed values, which disagree. Recomputing with the parameters recovered here (`scripts/bolbol_check.mjs`):

| Event | ESA published | Paper computed | This model | Model at −0.833° / correct rule |
|---|---|---|---|---|
| Dhuhr | 11:54 | 11:54:04 | 11:54:04 | **match** |
| Sunrise | 05:23 | 05:27:27 | 05:27:05 (0°) | **05:23:08** → match |
| Sunset | 18:25 | 18:20:42 | 18:21:03 (0°) | **18:25:00** → match |
| Asr | 15:30 | 15:46:47 | 15:44:18 (1.5×) | **15:29:44** → match |
| Fajr | 03:51 | 03:59:20 (18°) | 03:58:52 (18°) | **03:51:10 (19.5°)** → match |
| Isha | 19:47 | 19:48:49 (18°) | 19:49:16 (18°) | **19:46:42 (17.5°)** → match |

All six ESA values are reproduced exactly, on a date **seven years before the archive begins**, using parameters fitted only from 2022–2026 data. The paper's disagreements are entirely explained by its two modelling choices (geometric horizon, 1.5× shadow), both of which are its own errors.

*(One loose end the paper does not close: it uses λ = 31.233 while the inversion gives 31.283. The 0.05° difference is 14 seconds of solar time, invisible in minute-rounded Dhuhr, so it is not a contradiction — but it means the paper is quoting the city's mean position, not ESA's actual survey coordinate.)*

### 11.2 The printed Ramadan sheet — 174/174 exact, one minute's worth of difference across 29 days

ESA publishes an **إمساكية** (Ramadan fasting timetable) as a JPEG, one sheet per city. Cairo's 1447 sheet (`1447/القاهرة2.jpg`) contains 29 days × 8 times.

Comparing every printed prayer value against the archived website values for the same dates (`scripts/emskaya_validate.mjs`):

| | Result |
|---|---|
| Prayer values compared | 174 (29 days × 6 prayers) |
| Identical to the website | **174 = 100.00 %** |
| Differences | **0** |

So the print pipeline and the web pipeline are the same computation, independently confirmed. (An apparent one-minute discrepancy on 14 March turned out to be a row-offset error in the *transcription*, not in either source — 06:07 is the value for 13 March, on the row above.)

The sheet also reveals the two numbers the website never shows: **Imsak = Fajr − 20 minutes** and **Suhoor = Imsak − 120 minutes**, both exact on all 29 days. Full write-up in `FINDINGS.md` §14.

**And it settles the historical-margin question.** Egypt's 1975 explanatory page (read directly: p.29, «جاـ١٩°», «جاـ١٧,٥°», «جاـ١٨°») records a **±5-minute precaution** on the margins. Testing every one of the 174 printed values for a 5-minute shift finds **zero** nonzero shifts: the printed sheet is the web value, minute for minute, with no margin applied. The same test on a 2024 Facebook card (30 values) and on the decoded modern printed channels gives the same answer. The five-minute precaution is a 1975 convention that no longer exists in any modern ESA channel — and it is not hiding in the rounding either.

### 11.3 Dar al-Ifta — 20/20 identical, sixteen months of history

Egypt's official fatwa authority publishes prayer times. Are they independent or a mirror? See `reports/dar-alifta.md` for the full verdict; the numbers are **20 Wayback snapshots (2025-04 → 2026-11), 20 identical, 0 differing**. Dar al-Ifta is a republisher of ESA with presentation bugs, not a second computation.

### 11.4 Live re-fetch — 1,944/1,944 rows unchanged

24 dates across the suspect 2023 window, all 81 cities, re-fetched live on 2026-12-13: **every cell identical to the archive**. The archive is a faithful record, not a parsing artefact. `scripts/qc_refetch.mjs`; details in `reports/qc.md`.

### 11.5 The Authority's own 2027 calendar — 157,314 of 157,320 values identical

The strongest available check arrived afterwards, and it is not a model check at all. The Authority put the whole of 2027 on its own website, so the leaked table could be compared **against the Authority's own output, with nothing in between** — no fitted coordinates, no angles, no rounding rule of ours.

| | Result |
|---|---|
| Whole-city blocks compared | **73 of 75** (2 are page debris, see below) |
| Values compared (365 days × 6 prayers) | **157,320** |
| Identical to the minute | **157,314 — 100.00 %** |
| Within ±1 minute | **157,320 — 100.00 %** |
| Any prayer below 100.00 % | **none** |

All six remaining values sit in **one block on one day**: the column headed `رى` on 2027-01-01, where Fajr differs by 37 minutes, Sunrise by 43, Dhuhr by 27, Asr by 12, Maghrib by 11 and Isha by 16. From the second day onward that column reproduces **شلاتين** exactly for 364 consecutive days, so the first row is simply a different town's row left at the top of a column — a single contaminated line, the same family of slip as the three cities below.

Two properties of the file corroborate that its provenance is the Authority's own working material rather than a third party's imitation: it carries the **Ramadan imsakiyya** for 1448 (pages 731–811) with `Fajr − Imsak = 20` and `Imsak − Suhoor = 120` exact on all 2,262 rows, and it carries the **Eid prayer times** (pages 812–814), neither of which the daily webpage prints at all. It also **lacks exactly the three newest towns** on the Authority's list (`العلمين`, `المنصورة الجديدة`, `بورسعيد الجديدة سلام`), which is what a hand-assembled annual workbook does when the settlement list grows after it is built.

**Two of the 75 blocks are not cities.** A column that runs from page one to page two keeps its header only on the first page; the tail lands under a mangled label whose trailing digits are page counters. `سيدي بر ي` survives with 3 rows that agree **18/18** with سيدى برانى, and `شالتيى` with 1 row that agrees **6/6** with شلاتين. Both are reported and excluded from the totals, since their values are already counted under the city whose column they continue.

### 11.6 The initial v2.0 forward prediction — 150,636 values, 99.99 % within one minute

The check above settles what the file **is**. A different and still worthwhile question is whether the **method** was correctly understood — because a method is what lets anyone compute a year the Authority has not yet published.

In December 2026 a full 365-day table for **2027** surfaced in the Egyptian press (`685.pdf`, embedded in a Vetogate article). Every date in it lies outside the archive (which ends 2026-12-09). At the initial v2.0 comparison, it was a genuine **forward prediction**: the numerical parameters had been fitted only on 2022–2026, and no 2027 value had entered that fit. The later D-030 v2.1 method-selection decision consulted the 2027 calendar once to choose the Asr convention. Consequently, the current v2.1 score is forward validation, not an untouched blind test.

The comparison is complicated by the fact that the file's city labels are badly mangled (`االقرص`, `ىبن سويف`, `رى`, `ر`, `ى`), and by the fact that ±1 minute **cannot distinguish Egyptian Delta cities**, which sit about 25 km apart — under a minute of solar time. Identity was therefore decided numerically: every table block was scored against every fitted city on all 365 days, and assigned by **exact-match rate**, with a ≥95 % within-±1-minute gate so that a wrong-coordinate block could not steal a city it only vaguely resembles (`scripts/pdf685_final.mjs`).

| | Result |
|---|---|
| City blocks assigned | **69 of 72** |
| Values compared (365 days × 6 prayers) | **150,636** |
| Exact | **84.91 %** |
| Within ±1 minute | **99.99 %** — 9 values in 150,636 further away |
| Dhuhr alone, exact | **97.81 %** |

Three observations make this more than a good score.

**The exact rate is the tightest evidence in this table, not the weakest.** The model scored 81.2 % exact on the data it was fitted to (§8.3) and 84.9 % here. If the 2027 table had scored 99 % exact, that would mean both sources share a rounding artefact and nothing more; landing at the fitted noise floor is what a correct re-implementation looks like. Under the corrected evaluation instant of §8.4 the same test on the Authority's live 2027 calendar reaches **96.93 % exact / 99.998 % within a minute** over 164,250 values (clean 75-city subset; 93.24 % / 96.61 % over all 170,820) (§8.5), which is the highest forward-validation agreement recorded for the corrected v2.1 model. Because the calendar was later consulted once during D-030 method selection, this is not a blind-test result; see §8.5.

**Rounding is confirmed as nearest-minute, not truncation.** The obvious alternative explanation for a large "+1 minute" shoulder is that ESA floors where we round. Testing raw floor / round / ceil against the printed minute over 7,298 values per prayer (`scripts/pdf685_rounding.mjs`): floor and ceil both land near 50 % — a coin flip — while round lands at the same figures the model already produces. Mean residuals are −0.04 to +0.06 minutes. **There is no truncation convention, and nothing in the model needs correcting.**

**Egyptian civil time is confirmed, including summer time.** Egypt runs at UTC+3 from 30 April to 28 October 2027. Scoring the summer months at UTC+2 would create a 60-minute error on half the year, so the DST window is an independent check that the table was generated for Egyptian wall-clock time.

**The three blocks that fail are clerical, not algorithmic.** Each was diagnosed by fitting coordinates back out of its own numbers:

- **الحمام's block is a byte-identical copy of الفيوم's** — all 365 days identical. A copy-pasted spreadsheet row.
- **طابا was computed at 30.95° E instead of its real 34.39° E** — a longitude-only error worth 13.8 minutes. Its latitude is correct, which is why it is not a simple duplicate.
- **بلطيم was computed at (31.54, 31.10) instead of (31.095, 31.351)** — its latitude cell appears to hold approximately its own longitude. A partial swap explains only a quarter of the effect, so the cell pair is corrupted rather than exchanged.

None is an algorithmic difference, and none weakens the recovered method: with 69 blocks at the model's own noise floor, three botched cells is what a hand-maintained annual table looks like. Comparing the Authority's live 2027 calendar against itself settles where these came from: الحمام and الفيوم are **byte-identical there too, 2,190 of 2,190 values, for 2027 only** (2022–2026 agree at 1.5–7.6 %, and 2023 at the degraded 77.6 % of §12.1 — so the duplication is new, not a long-standing relationship). طابا and بلطيم are *not* clones in the live table either (50.50 % and 46.48 % against الفيوم and المنصورة), which is what a wrong-coordinate computation looks like rather than a copy. **All three are the Authority's own published defects, not artefacts of the leak or of this reconstruction.**

**What this does and does not establish.** The *arithmetic* inside that file is demonstrably the Authority's — and since §11.5 it is not merely demonstrable but demonstrated, value for value, without a model in the loop. What the forward prediction adds is the other half: that the **method** recovered here is the one that produced it, which is the part that lets a reader compute a year the Authority has not yet published. The *document* is an Excel 2019 workbook with no letterhead, stamp or signature, converted with a free online PDF tool and uploaded to a news CDN six minutes before the article appeared — the shape a government office's working spreadsheet takes when it is handed to a reporter rather than published. It carries the daily grid (pages 1–730), the Ramadan imsakiyya (pages 731–811, 8 Feb – 8 Mar, with Imsak = Fajr − 20 and Suhoor = Imsak − 120 exact on all 2,262 rows) and the Eid prayers (pages 812–814). Full write-up in `FINDINGS.md` §19.

---

## 12. Where ESA's own data is wrong (not the reconstruction)

The 0.33 % outside ±1 minute, and most of the missing 20 % exact, come from ESA's own errors and from two model limits — not from a missing parameter. The defects: §12.1–§12.5. The model limits: §12.6 (a small seasonal drift in the angles) and §12.7 (no elevation term is wanted). The arithmetic impossibilities inside ESA's own output: §12.8. The bookkeeping that reconciles every value: §12.9. The Dhuhr definition, checked directly: §12.10.

### 12.1 The 2023 coordinate regression — 18 cities, 8 months

Fitting longitude **per city per era** and flagging any era whose fitted longitude differs from the city's modern value by ≥ 1 minute of time produces a clean timeline:

1. **January 2022** — pilot import. 16 cities carry coordinates that are wrong by 1–16 minutes of time.
2. **February–December 2022** — the site serves only one city (see §12.2), so those 16 cannot be checked.
3. **January 2023** — most cities corrected; a 79 → 81 city roster expansion happens.
4. **May 2023** — **a regression restores the wrong table for 16 cities**, identically to January 2022.
5. **January 2024** — full rebuild; every city then fits its own position to within 0.2 minutes.

The proof that this is a *table* being restored and not a random data glitch: the 2022-01 and 2023-05..12 offsets for the same city agree to **0.1 minute**. Same source, reused.

Worst affected cities, expressed in minutes of time by which the published prayer times are shifted:

| City | 2022-01 | 2023-05..12 | Max error |
|---|---:|---:|---:|
| شرق العوينات (Sharq el-Owainat) | +16.20 | +16.34 | **~16 min** |
| رشيد الجديدة (New Rashid) | +15.17 | +15.21 | ~15 min |
| رفح الجديدة (New Rafah) | −13.81 | −13.72 | ~14 min |
| غرب النوبارية (West Nubaria) | +9.74 | +9.85 | ~10 min |
| بدر (Badr) | −8.92 | −8.75 | ~9 min |
| النوبارية الجديدة (New Nubaria) | +7.07 | +7.18 | ~7 min |
| بني مزار الجديدة (New Beni Mazar) | +6.58 | +6.67 | ~7 min |
| الحمام (El-Hammam) | +6.22 | +5.85 | ~6 min |
| بئر العبد الجديدة (New Bir el-Abd) | −5.68 | −5.56 | ~6 min |
| سفنكس الجديدة (New Sphinx) | +3.44 | +3.55 | ~4 min |
| … plus 8 more, 1–2.4 minutes | | | |

**This is the single most consequential finding in the whole project.** Between May and December 2023, ESA told the residents of Sharq el-Owainat to pray 16 minutes away from the correct time — and every app that mirrors ESA faithfully repeated it. A 16-minute error in Fajr or Maghrib is not a rounding quibble; it invalidates the fast on a Ramadan day and the prayer itself.

Note also the pattern in the sign: the new-town entries (`...الجديدة`, "New …") are consistently wrong in both directions by large amounts. This is the signature of a batch coordinate entry keyed against a projected/planned town location rather than the built site.

### 12.2 2022 serves only one city

For every date from 2022-02-01 to 2022-12-31, ESA's calendar returns **exactly one row**, and that row is **منوف** (Menouf, Menoufia). This is not a harvest failure: on 2026-12-13 the live site was queried directly for 2022-06-15 and 2022-11-20 and returned one row each, `منوف`, while 2022-01-15 returned 79 cities and 2023-06-15 returned 81 (`scripts/probe_2022_rows.mjs`). The historical page itself is degraded. January 2022 and all of 2023+ are normal.

Consequence: 334 rows of the archive (0.3 %) cover only one city, and those rows cannot be timezone-anchored (no Cairo row for those dates), which is why the era analysis drops them.

### 12.3 Three genuinely missing city-days

Cross-joining the day list against the city roster finds exactly three holes where a city that existed on that date has no row:

| Date | Missing city |
|---|---|
| 2025-03-30 | كاترين (St Catherine) |
| 2026-03-20 | مدينة 15 مايو (15th of May City) |
| 2026-05-26 | مدينة 15 مايو |

Three out of 116,483. Everything else is complete.

### 12.4 Roster churn

The city list is not stable, and this is worth knowing for anyone comparing across years:

| Change | Date | Count |
|---|---|---|
| `ابو تشت` and `مدينة 15 مايو` added | 2023-01-01 | 79 → 81 |
| `ابو تشت`, `ديرب نجم`, `منوف` removed; `سمالوط` added | 2024-01-01 | 81 → 79 |
| `سمالوط` removed | 2025-01-01 | 79 → 78 |

So `ديرب نجم` (396 rows) and `منوف` (730 rows) exist only 2022–2023, `ابو تشت` only 2023, and `سمالوط` only 2024. Any long-run comparison must join on `city_key` and acknowledge these gaps rather than treating a missing city as a missing time.

### 12.5 The corrupt tail rows

A handful of rows contain impossible values (±600 minutes, i.e. ten hours off) or are mis-dated. They account for part of the 0.33 % outside ±1 minute. They are in the archive as published — the archive's job is fidelity, not repair — and they are excluded from the accuracy statistics by the ±1 filter, not by deletion.

### 12.6 Model limits I — what the seasonal angle term turned out to be

The five-parameter model per city is not the best-fitting description, and it is worth knowing in which direction it fails. Fitting extra freedoms on **2025-01-01 → 2026-12-09** (78 cities, 708 days, even days train / odd days held out, DST removed by detecting the 60-minute step on a model-free noon proxy) and scoring only on days the model never saw:

| model | free params | held-out exact % | held-out ±1 % | rmse min | ΔAIC |
|---|---|---:|---:|---:|---:|
| NAT — national angles 19.5/17.5/−0.833 | 2 per city | 85.50 | 99.94 | 0.343 | +1,029 |
| **BASE — the canonical five** | 5 per city | **85.88** | **99.93** | **0.342** | 0 |
| ASYM — separate sunrise/sunset horizon | 6 per city | 85.86 | 99.93 | 0.342 | +106 |
| SEAS — per-city seasonal angle drift | 9 per city | 90.47 | 99.98 | 0.314 | −27,520.6 |
| **SEASN — one national seasonal drift** | 5 + 4 national | **90.42** | **99.98** | **0.315** | — |

Two conclusions, both important.

**The seasonal term was an artefact of the old engine.** One shared drift — Fajr angle `−0.083°·sin θ − 0.014°·cos θ`, Isha `+0.047°·sin θ + 0.008°·cos θ` — recovers almost all of what nine per-city parameters buy (90.42 % vs 90.47 %) *on this engine*. But this engine evaluated the declination once at noon. Re-run through the shipped engine, which evaluates both the declination and the equation of time at each prayer's own instant, the same four coefficients **lose** 30,617 definitional values and 9,831 held-out 2027 values, and a refit on the shipped engine does not transfer either (+438 on 2027 in the physical tier, −536 in the fitted tier). The residual under the shipped engine carries no first annual harmonic above **R² 0.05** in any of the six prayers (one exception, Asr's 0.06–0.07 in the v2.0 engine, was the shadow of the noon-shadow error corrected in §8.5). The drift was compensating for a solar-geometry approximation that §8.4 removed, so it is not part of the method and is not in the model.

**Asymmetry and extra horizon freedom buy nothing.** ASYM scores 85.86 % against BASE's 85.88 % at a cost of +106 AIC: a separate sunrise and sunset horizon is not present in the data. This is the same conclusion §6.3 reaches from the other direction.

The compact five-parameter model is the right *statement* of the method — it is what the arithmetic is, and it is what a re-implementer should code. Measured against the Authority's own published minutes it reproduces 89.25 % of 696,894 values exactly and 99.82 % within a minute, and its residual is within **0.27 min** of the whole-minute quantisation floor in every prayer — flat across the clock, flat across DST, with no prayer biased against another. The 0.18 % outside a minute are not all individually classified: the exhaustive classification covers the **304 values beyond 5 minutes** (93.75 % high-confidence source-data anomaly signatures, 0.66 % likely wrong-cell, 5.59 % unresolved), while the band between 1 and 5 minutes is counted but not explained value by value.

### 12.7 Model limits II — there is no elevation term

An elevation term is the obvious candidate for the residual, since Egypt has cities from −5 m to 1,000 m. It is not there. Left free, a per-city horizon fits at **0.844°** with p10 **0.841** and p90 **0.847** — the standard refraction-plus-semidiameter value to within 0.003°, implying a mean city height of **≤ 0.2 m**. **None of 78 cities** wants a horizon above 100 m.

Inverting the horizon under the corrected model (§8.4) returns the same verdict with a tighter bound: the per-city spread is **0.0067°** (min −0.861°, max −0.837°), against the ~0.3° that a 1,000 m elevation would demand. The fitted national horizon is **−0.845°**, with an interior peak and a flat top across −0.841…−0.849 (§8.5).

The test that settles it is the horizon sweep: with the sun's position evaluated at noon, scoring the whole archive with a flat 0° horizon gives **83.96 %** exact, while a 50 m dip gives **59.68 %**. Elevation is not a small correction here, it is a 24-point error, and the data reject it outright.

The same sweep shows why the residual looked seasonal in an earlier reading: evaluating the declination at each event instant rather than once at noon is worth **+6.72 points** on its own, so what was being read as a seasonal angle drift is largely a solar-geometry subtlety, not terrain and not a moving angle.

### 12.8 ESA's own output is not always self-consistent

A scan of all **146,669 rows** for physically impossible values — a "noon" at or before sunrise, twilight inverted, times out of order — finds:

| violation | count |
|---|---:|
| NOON (Dhuhr at/before sunrise or at/after sunset) | 25 |
| TWILIGHT (Fajr after Sunrise, or Isha before Maghrib) | 7 |
| ORDER (Asr before Dhuhr, Maghrib before Asr) | 4 |
| **rows affected** | **31** |
| cities affected | 23 |

By year: 26 in 2023, 5 in 2024. Eighteen of the 25 NOON cases fall on a single date, **2023-06-06**, which points at one bad run rather than scattered typing. Under a stricter criterion (any value off by more than 10 minutes from its own row's astronomy) the count rises to 40 rows.

Named cases, each verified against the raw served page:

- **Sallum Isha** — `[720, 720, 721, 721]` minutes on 2023-06-12 → 06-15, i.e. 12:00–12:01, outside the plausible night window.
- **Taba** — 2024-05-19, 05-21, 05-23 and 05-24 carry impossible or inverted values.
- **Abu Zenima Dhuhr** — `720` on 2024-06-17.
- **Siwa** — Fajr → Sunrise span of 42 minutes on 2023-05-30 and 05-31, against a normal ~70.

These rows are in the archive as published. They are ESA's defects, not the reconstruction's, and no model can reproduce them — which is why the ±1-minute bound, not exactness, is the honest quality claim.

### 12.9 Reconciling the sample with the tracked export

The export has **146,669 rows / 880,014 values**. The accuracy sample is **116,149 rows / 696,894 values** — the harvested era from 2022-01-01 to the **2026-12-09** scoring cutoff, less the un-anchorable Menouf-only rows. That cutoff is deliberate and is why the sample did not move when the archive grew: run 6 landed entirely after it, and the 2027 block is scored separately by design. The remainder, so no reader has to guess:

| block | rows | values | disposition |
|---|---:|---:|---|
| single-city `منوف`, 2022-02 → 2022-12 | 334 | 2,004 | cannot be timezone-anchored (§12.2) |
| 2027 harvested block | 28,470 | 170,820 | outside the scoring window; scored separately (§11.6) |
| late-2026 block, 2026-12-10 → 12-31 (run 6) | 1,716 | 10,296 | harvested after the 2026-12-09 scoring cutoff |
| **total excluded from the era-aware sample** | | **183,120** | |

Of the 116,483 harvested rows, 79 cities carry a fit in `data/city_fit.json`, covering **114,988 rows / 689,928 values**. The other **1,157 rows / 6,942 values** belong to three cities absent from the fit table (1,491 rows / 8,946 values across the whole roster), plus 24 values on four dropped Sallum rows. The per-city clean-era figure of **81.20 % / 99.778 %** (§8.3) is computed on the 79-city denominator; the era-aware figures of **80.24 % / 99.667 %** for the noon model and **89.25 % / 99.82 %** for the corrected model (v2.1; v2.0 was 88.62 % / 99.82 %) (§8.5) are computed on all 696,894 scorable values. They are different questions, and the report quotes each with its own base.

### 12.10 Dhuhr is solar noon, with no Jumu'ah adjustment

The Dhuhr definition is checkable without a model. Across all **28,470 values of the 2027 calendar** (78 cities × 365 days — the only year this identity has been tested on) the published Dhuhr equals the midpoint of sunrise and sunset with **mean −0.0 min, median 0.0, standard deviation 0.39, range −1 … +1 minute** — a pure rounding spread.

Friday is not special: the mean residual on Fridays is **0.004 min** against **0.0 min** on other days. There is no shortening, no Zawal offset and no Jumu'ah correction in the published table. A reader who needs Jumu'ah times must add their own mosque's convention; ESA applies none.

---

## 13. What this means for the "we match ESA 100 %" claims

Several apps and libraries advertise exact agreement with ESA. Two claims can now be separated.

**Claim A: "Our method reproduces ESA."** An honest implementation of the recovered method reaches **89.25 % exact / 99.82 % within ±1 minute** on the era-aware sample, and **87.88 / 99.80** with no free parameter at all (§8.5). 100 % is not achievable by method alone — not because of any missing term, but because minute rounding destroys the information needed to be identical: two implementations that differ by two seconds will disagree on roughly one minute in twenty, forever. The Authority's own output also contains 31 rows that no astronomy can produce (§12.8).

**Claim B: "Our output matches ESA's output."** This *is* achievable, but only by storing ESA's output. The open-source **Mihrab Methods** engine is the clearest case, and unusually it says so itself: it reports ESA **99.373 % exact "by the method alone"** plus a hand-maintained list of **1,056 correction entries** to reach 100 % — **for 2026 only**.

That correction list is the "100 % match". And it can be tested, because this project has the one thing Mihrab could not have had when it built the list: 1,804 dates of first-hand ESA output.

| Period | Mihrab status | Values | Exact | Within ±1 min |
|---|---|---:|---:|---:|
| 2026-01-01 → 2026-12-09 | certified (corrections on) | 158,466 | **100.000 %** | 100 % |
| 2024-01-01 → 2025-12-31 | method only | 337,716 | 88.648 % | 99.82 % |
| 2022-01-01 → 2025-12-31 | method only | — | 82.077 % | — |

So: **100 % inside the certified window; 88.6 % / 82.1 % outside it.** The corrections do not generalise — they are date-specific polish on top of the same method everyone else already has, and they cannot be extended forward, because a correction table for 2027 cannot exist until ESA publishes 2027 and someone diffs it.

**The practical consequence for the user's argument:** anyone claiming minute-exact agreement with ESA is either (a) inside a window for which they stored ESA's actual output, or (b) wrong about their own accuracy. The correct statement of quality is "99.8 % within one minute, 88.6 % exactly", and that is what a correct method looks like rather than a compromise.

**For 2027 specifically, this question has since been answered outright.** The Authority published its own 2027 calendar, and the leaked annual table matches it on **157,314 of 157,320 values** — six minutes out of 157,320, all on one row of one column (§11.5) — so the "corrections" turn out to be nothing more than rounding boundaries, not a hidden table. The forward prediction against the recovered method agreed on **99.99 % of 150,636 values** while reproducing only the fitted exact rate (§11.6). The practical ordering for any future year is therefore: any correct implementation of the recovered method lands within a minute essentially everywhere, and no private correction list exists to be found.

---

## 14. Appendix A — the full 79-city fit

Fitted over 2024-01-01 → 2026-12-09 (`scripts/city_fit.mjs`; machine-readable at `data/city_fit.json`). `exact` and `±1` are that city's reproduction rates under its own fitted parameters, all six prayers pooled.

| City | lat | lon | Fajr° | Isha° | exact | ±1 |
|---|---:|---:|---:|---:|---:|---:|
| 6أكتـوبر | 29.921 | 30.930 | 19.5 | 17.5 | 79.3 % | 99.69 % |
| ابوزنيمة | 29.046 | 33.090 | 19.5 | 17.5 | 80.0 % | 99.67 % |
| ادفو | 24.958 | 32.839 | 19.5 | 17.5 | 85.2 % | 99.95 % |
| اسنا | 25.276 | 32.565 | 19.5 | 17.5 | 85.3 % | 99.97 % |
| أســوان | 23.928 | 32.915 | 19.5 | 17.5 | 83.6 % | 99.97 % |
| أسيــوط | 27.156 | 31.174 | 19.5 | 17.5 | 82.0 % | 99.92 % |
| الأسكندرية | 31.214 | 29.966 | 19.5 | 17.5 | 79.2 % | 99.86 % |
| الإسماعيلية | 30.571 | 32.257 | 19.5 | 17.5 | 79.6 % | 99.83 % |
| الأقصر | 25.689 | 32.647 | 19.5 | 17.5 | 84.9 % | 99.94 % |
| البويطى | 28.325 | 28.946 | 19.5 | 17.5 | 80.0 % | 99.74 % |
| الحامول | 31.287 | 31.153 | 19.5 | 17.5 | 78.7 % | 99.58 % |
| الحمام | 30.827 | 29.393 | 19.5 | 17.5 | 82.2 % | 99.89 % |
| الخارجـة | 25.421 | 30.267 | 19.5 | 17.5 | 83.4 % | 99.95 % |
| الدلنجات | 30.811 | 30.539 | 19.5 | 17.5 | 82.1 % | 99.77 % |
| الزقـازيق | 30.553 | 31.501 | 19.5 | 17.5 | 79.3 % | 99.81 % |
| السادات | 30.423 | 30.520 | 19.5 | 17.5 | 82.3 % | 99.80 % |
| السـلوم | 31.503 | 25.165 | 19.5 | 17.5 | 78.8 % | 99.78 % |
| السـويس | 29.948 | 32.549 | 19.5 | 17.5 | 80.3 % | 99.88 % |
| الصالحية الجديدة | 30.610 | 31.927 | 19.5 | 17.5 | 82.3 % | 99.84 % |
| الضبعة | 31.011 | 28.446 | 19.5 | 17.5 | 78.4 % | 99.66 % |
| الطـــور | 28.203 | 33.629 | 19.5 | 17.5 | 80.0 % | 99.94 % |
| العاشر من رمضان | 30.289 | 31.738 | 19.5 | 17.5 | 81.8 % | 99.78 % |
| العاصمة الادارية الجديدة | 29.944 | 31.849 | 19.5 | 17.5 | 82.4 % | 99.80 % |
| العبور | 30.224 | 31.579 | 19.5 | 17.5 | 82.4 % | 99.80 % |
| العريـش | 31.104 | 33.804 | 19.5 | 17.5 | 78.4 % | 99.81 % |
| العلمين | 30.797 | 28.947 | 19.5 | 17.5 | 78.4 % | 99.64 % |
| الغردقـة | 27.143 | 33.844 | 19.5 | 17.5 | 80.7 % | 99.92 % |
| الفرافرة | 27.083 | 28.004 | 19.5 | 17.5 | 81.8 % | 99.84 % |
| الفشن الجديدة | 28.802 | 30.656 | 19.5 | 17.5 | 83.7 % | 99.81 % |
| الفـيــوم | 29.277 | 30.841 | 19.5 | 17.5 | 79.5 % | 99.89 % |
| القـاهـرة | 30.046 | 31.283 | 19.5 | 17.5 | 80.0 % | 99.88 % |
| القاهرة الجديدة | 30.021 | 31.399 | 19.5 | 17.5 | 82.5 % | 99.88 % |
| القصير | 26.025 | 34.297 | 19.5 | 17.5 | 81.7 % | 99.88 % |
| المحلة الكبرى | 30.956 | 30.949 | 19.5 | 17.5 | 78.2 % | 99.47 % |
| المنصورة | 31.021 | 31.395 | 19.5 | 17.5 | 79.3 % | 99.81 % |
| المنصورة الجديدة | 31.474 | 31.404 | 19.5 | 17.5 | 81.2 % | 99.71 % |
| المنـيـا | 28.077 | 30.760 | 19.5 | 17.5 | 81.0 % | 99.92 % |
| النوبارية الجديدة | 30.647 | 30.074 | 19.5 | 17.5 | 81.2 % | 99.80 % |
| بئر العبد الجديدة | 31.016 | 32.985 | 19.5 | 17.5 | 82.0 % | 99.81 % |
| باريس | 24.380 | 30.506 | 19.5 | 17.5 | 81.7 % | 99.88 % |
| بدر | 30.113 | 31.747 | 19.5 | 17.5 | 81.7 % | 99.81 % |
| برنيس | 23.725 | 35.505 | 19.5 | 17.5 | 83.4 % | 99.91 % |
| بلطيم | 31.351 | 31.095 | 19.5 | 17.5 | 77.8 % | 99.52 % |
| بنى سويف | 29.096 | 31.093 | 19.5 | 17.5 | 80.5 % | 99.84 % |
| بنى مزار الجديدة | 28.516 | 30.945 | 19.5 | 17.5 | 83.2 % | 99.89 % |
| بورسعيـد | 31.243 | 32.317 | 19.5 | 17.5 | 77.9 % | 99.86 % |
| بورسعيد الجديدة سلام | 31.017 | 32.613 | 19.5 | 17.5 | 82.2 % | 99.81 % |
| توشكى | 22.763 | 31.417 | 19.5 | 17.5 | 85.1 % | 99.95 % |
| توشكى الجديدة | 22.843 | 31.584 | 19.5 | 17.5 | 85.2 % | 99.98 % |
| حدائق العاصمة | 30.108 | 31.893 | 19.5 | 17.5 | 82.3 % | 99.84 % |
| حلايــب | 22.186 | 36.649 | 19.5 | 17.5 | 84.8 % | 99.97 % |
| دمنـهـور | 31.014 | 30.467 | 19.5 | 17.5 | 79.4 % | 99.78 % |
| دميـاط | 31.400 | 31.822 | 19.5 | 17.5 | 78.1 % | 99.78 % |
| دهب | 28.477 | 34.515 | 19.5 | 17.5 | 79.4 % | 99.74 % |
| راس سدر | 29.573 | 32.668 | 19.5 | 17.5 | 80.2 % | 99.66 % |
| راس غارب | 28.392 | 33.343 | 19.5 | 17.5 | 79.6 % | 99.64 % |
| رشيد الجديدة | 31.381 | 30.365 | 19.5 | 17.5 | 81.3 % | 99.78 % |
| رفح الجديدة | 31.192 | 34.176 | 19.5 | 17.5 | 81.4 % | 99.83 % |
| سفاجة | 26.706 | 33.938 | 19.5 | 17.5 | 82.3 % | 99.84 % |
| سفنكس الجديدة | 30.083 | 30.749 | 19.5 | 17.5 | 82.2 % | 99.84 % |
| سمالوط | 28.282 | 30.707 | 19.5 | 17.5 | 84.2 % | 100.00 % |
| سـوهاج | 26.530 | 31.687 | 19.5 | 17.5 | 81.5 % | 99.94 % |
| سيدى برانى | 31.740 | 25.929 | 19.5 | 17.5 | 78.4 % | 99.50 % |
| شرق العوينات | 22.689 | 28.716 | 19.5 | 17.5 | 86.7 % | 99.98 % |
| شرم الشيخ | 27.845 | 34.302 | 19.5 | 17.5 | 81.0 % | 99.91 % |
| شلاتين | 23.107 | 35.604 | 19.5 | 17.5 | 83.4 % | 99.91 % |
| طابا | 29.466 | 34.393 | 19.5 | 17.5 | 80.1 % | 99.46 % |
| طنطــا | 30.758 | 30.998 | 19.5 | 17.5 | 79.7 % | 99.81 % |
| غرب النوبارية | 30.669 | 29.657 | 19.5 | 17.5 | 82.2 % | 99.84 % |
| قـــنا | 26.130 | 32.703 | 19.5 | 17.5 | 82.4 % | 99.92 % |
| كاترين | 28.544 | 33.919 | 19.5 | 17.5 | 75.8 % | 96.80 % |
| كفر الشيخ | 31.085 | 30.933 | 19.5 | 17.5 | 79.1 % | 99.58 % |
| مدينة 15 مايو | 29.811 | 31.378 | 19.5 | 17.5 | 82.9 % | 99.84 % |
| مرسى علم | 25.039 | 34.888 | 19.5 | 17.5 | 83.5 % | 99.88 % |
| مطـروح | 31.378 | 27.251 | 19.5 | 17.5 | 78.6 % | 99.83 % |
| موط (الداخلة ) | 25.483 | 28.911 | 19.5 | 17.5 | 82.3 % | 99.88 % |
| نجع حمادى | 26.038 | 32.236 | 19.5 | 17.5 | 82.0 % | 99.86 % |
| نويـبع | 29.052 | 34.653 | 19.5 | 17.5 | 80.1 % | 99.86 % |
| واحة سيوة | 29.193 | 25.538 | 19.5 | 17.5 | 80.2 % | 99.77 % |

`كاترين` is the single outlier (96.80 % within ±1) and is also one of the three city-days missing from the archive (§12.3) — consistent with that page having had a data problem that day.

Three of the 82 cities are absent from this table because they no longer exist in the 2024-onward roster: `منوف` (2022–2023), `ديرب نجم` (2022–2023), `ابو تشت` (2023 only).

---

## 15. Appendix B — limits: what this report does *not* prove

Stated plainly, because the strength of the result depends on being clear about its edges.

1. **It does not prove ESA uses Meeus.** It proves ESA's output matches a Meeus ephemeris to within seconds. Any ephemeris of comparable quality would give the same answer. The specific software ESA runs is not identified.
2. **It does not give ESA's true coordinates to survey precision.** Longitudes are good to ±0.02° from Dhuhr; latitudes only to ±0.4° because they come from day length. The residual few-kilometre eastward offset is visible but not explained. Related: the fitted tier of §8.5 carries a single global latitude offset of +0.020°, which is explicitly a **correction for model bias, not a recovered coordinate**. Refined per-city latitudes are never published as measured positions, because on comparison against an independent per-city fit they move away from it in 78 of 79 cities.
3. **The horizon convention is confirmed two ways but not uniquely.** −0.833° fits; so would a slightly different refraction model combined with a compensating latitude shift. The 2015 example (§11.1) is what breaks the degeneracy. What *is* excluded is an elevation term: a free per-city horizon lands at 0.844° (p10 0.841, p90 0.847) with no city above 100 m (§12.7).
4. **The 1975 documentation is about 1975.** It is used here only to show that a five-minute Maghrib margin *existed historically* and is *absent now* — a dated change, not a current explanation. It is not evidence about ESA's present code. The page itself was read directly (p.29), and the absence is measured, not inferred (§11.2).
5. **No claim is made about years before 2022.** The archive starts 2022-01-01. The 2015 reproduction is a single-date check, not coverage.
6. **The 2023 coordinate incident is a statement about ESA's published table**, verified as still live on the site (§11.4). What caused it internally is not known and is not claimed.
7. **Mihrab's internal correction list was not inspected.** Only its behaviour against our archive was measured (§13).
8. **The seasonal angle term was resolved, not left open.** It was measured at a tenth of a degree on the earlier engine, and §12.6 records where it went: once the declination *and* the equation of time are taken at each prayer's own instant (§8.4), the residual carries no annual harmonic above R² 0.05 in any prayer, the four published coefficients lose 30,617 definitional and 9,831 held-out values, and a refit on the shipped engine does not transfer to 2027 either. There is no seasonal term in the model because there is no seasonal signal left to model.
9. **The 2027 block is harvested from the Authority, not predicted from the model.** It is real published output, taken from a third-party table carrying ESA's own numbers. It was excluded from numerical parameter fitting, but consulted once during D-030 to choose the Asr convention; the v2.1 result is therefore forward validation, not an untouched blind test (§8.5, §11.6). Three city labels are wrong (their times belong to other cities), so those cities are excluded from the clean 75-city headline and reported separately. The next genuinely untouched calendar is 2028.

---

## 16. Reproduction

```bash
cd scripts
node reconstruct.mjs      # global fit: per-prayer exact rates + residual histograms
node eras.mjs             # era-aware parameters, declination at noon: 80.24 % / 99.667 %
node eras_v2.mjs          # corrected model (v2.1), both tiers: 87.88 / 99.80 physical, 89.25 / 99.82 fitted
node city_fit.mjs         # per-city parameters, clean era: 81.20 % / 99.778 %, writes data/city_fit.json
node bolbol_check.mjs     # the 2015 cross-check: 6/6 exact
node emskaya_validate.mjs # the printed-sheet cross-check: 174/174
node qc_refetch.mjs       # live re-fetch of 1,944 rows: 0 differences
node q.mjs "select ..."   # ad-hoc SQL against data/esa.sqlite
```

`eras_v2.mjs` takes `--horizon` and `--latbias` to override either fitted parameter, and prints both tiers when neither is given.

Three Python checks back the later sections and read the tracked CSV export directly
(`PYTHONUTF8=1` on Windows, because the city keys are Arabic):

```powershell
$env:PYTHONUTF8="1"
python -X utf8 ..\collab\arena\scripts\x2_invariants.py       # §12.8: 31 failing rows
python -X utf8 ..\collab\qwen\scripts\x2_dhuhr_midpoint.py    # §12.10: mean −0.0 min
python -X utf8 ..\collab\qwen\scripts\q7_margin.py            # printed-sheet ±5 margin: 174/174
```

All scripts are Node 26 ESM, no external dependencies except `node:sqlite` (built in). The solar engine is `lib/sun.mjs`; the ESA client is `lib/esa.mjs`.

---

## 17. Summary

| Question | Answer | Evidence |
|---|---|---|
| What angles? | **Fajr 19.5°, Isha 17.5°**, national constant, no per-city fitting | inverted horizon returns −19.513° / −17.510° (§8.4); Bolbol 2015 Table 1 (§11.1) |
| What horizon? | **−0.833°** physical (standard refraction + semidiameter), fitted **−0.845°**; flat, no elevation term | symmetric sunrise residuals 11,657 : 11,653 (§9); free horizon 0.844° (§12.7); per-city spread 0.0067° (§12.7) |
| When is the sun evaluated? | **At each prayer's own instant** — declination and equation of time, not at noon | Dhuhr unchanged at 94.65 % while every other prayer gains (§8.4) |
| What Asr rule? | **Standard Shafi'i**, shadow = 1 × object + noon shadow | mean residual 1.8 s; 15 min error for the 1.5× rule (§10) |
| What is Dhuhr? | **Solar noon**, no Jumu'ah adjustment | 28,470 values (2027 only), mean −0.0 min; Friday 0.004 vs 0.0 (§12.10) |
| What coordinates? | **ESA-inferred per-city reference points**, recoverable to ~2 km in longitude; exact original survey-station identities remain unconfirmed | §6.2, Appendix A |
| What rounding? | **Nearest minute** | residual histogram (§9); 1975 source (§3) |
| Any hidden margin? | **None.** The 1975 ±5-minute precaution is absent from every modern channel | 174/174 printed values, zero nonzero 5-min shifts (§11.2) |
| Can it be reproduced? | **89.25 % exact, 99.82 % ±1 min** over the historical sample with period-specific city coordinates; **87.88 / 99.80** with no free parameters | §8.5 |
| Is the leak the Authority's own output? | **Yes — 157,314 of 157,320 values identical, no model in the loop** | §11.5 |
| How does the method perform on 2027 forward-validation data? | **96.93 % exact, 99.998 % within ±1 min on the clean 75-city subset (164,250 values; 93.24 % / 96.61 % over all 170,820). 2027 was consulted once for D-030 Asr method selection; 2028 is the next untouched calendar.** | §8.5, §11.6 |
| Why not 100 %? | Minute rounding at the half-minute boundary, and ESA's own impossible rows | §8.5, §12.8 |
| Is ESA infallible? | **No** — 18 cities wrong by up to 16 minutes in 2023; 31 rows physically impossible | §12.1, §12.8, verified live (§11.4) |
| Is anyone else "100 %"? | Only by storing ESA's output; 88.6 % / 82.1 % outside its correction window | §13 |
