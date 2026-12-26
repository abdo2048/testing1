---
title: "Full evidence trail"
layout: default
nav_order: 10
permalink: /findings/
lang: en
direction: ltr
translation_url: /ar/findings/
translation_status: pending
---

# ESA Prayer Times — Reverse Engineering Findings

**Target:** https://www.esa.gov.eg (الهيئة المصرية العامة للمساحة)
**Last updated:** 2026-12-25
**Status:** live-verified recon; all numbers below come from real requests made on the dates shown.

> This is a living document. Add new findings under "Changelog" at the bottom.

> **Chronology note on “held-out 2027” in earlier entries.** This evidence trail preserves
> date-stamped experiments from earlier model versions. Some D-023 through D-029
> entries accurately describe the 2027 data as held out from the method available
> at that time. D-030 later consulted the same calendar once to choose the Asr
> convention for v2.1. Therefore the current v2.1 result is **forward validation,
> not a blind test**: 2027 was excluded from numerical parameter fitting but was
> used once for method selection. The next untouched calendar is 2028; see
> `reports/claims.md` C-09 and `reports/reverse-engineering.md` §8.5.

---

## 0. TL;DR

1. The site is a **classic ASP.NET WebForms app** (IIS 10 / ASP.NET 4.0.30319, Plesk/cPanel Windows hosting behind Cloudflare). **There is no JSON/XHR API.** Times are rendered server-side into HTML tables.
2. Times come from an **internal SQL database**, filled **month by month, roughly 5–10 days before each month starts** (proven via JPEG `Last-Modified` headers, see §5).
3. Because of that, **January 2027 is empty today (2026-12-06)**: the January batch has not run yet. The calendar widget lets you *select* any month because it is a dumb ASP.NET `Calendar` control that renders 12 months regardless of data; the `GridView` is the data-bound part and has zero rows. Expected publication: **late December 2026 – first days of January 2027** (the January 2026 batch ran on 2026-01-04).
4. The "proprietary Egyptian algorithm" is, in practice, **the standard Egyptian method (Fajr 19.5°, Isha 17.5°, Shafi Asr, sunset = Maghrib), rounded to the nearest minute, with a systematic ~10–15 second earlier bias and no Dhuhr safety minute**. A plain `adhan@4.4.6` tuned with sub-minute offsets reproduces **93–99 %** of official values exactly, and **100 % within ±1 minute**, across January/March/June/September/December. **[v1-era measurement, kept as the historical starting point]** The canonical event-instant model now reproduces **89.25 % exact / 99.82 % ±1** (v2.1 fitted tier, §12.19); the v1 figure of this item is the model with the declination held at noon and is not the current model.
5. **Asr is the only genuinely different prayer**: its error changes sign with the seasons (official earlier in winter/spring, later in early autumn), the signature of a non-iterative Asr formula. This matches the real-world observation that Asr is where ESA, radio and apps disagree. **[retracted]** Asr is standard Shafi'i (§8.1, §10): the seasonal sign change was the noon-evaluated declination error (§12.13), and the small remaining annual harmonic collapsed when the noon-shadow target was adopted as v2.1 (§12.19, D-030).
6. **No hidden endpoint exists** that serves 2027 (or anything unpublished). Probed `.asmx`, `/api/*`, `.ashx`, alternate pages, subdomains — all negative. The only public channels are the two `.aspx` pages and a daily JPEG archive, all fed by the same monthly database.
7. **The method is confirmed outside the website.** A leaked 2027 annual spreadsheet, built in Excel by someone else, matches our archive-derived model on **99.99 % of 150,636 values** (±1 min) and 84.91 % exactly — i.e. at the model's own noise floor. It also contains the **Ramadan imsakiyya** (pp. 731–811, 8 Feb – 8 Mar, with `fajr − 20` and `imsak − 120` exact in all 2,262 rows) and the **Eid prayers** (pp. 812–814). Three of its 72 cities are clerical errors (one copy-paste, one wrong longitude, one corrupted coordinate pair). See §19. Its arithmetic is the Authority's; the file is the Authority's working spreadsheet in the untidy form such files actually take.
8. **The leak question is closed twice over, and the one unexplained anomaly now has a mechanism — and has been hunted for.** A second, separately built conversion of the same PDF — different extractor, different author, different code — scores **170,820 of 170,820 values identical** to the live 2027 harvest (78 cities × 365 days, all six prayers, zero differences of any size), so the 100 % is no longer one comparison but two independent routes to the same document. The single unexplained event in six years of data — a five-day transient in `منوف`, June 2022 — is reproduced to **0.108 min rms** by a coordinate pair displaced (Δlon −0.423°, Δlat +0.261°), while no single parameter gets inside 0.78 min (§12.6). A sweep of **395 city-year blocks and 876 candidate events** for that same signature returns **exactly one further instance**: `منوف` 2022-06-03, and it is the *same* event, so the archive holds one transient and not a pattern (§12.7). But **100 % agreement is fidelity, not accuracy**: the same document contains two whole city rows copied from other cities, one on each side of it, and a digit-identical row is value by value exactly what a correct row looks like — which is why two independent conversions could agree on every one of 170,820 values and still miss them (§19.11, D-007).

---

## 1. Site architecture

| Item | Value |
|---|---|
| Server | IIS, ASP.NET 4.0.30319 (`X-AspNet-Version`) |
| Host panel | Plesk + cPanel (`X-Powered-By-Plesk: PleskWin`; `cpanel.esa.gov.eg` = cPanel login) |
| Origin IP | 184.107.42.203 (leaked by `*.cpanel.site` certs) |
| CDN | Cloudflare (`cf-cache-status: HIT/MISS/DYNAMIC`) |
| Framework | WebForms, `__VIEWSTATE` + `__EVENTVALIDATION`, UpdatePanel, GridView, Calendar |
| Client JS | Only cosmetic: `replaceDigits()` converts ASCII digits to Arabic-Indic entities (`&#1632;`…) **after** load |
| Admin | `/login.aspx` (200, CMS login). No other admin path found |

Subdomains from certificate transparency (crt.sh): `www`, `mail`, `webmail`, `autodiscover`, `cpanel`, `cpcalendars`, `cpcontacts`, `webdisk`, `flw` (302). **Nothing data-serving.**

Reason we know digits are converted client-side: the raw HTML contains ASCII `5:05`; the DOM shows `٥:٠٥`. So parsing raw HTML is simpler than parsing the rendered page.

---

## 2. Data channel A — daily page, all cities (`praytimes.aspx`)

`GET https://www.esa.gov.eg/praytimes.aspx` returns **today** for **every city that has a row** (78 on 2026-12-06) in one table.

Columns: `المدينة | التاريخ الميلادي | التاريخ الهجري | فجر | شروق | ظهر | عصر | مغرب | عشاء`

### Arbitrary date via Calendar postback

```
POST https://www.esa.gov.eg/praytimes.aspx
Content-Type: application/x-www-form-urlencoded

__EVENTTARGET=ctl00$placeholder1$Calendar1
__EVENTARGUMENT=<arg>
__VIEWSTATE=<scrape from GET>
__VIEWSTATEGENERATOR=<scrape>
__EVENTVALIDATION=<scrape>
ctl00$placeholder1$DropDownList1=كل المدن
```

- **Day cell** arg = **days since 2000-01-01**. e.g. `9831` → 2026-12-01, `9838` → 2026-12-08.
- **Month navigation** arg = `V<same index>`: `V9801` → Nov 2026, `V9862` → Jan 2027.
- **Only ±1 month per request.** Posting a month further away, or a day outside the currently visible month, returns **HTTP 500** (3 542-byte generic error page; `customErrors RemoteOnly` hides details).
- Therefore: to reach month *M*, step month-by-month with `V` args, then post the day index.

**This is the best endpoint**: one request = all cities for one date.

### The `?date=` trap

`praytimes.aspx?date=2024-01-01` returns 200 but only echoes the parameter into `action="./praytimes.aspx?date=..."`. The grid still shows **today**. `?d=`, `?day=&month=&year=`, `?m=&y=` are ignored. **Query params cannot select data.**

---

## 3. Data channel B — monthly page (`monthlymwaket.aspx`)

Two dropdowns, **no year control**:

- `ctl00$placeholder1$DropDownList1` — city (82 cities + `كل المدن`; values contain **tatweel**, e.g. `القـاهـرة`, display is plain `القاهرة`)
- `ctl00$placeholder1$DropDownList2` — month `1`–`12` (`0` = `الشهر` placeholder)

POST (empty `__EVENTTARGET`, both dropdowns, viewstate) → **32 rows** (header + days) for **one city, current server year**. HTTP 200.

The server uses `DateTime.Now.Year`. On 2027-01-01 the page will silently start serving 2027 months.

`monthlymwaket.aspx?month=3` / `?m=3` / `?date=` are all ignored (0 rows).

Daily and monthly agree exactly (Cairo 2026-12-06: 5:05 ص, 6:37 ص, 11:46 ص, 2:36 م, 4:55 م, 6:17 م).

---

## 4. Data channel C — daily image archive

`dailyImage.aspx` renders:

```html
<img src="monthly/2026/12/6.jpg" id="placeholder1_img" alt="غير متاح حاليا">
```

Real URL — **note: no `/images/` segment**:

```
https://www.esa.gov.eg/monthly/<YYYY>/<M>/<D>.jpg
```

- Exists for every day **2024-09-01 → 2026-12-31** (verified by sampling).
- 404 for 2024-08 and earlier; 404 for all of 2027.
- ~1.9–2.0 MB JFIF JPEG, ≈2375×2225, quality byte 0x2C, **no EXIF/metadata**.
- Some months (2024-12 → 2025-02, 2025-08) are ~450–570 KB — compression variation, same content.
- 2026-04-01.jpg is missing (404) while 2026-04-02+ exist.

It is the same table as a picture. Only useful as a frozen official document; would need OCR.

---

## 4b. Data channel D — Dar al‑Ifta is a mirror of ESA (verified 2026‑12‑07)

`https://www.dar-alifta.org/ar/prayer` looks like an independent authority and is frequently cited as having "different" times. It is not independent. Its city selector calls an unauthenticated HTML partial:

```
GET https://www.dar-alifta.org/ar/Partial/_TimePrayer?town=<city>
```

No cookies, no viewstate, no auth — the simplest prayer-time endpoint found in this whole investigation. Returns today only (a `date=` param is silently ignored), and an unknown `town` falls back to Cairo.

**Comparison against `praytimes.aspx` for the same day (2026‑12‑07):**

| City | Fajr | Sunrise | Dhuhr | Asr | Maghrib | Isha |
|---|---|---|---|---|---|---|
| القاهرة | = | = | = | = | = | = |
| الاسكندرية | = | = | = | = | = | = |
| اسوان | = | = | = | = | = | = |
| الاقصر | = | = | = | = | = | = |

**24/24 values identical.** The times are ESA's, republished.

Why people perceive a difference — three presentation bugs, no data difference:

1. The full page prints Dhuhr as **`11:46 م`** (PM instead of AM). Anyone scanning the row reads 23:46.
2. The partial itself carries **no ص/م at all** (`5 :5`, `2:36`), so a reader must infer AM/PM.
3. `highlightNextPrayer()` hardcodes `{ asr: hour 2 }` in a 24‑hour comparison, so the "next prayer" highlight is wrong from noon onward.

Also, one `<option>` in their city list is literally **`45792`** — a database id leaked into the UI, further evidence of a scraped/imported list rather than an independent computation.

**Conclusion:** there is no "coordination" between two authorities producing different numbers. There is **one source (ESA)** and one republisher with a buggy renderer. Disagreement people report between ESA and Dar al‑Ifta is a display artifact.

---

## 4c. Data channel E — Radio Qur'an API (2026-12-07)

`misrquran.gov.eg` (إذاعة القرآن الكريم) exposes a small, undocumented JSON API:

```
GET https://api.misrquran.gov.eg/api/PrayerTimes/GetTodaysTimes?lat=<lat>&lng=<lng>&dayLightSaving=false
```

```json
{"fajr":"03:06:00","sunrise":"04:38:00","dhuhr":"09:46:00","asr":"12:36:00",
 "sunset":"14:55:00","maghrib":"14:55:00","isha":"16:18:00",
 "hijriDate":"الاثنين27 جمادى الآخرة 1448 هـ "}
```

Behaviour (fuzzed):

- Times are **UTC**, not local. Add the offset yourself.
- **Today only.** `date=`, `d=`, `day/month/year`, `dateTime`, `timestamp` are all silently ignored.
- `timezone=` is ignored; `dayLightSaving=true` simply adds 60 min to every field.
- `lat`/`lng` are genuinely used (lat=0,lng=0 and London return plausible different values).
- No other routes exist: every `Get*` variant, `/swagger`, `/api/PrayerTimes` → 404.

**Accuracy vs ESA** (2026-12-07, 6 cities × 6 prayers): **31/36 exact = 86.1 %**, every deviation ±1 min, same signature as adhan and Aladhan — a **third independent implementation**, not a copy of ESA.

Worth noting for the user's thesis: this is the only official Egyptian government body that publishes a *computable* prayer-time endpoint, and even it does not match ESA exactly.

---

## 5. The publication calendar — key discovery

`Last-Modified` headers on the day-1 images reveal exactly when each month's data was generated:

| Month | Generated (GMT) | Note |
|---|---|---|
| 2024-09 | 2024-08-25 | first month with images |
| 2024-10 | 2024-09-23 | |
| 2024-11 | 2024-10-20 | |
| 2024-12 | 2024-11-26 | |
| 2025-01 | 2024-12-25 | |
| 2025-02 | 2025-01-27 | |
| 2025-03 | 2025-02-23 | |
| 2025-04 | 2025-03-29 | |
| 2025-05 | 2025-04-28 | |
| 2025-06 | 2025-05-28 | |
| 2025-07 | 2025-06-29 | |
| 2025-08 | 2025-07-29 | |
| 2025-09 | 2025-08-26 | |
| 2025-10 | 2025-09-30 | |
| 2025-11 | 2025-10-28 | |
| 2025-12 | 2025-11-27 | |
| 2026-01 | **2026-01-04** | late! after the month began |
| 2026-02 | 2026-01-26 | |
| 2026-03 | 2026-02-22 | |
| 2026-05 | 2026-04-27 | |
| 2026-06 | 2026-05-24 | |
| 2026-07 | 2026-06-28 | |
| 2026-08 | 2026-07-30 | |
| 2026-09 | 2026-08-30 | |
| 2026-10 | 2026-09-21 | |
| 2026-11 | 2026-10-31 | |
| 2026-12 | 2026-11-25 | |

Pattern: **the whole next month is generated in one batch during the last ~5–10 days of the current month** (mornings, ~09:00–11:00 GMT). Mid-month images share the same `Last-Modified` as day 1 (e.g. 2026-01-15 and 2026-01-02 both stamped 2026-01-04 09:05), proving batch generation, not per-day.

**Consequence:** the database gets **one month at a time**. That is why 2027-01-01 is empty on 2026-12-06 while 2026-12-31 exists. The image batch and the DB rows appear together.

**Prediction:** January 2027 data should appear **between ~2026-12-22 and ~2027-01-05** (the January 2026 batch was unusually late, on Jan 4). After that, February 2027 around late January, and so on. **There is no way to get a full 2027 from this site before the year unfolds.**

> **Important distinction (2026-12-07):** "the site has no 2027" ≠ "the Authority has no 2027". ESA computes the year ahead — the printed 2027 calendar was on sale in the street months before this page had any 2027 row. What is monthly is only the **web upload pipeline**. The 2027 numbers are therefore obtainable *today* on paper (photograph/OCR the official calendar), and they should match what this site will publish in late December.

---

## 6. Data coverage actually in the DB

| Period | Rows (cities with data) |
|---|---|
| 2027-01 onward | **0** |
| 2026-12 | 78 |
| 2025-12 | 78 |
| 2024-12 | 79 |
| 2023-01 → 2023-12 | **81** (full rollout) |
| 2022-11 → 2022-12-31 | **1** (**منوف only** — verified live 2026-12-13; see §12.2) |
| 2021-12 and earlier | **0** |

City dropdown: **82 cities + `كل المدن`**. Hijri column matches .NET `UmAlQuraCalendar` (site `26 جماد الآخر 1448` ↔ `٢٦ جمادى الآخرة ١٤٤٨`).

This is the fingerprint of a **table of pre-computed rows**, not an on-demand calculator: a calculator would answer 2027 instantly and identically for all cities.

---

## 7. Hidden-endpoint hunt (all negative)

Probed on 2026-12-06, all 404 unless stated:

`/Service.asmx`, `/PrayerTimes.asmx`, `/WebService.asmx`, `/api.asmx`, `/Handler.ashx`, `/api/prayertimes`, `/api/prayertimes?year=2027`, `/calendar.aspx`, `/taqweem.aspx`, `/Taqweem.aspx`, `/yearly.aspx`, `/downloads.aspx`, `/app.aspx`, `/mobile.aspx`, `/pdf.aspx`, `/prayertimes_en.aspx`, `/en/praytimes.aspx`, `/English/praytimes.aspx`, `/sitemap.xml`.

Also 404 earlier: `/admin`, `/admin.aspx`, `/Admin/Default.aspx`, `/prayeradmin`, `/PrayerAdmin.aspx`, `/GenerateImages.aspx`, `/manage.aspx`, `/dashboard.aspx`, `/elmwaket.aspx`, `/mwaket.aspx` (old 2018 URL), `/mwaketadmin.aspx`.

Subdomains: only mail/webmail/cpanel — no API host.

`/login.aspx` (200) is a CMS login; `cpanel.esa.gov.eg` is a hosting panel. Neither is usable.

**Conclusion:** the site exposes exactly three public data surfaces (daily page, monthly page, daily JPEG) and they all read the same monthly-loaded database.

---

## 8. Algorithm analysis — what ESA actually computes

### 8.1 Method

`adhan@4.4.6` `CalculationMethod.Egyptian()` = Fajr **19.5°**, Isha **17.5°**, Shafi Asr, Maghrib = sunset, **plus a forced `dhuhr + 1 minute` safety margin**.

ESA does **not** apply that +1 minute. With `methodAdjustments.dhuhr = 0`, the systematic Dhuhr gap disappears.

**These angles are current values, not constants of the method.** They are what
the 2022–2027 archive fits, and they are what every secondary source printed from
2015 onward. But the oldest Egyptian text that states the convention — the 1975
Al-Azhar article in §16 — gives the Fajr depression as **١٩, nineteen degrees**,
with Isha already at 17.5°. So the pair did not arrive together: **Isha 17.5° is
stable across 1975 → 2017, and the Fajr angle moved from 19° to 19.5° somewhere
in the forty years between 1975 and 2015.** No retrieved source records the date,
the reason, or any announcement. This is worth stating plainly because it changes
what "the ESA method" means: it is an administrative convention that has been
revised at least once, not a fixed astronomical constant.

**Where the numbers 19.5/17.5 actually come from, and where they do not.** Three
separate documents name Egypt at 19.5 / 17.5: Bolbol (2015), Mohamoud (2017,
Table 1.0), and the International Astronomical Center's signed statement of
2015-07-05 (`astronomycenter.net/fajer.html`, 17 signatories, verbatim
«فمصر تعتمد الزاوية 19.5»). They are demonstrably not copies of one another —
Bolbol assigns Umm al-Qura 19° where Mohamoud assigns it 18.5°. But **not one of
them cites an ESA document, an ESA page, or a computation against ESA output**,
and the Authority's own saved pages contain no parameter statement of any kind
(a regex sweep of all three for angle, degree, ١٩, ١٧, احتياط or تقريب returns
zero hits). So the correct description is: **19.5°/17.5° is measured from the
archive and repeated by secondary convention censuses.** It is never described in
this report as "corroborated by independent evidence", because there is no
independent *measurement* of it — only a census of what people believe Egypt uses.

**A formula-free check that one national angle is the right shape (QWEN-004, 2026-12-18).**
Everything above fits a model and then reads the angles off it. The same conclusion can be
reached without a single ephemeris term, angle, coordinate or formula — using only the
interval between two printed columns. Dhuhr is the solar noon, so `Dhuhr − Fajr` is a
DST-invariant measure of the Fajr depression; if the angle is national and constant, that
interval should depend on **latitude only**, and cities that share a day length but sit far
apart in longitude must agree. They do:

- **119 same-latitude / different-longitude city pairs** (summer day length within 1 min, so
  latitude matches; winter Dhuhr at least 8 min apart, i.e. ≥ 2° of longitude; ≥ 200 shared
  dates, minimum actually 365). Interval difference across the pair: **median std 0.74 min**,
  maximum 2.36; **no pair with a mean offset above 1 min**; seasonal slope **median 0.04,
  maximum 0.129 min per 100 days**.
- The worked case is **الاسكندرية / السلوم**: same day length, winter solar noon 19 minutes
  apart, interval difference std 0.84 min, slope 0.103.
- **Round the numbers and the spread is what rounding alone makes.** The difference of two
  independently rounded minutes has sd √(2/12) = **0.408 min**; the observed within-latitude
  spread is median **0.471** and p90 **0.50** across 34 one-minute day-length bins.

So the pair test sees no per-city angle, no longitude term and no seasonal drift, and the
residual is the size of the 1-minute rounding ESA publishes at. **One national angle is
confirmed without the model that was used to fit it.**

Two limits must travel with that sentence. First, the "no city deviates" clause is tested on
**53 of 82 cities**: a latitude bin is only tested on a date when at least three cities sit
in it (bin sizes {1: 15, 2: 7, 3: 5, 4: 2, 5: 3, 7: 1, 8: 1}), so 29 cities — اسوان، الاقصر,
الفيوم، المنيا، سوهاج among them — are outside the coverage. Second, the spread figures are
**medians**: 68 of 20,209 date×bin cells exceed 2 min, and those cells are not angle drift
(§12.9). The last check on drift is direct: 2025 and 2026 agree to within 1 minute on every
same-day-of-year median, month by month, across all cities.

### 8.2 Exact-match rates before tuning (Cairo, 2026)

Round to nearest minute, offset 0:

| Month | Fajr | Sunrise | Dhuhr | Asr | Maghrib | Isha |
|---|---|---|---|---|---|---|
| Jan | 74 % | 87 % | 84 % | 48 % | 87 % | 77 % |
| Mar | 74 % | 81 % | 81 % | 32 % | 90 % | 71 % |
| Jun | 57 % | 77 % | 80 % | 87 % | 100 % | 97 % |
| Sep | 83 % | 80 % | 93 % | 67 % | 97 % | 90 % |
| Dec | 84 % | 87 % | 71 % | 84 % | 90 % | 77 % |

Every deviation is **exactly ±1 minute** — never 2 or 3. That alone rules out weather-dependent refraction (which would cause multi-minute, seasonal, sunrise/sunset-specific swings).

For Fajr/Sunrise/Dhuhr the deviation is **always `+1`** (official is 1 minute *earlier* than our nearest-rounded value). That is the signature of: *official = round(their instant)* where *their instant ≈ ours − ~12 s*.

### 8.3 Sub-minute calibration (best result)

Applying a constant offset before rounding (Cairo, 5 months, ~152 days):

| Prayer | Best offset | Exact match | Worst error |
|---|---|---|---|
| Fajr | **−15 s** | **94.8 %** | 1 min |
| Sunrise | **−10 s** | **95.4 %** | 1 min |
| Dhuhr | **−10 s** | **98.7 %** | 1 min |
| Maghrib | **−5 s** | **95.4 %** | 1 min |
| Isha | **−10 s** | **92.8 %** | 1 min |
| Asr | −25 s | **73.9 %** | 1 min |

A uniform ≈ −10 s shift lifts everything to 93–99 %. So ESA's solar engine agrees with adhan's to within ~10–15 seconds; the rest is minute-boundary rounding.

A consistent offset in **Dhuhr** (98.7 % at −10 s) cannot come from refraction — Dhuhr is a transit. It is a solar-position/time-scale difference (equation of time, ΔT, or meridian constant), not weather.

### 8.4 The Asr anomaly (important)

Asr mean signed error (ours − official, minutes) by month:

| Month | Mean | Best offset |
|---|---|---|
| Jan | **+0.52** | −31 s |
| Mar | **+0.68** | −41 s |
| Jun | +0.13 | −8 s |
| Sep | **−0.33** | +20 s |
| Dec | +0.16 | −10 s |

The bias **changes sign between spring and autumn** and nearly vanishes at the solstice. That is the signature of an Asr computed **without iterating the solar declination to the Asr instant** (e.g. using the noon/start-of-day declination). The error scales with the rate of change of declination, which peaks at the equinoxes with opposite signs — exactly what the table shows.

Hypothesis (not yet proven): ESA solves Asr once with a fixed declination; adhan iterates. This explains why **Asr is the prayer people notice differing** between ESA, radio and apps, while Fajr/Isha/Maghrib usually agree.

### 8.5 Verdict on the "proprietary algorithm" story

| Claim | Verdict |
|---|---|
| "Proprietary engine, can't be reproduced" | **False.** 93–99 % exact with a tuned open-source library. |
| "Dynamic weather-based refraction" | **Unsupported.** Errors are capped at 1 minute and do not correlate with season or sunrise/sunset. |
| "VSOP87/ELP2000 high-precision ephemeris" | **Unnecessary.** A constant ~10 s offset explains almost everything. |
| "They add a Dhuhr safety minute" | **False for ESA.** (adhan's preset does — remove it.) |
| "Asr is computed differently" | **True**, with a seasonal signature. |

### 8.6 Third-party "ESA method" services do not match either (tested 2026-12-07)

The claim circulating online is that Aladhan API `method=5` ("Egyptian General Authority of Survey") reproduces ESA. Measured against the official monthly page for **Cairo, December 2026** (31 days, 186 values, service reports coords 30.0444196 / 31.2357116, Fajr 19.5°, Isha 17.5°):

| Prayer | Exact | Diffs |
|---|---|---|
| Fajr | 27/31 (87.1 %) | +1 min × 4 |
| Sunrise | 28/31 (90.3 %) | +1 min × 3 |
| Dhuhr | 22/31 (71.0 %) | +1 min × 9 |
| Asr | 20/31 (64.5 %) | +1 × 10, −1 × 1 |
| Maghrib | 26/31 (83.9 %) | +1 min × 5 |
| Isha | 24/31 (77.4 %) | +1 min × 7 |

`method=5` pins only the two twilight angles. It does not reproduce ESA's rounding, rounding bias, or Asr formula — so ~1 value in 4 is a minute off, and **every** deviation is +1 (service later than official). Identical behaviour to the adhan library, i.e. `method=5` is the same math with a different label. Script: `esaprayer/aladhan_vs_esa.mjs`.

---

### 8.7 Solar inversion — ESA is the textbook method after all (2026-12-07)

Instead of comparing against a library (which carries its own error), I inverted ESA's own numbers to recover the parameters it must have used. Method: infer the UTC offset per date from Cairo's Dhuhr, recover longitude from mean solar noon, recover latitude from sunrise→maghrib day length, then invert each twilight time back into a depression angle. Latitude is only estimable when |declination| > 12° — near the equinoxes day length is nearly latitude-independent, so those days are noise, not signal.

| City | lat fitted (true) | lon fitted (true) | Fajr angle | Isha angle |
|---|---|---|---|---|
| القاهرة | 30.052 (30.044) | 31.293 (31.236) | 19.51 | 17.51 |
| اسوان | 23.940 (24.089) | 32.925 (32.900) | 19.50 | 17.49 |
| مطروح | 31.389 (31.354) | 27.258 (27.237) | 19.51 | 17.49 |

DST is inferred correctly from the data alone: **UTC+2 → UTC+3 on 2026-04-24 → UTC+2 on 2026-11-01**.

Conclusions:

1. ESA uses **real, per-city coordinates**, not a coarse table.
2. Fajr = **19.5°**, Isha = **17.5°**, Asr = **Shafi (shadow factor 1)**, Maghrib = sunset, Dhuhr = solar noon. Textbook Egyptian method.
3. **Retraction:** the earlier "ESA computes Asr with a non-iterative formula" claim is withdrawn. With correct coordinates, iterated and non-iterated Asr are indistinguishable (mean residual 0.03 vs 0.04 min, sd ≈ 0.55 both). The seasonal signal was **adhan's** engine bias, not ESA's.
4. The observed ±1 min against adhan/Aladhan is each library's own approximation and rounding, not an ESA idiosyncrasy.
5. The small seasonal wobble in the recovered twilight angles (±0.15°) is consistent with 1-minute quantisation of the published values, i.e. the limit of what can be recovered from minute-resolution output.

---

## 9. Practical recipes

### 9.1 Harvest official data (2023-01-01 → 2026-12-31, all cities)

1. `GET praytimes.aspx`, extract `__VIEWSTATE`, `__VIEWSTATEGENERATOR`, `__EVENTVALIDATION`, keep cookies.
2. For each month: POST `__EVENTTARGET=ctl00$placeholder1$Calendar1` with `V<index>` for prev/next (index = days since 2000-01-01).
3. For each day: POST the day index, parse rows (`<tr>` with 9 `<td>`).
4. Normalise Arabic-Indic digits if any, strip tatweel from city names.

Requests ≈ number of days + number of months.

### 9.2 Current-year, one city, whole month

Single POST to `monthlymwaket.aspx` with the two dropdowns. Cheapest per value; limited to the server year.

### 9.3 Compute for 2027+ (before publication)

```js
const params = CalculationMethod.Egyptian();
params.madhab = Madhab.Shafi;
params.rounding = Rounding.None;      // round manually
params.methodAdjustments.dhuhr = 0;
params.adjustments.dhuhr = 0;

// offsets, seconds (calibrated on 2026 official data)
const OFFSET = { fajr: -15, sunrise: -10, dhuhr: -10, asr: -25, maghrib: -5, isha: -10 };
const t = prayerTimes[prayer].getTime() + OFFSET[prayer] * 1000;
const rounded = new Date(Math.round(t / 60000) * 60000);   // Cairo local, DST aware
```

Expected: 93–99 % exact for Fajr/Sunrise/Dhuhr/Maghrib/Isha, ~74 % for Asr, **never more than 1 minute off**.

### 9.4 Monitor for 2027 publication

Cheap daily probe (1 request): POST `monthlymwaket.aspx` with `DropDownList2=1`; if rows > 1, January 2027 is live. From 2027-01-01 the monthly page's year flips automatically. Equivalent probe: `HEAD /monthly/2027/1/1.jpg` → 200 means published.

---

## 10. Answers to the original questions

**"I can click January in the widget but the grid is empty."**
The `Calendar` control is not data-bound; it always renders. The `GridView` is bound to the DB and returns zero rows because the January batch has not run. Expected within weeks, not months.

**"Is there a hidden way/workaround to get official times?"**
For **published** dates: yes — the protocol in §2/§3 is the workaround, and it yields exact official values. For **unpublished** dates (2027): no. There is no hidden endpoint, no API, no accessible mirror. The only earlier-than-website source is the **printed calendar** distributed to publishers, which comes from the Authority's internal annual computation — not reachable programmatically.

**"Why do apps that claim the Egyptian method differ?"**
Because "Egyptian method" only fixes the two angles. The rest (ephemeris, rounding, the Dhuhr safety minute, and above all the Asr formula) is implementation-specific. A 1-minute difference from rounding and a seasonal 1-minute Asr difference are the expected outcome — not a bug.

**"Does the paper calendar match the site?"**
Yes for published dates (confirmed for 2026-12-06). For 2027 the paper calendar already exists while the site does not — the Authority computes the year internally and publishes to the web month by month.

---

## 11. Open questions / next experiments

- [ ] Confirm the exact publication moment of Jan 2027 (watch daily from 2026-12-15).
- [ ] Test whether `Last-Modified` on images equals the DB row insert time (compare with a first-seen timestamp on the page).
- [ ] Fit an annual sinusoid to the Asr bias to model it for 2027.
- [ ] Calibrate offsets **per city** (we used Cairo only for the seasonal test) to see whether the ~10 s bias is global.
- [ ] Check whether ESA's city coordinates differ from the obvious city centres (fit lat/lon offsets).
- [ ] Determine whether the DB is loaded by the same job that renders images (look for a pattern of failures).
- [ ] Check 2027 data for a possible per-prayer Ramadan adjustment.

---

## 12. Reproducibility ceiling — and an 8‑month data‑quality incident in ESA's own archive

### 12.1 Method

Using Meeus solar position (§8.7 ephemeris) and each city's coordinates, I fitted longitude/latitude **separately per era**, then modelled each era with its own coordinates — i.e. reconstructing what ESA actually published at the time, rather than assuming one fixed coordinate per city. Eras: `2022‑01`, `2022‑02..12`, `2023‑01..04`, `2023‑05..12`, `2024+`. A city‑era is flagged when its fitted longitude differs from that city's modern fit by ≥ 1 minute of time.

### 12.2 Result — 18 of 82 cities carry era‑specific wrong coordinates

| City | 2022‑01 | 2023‑05..12 | other |
|---|---|---|---|
| شرق العوينات | +16.2 | +16.3 | |
| رشيد الجديدة | +15.2 | +15.2 | |
| رفح الجديدة | −13.8 | −13.7 | |
| غرب النوبارية | +9.7 | +9.9 | |
| بدر | −8.9 | −8.8 | |
| النوبارية الجديدة | +7.1 | +7.2 | |
| بني مزار الجديدة | +6.6 | +6.7 | |
| الحمام | +6.2 | +5.9 | +5.8 in 2023‑01..04; **latitude also −1.45°** |
| بئر العبد الجديدة | −5.7 | −5.6 | |
| سفنكس الجديدة | +3.4 | +3.6 | |
| المنصورة الجديدة | −2.4 | −2.2 | |
| حدائق العاصمة | +2.1 | +2.2 | |
| طابا | — | +2.0 | +2.0 in 2023‑01..04 |
| منوف | −1.9 | — | latitude +0.42° |
| توشكي الجديدة | −1.6 | −1.5 | |
| بورسعيد الجديدة سلام | +1.4 | +1.4 | |
| العاصمة الادارية الجديدة | −1.1 | −1.0 | |
| راس غارب | — | — | −1.1 in 2023‑01..04 |

(Offsets in minutes of time; + means ESA used a longitude further east than the city's true one.)

**The tell:** for the same city, the 2022‑01 and 2023‑05..12 offsets agree to **0.1 minute**. That is the same wrong coordinate table used twice. The timeline is therefore:

1. Jan 2022 pilot import → wrong coordinates for ~16 new‑town entries.
2. Jan 2023 → corrected for most (only الحمام, طابا, راس غارب still off).
3. **May 2023 → a regression restored the wrong table for 16 cities.** It did not arrive in one switch: **14 cities toggle together** — into the wrong table on **3 May**, back to the normal table on **7 May**, and into the wrong table again on **10 May** for the rest of the year. The other two (`الحمام`, `طابا`) were already wrong and do not switch in May. Raw served pages for 2–11 May confirm the three switch dates. An astronomy-free change-point scan of the six time columns (QWEN-002) finds the 3 May entry and the 1 January 2024 16-city exit, but its 14-day merge window suppresses the 7 May reversal and the 10 May return (**D-010**).
4. Jan 2024 rebuild → fixed on **1 January 2024**, when all 16 cities left the wrong table together; every city now matches its own modern fit within ~0.2 min.

Every affected place is a new town (`... الجديدة`) plus طابا, منوف, راس غارب. Nothing outside Egypt was ever fitted (all longitudes fall in 24.5–37° E).

**Beyond coordinate offsets, two row-assembly defects are now documented (§19.11, §19.12):** in 2027 الحمام's full daily block is الفيوم's (365/365 digit-identical), طابا's daily rows carry its own latitude with a wrong longitude, and بلطيم is ~52 km displaced; in Q4 2023 and Q4 2024 كاترين's block is copied from الطور (92 and 91 days), plus a 9-day identical run 2023-06-07 → 06-15 for the same pair (ARENA-008). These are not the era-coordinate mechanism above; they are whole-row substitutions or one-axis errors and are detected by a run-length scan, not by residual offsets. ARENA-008 shows the Q4 switch moves all six columns at once, and 0 of 81 cities (2023-10-01) and 0 of 79 (2024-10-02) show a ≥1 min sunrise discontinuity — the copy is row-confined, not a table regeneration; its mechanism remains unresolved (§19.12).

### 12.3 Accuracy ceiling

Modelling each era with its own coordinates:

| Prayer | Exact | Within ±1 min |
|---|---|---|
| Fajr | 75.2 % | 99.31 % |
| Sunrise | 79.6 % | 99.83 % |
| Dhuhr | **94.7 %** | 99.92 % |
| Asr | 85.4 % | 99.86 % |
| Maghrib | 75.6 % | 99.73 % |
| Isha | 71.0 % | 99.35 % |
| **All** | **80.24 %** | **99.667 %** |

Over **696 894 published values**. The 0.33 % outside ±1 minute are the corrupt tail rows (a handful of ±600‑minute entries and mis‑dated rows), not systematic error.

**Sample and ephemeris (2026-12-19).** The table is produced by `scripts/eras.mjs`, which imports the Meeus ch. 25 implementation in `scripts/lib/sun.mjs`; an independent Meeus port reproduces 80.24 % exact / 99.667 % ±1 and every per-prayer figure. The 696,894 values are the **116,149 rows on the 1,470 dates present for القاهرة** in 2022-01-01 → 2026-12-09, out of the **116,483 raw rows / 698,898 values** in the full 2022–2026 export. The export has 334 single-city `منوف` rows / 2,004 values on dates outside Cairo's set (all excluded by `eras.mjs`), and four Sallum 2023-06-12..15 rows that fail strict monotonicity (all on Cairo dates and included in the 696,894): strict-monotone totals are 116,479 rows / 698,874 values overall and 116,145 / 696,870 on Cairo's dates. See D-017 and §12.11.

### 12.4 What this settles

- ESA's times are **fully reproducible from textbook astronomy** + the city's real coordinates. There is no secret method.
- Exact‑minute reproduction caps at ~80 % because the published value is a **rounded minute**: a sub‑minute difference in either ephemeris lands on the other side of a rounding boundary. Dhuhr, which has no twilight geometry, reaches 94.7 % exact.
- Anybody claiming to "match ESA" must be judged on **within‑±1‑minute** agreement, not exact equality — and on that measure the method is closed.
- **Separate, publishable finding:** ESA published wrong times for about 16 cities across May–Dec 2023 (wrong table on 3–6 May and again from 10 May; normal on 7–9 May) — up to **16 minutes** off — because of a bad coordinate import, and silently corrected it on 1 January 2024. The archive still serves those wrong values for those dates.

---

### 12.5 QC — the bad rows are real, not a scraping artifact (2026-12-13)

`scripts/qc_refetch.mjs` re-downloads live pages for **24 dates** spread across 2023-05 → 2023-12 (days 3, 15, 27 of each month), walking back from 2026-12 with the calendar postback, then compares every cell with what `data/esa.sqlite` had stored.

| Check | Result |
|---|---|
| Live rows fetched | 1,944 |
| Rows identical to archive | **1,944** |
| Cells different | **0** |
| Rows in archive but missing live | **0** |
| Rows per date | 81 (matches 2023 coverage) |
| Runtime | 20 s, 37 + 24 requests |

The wrong 2023 coordinates are **served by the live site today**, so the archive is a faithful record and the incident can be published as an ESA data error rather than a harvesting bug.

(Known cosmetic bug in the script: its optional "flagged cities" printout re-posts a December day index after the session has walked back to May, which returns HTTP 500. The comparison loop itself is unaffected.)

**Row-copy strip check (2026-12-18).** The كاترين ≡ الطور duplicate strips of Q4 2023 and Q4 2024 (§19.12) were checked in `data/raw/esa/` at two interior dates and four boundaries; the identical rows are in the Authority's served HTML, so the non-artefact conclusion of this section extends to them.

### 12.6 The one unexplained transient — 2022 June in `منوف` (2026-12-18)

The 2023 coordinate incident is large and identifiable. There is a second, much
smaller anomaly in the same archive, and it took a card to characterise it: in
**`منوف`, June 2022**, the Authority's served values depart from the fitted model
by one to two minutes for about five days, then return to zero.

It first looked like a table splice — two different parameter sets joined at a
date. That reading is wrong, and the test that kills it is the control: over **325
candidate split dates**, splitting at 2022-06-01 ranks **194th** on the knot-proof
segment offset (13.64 % against a 15.82 % median) and **215th** on a model-free
local step measured from the printed noon (0.93 min against a 1.36 min median).
A date that is ordinary among splits carries no evidence. Only a *free refit* ranks
it first, and a free refit buys itself a knot wherever it is placed.

**The shape of the excursion is the finding.** Fitting five parameters on clean
days only (323 days, 1.467 min rms) and removing the smooth annual misfit with
three harmonics leaves a residual that is not a uniform shift but a gradient:

| prayer | Fajr | Sunrise | Dhuhr | Maghrib | Isha |
|---|---|---|---|---|---|
| baseline 05-01…05-26 | +0.59 | +0.47 | −0.12 | −0.26 | −0.58 |
| **perturbed 06-01…06-05** | **+1.19** | **+1.41** | **+1.75** | **+2.07** | **+2.05** |
| late 07-16…09-30 | +0.02 | +0.01 | −0.01 | −0.00 | −0.01 |
| **transient** | **+0.60** | **+0.94** | **+1.86** | **+2.33** | **+2.63** |

That rising Fajr→Isha gradient rules out every single-parameter explanation. The
closest is a longitude change, and it still misses by **0.784 min rms**; latitude
alone misses by 1.694, the horizon by 1.795, each angle by more than 1.4. **Two
parameters reproduce it**: Δlon **−0.423°** with Δlat **+0.261°** gives **0.108 min
rms**, and adding both angles to that buys only 0.082. The excursion behaves as
though the city were computed for a point **29 km north and 40 km east** of the
station for five days, and then moved back.

**What it is not.** Not a republication — a published coordinate change persists,
and this reverts inside a week. Not an export artefact — it is in the Authority's
served values, and the row is identical on refetch. Not a station swap: the
translated point (30.730 N, 30.330 E) sits 21.8 km from الدلنجات and 26.0 km from
النوبارية الجديدة, which is two sigma and not a match. **What it is**, the data
cannot say: an entry corrected and reverted, a lookup falling back to a
neighbouring row, and a manual override all fit equally well.

**Two consistency checks, both passed.** The same model-free noon step, measured
at the same calendar date one year later in the same city, is **+1.00 min in 2023**
against **−0.93 min in 2022** — so the series is not carrying a seasonal shape at
that date, and the 2022 value really is an excursion. And the co-fitted parameters
carry a latitude/horizon degeneracy cosine of −0.494, which is why a *single*
parameter cannot be pinned to the transient while a *pair* can.

**The test this leaves in the record:** if the mechanism is a temporary coordinate
state, then any other city-year carrying a transient must show the *same*
two-parameter signature, with longitude moving negative, latitude positive, in
roughly 3:1 ratio. That test has now been run.

An astronomy-free change-point scan of the six time columns (QWEN-002) also flags
the June 2022 `منوف` excursion independently of the coordinate fit, dating it
**2022-06-01**, its first perturbed day; §12.7's swept peak date is 2022-06-03.

### 12.7 The transient sweep — one instance in 395 city-years (2026-12-18)

A sentinel hunt was defined before it was run: for every city-year block, subtract a
±45-day local background, and call a block a hit only if it clears **five** conditions
at once — amplitude ≥ 1.5 min, a two-parameter fit residual ≤ 0.40 min,
|Δlon|/|Δlat| between 1.2 and 3.0, Δlon < 0, Δlat > 0, and a persistence index
≤ 0.5 (i.e. the excursion decays rather than persisting).

It was run over **395 full-year city-year blocks** — 2022 (one city only), 2023 (81),
2024 (79), 2025 (78), 2026 (78), 2027 (78) — testing **876 candidate events**.

**Exactly one event passes: `منوف`, 2022-06-03.** Amplitude 3.64 min, Δlon
−0.377°, Δlat +0.193°, ratio 1.95, fit residual 0.082 min, persistence 0.41. The
§12.6 excursion is not alone, but it is *nearly* alone: it is the only point in
five years of published output that carries the full transient signature.

**The near-misses are informative, not noise.** Eight events clear the amplitude,
residual and ratio gates and fail only persistence. Six of those eight are cities
§12.2 already lists as carrying era-specific wrong coordinates (`بئر العبد الجديدة`,
`غرب النوبارية`, `النوبارية الجديدة`, `رشيد الجديدة`, `توشكي الجديدة`, `سفنكس
الجديدة`), with persistence 1.06–3.41. That is exactly right: a wrong coordinate
table is the same two-parameter geometry as a transient, but it **persists**, so the
persistence clause is doing the discriminating work — it separates "this city was
computed at the wrong point for months" from "this city was computed at the wrong
point for five days".

**One caveat that must travel with the result.** The quadrant control is conditional
on persistence. Without it, the four sign quadrants score 5 / 1 / 1 / 1 — a weak but
real preference for the predicted (−lon, +lat) quadrant. With persistence, they score
1 / 0 / 0 / 0. **2022 is only one city deep** in this sweep (one block), so the claim
is precisely *"no second instance among 395 blocks"*, never *"no other city had one
in 2022"* — the other 78 city-years of that year are unrulable from the archive.

**What this changes in the report:** §12.6 no longer ends with an untested
prediction. The prediction was tested and survived. Nothing about the 2027 calendar,
the reconstruction accuracy, or the shipped deliverables changes.

**Correction, 2026-12-20 — the 2027 block is harvested, not computed.** §12.9 and §15.9
of the public report described the 2027 block in the export as generated from the
recovered parameters. That is wrong: the 2027 rows are the Authority's own published
calendar, harvested from its live site and from the leaked annual table, and §11.5/§19
establish that identity value for value (**157,314 / 157,320**). The block is therefore
a genuine out-of-sample test set and is used as one (§12.13); it is never used for any
fit. The regression split used for attribution in §12.13 — fit on 2022-01-01 …
2026-12-09, score 2027 — depends on exactly this being true.

### 12.8 Two settings that were assumed, and what they are worth (2026-12-18)

§12.3 reports an exact-minute ceiling without saying what the model does at the two
places where a choice is unavoidable: **where the horizon sits**, and **at what
instant the sun's declination is taken**. Both were tested over the whole export —
143,462 scoreable rows of the 144,953, covering 2022–2027 and 76 of 79 cities.

**The horizon is flat, and a 50 m dip is wrong here.** Scoring the same coordinates
with horizon −0.833° and with a −1.0402° dip (the −0.833° shift plus 0.0293·√50):

| horizon | 2022 | 2023 | 2024 | 2025 | 2026 | 2027 | all |
|---|---|---|---|---|---|---|---|
| **flat −0.833°** | 71.47 | 68.00 | 76.99 | 93.48 | 93.74 | 89.36 | **83.96 %** |
| 50 m dip −1.0402° | 50.33 | 49.72 | 59.62 | 64.20 | 64.34 | 61.58 | **59.68 %** |

Under the dip, sunrise and maghrib collapse to roughly **5 %**. The reason is that
the per-city latitude is *fitted from ESA's own sunrise-to-sunset day length*, so it
already absorbs whatever horizon offset the Authority applies. Adding an elevation
term on top double-counts it. **No published number is retracted by this**: every
committed script already used −0.833° (`scripts/reconstruct.mjs:73`,
`scripts/gen_2027_cairo.mjs:82`, `scripts/eras.mjs:141`). It is recorded because the
opposite choice looks physically more correct and would silently cost 24 points.

**The declination epoch is worth more than any parameter in the model.** Holding the
sun's declination fixed at local noon — the textbook single-pass form — and taking it
at each prayer's own instant instead is the difference between these two models,
with the same coordinates, the same 19.5°/17.5° and the same data:

| variant | all | Fajr | Sunrise | Dhuhr | Asr | Maghrib | Isha |
|---|---|---|---|---|---|---|---|
| declination at noon, Asr single-pass | 77.24 % | 71.6 | 76.4 | 90.8 | 81.7 | 73.4 | 69.6 |
| declination at each event, Asr iterated | **83.96 %** | 82.0 | 82.8 | 90.8 | 84.4 | 82.3 | 81.4 |

**+6.72 percentage points of exact-minute agreement**, and the gain is
prayer-shaped: nothing on Dhuhr (it *is* noon, so the change cannot touch it), least
on Sunrise, and by far the most on **Isha, 69.6 → 81.4 %**. That ordering is the
signature of the mechanism — the gain scales with how fast the sun is moving through
the relevant altitude at that hour, and Isha at 17.5° depression is where the sun is
deepest into twilight and its declination has moved furthest since noon.

Unrounded residuals confirm it is not a rounding accident: rms is 1.66–1.81 min on
five prayers and 3.61 on Isha, in both variants — the model gets *closer to the right
minute* without getting closer to the right instant, which is what a half-minute
rounding boundary does. The improvement is entirely in how often the near-miss lands
on the Authority's side of it.

**How this relates to the 80.24 % headline.** §12.3's figure is computed over
2022–2026 with era-specific coordinates and 696,894 values; these runs use the single
fitted coordinate set over 2022–2027 and 860,772 values. They are therefore **not the
same measurement and neither replaces the other.** What the table above establishes is
internal to its own data: *given one coordinate set, iterating the declination is worth
6.72 points.* Whether the same gain carries into the era-specific pipeline is a
separate question, and §12.3 is left exactly as it was rather than retro-fitted to a
result computed on a different sample.


### 12.9 A third defect class: single-cell displacement (2026-12-18)

The archive carries three unrelated kinds of corruption, and until now the report named only
two (era-specific wrong coordinates, §12.2, and whole-row substitution, §19.12). A
formula-free scan of the Fajr-to-noon interval flagged 68 of 20,209 latitude-bin/date cells
spread above 2 minutes; every extreme one turned out to be **one prayer cell in one or two
dates, displaced by about an hour, with the other five columns intact**:

| City | Date | Column | Neighbours | Displacement |
|---|---|---|---|---|
| ابوزنيمة | 2024-06-17 | Dhuhr | 12:49 → **12:00** → 12:49 | **−49 min** |
| ابوزنيمة | 2023-05-31 | Asr | 16:19 → **17:19** → 16:19 | **+60 min** |
| العريش | 2023-05-30, 05-31 | Fajr | 03:57 → **04:57 / 04:56** → 03:56 | **+60 / +59 min** |
| الصالحية الجديدة | 2023-07-30 | Dhuhr | 13:00 → **13:59** → 12:59 | **+59 min** |

The signature is the opposite of the other two classes. An era-coordinate defect moves
**every prayer on every date** for one city by a few minutes; a row copy makes **six columns
identical across two cities** for months. Here **five columns are untouched and the sixth is
off by roughly an hour on a single day**, so it is neither: it is one bad printed value. Four
incidents, three cities, both directions. The scan cannot say whether the cause is a bad
input row, an image-archive OCR slip or a database update; it can say the value served was
wrong and that nothing else in the row moved.

Two further tails are *not* this class. The 36 cells above 2 min in **2027** are small
(2.3–2.6 min), confined to June–July dates in the 848-minute day-length bin, and consistent
with quantisation at a bin edge; and the large 2023 cells in الصالحية الجديدة also carry a
genuine §12.2-style January–February 2023 coordinate offset underneath. Separating these
three cases matters because only the first is a single wrong printed value.

Method note: this class was found by looking at the tail of a spread statistic, not by
looking for it. See D-013.

### 12.10 Model limits: a national seasonal angle term, no fitted elevation (2026-12-19)

ARENA-010 tested extra freedoms against the five-parameter per-city model on
**2025-01-01 → 2026-12-09** (78 cities, 708 days; even days train, odd days held out;
165,672 held-out values; DST removed by detecting the 60-minute step on the model-free
noon proxy). Every model was fitted per city on training days and scored on days it
never saw.

| model | free params | held-out exact % | held-out ±1 % | rmse min | ΔAIC |
|---|---|---:|---:|---:|---:|
| NAT — national angles 19.5/17.5/−0.833 | 2 per city | 85.50 | 99.94 | 0.343 | +1,029 |
| **BASE — the canonical five** | 5 per city | **85.88** | **99.93** | **0.342** | 0 |
| ASYM — separate sunrise/sunset horizon | 6 per city | 85.86 | 99.93 | 0.342 | +106 |
| SEAS — per-city seasonal angle drift | 9 per city | 90.47 | 99.98 | 0.314 | −27,520.6 |
| **SEASN — one national seasonal drift** | 5 + 4 national | **90.42** | **99.98** | **0.315** | — |

> **Superseded 2026-12-20 — read §12.16 with this section.** The SEASN row below was
> measured against a five-parameter engine that evaluated the declination at noon.
> Re-run through the shipped event-instant engine (`scripts/probe_seasonal_angles.mjs`)
> the same four coefficients *lose* 30,617 definitional values and 9,831 forward-validation 2027
> values in the fitted tier, and a refit on the shipped engine also fails to transfer
> (+438 physical, −536 fitted on 2027). The residual under v2 carries no first annual
> harmonic above R² 0.05 in any prayer. The section is kept as measured; the term is
> **not** part of the canonical model.

The one freedom that buys accuracy is a **national seasonal term** on the two twilight
angles: Fajr −0.083 sin(2πt/365) −0.014 cos, Isha +0.047 sin +0.008 cos degrees. Fitted
on 2025 alone and 2026 alone the four numbers agree to two decimals
(−0.083/−0.012/+0.046/+0.008 and −0.083/−0.015/+0.048/+0.007), so the term tracks day of
year, not a drift between years. Per-city angles (0.38 points over a single national
set) and a separate sunrise/sunset horizon do not pay at the printed minute. Fitting the
horizon freely returns **0.844°** (p10 0.841, p90 0.847; 78 cities), implying at most
**0.2 m** of height and **0 of 78** cities above 100 m: "fitted elevation" is the
horizon parameter under another name.

**Two limits in the card are not promoted.** (1) The **TWO** row (separate angle sets
before/after 2025-01-01) is vacuous: the era itself starts 2025-01-01, so
`searchsorted(dates, "2025-01-01") = 0`; the first regime is fitted on an empty slice,
every day is fitted by the second-regime angles, and the third extra parameter is
unidentifiable. Its 85.88 % and ΔAIC +468 are a three-parameter penalty, not evidence
that a regime split buys nothing. (2) The card's 6اكتوبر paragraph (38 % textbook
ephemeris, 85.57 % / 99.69 % Meeus, and "§12.3 is partly an ephemeris artefact") is not
in `a4_model_limits.py` or its outputs and is false as a reading of §12.3: §12.3 already
uses Meeus (`scripts/lib/sun.mjs`), an independent port reproduces its 80.24 %, and the
85.57 % (708 days) vs `city_fit.json` 79.3 % (1,074 days) comparison mixes two samples.
Minor script issues: dead duplicate amplitude block, an `if False else` in the SEASN
refit lambda, horizon bounds not enforced, stale docstring. D-017 and D-018 record the
rules. No printed value changes.

### 12.11 Independent headline rebuild and the sample difference (2026-12-19)

ARENA-011 wrote its own pipeline — independent Meeus ch. 25 ephemeris, per-era
coordinate recovery by inversion (longitude from printed Dhuhr, latitude from printed
day length, angles from printed Fajr/Isha), and DST removal by step detection rather
than a date table — and ran it on the tracked export. It reproduces the exact headline
within **+1.18 points** but **not** the within-±1 figure:

| | published §12.3 (696,894 values) | ARENA-011 (689,928 values) |
|---|---:|---:|
| Fajr exact / ±1 | 75.2 / 99.31 | 72.23 / 96.11 |
| Sunrise | 79.6 / 99.83 | 74.53 / 97.50 |
| Dhuhr | 94.7 / 99.92 | 94.43 / 99.80 |
| Asr | 85.4 / 99.86 | 87.50 / 99.71 |
| Maghrib | 75.6 / 99.73 | 80.60 / 98.75 |
| Isha | 71.0 / 99.35 | 79.20 / 98.08 |
| **All** | **80.24 / 99.667** | **81.42 / 98.32** |

The five worst cities hold **7.86 %** of that run's exact misses (10,076 / 128,219), so
the deficit is broad rather than one bad city; Dhuhr reproduces to 0.3 point, confirming
the longitude inversion. The card's "better on four columns and worse on two" is wrong:
exact is better on **three** (Asr, Maghrib, Isha) and worse on **three** (Fajr, Sunrise,
Dhuhr), and ±1 is worse on all six.

**Sample difference decomposed exactly.** The card says it loaded nothing except the
export, but `x1_headline.py:150` loads `data/city_fit.json` and line 169 restricts the
sample to its 79 cities; the recovered coordinates themselves are a pure inversion and
do not use the fitted values. The count difference is not "81 cities × 6 × ~14 days"
and no ≥100-day filter drops any of the 79 cities (all have ≥365 days). Full 2022–2026
export: **116,483 raw rows / 698,898 values** (strict-monotone: **116,479 rows /
698,874 values**, after dropping the four non-monotone Sallum rows). The canonical §12.3
sample excludes **334 single-city `منوف` rows / 2,004 values** on dates outside Cairo's
1,470-date set, leaving **116,149 rows / 696,894 values** (including the four Sallum
rows). The three export cities absent from `city_fit.json` account for **8,946 values /
1,491 rows** overall (ديرب نجم 2,376, منوف 4,380, ابو تشت 2,190); inside Cairo's date
set and sample, after the 334 `منوف` rows are removed, they account for **1,157 rows /
6,942 values**. `x1_headline.py:160` also drops non-monotone rows, removing the four
Sallum rows (24 values): 696,894 − 6,942 − 24 = **6,966**, exactly the
published-minus-x1 difference. D-019 records the disclosure and decomposition rule. No
printed value changes; §12.3's 99.667 % is confirmed as a property of the per-era fitted
pipeline rather than of the simpler inversion.

### 12.12 Row self-consistency and the 2023-06-06 Maghrib band (2026-12-19)

ARENA-012's model-free scan tests each of the **144,953 rows** against itself: Dhuhr
within 2 min of (Sunrise+Maghrib)/2, order Fajr < Sunrise < Dhuhr < Asr < Maghrib < Isha,
day length 510–930 min, twilight ≥45 min, span ≤19 h, and Asr between Dhuhr and Maghrib.
At those thresholds **31 rows (0.021 %) fail at least one check**: **25 NOON**, **7
TWILIGHT**, **4 ORDER** (36 failures over 31 rows; 23 cities; 2023: 26, 2024: 5). **18**
of the 25 NOON failures sit on **2023-06-06**, all 18 failing only NOON; the other 13
failing rows are 7 non-06-06 NOON failures plus Sallum's 4 and Siwa's 2.

**The 2023-06-06 event is a one-column Maghrib band.** On that date the printed Maghrib
does not track each row's implied sunset, while the other five columns behave normally.
At the script's own threshold (18 rows) the printed-vs-implied regression is slope
**−0.0131**, R² **0.0116**, rms **1.761 min**; using all 81 rows of the date gives slope
0.6458, R² 0.5523, rms 6.990, against clean neighbours 06-05 (0.9941 / 0.9955 / 0.797)
and 06-07 (0.9897 / 0.9966 / 0.695). A stricter, previously unstated criterion —
implied−printed > 2 min — selects **21** rows on the date and **40** rows across the
whole export: those 21 imply sunsets spanning 1155–1222 minutes (19:15–20:22, 67 min)
but print inside **1195–1200** (19:55–20:00), eight exactly 1200, with **19 distinct
offsets** from −22 to +45 (regression slope −0.0201, R² 0.0227, rms 1.809). The card's
21-of-25, 60-of-81 and −0.020/0.023/1.8 figures belong to that stricter subset, not to
the 31-row/25-NOON scan, and are not printed by `x2_invariants.py` or stored in its
JSON; the two samples must not be mixed.

**Other verified defects in the scan.** Sallum 2023-06-12..15 has Isha **`[720, 720,
721, 721]`** (12:00, 12:00, 12:01, 12:01), failing ORDER and TWILIGHT; Taba has four NOON
failures on **2024-05-19, 05-21, 05-23, 05-24** (non-consecutive, matching its known
2024 longitude defect); Abu Zenima's Dhuhr is **12:00 (720)** on 2024-06-17 (the
single-cell displacement class, §12.9); Siwa's Fajr→Sunrise is 42 min on 2023-05-30/31
(a threshold-marginal case); and الصالحية الجديدة 2023-07-30 / بدر 2023-08-15 are single
NOON failures. The 2023-06-06 band also corrects ARENA-008's note in §19.12: الطور's
+16 min Maghrib is one row of this national band, not a lone single-city typo. D-020
records the threshold and same-sample rules; `exact_pct: null` / `pm1_pct: null` must be
explained in any count-only card body.

---

### 12.13 Where the ceiling actually was: the declination is evaluated at the wrong instant (2026-12-20)

> **Update (D-030, §12.19):** the scores in this subsection are the **v2.0** engine (event-instant declination, with the Asr shadow target also taken at the event declination). The canonical model is **v2.1**, which moves the Asr shadow target to the noon declination and keeps the hour angle at the event declination: **89.249 % / 99.821 %** definitional and **96.926 % / 99.998 %** held out (clean 75-city). The historical v2.0 numbers below are kept as the record of this step.

Everything up to §12.12 treats 80.24 % as a reproducibility ceiling imposed by minute rounding. That reading is wrong, and this subsection records the correction.

**The defect.** Every committed scorer — `scripts/eras.mjs`, `scripts/city_fit.mjs`, `scripts/lib/sun.mjs` callers — computes the sun's declination **once, at local noon**, then applies that same declination to Fajr, sunrise, Asr, Maghrib and Isha. The Authority does not do this, and neither should any correct implementation: the declination that matters for each prayer is the declination at *that prayer's own instant*. Over the six hours between Fajr and Dhuhr in Cairo the declination moves by roughly a quarter of a degree, which is worth one to three minutes of time — exactly the size of the residual that §12.3 attributed to rounding noise.

**The measurement.** Scoring is unchanged from §12.3: same 696,894 values, same window 2022-01-01 → 2026-12-09, same era-specific coordinates, same Meeus ephemeris. Only the evaluation instant of the declination changes (fixed-point iteration to 1e-8 min):

| Prayer | noon declination | event-instant declination | gain |
|---|---|---|---|
| Fajr | 75.19 % | 83.96 % | +8.77 |
| Sunrise | 79.63 % | 85.78 % | +6.16 |
| Dhuhr | 94.65 % | 94.65 % | 0.00 |
| Asr | 85.41 % | 87.96 % | +2.55 |
| Maghrib | 75.60 % | 84.59 % | +8.99 |
| Isha | 70.96 % | 82.74 % | +11.78 |
| **All** | **80.24 %** | **86.62 %** | **+6.37** |

Dhuhr is unchanged to the digit, which is the check that the change is doing only what it claims: Dhuhr *is* solar noon, so its declination was already being evaluated at the right instant. Every prayer with a non-horizontal hour angle improves, and the two steepest twilight angles improve most. Within ±1 minute rises 99.667 % → 99.802 %.

**It is not overfitting, and it replicates out of sample.** The 2027 block is never used for any fit. Scoring it with parameters fitted only on 2022-01-01 → 2026-12-09 gives a *larger* gain than in-sample:

```
2027, 78 cities, 170,820 values:   80.691 % -> 89.355 %   (+8.664 pts)
```

**Three further corrections to the model, each measured separately.** The equation of time is subject to the same defect as the declination and the same fix applies; refreshing it at the event instant (not just the declination) is worth a further **+1.51 points** on 2027. And the recovered per-city twilight angles — 19.52° / 17.53° from `data/city_fit.json` — turn out to be an **artefact of the noon approximation**: refitting them under event-instant declination returns 19.53° / 17.52°, but the *nominal* 19.5° / 17.5° scores better than the per-city values once the declination is right (87.899 % vs 88.007 % before horizon work, versus 80.837 % for nominal angles under the old noon model). The angles were inflated by about 0.02° to absorb an error that no longer exists. **The canonical angles are 19.5° and 17.5° exactly, with no per-city fitting.**

**What the horizon inversion returns.** Inverting each prayer for the effective horizon under the corrected model returns Fajr **−19.513°**, Isha **−17.510°**, sunrise **−0.853°**, Maghrib **−0.849°** — Fajr and Isha land on the nominal angles to within 0.013° and 0.010°, which is strong independent confirmation. The per-city spread of the inverted horizon is **0.0067°** (min −0.861°, max −0.837°), i.e. a universal constant and not elevation; an elevation term large enough to matter would have to vary by city, and this does not.

**The final model.** `scripts/eras_v2.mjs` implements it and prints two tiers so the physical and fitted readings are never confused:

| | definitional (696,894) | 2027 forward validation, all cities | 2027, clean 75-city subset (164,250) |
|---|---|---|---|
| committed v1 (`eras.mjs`) | 80.240 % / 99.667 % | 80.691 % | — |
| v2.0 (superseded by D-030), physical tier (horizon −0.833°, no free parameters) | **87.359 % / 99.803 %** | 90.433 % / 96.598 % | **94.006 % / 99.998 %** |
| v2.0 (superseded by D-030), fitted tier (horizon −0.845°, single global latitude bias +0.020°) | **88.621 % / 99.823 %** | 92.469 % / 96.609 % | **96.120 % / 99.998 %** |

The physical tier invents nothing: −0.833° is the textbook refraction-plus-semidiameter horizon and the latitude bias is zero. It is the number to quote when a stranger asks what the recovered method achieves. The fitted tier adds exactly **two** free parameters and is the number to quote when the question is how much of the remaining residual is structured rather than random.

**The horizon.** A nested grid with latitudes refitted at every point peaks at **−0.845°** (2024+ era: −0.841 90.429, −0.843 90.545, **−0.845 90.581**, −0.847 90.546, −0.849 90.437). The peak is interior and the top is flat to 0.02 point across −0.841…−0.849, so the value is not a knife-edge fit. Recovering −0.845° independently from the published output, and finding that it pulls both the definitional *and* the 2027 rates up, is what distinguishes it from overfitting.

**The latitude bias is compensation, and is labelled as such.** `scripts/probe_lat_bias.mjs` compares three latitude estimates against the independent `data/city_fit.json` reference over 79 cities. The geometric day-length fitter used here is **unbiased** — mean −0.002°, sd 0.005° — so it is recovering geography. Per-city refinement of latitude, by contrast, moves **away** from that same reference in **78 of 79 cities**, by about +0.021° north, while leaving longitude unbiased (dLon median −0.001°). A one-sided systematic pull with an unbiased orthogonal component is the signature of a model absorbing a bias, not of recovered coordinates. Accordingly:

- the global `--latbias 0.020` is declared in the script's source comment as **bias compensation**, in one parameter;
- per-city refined coordinates are **not** published as measured city positions anywhere, because they are not;
- one global parameter (+0.020°) recovers **1.377 of the 1.978 points** that 156 per-city coordinates buy — 70 % of the gain for 1/156 of the parameters.

**Explicitly falsified along the way,** so the record does not have to re-litigate them:

- **Metric gaming.** Tuning per-city coordinates to maximise exact hits on the training window improves training (88.241 % → 88.474 %) but *degrades* the 2027 score (93.247 % → 93.131 %). The coordinates are not being fitted to the metric.
- **A rounding-error identity.** The claim that disagreement probability equals mean absolute residual over 30 seconds is false: it holds only for a uniform distribution on [−30, 30] s, where both are 50 %. Measured residuals have mean |e| = 19.847 s and sd 93.380 s — sharply peaked with heavy tails — so the formula predicts 66.2 % disagreement against 19.760 % observed. The correct identity is the definitional one: **P(disagree) = P(|e| > 30 s)**, and 80.240 % of residuals fall within 30 s, which is precisely the exact-match rate. The error-budget *framing* survives; the *formula* does not.
- **Elevation.** No elevation term is present. See also §20.6: the horizon inversion above and the Accurate Times 50 m dip are different explanations of different numbers.

**Two data defects this work exposed, both in the 2027 block.** First, three cities carry **wrong labels** for all of 2027 — طابا, الحمام and بلطيم score 0.0 %, 2.1 % and 1.4 % — and their printed times match other cities' coordinates exactly: طابا 2027 reproduces بني مزار الجديدة's 2024 longitude to 0.00 min, الحمام reproduces الفيوم to 0.01 min, بلطيم reproduces العبور to 0.11 min. Their times are correct arithmetic under someone else's coordinates, so this is a label fault in the source table, not a calculation error; the script excludes them from the headline and reports them separately. Second, the **2024 coordinate break** is invisible to `eras.mjs` because 2024+ is that script's own reference era: measuring Dhuhr-implied longitude for 2023-05..12 against 2024+, **16 of 78 cities shift by ≥1 minute**, up to −16.34 min (شرق العوينات) and +13.72 min (رفح الجديدة), and almost all of the movers are جديدة/الجديدة new-development towns — ESA re-registered them for 2024. Both defects are recorded here rather than repaired, because the archive is the object of study and is not ours to fix.

**Consequence for the committed script.** `scripts/eras.mjs` previously had no date bound and scored 2027 as well, so it printed 80.38 % / 99.096 % and could not reproduce the 80.24 % / 99.667 % its own section published. It now carries an explicit window constant and reproduces both figures exactly. §12.3's table was always correct; the script simply had no guard preventing a future reader from including the 2027 forward-validation block. See D-023.

**The probes behind this subsection**, so each claim can be re-run rather than believed. Every one reads `data/esa.sqlite` and none writes to it; each is a standalone script with no arguments.

| Script | What it establishes |
|---|---|
| `scripts/eras_v2.mjs` | The candidate model itself, both tiers, plus per-prayer breakdowns — the headline artefact |
| `scripts/probe_event_instant.mjs` | 1a/1c: event-instant declination against noon declination, per prayer |
| `scripts/probe_event_instant_2027.mjs` | The same change scored on 2027, which no fit ever touched |
| `scripts/probe_event_eot.mjs` | The V0→V3 attribution ladder, isolating declination, then equation of time, then ensembling |
| `scripts/probe_triple_split.mjs` | The same attribution on a genuine year-ahead split rather than the in-sample window |
| `scripts/probe_angle_refit.mjs` | 1d: the twilight angles refitted under event-instant, showing 19.52/17.53 to be an artefact |
| `scripts/probe_horizon_invert.mjs` | 1f: the effective horizon and angles inverted back out; the 0.0067° per-city spread |
| `scripts/probe_residual_structure.mjs` | 1e: the residual is zero-mean with no city above 0.1 min, i.e. a horizon edge not a clock offset |
| `scripts/probe_lat_bias.mjs` | The three latitude estimates compared; the geometric fitter unbiased, refinement pulling 78/79 cities north |
| `scripts/probe_global_offset.mjs` | Whether the residual pull is one global parameter or genuinely per-city |
| `scripts/probe_refine_holdout.mjs` | Whether per-city refinement survives being held out |
| `scripts/probe_refine_wide.mjs` | The same across the full city roster |
| `scripts/probe_bias_fine.mjs` | The bias sweep; the peak is interior and smooth at both horizons |
| `scripts/probe_metric_fit.mjs` | The anti-gaming probe: training gain with held-out loss |
| `scripts/probe_eot_fine.mjs` | The closing check that the remaining gap is ephemeris, not a missing term |
| `scripts/probe_era_bound.mjs` | The date bound, replicating `eras.mjs` under an explicit window |
| `scripts/probe_head_bound.mjs` | Exact reproduction of the 116,149-row / 696,894-value sample |
| `scripts/probe_era_count.mjs` | How many values fall inside and outside the scoring window |
| `scripts/probe_2024_break.mjs` | The 2024 coordinate re-registration, invisible to `eras.mjs` because 2024+ is its reference era |
| `scripts/probe_2027_labels.mjs` | The طابا / الحمام / بلطيم label fault, matched to other cities' coordinates |
| `scripts/probe_2027_tail.mjs` | The same fault at row level, and the per-city exact rates behind it |
| `scripts/probe_fail_cities.mjs` | Why the failing cities fail: fitted against real-world coordinates |
| `scripts/probe_cols.mjs` | The schema of `data/esa.sqlite`, so the queries above can be read |
| `scripts/probe_one_method.mjs` | That one frozen parameter set serves every year, and that the implied horizon does not wobble like weather (§12.14) |

---

### 12.14 One method, all years — the model is not retuned, and weather is not a variable (2026-12-20)

The event-instant result of §12.13 raised an obvious worry: a fit that good on 2022–2026 might be a **fit to those years**, with parameters that quietly have to move as the archive grows. If so, the "recovered method" would be a description of a training window rather than of the Authority. `scripts/probe_one_method.mjs` tests that directly, and it answers a second, older question at the same time.

**A. Freeze.** Fit the coordinates on a window, then score every *other* year against those frozen coordinates with the fixed nominal angles 19.5 / 17.5 and the physical horizon −0.833°. Reproduce with `node scripts/probe_one_method.mjs 2025-01-01 2025-12-31`.

| fit window | 2022 | 2023 | 2024 | 2025 | 2026 | 2027 |
|---|---|---|---|---|---|---|
| 2025 only (exact %) | 70.96 | 69.20 | 74.87 | *90.10* | **90.25** | 86.50 |
| 2025 only (±1 min %) | 83.27 | 88.06 | 99.65 | 99.999 | **100.000** | 96.61 |
| 2024 only (exact %) | — | — | *74.87* | 84.81 | 84.88 | 83.04 |
| 2024 only (±1 min %) | — | — | 99.65 | 98.72 | 98.72 | 97.22 |

Two readings, both unambiguous. First, the **unseen** year 2026 scores **90.247 % / 100.000 %**, *above* the year the coordinates were fitted on (90.100 %). A parameter set that had absorbed 2025's noise could not do that. Second, the 2024 freeze decays gently and **flattens** — 84.81, 84.88, 83.04 — rather than collapsing, which is the signature of a fixed method read through a coordinate registry that changed underneath it, not of a model whose constants drift.

The 2022–2023 freezes are lower and are **confounded, not informative**: they sit on the far side of the 2024 coordinate re-registration (§12), and scoring 2024 with pre-2024 coordinates drops to 55.97 %. That is the registry fault of §12.2 showing up as expected, and it is why the freeze experiment must be anchored on 2024 or later.

**B. Weather.** If the Authority modelled refraction from actual atmospheric conditions, the horizon their own printed minutes imply would wobble between years for the same calendar month — pressure and temperature vary, and the horizon moves with them. Inverting the implied horizon per month-year, over the 2025–2027 columns where the coordinates are stable:

| statistic | value |
|---|---|
| within-year spread, median | **0.0021°** |
| within-year spread, max | **0.0051°** |
| month-year mean horizon | −0.8472° |
| month-year sd | 0.0286° |
| month-years | 61 |

A horizon that is constant to **0.0021°** — about half a second of time — is a **fixed refraction constant**, not a weather model. Real atmospheric variation across Egyptian months (temperature 10–40 °C, pressure 1005–1020 mb) moves the standard horizon by 0.05–0.1°, which is **25–50 times** the observed spread. The large spreads that do exist live entirely in the 2024 column (−0.7616 … −0.9104°), i.e. in the year of the coordinate fault, and disappear once it is excluded.

**Verdict.** One fixed method serves every year in the archive; the Authority does not retune annually. What moves between years is their **input data** — the coordinate registry, once, in 2024 — and occasional data-entry and label faults (§12.2, §12.9, §12.13). Those are rows to be quarantined, not parameters to be re-fitted. Combined with the constant horizon, this also closes the "do they use live weather?" question in the negative, independently of the residual analysis in §9.

---

### 12.15 Three claimed numerical defects in v2, measured: Dhuhr's transit instant, the UT/TT scale, and the `acos` domain (2026-12-20)

An external review of v2 raised three code-level objections. All three are **literally true about the source**, and all three were re-scored end to end with `scripts/probe_v21_checks.mjs` before any edit, because "this line looks wrong" and "this line moves a published minute" are different claims and only the second one can change a model. Reproduce with `node scripts/probe_v21_checks.mjs` (≈9 min; it runs three variants at two tiers).

| variant | def. exact | 2027 clean exact | Δ definitional | Δ 2027 clean |
|---|---:|---:|---:|---:|
| shipped v2.0 (fitted tier; superseded by v2.1, §12.19) | **88.621 %** | **96.120 %** | — | — |
| Dhuhr solved at the true transit | 88.617 % | 96.139 % | **−27 values** | **+32 values** |
| ΔT = +69 s injected into the ephemeris | 88.626 % | 96.124 % | **+35 values** | **+7 values** |

**Dhuhr is not solved at its transit.** `score()` assigns `dhuhr: noon` where `noon` is `solarNoonMin(y, m, d, lon, tz)`, whose `hour` parameter defaults to 12 — so the equation of time inside Dhuhr is read at 12:00 local, while the other five prayers refresh it at their own instants (§12.13). The inconsistency is real. It is also **worth less than a second**: the travel from 12:00 to the true transit is under 0.4 s in time, and Dhuhr's own exact count is **identical** under both — 109,939 / 116,149 on the definitional window, 26,735 / 27,375 on 2027 clean, unchanged to the unit. The −27 / +32 movement is other prayers crossing half-minute boundaries because a fraction of a second shifted their rounding, and its sign flips between the two samples. Not adopted: a change whose two readings disagree in direction is rounding churn, not a correction.

**No ΔT term.** `sunPos()` takes `hourUT` and builds the Julian Day directly from it, so the ephemeris is a few tens of seconds away from TT. Injecting the 2022–2027 mean of 69 s gains +35 definitional and +7 on the 2027 forward-validation sample. There is a second, independent reason not to adopt it: it would give v1 and v2 **different suns**, and the 80.240 → 88.621 comparison that carries the whole finding (§12.13) is only a clean experiment if both models share one ephemeris. A sub-minute error common to both is invisible to that comparison; a fix applied to one of them is not free.

**The numerical guard never fires.** `Hfun()` passes an unclamped argument to `Math.acos`, and the solvers break out of seven iterations without reporting whether they converged. Counting every evaluation in both tiers: **0** out-of-domain arguments, **0** non-finite times, **0** solvers reaching the iteration cap. The clamp is therefore not being added to the scored model — a guard that never fires would absorb a future out-of-domain case silently, whereas `probe_v21_checks.mjs` counts those cases and would surface them.

**What the review got right, and was acted on.** The cleaned 2027 figure was being read without its companion; the first paragraph of `README.md` now carries **92.469 % / 96.609 %** over all 170,820 values beside the 96.120 % / 99.998 % over the 164,250 sound ones (§8.5's table already had both). And "no free parameter" was tightened to say explicitly that it refers to the *global physical constants* — horizon and latitude bias — not to the coordinates, which are fitted per city per era. **Declined:** a proposed `esa_compatibility.json` layer that would reproduce the three defective 2027 city blocks. It would raise the score by copying the Authority's errors, and those blocks currently serve as independent evidence that the recovered coordinates are right — الحمام is predicted to 0.11 min from its neighbour's coordinates, which a copy rule would replace with a lookup and thereby destroy.
### 12.16 The residual under v2, and why the seasonal angle term does not survive the transfer (2026-12-20)

A second external review of v2 asked four questions that the first review did not:
what the residual actually looks like once the engine is the shipped one, whether the
afternoon is biased, whether the national seasonal angle term of §12.10 is worth
anything on the current pipeline, and whether the era boundaries sit on the right dates.
All four were measured; one of them changes what the project should say.

**The residual script of §12.8 was rebuilt, because it was not measuring v2.**
`scripts/probe_residual_structure.mjs` recomputed the transit as `solarNoonMin` plus a
noon declination and never refreshed the equation of time at the event instant — it was
a v1-style engine, so every number it produced described the older model. It now mirrors
`eras_v2.score()` line for line: `T(t) = 720 + 60tz − 4lon − EoT(t)` refreshed inside the
same seven-iteration solve that refreshes the declination, `dhuhr: noon`, both tiers.

Over **2022-01-01 → 2026-12-09, 82 cities, 696,894 values**, the mean residual per
prayer is:

| prayer | physical tier mean | fitted tier mean | fitted rmse | rmse excl. \|e\|>2 | excess over floor |
|---|---:|---:|---:|---:|---:|
| fajr | +0.0367 | +0.0132 | 0.5617 | 0.3818 | 0.2499 |
| sunrise | +0.0669 | +0.0074 | 0.4111 | 0.3526 | 0.2025 |
| dhuhr | −0.0004 | −0.0004 | 0.4341 | 0.3049 | **0.0980** |
| asr | −0.0169 | −0.0127 | 0.8807 | 0.3309 | 0.1618 |
| maghrib | −0.0680 | −0.0085 | 0.4836 | 0.3683 | 0.2287 |
| isha | −0.0203 | +0.0004 | 3.5559 | 0.3919 | 0.2650 |

The "floor" is the 1/√12 = 0.2887 min that whole-minute publication puts under any
model, so the last column is what is left after rounding is accounted for: **nothing
exceeds 0.27 min in any prayer**, and Dhuhr — the one prayer that is a pure time
transit — is the tightest at 0.098.

Tolerance shares (fitted tier): |e| ≤ 0.05 min 9.52 %, ≤ 0.1 19.10 %, ≤ 0.25 47.14 %,
≤ 0.5 **88.62 %**. That 88.62 is the exact-match rate, recovered here from the residual
distribution rather than from the scorer, which is an independent check on both.

**The afternoon is not biased.** The often-quoted ~8 s evening bias (open question 6 of
`RESUME.md`) does not exist as a constant shift under v2: Maghrib's fitted mean is
−0.0085 min and Isha's is +0.0004. What is left is a morning-to-evening asymmetry of at
most 0.07 min spread across all six prayers, and `1 of 82` cities has a |mean residual|
above 0.10 min (the entry-fault city of §12.5, +0.2872, rmse 12.80). Residual by
**published** clock hour is flat within ±0.08 min everywhere except one cell — Asr at
17:00, −2.32 min over 33,801 values — and that cell is a single published date, not a
method signal: on **2023-05-31** twenty cities print `asr` one hour later than on 05-30
and 06-01 (`6اكتوبر` 16:30 → 17:30 → 16:30, and likewise for the rest). A whole-hour
displacement on one date in twenty towns is a table fault, and it is counted in the tail
below. DST status does not matter either: UTC+2 Asr −0.0566, UTC+3 Asr +0.0296.

**The tail is 305 values, 0.044 %, and every class of it is in the published table.**
Decomposed by `scripts/probe_tail_rows.mjs`: **25 rows lie within 2 min of exactly 60**
across 3 dates (whole-hour displacements); the largest bucket is the 2023-05-31 Asr
cluster (n = 20, median −60.07); the four largest |e| in the archive are a single
transcription fault — `السلوم` prints `isha 12:00, 12:00, 12:01, 12:01` on 2023-06-12…15
between `maghrib 20:24` and `20:25`, i.e. a noon value typed into the Isha cell
(|e| 600.9). The row-consistency audit finds **4 structural impossibilities in 116,483
rows** of the definitional window — exactly those four — and **0 in 28,470 rows of 2027**.

**The seasonal angle term of §12.10 is a property of the old pipeline, not of the
Authority.** §12.10's SEASN row (85.88 → 90.42) was fitted against a five-parameter model
that evaluated the declination at noon. Re-run through the shipped engine with
`scripts/probe_seasonal_angles.mjs`, the national daily-mean residual carries a first
annual harmonic of **0.0524 min for Fajr (R² 0.035) and 0.0119 min for Isha (R² 0.000)**
in the physical tier — three orders of magnitude below 0.083°/0.047° once converted at the
measured 4.66 min per degree. The residual probe's own harmonic section, covering all six
prayers, finds **no R² above 0.05 anywhere**, and Isha's is 0.0005. There is no annual
signal left for a seasonal term to remove.

Scored on the same window and the same hold-out, the three variants are:

| variant | def exact | def ±1 | 2027 clean | 2027 ±1 | Δ exact (def / clean) |
|---|---:|---:|---:|---:|---:|
| shipped 19.5° / 17.5° | **87.359** | 99.803 | **94.006** | 99.998 | — |
| §12.10 coefficients applied to v2 | 83.337 | 99.786 | 88.664 | 99.998 | **−28,024 / −8,775** |
| four coefficients refit on v2 | 87.505 | 99.810 | 94.273 | 99.998 | +1,018 / +438 |

and in the fitted tier, where the canonical score lives: shipped **88.621 / 96.120**;
§12.10 coefficients **84.228 / 90.135** (−30,617 / −9,831); refit **88.455 / 95.794**
(−1,159 / −536). The published coefficients are **actively harmful** on the shipped
model, because they were absorbing an approximation that §12.13 removed. A refit helps
the physical tier by 438 held-out values and *hurts* the fitted tier on the same hold-out
by 536, so no seasonal term is adopted, and D-024's one-fixed-method rule is untouched.
The shipped figures reproducing exactly (87.359 / 99.803 / 94.006 and 88.621 / 99.823 /
96.120) is also the check that the probe mirrors the scorer.

**The era boundaries are right in the aggregate and late by days for some cities.**
`scripts/probe_coord_breaks.mjs` recovers, month by month, the longitude that the
published Dhuhr implies. **78 of 82 cities** show at least one step above 0.25 min of
time (0.0625°) — which is why the `ERAS` segmentation exists and is not arbitrary — and
the largest spreads are all new-town re-codings: `شرق العوينات` 16.81 min (`2023-01`
−16.14, `2023-05` +16.26, `2024-01` −16.11), `رشيد الجديدة` 15.58,
`رفح الجديدة` 14.20, `غرب النوبارية` 10.26, `بدر` 9.24. `scripts/probe_era_boundaries.mjs`
then asks whether the single date in `ERAS` matches the day the Authority actually moved:

- **2024-01-01 is clean**: 18 cities step together on that one date.
- **2023-01 is a four-day rollout**: 3 cities on 01-17, 24 on 01-18, 34 on 01-19, 20 on
  01-20.
- **2023-05 is not a date at all**: the steps are scattered over 04-30 (8), 05-01 (12),
  05-02 (5), 05-03 (8), 05-07 (8), then 05-10 through 05-25 in ones and twos.

This is the mechanical explanation of the 2023-05 residual cluster in §12.8, and it is a
**limitation of the published table, not a fault in the fit**: a single era boundary
cannot be correct for cities that changed on different days. The eleven cities with a
2–16 min Dhuhr residual across 2023-04-26…05-07 (`probe_2023_05_tail.mjs`) carry it for
the rest of the era, exactly as a fixed coordinate offset would. The same cities are the
ones §12.2 already lists as carrying era-specific wrong coordinates, so this is one
phenomenon seen twice. A separate, smaller coordinated adjustment on **2024-01-22**
(−0.72 min, 19 ordinary towns) is visible in the same listing and is not an era change.

**What this costs and what it does not.** No model code changed and no printed value
moved; `eras_v2.mjs` is as it was, and the five headline strings are unchanged. What
changed is the reading of one earlier measurement, and the knowledge that the residual
under the shipped engine is flat, symmetric and within a quarter-minute of the
quantisation floor in every prayer — which is a stronger statement about v2 than the
project could make before.

### 12.17 The forward test: the residual stays flat out of sample, and two candidate improvements fail transfer (2026-12-20; corrected in D-029)

A third external review made one objection that §12.16 could not answer about itself.
`probe_residual_structure.mjs` fits its per-city per-era coordinates on 2022-01-01..
2026-12-09 and then measures residuals on **the same rows**. "The concern is not that the
calculation is incorrect. The concern is that fitting longitude and latitude on a dataset
can make the residuals look more centred on that same dataset." That is correct, and it
applies to every mean in §12.16. The same review asked for an exhaustive classification of
the tail, and proposed per-city era breakpoints as the most promising remaining accuracy
gain. All three are measured here. Where this section's first version mixed samples or
used a physical-tier table for a fitted-tier claim, the D-029 corrections are applied in
place below and documented in §12.18.

**The forward probe.** `scripts/probe_residual_forward.mjs` builds the coordinate table on
a fit window and scores a window that shares no dates with it, using the same `buildTable`,
horizons, latitude bias and solver as the shipped model. Three evaluations: in-sample (the
self-check), forward 2027 (fit ends 2026-12-09; later consulted once for D-030 method selection), and forward-1y 2026
(fit ends 2025-12-31). It recovers the timezone from Cairo's published Dhuhr and, for dates
outside the table, from the declared DST rule — last Friday of April to the day after the
last Thursday of October — which reproduces **1,857 of 1,857** Cairo rows with **0**
disagreements, including the 2024 reversion that falls on 1 November.

The probe validates itself twice. Its in-sample means reproduce §12.16 to the fourth
decimal — fajr **+0.013**, sunrise **+0.007**, dhuhr **−0.000**, asr **−0.013**, maghrib
**−0.008**, isha **+0.000** on 696,894 values — and its forward 2027 run reproduces the
shipped headline exactly, **92.469 %** all-city (170,820 values) and **96.120 %** clean
(164,250 values). It now prints separate ALL-city and clean 75-city tables, each with
its denominator.

**Forward, the residual is flat.** 2027, fitted tier (horizon −0.845, latitude bias
+0.020), **ALL 78 cities**, 28,470 values per prayer:

| prayer | n | mean | median | rmse (\|e\|≤2; n) | \|e\|≤0.5 | exact |
|---|---:|---:|---:|---:|---:|---:|
| fajr | 28,470 | −0.105 | +0.007 | 0.327 (27,784) | 93.43 | 93.428 |
| sunrise | 28,470 | −0.093 | −0.003 | 0.326 (27,631) | 93.16 | 93.165 |
| dhuhr | 28,470 | −0.085 | −0.000 | 0.328 (27,619) | 93.91 | 93.906 |
| asr | 28,470 | −0.081 | +0.000 | 0.334 (27,599) | 88.22 | 88.219 |
| maghrib | 28,470 | −0.079 | +0.006 | 0.323 (27,600) | 93.10 | 93.102 |
| isha | 28,470 | −0.069 | −0.009 | 0.322 (27,550) | 92.99 | 92.993 |

Overall n = 170,820, mean −0.086, exact 92.469 %. The all-city offset is the three
label-swapped 2027 cities (`طابا`, `الحمام`, `بلطيم`) contaminating the mean.

**2027, fitted tier, CLEAN 75 cities** (the three label-swapped cities excluded), 27,375
values per prayer, 164,250 total, all values inside |e| ≤ 2:

| prayer | n | mean | median | rmse (n) | \|e\|≤0.5 | exact |
|---|---:|---:|---:|---:|---:|---:|
| fajr | 27,375 | +0.005 | +0.003 | 0.295 (27,375) | 96.88 | 96.880 |
| sunrise | 27,375 | −0.011 | −0.009 | 0.295 (27,375) | 96.89 | 96.891 |
| dhuhr | 27,375 | −0.005 | −0.007 | 0.291 (27,375) | 97.66 | 97.662 |
| asr | 27,375 | −0.006 | −0.007 | 0.306 (27,375) | 91.75 | 91.748 |
| maghrib | 27,375 | −0.002 | −0.002 | 0.294 (27,375) | 96.83 | 96.826 |
| isha | 27,375 | −0.016 | −0.016 | 0.297 (27,375) | 96.71 | 96.712 |

Overall n = 164,250, mean −0.006, exact 96.120 %.

**2026 forward-1y** (fit ends 2025-12-31), fitted tier. ALL 78 cities, 28,468 per prayer,
170,808 total, mean +0.003: means +0.018 / +0.001 / +0.004 / +0.001 / +0.008 / −0.011;
rmse 0.293 / 0.291 / 0.290 / 0.301 / 0.291 / 0.291; all 28,468 inside |e| ≤ 2 for every
prayer; exact 96.909 / 97.253 / 97.984 / 92.402 / 97.281 / 96.993. CLEAN 75 cities (same
panel), 27,373 per prayer, 164,238 total, mean +0.003: means and rmse identical to three
decimals; all 27,373 inside |e| ≤ 2; exact 96.891 / 97.220 / 97.969 / 92.423 / 97.253 /
96.942.

Every clean mean is inside ±0.016 min, and **every clean RMSE is within 0.018 min of the
1/√12 = 0.2887 min quantisation floor**. There is no common clock offset, and there is
none in either direction: no prayer is late on average and none is early. Writing
σ_obs² = σ_round² + σ_model², with σ_round = 0.2887 min, the observed 0.291–0.306 leaves
an implied residual model component of about 2.2–6.1 s. The preferred wording is
therefore: **The forward residual RMSE is close to the ideal minute-rounding benchmark.
The data provide no evidence of a meaningful common timing offset, although a small
residual model-error component of a few seconds cannot be ruled out.**

**The reviewer's qualification is right in sample and too pessimistic out of sample.** The
review asked that the result be worded as "residuals approximately centred, but their
dispersion exceeds the ideal minute-rounding reference", on the strength of the in-sample
0.098–0.265 min excess. That wording is correct for the in-sample figures and would
understate the forward ones. Splitting the in-sample RMSE by era (fitted tier, rmse<2)
shows where the excess comes from:

| era | fajr | sunrise | dhuhr | asr | maghrib | isha | n |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2022-01 | 0.307 | 0.318 | 0.300 | 0.308 | 0.321 | 0.308 | 14,694 |
| 2023-01..04 | 0.336 | 0.317 | **0.294** | 0.319 | 0.304 | 0.321 | 58,320 |
| 2023-05..12 | **0.450** | 0.381 | 0.316 | 0.372 | **0.447** | **0.499** | 119,070 |
| 2024+ | 0.371 | 0.351 | 0.304 | 0.323 | 0.355 | 0.372 | 504,810 |

(The physical tier differs only in the fourth decimal of some cells: 2022-01 0.312 / 0.313
/ 0.300 / 0.312 / 0.316 / 0.312; 2023-01..04 0.344 / 0.327 / 0.294 / 0.320 / 0.316 /
0.327; 2023-05..12 0.450 / 0.380 / 0.316 / 0.365 / 0.441 / 0.494; 2024+ 0.377 / 0.362 /
0.304 / 0.324 / 0.365 / 0.376. The earlier version of this table accidentally printed the
physical tier under a fitted-tier heading.)

Dhuhr — the prayer that needs no horizon and no twilight angle — sits at 0.294–0.316 in
every era, essentially on the floor throughout. The horizon-dependent prayers inflate to
0.45–0.50 in exactly the era whose boundary §12.16 showed to be a three-week staggered
rollout. So the in-sample excess is the latitude fit absorbing era-boundary slop on rows
whose true coordinates changed mid-era. It is a property of the published table, it is
absorbed only because the fit sees those rows, and **it does not transfer**: out of sample
the clean dispersion lands 0.291–0.306. The honest statement is therefore stronger than
the one the review proposed — *no common offset and almost no dispersion beyond minute
quantisation survives out of sample* — while the in-sample excess remains real and is
explained rather than denied.

**One structure does survive, and it is the annual harmonic.** Under the fitted tier, on
the same 75-city panel and matched days, the first annual harmonic of the residual is
small for five prayers (amplitudes 0.014–0.033 min) and about 0.11 min for Asr, peaking in
early October (day-of-year 276–278); Dhuhr is the control. A city-cluster bootstrap and a
year-to-year transfer test (2026 → 2027 and back, no refit) show that only **Asr**
transfers reliably: its cross-year monthly-mean RMSE is 0.012–0.013 min against 0.076–0.082
for a constant prediction (correlation 0.994–0.995, bootstrap gain CI excludes zero),
whereas Fajr, Sunrise, Maghrib and Isha have amplitudes that do not reproduce across years
and Dhuhr fails transfer. The earlier version of this paragraph quoted larger amplitudes
(0.06–0.13 min for all prayers); those were the **physical** tier and compared the 2027
clean panel against the 2026 all-city panel. The controlled comparison is in §12.18, and
it withdraws the 0.015°/0.016° "what remains" sentence: on the fitted tier the non-Asr
amplitudes are 0.014–0.033 min (0.003–0.007°), and only Asr's 0.11 min (≈0.025°) is a
stable, transferable annual pattern. The retired §12.10 term (0.083° Fajr, 0.047° Isha) was
still one to two orders of magnitude larger, so withdrawing that term remains right; no
angle is changed by this observation. Asr's larger amplitude is consistent with the
sensitivity of the Shafi'i altitude `atan(1/(1+tan|φ−δ|))` to declination, but the
mechanism is not demonstrated and is recorded as an open question.

**The tail, exhaustively classified.** `scripts/probe_tail_classify.mjs` places every value
in the tail with an ordered decision list (a structurally impossible row is a source fault
whatever else is true) and writes `data/tail_classification.csv` and `.md`. The tail is
**304 values at |e| > 5.0 min**; §12.16's 305 used the same tail at |e| > 4.9, the single
difference being `بئر العبد الجديدة` 2023-05-09 fajr at e = 4.983. Both figures are right
once the threshold is stated.

| class | values | share | sum \|e\| | confidence | cities | dates |
|---|---:|---:|---:|---|---:|---:|
| `source_batch_fault` | 256 | 84.21 % | 2763.0 | high-confidence source-data anomaly signature | 25 | 6 |
| `source_hour_displacement` | 25 | 8.22 % | 1500.7 | high-confidence source-data anomaly signature / likely | 22 | 3 |
| `source_row_inconsistent` | 4 | 1.32 % | 2402.3 | high-confidence source-data anomaly signature | 1 | 4 |
| `source_wrong_cell` | 2 | 0.66 % | 99.6 | likely | 2 | 2 |
| `unexplained` | 17 | 5.59 % | 122.4 | unresolved | 3 | 4 |

**The accounting is exact:** the first three classes hold **285/304 = 93.75 %**; adding
the 2 `source_wrong_cell` values gives **287/304 = 94.41 %**; the remaining **17/304 =
5.59 %** are unexplained. 93.75 + 0.66 + 5.59 = 100 %. "High-confidence source-data
anomaly signature" names the shape of the anomaly in the published values (row order
violated, adjacent days sane, or many cities sharing one date+prayer displacement); it
does not claim an independently documented Authority mechanism, and within
`source_hour_displacement` four values are only `likely` because fewer than two adjacent
days are sane. The 17 unexplained values are the honest budget: one corrupted `شرم الشيخ`
row on 2023-06-24 carrying all six prayers with mixed signs (+14.69 isha, +12.48 maghrib,
+5.10 dhuhr, −5.47 fajr); one isolated `بدر` maghrib on 2023-08-15 at +8.62; and `الحمام`
on 2022-01-01 and 2022-01-13, where all six prayers sit within 0.9 min of a constant
**−6.2 min**, about 1.55° of longitude. The classifier left the `الحمام` pair unexplained
because its coordinate class requires a city's implied longitude to *vary* within an era;
this is a constant offset on two isolated dates. It is better described as a within-era
coordinate-offset hypothesis of two days than left in a bucket that says nothing, but it
stays unresolved unless independent Authority documentation proves the mechanism. The
review's point stands on its own terms: proving the four extremes are source errors is not
the same as proving the whole tail is, and 5.59 % of it is still unassigned.

**Per-city era breakpoints are worth nothing out of sample.** The review's priority 2 —
its "most promising accuracy opportunity" — was tested rather than argued about.
`scripts/probe_city_era_breakpoints.mjs` searches each city, at each of the four global
boundaries, for the split date that minimises the total absolute deviation of the implied
longitude on either side, accepting a move only if it exceeds **0.5 min of time** (0.125°,
four times what a single minute of rounding can produce) and lands at least a day from the
global date. The test is fair by construction: both tables carry the same parameter count,
five eras of one longitude and one latitude per city, so nothing is bought by adding
freedom — only the assignment of rows to eras changes. The breakpoints are re-detected
inside each fit window (through 2025-12-31 for the 2026 hold-out; through 2026-12-09 for
the 2027 hold-out); both windows accept **18 local boundaries across 17 cities**, almost
all the new-town cohort at the 2023-05 boundary, mostly **+2 days** (2023-05-01 →
2023-05-03), with later moves at +9, +15 and +17 days and two one-day moves at the 2024
boundary. Fitted tier:

| window | global exact | local exact | delta (values) | global w1 | local w1 |
|---|---:|---:|---:|---:|---:|
| detect 2022..2025 (fit ≤ 2025) | 85.890 % | 85.928 % | **+207** (+0.039 pt) | 99.770 % | 99.795 % |
| **holdout 2026 (fit ≤ 2025)** | 96.470 % | 96.472 % | **+3** (+0.002 pt) | 100.000 % | 100.000 % |
| holdout 2027 all (fit ≤ 2026-12-09) | 92.469 % | 92.467 % | **−3** (−0.002 pt) | 96.609 % | 96.609 % |
| holdout 2027 clean | 96.120 % | 96.118 % | **−3** (−0.002 pt) | 99.998 % | 99.998 % |
| definitional 2022..2026 (fit ≤ 2026-12-09) | 88.621 % | 88.649 % | +198 (+0.028 pt) | 99.823 % | 99.842 % |

(The earlier table's 2026 row scored a table fitted through 2026-12-09 on 2026; the true
hold-out above fits through 2025-12-31 only. Physical tier: detect 84.833 → 84.863
(+162), holdout 2026 94.073 → 94.074 (+1), 2027 all 90.433 → 90.435 (+3), 2027 clean
94.006 → 94.008 (+3), definitional 87.359 → 87.381 (+153). Every tier tells the same
story.) The whole gain sits inside the window in which the breakpoints were found, and it
reverses on both hold-outs. This is overfitting in its textbook form, and it is the second
candidate improvement this week — after the seasonal angle term — to look like a gain and
fail transfer. **Not adopted.** `ERAS` keeps its four global dates, and the staggered
rollouts stay recorded in §12.16 as a limitation of the published table rather than
something the model pretends to repair.

**What this costs and what it does not.** No model code changed, no printed value moved,
and the headline strings are unchanged. `eras_v2.mjs` and `eras.mjs` are as they were, and
v1's 80.240 / 99.667 remains the true score of the v1 model. What the project can now say
is narrower and firmer: the residual is flat and symmetric **out of sample**, its
dispersion out of sample is within a fiftieth of a minute of the quantisation floor, 93.75 %
of the tail carries a high-confidence source-data anomaly signature with 5.59 % still
unresolved, and the one accuracy idea that survived the week's screening did not survive
the hold-out.

### 12.18 D-029: corrections to the D-028 record, a controlled harmonic test, and an independent ephemeris (2026-12-20)

A third external review (Review #3) did three things: it found reporting errors in D-028 and
§12.17, it asked for the annual harmonic to be tested on a properly matched panel, and it
asked for the Meeus solar ephemeris in `scripts/lib/sun.mjs` to be checked against an
independent high-precision implementation. This section answers all three. **No model,
parameter, threshold or era date was changed, and every headline score is identical to
D-028.**

#### 12.18.1 Corrections to the D-028 record

Where this section's earlier version or the D-028 decision entry said something the data do
not support, the correction is stated here and applied in place in §12.17.

1. **Sample mixing in the forward tables.** D-028 printed one fitted-tier forward table in
   which the all-city means (which carry the three label-swapped 2027 cities `طابا`,
   `الحمام` and `بلطيم`) and the clean denominator were mixed. The two panels are now
   printed separately and with their own denominators: **all-city 78 cities, 28,470 values
   per prayer, 170,820 total, 92.469 % exact**; **clean 75 cities, 27,375 per prayer,
   164,250 total, 96.120 % exact** (2027). For the 2026 forward-1y window: all-city 28,468
   per prayer (170,808), clean 27,373 per prayer (164,238), both mean +0.003.
2. **The 2026 breakpoint score was not a hold-out.** The first version of
   `probe_city_era_breakpoints.mjs` fitted the coordinate table through 2026-12-09 and then
   scored 2026 with it, so 2026 rows had been seen. The true hold-out fits through
   **2025-12-31** only. With that correction the fitted-tier gain on 2026 is **+3 values
   (96.470 → 96.472 %, +0.002 pt)** rather than the larger number the earlier table showed;
   the physical tier gains **+1** (94.073 → 94.074 %). The registry finds the same **18 local
   boundaries across 17 cities** in both fit windows (through 2025-12-31 and through
   2026-12-09). The conclusion that the breakpoints do not transfer is unchanged, and the
   apparent in-window gain (+207 fitted, +162 physical) is now correctly separated from the
   hold-out rows.
3. **Tail accounting and wording.** The tail at |e| > 5.0 min is 304 values (|e| > 4.9 gives
   305; the difference is one value at e = 4.983). Classes: `source_batch_fault` 256,
   `source_hour_displacement` 25, `source_row_inconsistent` 4 → **285/304 = 93.75 %**;
   plus `source_wrong_cell` 2 → **287/304 = 94.41 %**; `unexplained` **17/304 = 5.59 %**;
   93.75 + 0.66 + 5.59 = 100 %. The word "confirmed" is withdrawn: the label in
   `data/tail_classification.md` and `.csv` is **high-confidence source-data anomaly
   signature** (four of the 25 displacement values are only `likely` because fewer than two
   adjacent days are sane; by confidence label: high-confidence 281, likely 6, unresolved
   17). The `الحمام` 2022-01-01/01-13 pair (a common −6.2 min) remains a
   coordinate-offset **hypothesis** only, not an assignment; the 17 unexplained values stay
   unresolved.
4. **Harmonic tier and panel.** D-028 quoted physical-tier harmonic amplitudes (2027 fajr
   0.071, asr 0.131 min, …) against a 2026 all-city panel. Those figures were the wrong
   tier and the wrong pairing for a per-prayer residual statement. On the fitted tier and
   the matched clean panel the non-Asr amplitudes are **0.014–0.033 min**, and only Asr
   reproduces across years (below). The sentence suggesting a 0.015°/0.016° common seasonal
   "what remains" is withdrawn.
5. **Terminology.** Where D-028 called a residual structure "confirmed", the evidence is a
   measurement on the Authority's published tables; the record now states the measured
   effect, its interval and the limit of what it proves (below).

#### 12.18.2 The annual harmonic on a matched panel

`scripts/probe_harmonic_transfer.mjs` tests the residual annual harmonic without changing
any angle or model parameter. **Panel:** the 75 clean cities present in both 2026 and 2027
(2027 has 75 clean cities; 79 clean historic cities exist, and the matched panel keeps the
75 present in both years). **Matched days:** 27,373 city-days in each year; two 2027
city-days (`مدينة 15 مايو` on 03-20 and 05-26) have no 2026 counterpart and are dropped
from both. **Tier:** fitted (horizon −0.845°, latitude bias +0.020°), residual e = model −
published in minutes. **Fit:** per prayer, the first annual harmonic
`a0 + a1 cos(2π doy/L) + b1 sin(2π doy/L)` with L = 365.2422, on the matched individual
city-days; 2026 uses the table fitted through 2025-12-31 and 2027 the table fitted through
2026-12-09. **Test:** predict the other year's monthly means with no refit, both
directions; constant-prediction baseline is the fitting-year intercept a0. **Uncertainty:**
95 % city-cluster bootstrap intervals, B = 2000, seed 20261220. **Angles: untouched.**

Fitted first-harmonic amplitude and peak day-of-year:

| prayer | 2026 amp (min) | 2026 peak DOY | 2027 amp (min) | 2027 peak DOY | R² monthly (2026 / 2027) |
|---|---:|---:|---:|---:|---:|
| fajr | 0.033 | 157.6 | 0.020 | 182.1 | 0.957 / 0.930 |
| sunrise | 0.024 | 154.3 | 0.014 | 159.0 | 0.924 / 0.854 |
| dhuhr (control) | 0.008 | 27.3 | 0.008 | 308.7 | 0.243 / 0.227 |
| **asr** | **0.108** | **277.5** | **0.115** | **275.6** | **0.988 / 0.990** |
| maghrib | 0.028 | 7.9 | 0.020 | 350.6 | 0.922 / 0.881 |
| isha | 0.029 | 2.6 | 0.025 | 353.8 | 0.920 / 0.909 |

Every amplitude's city-cluster bootstrap interval excludes zero — including Dhuhr's
0.008 min — because a sinusoid fitted to any monthly noise has a positive amplitude.
Amplitude alone is therefore not evidence; the discriminating test is **cross-year
transfer**. Prediction of the other year's monthly means (harmonic RMSE / constant RMSE,
gain with 95 % CI, correlation):

| prayer | 2026 → 2027 | 2027 → 2026 |
|---|---|---|
| fajr | 0.018 / 0.019, +0.001 [−0.010, +0.013], r 0.885 | 0.018 / 0.027, +0.009 [+0.002, +0.013], r 0.895 |
| sunrise | 0.014 / 0.016, +0.002 [−0.009, +0.010], r 0.924 | 0.015 / 0.022, +0.007 [0.000, +0.010], r 0.960 |
| dhuhr | 0.015 / 0.014, **−0.001** [−0.002, +0.001], r 0.035 | 0.014 / 0.014, **−0.001** [−0.002, +0.001], r 0.110 |
| **asr** | **0.013 / 0.082, +0.069 [+0.061, +0.072], r 0.995** | **0.012 / 0.076, +0.064 [+0.054, +0.068], r 0.994** |
| maghrib | 0.014 / 0.018, +0.003 [−0.008, +0.012], r 0.855 | 0.014 / 0.023, +0.008 [+0.003, +0.012], r 0.886 |
| isha | 0.009 / 0.019, +0.010 [−0.003, +0.016], r 0.925 | 0.009 / 0.022, +0.012 [+0.004, +0.015], r 0.932 |

Only **Asr** shows a large, direction-consistent, interval-excluding-zero gain (about 0.11
min ≈ 6.6 s ≈ 0.025° of altitude, peaking around day-of-year 276–278 in early October).
Fajr, Sunrise, Maghrib and Isha show amplitudes of a few hundredths of a minute with gains
that overlap zero in at least one direction; Dhuhr, the angle-free control, fails transfer
both ways. Two further checks support the split: the 2026−2027 amplitude contrast for Asr
is small and directionally consistent (+1.8 d phase difference, CI −7.1 to +8.7), while
the non-Asr prayers do not hold a common phase or amplitude. **Recommendation: not
adopted.** The canonical model keeps one fixed method for all prayers and years; Asr's
annual pattern is recorded as a real residual structure and an open mechanistic question
(sensitivity of `atan(1/(1+tan|φ−δ|))` to declination is plausible but not demonstrated).
Adding a per-prayer seasonal correction would be a model change requiring its own
validation and would not repair the non-Asr prayers.

#### 12.18.3 Independent ephemeris: Meeus versus NREL SPA

`scripts/lib/spa.mjs` is an independent port of the NREL Solar Position Algorithm (Reda &
Andreas 2004), written from `34302.pdf` and not imported by the model or by `sun.mjs`. It is
self-checked against the report's own tables: Table A4.1 Julian day exact, the A5.1 worked
example, and Table A2.1 sunrise/sunset to about 0.3 s at ΔT = 0. `scripts/probe_ephemeris_spa.mjs`
compares it with `scripts/lib/sun.mjs` holding coordinates, dates, timezone (+2) and solver
conventions identical; sign convention is SPA minus Meeus.

- **Solar position, 8,764 instants** (2,191 days × 4 UT hours): declination mean −1.337″,
  RMS 4.199″, mean |Δ| 3.131″, p95 8.849″, max 13.275″ (2026-04-08 18 UT); equation of time
  mean +0.568 s, RMS 1.108 s, mean |Δ| 0.934 s, p95 1.959 s, max 2.655 s (2026-05-09 18 UT).
  With ΔT = 69.2 s the declination max is 12.199″ and equation-of-time max 2.657 s.
- **Event times, 21,910 city-days** (10 locations × 2,191 days), **131,460 values**
  (6 prayers): SPA minus Meeus mean −0.569 s, RMS 1.119 s, mean |Δ| 0.938 s, p95 1.994 s,
  max 3.267 s; rounded-minute differences 2,066 of 131,460 = **1.572 %**. Per prayer the
  RMS runs 1.057 s (fajr) to 1.181 s (isha); Dhuhr (1.108 s) matches the equation-of-time
  difference, as expected.
- **Geometric closure:** at the Meeus event instant the SPA topocentric geometric elevation
  differs from the target altitude by 11–21″ RMS (max 48″; Asr 18.3″ RMS) and the Dhuhr
  hour angle by 17.0″ RMS; 1″ ≈ 0.067 s, so this is the same sub-2-second difference seen
  in the event times. ΔT sensitivity is tiny: SPA(69.2 s) versus SPA(0) moves the event
  times by 0.011–0.036 s mean absolute, far below a minute; Cairo reference flips are 193
  (sun vs SPA ΔT=0) and 188 (sun vs SPA ΔT=69.2) of 13,146 values, comparable to the
  1.572 % population flip rate.

- **Score test.** `scripts/probe_ephemeris_spa_score.mjs` refits the per-city coordinate
  tables with each engine (the same fit algorithm, eras and fitted tier) and scores the
  forward clean 75-city panel: 2026 fitted on 2022-01-01..2025-12-31, 2027 on
  2022-01-01..2026-12-09. SPA is run at ΔT = 0 to match the JDE/UT convention `sun.mjs`
  uses, with ΔT = 69.2 s as sensitivity.

| window (clean 75 cities) | engine | n | mean e (min) | RMSE | exact |
|---|---|---:|---:|---:|---:|
| 2027 | Meeus | 164,250 | −0.006 | 0.296 | 96.120 % |
| 2027 | SPA, ΔT = 0 | 164,250 | −0.012 | 0.296 | 96.141 % |
| 2027 | SPA, ΔT = 69.2 s | 164,250 | −0.013 | 0.296 | 96.141 % |
| 2026 | Meeus | 164,238 | +0.003 | 0.293 | 96.450 % |
| 2026 | SPA, ΔT = 0 | 164,238 | −0.007 | 0.293 | 96.265 % |
| 2026 | SPA, ΔT = 69.2 s | 164,238 | −0.007 | 0.293 | 96.269 % |

Paired on identical values, switching Meeus → SPA (ΔT = 0) gains **+34** values on 2027
(655 newly exact, 621 lost; 0.0207 pt) and loses **−303** on 2026 (914 newly exact, 1,217
lost; −0.1845 pt); mean |e| moves by less than 0.0005 min in both windows (0.25439 →
0.25444 and 0.25253 → 0.25284). ΔT = 69.2 s gives the same picture (+34 on 2027, −296 on
2026), and ΔT = 0 → 69.2 s is net 0 (2027) and +7 (2026). Per-prayer exact scores move by
hundredths to two tenths of a point in both directions (2027: fajr 96.880 → 96.997,
sunrise 96.891 → 96.756, dhuhr 97.662 → 97.666, asr 91.748 → 91.861, maghrib 96.826 →
96.939, isha 96.712 → 96.625; SPA ΔT = 69.2 is within 0.03 pt of SPA ΔT = 0). **No
consistent improvement**: the sign is mixed across the two held-out years, the magnitude is
at most 0.18 pt, the RMSE does not move, and `sun.mjs`'s mean residual is nearer zero.
**Recommendation: keep Meeus; the SPA port is a verification tool, not a replacement.**

#### 12.18.4 Reproducibility, sample counts, and what did not change

Every number above is regenerated by a script from the tracked archive export:

| command | output |
|---|---|
| `node scripts/probe_residual_forward.mjs` | all-city and clean 75-city forward 2026/2027 tables; era RMSE (stdout) |
| `node scripts/probe_harmonic_transfer.mjs` | `data/harmonic_transfer.md` (27,373 matched city-days; B=2000, seed 20261220) |
| `node scripts/probe_ephemeris_spa.mjs` | `data/ephemeris_spa.md` (8,764 instants; 21,910 city-days; 131,460 values) |
| `node scripts/probe_ephemeris_spa_score.mjs` | `data/ephemeris_spa_score.md` (forward clean 75-city 2026/2027) |
| `node scripts/probe_city_era_breakpoints.mjs` | `data/city_era_breakpoints.md` (true 2026 hold-out; 18 boundaries/17 cities) |
| `node scripts/probe_tail_classify.mjs` | `data/tail_classification.md`, `.csv` (304 values; accounting) |

**Sample counts in one place.** 2027 clean panel: 75 cities × 365 days × 6 = 164,250 values
(27,375 per prayer); 2027 all-city: 78 × 365 × 6 = 170,820 (28,470 per prayer). 2026 clean:
27,373 per prayer = 164,238; 2026 all-city: 28,468 per prayer = 170,808. Harmonic matched
panel: 27,373 city-days per year (× 6 = 164,238 values per year).
Ephemeris comparison: 8,764 solar-position instants, 131,460 event values.

**What did not change.** `scripts/eras_v2.mjs` and `scripts/eras.mjs` are untouched. The
canonical model remains v2 (D-025): declination and equation of time at each prayer's own
instant, Fajr 19.5° / Isha 17.5° nominal, Shafi'i Asr, flat horizon, nearest minute, Dhuhr =
solar noon + 0, no weather term, one fixed method for all years. Both tiers remain as
printed: physical (horizon −0.833°, bias 0) and fitted (horizon −0.845°, bias +0.020°). The
CI headline strings are unchanged: 608797/696894 = 87.359 %, 695519/696894 = 99.803 %,
617594/696894 = 88.621 %, 695660/696894 = 99.823 %, 157877/164250 = 96.120 %. (D-030 later
updated them to the v2.1 strings in §12.19.) v1 remains
80.240 % exact / 99.667 % within ±1 minute. No candidate experiment in this section was promoted into the model.

### 12.19 D-030: Asr noon-shadow convention adopted as v2.1 canonical model (2026-12-20)

The Shafi'i Asr target is defined as "one object-height plus the noon shadow." The noon shadow is a property of solar noon, so its declination term is the noon declination (dNoon), while the hour angle to reach that altitude is solved at the event's own declination (s.decl). This correction was implemented in `scripts/eras_v2.mjs` (lines 220-228) by changing the iteration from `Hfun(asrAlt(s.decl), lat, s.decl)` to `Hfun(asrAlt(dNoon), lat, s.decl)`. Other prayers remain unchanged to the digit. The canonical model is now named explicitly as the event-instant model (declination and equation of time at each prayer's own instant), with no seasonal parameters, and reported in two tiers: physical (−0.833°, bias 0) and fitted (−0.845°, bias +0.020°). Both tiers stand, and v1's 80.240 / 99.667 remains its true score.

The 2024 forward panel in `data/asr_convention.md` is inconclusive on the convention comparison, not evidence against it: the 2024-01-01 coordinate batch switch leaves that year's era offsets unfitted, so every variant is scored against reference coordinates and is penalised equally. The convention is supported by the 2025–2027 panels, by the physical argument, and by the collapse of the Asr harmonic from 0.108/0.115 min to 0.035/0.029 min.

One refinement was tested and not adopted. `dNoon` is evaluated at 12:00 local clock time rather than at the true solar transit. Over all 82 cities × 365 days of 2026 the Asr event-time difference is mean 0.004 min, max 0.028 min (per-city max p50 0.015 / p95 0.020 min), and only 131 of 29,930 Asr values (0.44 %) change their rounded minute. The effect is below the minute the Authority publishes, so the fixed 12:00 evaluation stays; there is no ephemeris-dependent extra solve in the shadow term.

## 13. Third-party reproductions — what "100 % match" actually means

### 13.1 cairoprayertime.com

A careful, honest front-end — not an authority. Its stated sources: Dar al-Ifta's published **November 2026 Cairo table**, ESA's published tables, and calculations from **Mihrab Methods v1.24.7**. It states plainly: no government certification, no live feed, **no verification beyond 31 Dec 2026**, auto-update after 2026 disabled, and one city (15 May) excluded because it is not among the matched calculation points.

### 13.2 The Mihrab Methods record (the real answer to "has anyone matched exactly?")

From the library's own `certification.json` table:

| Authority | Places | Times checked | Off the printed minute | **By the method alone** | Corrections | Checked over |
|---|---:|---:|---:|---:|---:|---|
| **Egypt — Survey Authority** | 77 | 168,630 | **0** | **99.373 %** | **1,056** | 1 Jan 2026 → 31 Dec 2026 |

Read the two middle columns together: 100 % is achieved by **a formula that is right 99.373 % of the time plus 1,056 hand-fitted corrections** (a "point, a date, a prayer, a minute either way" list). 1,056 / 168,630 = **0.63 %** — exactly the gap to 100 %.

So:

- **By pure calculation: nobody matches exactly.** The published ceiling is ~99.4 %.
- **By calculation + correction table: yes, for 2026.** The table is public (MPL-2.0), 1,056 rows.
- **No 2027.** Their certification ends 2026-12-31 and `timesFor` returns `'method-only'` past that date.

The library also documents that it **sets aside days where the authority's table itself is wrong** ("another town's times under a name, a previous year's rows") — an independent corroboration of the 2023 coordinate incident in §12.

### 13.3 Reconciliation with our numbers

| | Ours (2022–2026, 696,894 values) | Mihrab (2026 only, 168,630 values) |
|---|---|---|
| Exact, formula only | 80.24 % | 99.373 % |
| Within ±1 minute | **99.667 %** | ~100 % implied |

Our model is cruder (single global fit, no per-place tuning), but "within ±1 min" here and "by the method alone" there are the same statement: **the residual is sub-minute**. Two independent efforts converge, which is the strongest evidence in this report.

### 13.4 Gemini conversation — claim scorecard

| Claim | Verdict |
|---|---|
| Aladhan / IslamicFinder Egyptian = ESA "100 %" | **False** — measured 64.5–90.3 % |
| ESA publishes 66 cities; site allows any year | **False** — 82 in DB (78 active); no year control |
| Times repeat exactly every 4 years | **Misleading** — drift ~1 min; DST is 60 min |
| Mihrab matched 168,000+ at 100 % | **True as published** — 99.373 % + 1,056 corrections, 2026 only |
| Dar al-Ifta = ESA | **True** — 20/20 over 16 months |
| misrquran uses Aladhan/IslamicFinder | **False** — own coordinate API, 86.1 % |
| Dar partial ignores date params | **True** |
| Egypt DST history | **True** — matches data-derived transitions |
| ESA uses geodetic triangulation points, not city centres | **Plausible, now supported** — recovered Cairo longitude is 0.057° east of the centre |
| Safety offsets (Dhuhr +1–2, Maghrib +1) | **Partly supported in history, not in the data** — a deliberate +5 min Maghrib / −5 min Sunrise margin is documented for 1975 (§16), but the 2022–2026 archive shows only a **sub-10-second** late skew, not a whole minute (see §9 and §12.4) |
| "Conservative rounding" per prayer | **Not supported** — residuals are symmetric |
| Pre-2022 printed "نتيجة"; `printingmain.aspx` | **Closed — irrelevant.** The three `printingmain.aspx` sibling pages were saved and read on 2026-12-14; they are printing-department content only, with no prayer-time material of any kind (see §13.4.1) |

Pattern: reliable on institutions and history, unreliable on anything numeric.

#### 13.4.1 The `printingmain.aspx` family — closed as a dead end (2026-12-14)

This lead is now settled rather than deferred. The three sibling pages of `printingmain.aspx` were saved to `sources/` (`الهيئة المصرية العامة للمساحة.html`, `…2.html`, `…3.html`) and their text extracted. All three are pages of the **presses sector** (قطاع المطابع), not the calendar department:

| Saved page | Actual content |
|---|---|
| `…المساحة.html` | «الإدارة العامة للرسم والطباعة» — history of ESA's presses since 1898, the modernisation plan, and the list of machines bought (Heidelberg GTO, Speedmaster 74×60.5, CTP platemaking, wax-ink map press, digital 48.7×33, plotter, binding). Names the institutional customers: Ministry of Defence (military map press), Interior (ID cards, passports), Postal Authority (stamps), Finance (5- and 10-piastre notes), state banks (savings certificates), Health, plus commercial work. |
| `…2.html` | The same directorate's remit: five sub-departments (الرسم، التصوير، المطابع، التخطيط والتصميم الفنى، التجهيزات الفنية) and the list of jobs — topographic and tourist maps, stickers, posters, tickets, certificates, contracts, water-ministry technical print. |
| `…3.html` | «آلات الطباعة» — machine-by-machine specifications: ColorWave 650 wax-ink map press (paper width 91–300 cm, no water cycle, so less paper stretch and fewer scale-reading errors), Canon IPF 770 plotter (proofs), Heidelberg Speedmaster 2-colour and 1-colour presses with plate/print sizes. |

**What it tells us, positively:** ESA's printing of prayer calendars is executed by a *separate* sector from the one that computes them. The insakiyya we decoded carries the signature «الإدارة المركزية لشئون الخرائط / الإدارة العامة للجيوديسيا والحساب / قسم التقويم» — the geodesy and computation directorate — while the presses sector is the industrial arm. So no calculation, coordinate table or rounding rule could ever have been on these pages; the lead was mis-specified from the start, not merely unexamined.

**What it does not tell us:** nothing about pre-2022 archives, and nothing about whether a printed «نتيجة» series exists. That half of the original lead remains open but unsupported — the surviving route to pre-2022 data is the image archive under `/monthly/`, not these pages.

One incidental note of possible later use: the machine list explains *why* the printed calendar and the website agree to the minute (§14.3) — both are outputs of the same computed table, one rendered to paper by the presses sector and one to HTML by the web team. The presses introduce no independent astronomical step.

### 13.5 Implication

The method is public; the last minute is a **published correction list**, not a secret. That is precisely the argument this project exists to make — and it is now backed by an independent implementation that says the same thing in its own certification record.

### 13.6 Independent test of Mihrab against our archive (2026-12-08)

We have the only thing Mihrab could not use: **1,804 dates of ESA output harvested first-hand, 2022-01-01 → 2026-12-09**. So the claim can be tested, rather than read.

Method: `scripts/compare_mihrab.mjs` joins our rows to Mihrab's 77 Egyptian places by normalised Arabic name, computes every value with `timesFor(place, date)`, and counts exact/minute-off by `status` (`certified` vs `method-only`).

| Period | Mihrab status | Values | Exact | Within ±1 min |
|---|---|---:|---:|---:|
| 2026-01-01 → 2026-12-09 | **certified** (corrections on) | 158,466 | **100.000 %** | 100 % |
| 2024-01-01 → 2025-12-31 | method only | 337,716 | 88.648 % | **99.82 %** |
| 2022-01-01 → 2025-12-31 | method only | 520,668 | 82.077 % | ~95 % |

Per prayer, method-only, 2024–2025 (exact / within ±1): fajr 85.66 / 99.74, sunrise 87.07 / 99.95, dhuhr 94.61 / 99.94, asr 92.41 / 99.84, maghrib 86.70 / 99.77, isha 85.44 / 99.70.

Three findings:

1. **The 100 % is real, and it is entirely the correction table.** On the certified year it is exactly 100 % against *our* independently harvested data — not just against the tables the library used. The engine alone manages 88.6 % outside that year.
2. **The corrections do not generalise.** 1,056 entries buy 11.4 points of exact-minute accuracy in 2026 and nothing outside it. They are date-specific polish (a fraction of a second on the other side of a rounding boundary), not a model of ESA's engine.
3. **The 82.077 % for 2022–2025 is the 2023 coordinate incident.** Failure rate 4.9 % matches the incident's share of rows (~4.5 %); Mihrab's modern survey coordinates cannot reproduce ESA's *wrong* 2023 rows.

Also notable: Mihrab's place coordinates are **survey points**, not city centres — Cairo 30.075 / 31.2764, about 3.4 km NE of 30.0444 / 31.2357. This independently corroborates the long-standing claim that ESA computes from geodetic triangulation stations, and it matches the longitude we recovered by inversion (31.293).

Five of our city labels have no Mihrab counterpart: ديرب نجم, منوف, ابو تشت, سمالوط, and **مدينة 15 مايو** (also excluded by cairoprayertime) — 3,294 rows skipped.

**Consequence for 2027:** the same engine without 2027 corrections is a ~99.8 %-within-one-minute instrument. That is the ceiling for *anyone* publishing "ESA 2027" before ESA publishes it.

---

## 14. The Ramadan insakiyya — print = web, plus the two times the website never shows

Every year ESA's calendar department prints an **إمساكية** (insakiyya) for Ramadan: one sheet per city, posted as a JPEG on `esa.gov.eg/Emskaya.aspx`. For 1447 (2026) that is ~80 sheets in `1447/`, each named `<city>2.jpg`. Cairo's is `1447/القاهرة2.jpg`, 2,550 × 3,579 px.

**Why it matters:** it is the only ESA artifact that publishes **الإمساك (imsak)** and **السحور (suhoor)**. The website publishes six times; the printed sheet publishes eight.

#### 14.1 Layout

Grid detected from the bitmap itself — 21 vertical rules at `[80,150,231,341,428,522,611,706,795,879,963,1052,1141,1233,1322,1408,1492,1660,1827,1995,2162]`, 33 horizontal rules from 1075 to 3346. Header occupies 1075–1248; **29 day rows** of ~72.6 px each, 19 cells wide.

Column order (right → left): اليوم | رمضان | ميلادي | [white vertical month strip] | **مغرب** | **عشاء** | **سحور** | **إمساك** | **فجر** | **شروق** | **ظهر** | **عصر**, each time split into **س / ق** (hour / minute).

The one non-obvious rule, and the one that fooled both the user's OCR pass and my first two attempts: **inside each prayer the hour cell is on the LEFT and the minute cell on the RIGHT**, matching the header sub-row (س then ق read left→right). Get that backwards and the whole table shifts by one column — which is exactly what `1447/القاهرة2_ocr.html` did.

#### 14.2 Why not OCR it

- **Tesseract 5.2.0** is installed locally with the `ara` model (161 languages available), but it **cannot read Arabic-Indic digits in this font/table**: on a clean isolated ٥ cell it returned `ا` and `/ا`. A per-cell grid OCR with a digit whitelist (`scripts/emskaya_ocr.py`) produced empty output across the board.
- The user's `القاهرة2_ocr.html` is not a transcript either. For 1 Ramadan it gives maghrib 4:47, isha 5:57, fajr 5:31, shuruq 6:09, dhuhr 12:21 — every one wrong (printed: 5:47, 7:04, 5:04, 6:31, 12:09). Only its Asr 3:21 is right. It is a plausible-looking rebuild with shifted columns, and must not be treated as data.
- **What works:** cropping the grid into 6-row strips at ~1886 × 465 px and reading them with vision. Keep crops under ~1500 px wide, or the harness downsamples them and digit grouping becomes unreliable. Cells that disagree with the website get re-cropped individually at 8× before any conclusion.

#### 14.3 Validation against the archive

`scripts/emskaya_validate.mjs` holds the hand-read 29 × 8 matrix, converts the printed 12-hour clock, and joins it to `observations` for Cairo, 2026-02-19 → 2026-03-19.

| | Result |
|---|---|
| Printed prayer values compared | 174 (29 days × 6) |
| Equal to the archived website values | **174 = 100.00 %** |
| Disagreements | **0** |

So **the printed Ramadan sheet and the website agree on every single prayer value, to the minute, for all 29 days.** This is a second independent confirmation of the same pipeline that produced the website (the first was the single-day November cross-check), and it means the printed calendar can be used as a check on any future harvest.

Getting to 174/174 took six corrections, all of them mine, none of them ESA's: dhuhr 12:00→**12:05** for 9–12 March; fajr 4:44→**4:43** on 11 March and 4:43→**4:42** on 12 March; fajr 4:34→**4:33** and imsak 4:14→**4:13** on 19 March; imsak 4:24→**4:23** and 4:23→**4:22** on 11–12 March. Each was re-cropped at 8× before changing.

The last one — a reported 06:07 sunrise on 14 March against the website's 06:06 — was **not** a print error. It was a **row-offset error of mine**: 06:07 is the 13 March value (Friday, 23 Ramadan), on the row immediately above the one I had cropped. The user checked the sheet by eye, found the slip and said so. The lesson is general: a cell that looks anomalous is a signal to re-check *which row you cropped*, before concluding anything about the publisher. With the row corrected: **zero disagreements.**

#### 14.4 The two unpublished conventions

Across all 29 rows, exactly:

- **إمساك = فجر − 20 minutes** (29/29, no exceptions)
- **سحور = إمساك − 120 minutes** (29/29, no exceptions)

So ESA's fasting sheet defines a fixed **two-hour suhoor window that ends 20 minutes before Fajr**, and stops eating 20 minutes before the Fajr it publishes. Neither number appears anywhere on the website; neither is derivable from the six published times. Both are printed arithmetic on the *published* Fajr, not on an unrounded internal value — which is why the gaps are integers with no ±1 scatter.

The sheet's footer also gives **صلاة عيد الفطر ٦:٢٤**, i.e. Eid al-Fitr prayer at 06:24 — sunrise-plus-~24 min for Cairo on 20 March 2026.

Transcription persisted to `data/emskaya_1447_cairo.json` (29 rows, both printed 12-hour and derived 24-hour forms) so the numbers survive independently of the script.

#### 14.5 Out of scope

The other ~80 city sheets in `1447/` share this layout and could be extracted the same way, but the owner ruled imsak/suhoor out of scope on 2026-12-19 (D-015): they are not to be extracted or pursued. The Cairo results above stand. The national-policy question is already answered by the printed 2027 workbook, whose −20/−120 margins hold on all 2,262 rows across 78 cities.

---

## 15. The 2015 Benha paper — read at last, and it proves the opposite of what it is cited for

Citation: **Doha Amr, Saad Bolbol, Karim S. Rashwan, R. Fekry, "Islamic Prayer Times Determined from Geodetic Astronomic Principles", Faculty of Engineering, Shoubra, Benha University, 2015.** Both the scanned PDF and the Word version are in `sources/`; the Word file is the fuller source because the PDF text layer stops mid-sentence on page 3.

It is routinely cited (including by Gemini, summarising it for this project) as evidence that ESA's method is not reproducible. Read directly, it says the reverse.

**What it does establish:**

- Table 1 lists the ESA convention as **Fajr 19.5° / Isha 17.5°**, beside Leva 16/14, Karachi 18/18, ISNA 15/15, MWL 18/17 and Umm al-Qura 19°/90 min. This is an independent published source for the angles we recovered by inversion.
- Times are "calculated based on the city's **mean latitude and longitude**" and "measured to the **nearest minute**" — but **no rounding rule is stated**. It does not resolve whether ESA rounds, floors or ceils.
- Their own Cairo test case, **20 April 2015** (φ 30°03′N, λ 31°14′E, δ 11°19′51.1″, EOT 55.51″), against what ESA published that day.

**Their test case, recomputed** (`scripts/bolbol_check.mjs`, Meeus ephemeris, λ 31.2333, tz +2):

```
decl 11.47530  eqtime 1.000 min  transit 11:54:04
noon shadow ratio tan|φ−δ| = 0.3360  ->  Shafi ratio 1.3360
Asr (Shafi)        = 15:29:44      ESA published 15:30   ok
Asr (paper's 1.5x) = 15:44:18      paper computed 15:46:46
sunrise 0°      05:27:05 | -0.833°  05:23:08      ESA 05:23   ok
sunset  0°      18:21:03 | -0.833°  18:25:00      ESA 18:25   ok
Fajr 18.0°  03:58:52 | 19.5°  03:51:10            ESA 03:51   ok
Isha 18.0°  19:49:16 | 17.5°  19:46:42            ESA 19:47   ok
```

**6 of 6 ESA values reproduced exactly — on a date eleven years before our archive begins.**

**Their two errors, both diagnostic:**

1. **Asr.** They used shadow = 1.5 × stick. Shafi is 1 × stick *plus the noon shadow*, which on that date is 1.336 ×. Their own reverse-engineering of ESA's Asr — which they present as evidence of an inexplicable method — lands on **1.374**, i.e. essentially the correct Shafi ratio (215.93 vs 215.67 min of hour angle). The paper therefore *demonstrates* that ESA uses standard Shafi Asr while concluding the opposite. There is no ESA-specific Asr.
2. **Sunrise/sunset.** They used the **geometric horizon (0°)** and came out +4m27 / −4m18 from ESA. ESA's numbers require the standard **−0.833° apparent-horizon depression** (refraction 34′ + semidiameter 16′). That settles the refraction convention for Maghrib, which had been our largest residual skew.

**What this changes in the report:** the sentence "standard Asr equations are not accurate relative to the calculations of ESA" is a statement about *their* 1.5× shadow model, not about ESA. It must not be quoted as evidence that ESA's Asr is unexplainable — that claim was already retracted in §8.7 for a different reason, and this paper does not revive it.

**One loose end it does not close:** their λ = 31°14′E = 31.233, while our inversion gives 31.293 for Cairo (0.06° ≈ 3.6 km ≈ 14 s of solar time). Dhuhr at minute precision cannot separate the two, so this is not a contradiction — but it means the paper does not identify ESA's coordinate table, only the city's mean position.

**Their validation table does not arithmetically close, and the failure is
diagnostic (`collab/qwen/`, QWEN-001).** The paper prints its 20 April 2015
comparison row by row. For sunset it gives ESA **18:25:00** against its own
computed **18:20:42.13**, and states the difference as **5 m 42.13 s**. The
subtraction gives **+4 m 17.87 s** — later, not earlier, and 84 seconds smaller
than printed. The error is wrong in **magnitude and sign**, on the one row where
the paper's argument is strongest. Two consequences follow, and one of them is
ours:

1. The paper's validation table cannot be used as a check on ESA by anyone who
   does not redo the arithmetic. What it can be used for is what
   `scripts/bolbol_check.mjs` does instead: recompute ESA's six values from the
   paper's own stated inputs (φ 30°03′N, λ 31°14′E, 2015-04-20, +2) and compare
   those to the published times. Done that way, **6 of 6 match exactly**.
2. The size and sign of the printed sunset discrepancy are the same as the
   **1975 *tamkeen* convention** in §16: +5 min on Maghrib. If ESA's 2015
   Maghrib really had been 4 m 18 s later than geometric sunset, the paper would
   have been *right about the Authority* and merely wrong about subtraction. The
   modern archive rules this out for 2022 onward (§12.4: the Maghrib residual
   against the fitted model is zero within seconds), but the archive begins in
   2022 and cannot speak to 2015. **Recorded as an open question, not a claim.**

**A third internal inconsistency, also recorded rather than resolved.** The worked
example that produces those numbers states its own inputs as *"when the sun under
the horizon is taken at 18°, and the zenith angle is equal to 108°"* — that is
**18° for both Fajr and Isha**, not 19.5/17.5. And indeed their computed
Fajr **03:59:19.66** is the 18° value (our 18° recompute is 03:58:52); ESA's
published 03:51 requires 19.5°. So the paper prints a table stating ESA's angles
are 19.5/17.5 and then computes at 18/18 in the example meant to validate that
table. It is not a witness to ESA's angles — only a witness to what people *say*
about them. That distinction is the whole of §20.5.

## 16. The 1975 Al-Azhar article — the earliest Egyptian statement we have, and the angles were different

Citation: **حسين كمال الدين، «تعيين مواقيت الصلاة في أي زمان ومكان على سطح الأرض»، مجلة البحوث الإسلامية (الأزهر)، المجلد 1، العدد 3، ص 304–358، 1975.** (Hussein Kamal al-Din, "Determining prayer times at any time and any place on the Earth's surface", *Journal of Islamic Research*, Al-Azhar, vol. 1 no. 3, 1975, pp. 304–358.) Read from the copy in `sources/`, which carries a machine-readable text layer.

It matters because it is the **only Egyptian source found that uses ESA's own vocabulary** — «النتائج المصرية», the phrase the authority's calendar and website also use — and it states the convention of its era explicitly.

**Three passages that settle long-standing questions:**

1. **The pre-dawn angles were 19° / 17.5°, not 19.5° / 17.5°.**
 > «عند حساب كل من وقت الفجر والشفق، نأخذ الثابت ك يساوي (جـ ١٨)، ولكن **المعتاد في حساب النتائج المصرية**، اعتبار أن ك = (جـ ١٧,٥) لحساب وقت الشفق، وأن ك = (جـ **١٩**) عند حساب وقت الفجر»

 So the general textbook value is 18°, the Egyptian is 17.5° for Isha and **19°** for Fajr. Our inversion measures **19.50°** and Bolbol (2015) publishes 19.5°. **The Egyptian Fajr angle changed between 1975 and 2015.** The convention is administrative and mutable, not a fixed doctrine — which is exactly the kind of thing an authority can change without announcing it, and a reason no third party can be "permanently" correct.

2. **The historic Maghrib/Sunrise margin was a deliberate five minutes.**
 > «جرت العادة في بعض النتائج عند حساب هذين الوقتين إلى إضافة خمس دقائق عند حساب وقت المغرب، وطرح خمس دقائق من حساب وقت الشروق، ويُعتبر ذلك **للتمكين للوقت**»

 Five minutes added to Maghrib and five subtracted from Sunrise, explicitly for *tamkeen* — making sure the time has "surely arrived" — and explicitly distinguished from the astronomy (the same passage derives the times from the sun's centre reaching the horizon). This is the documented ancestry of the skew we see in the modern data, and it is the closest thing to an official admission that the published Maghrib is later than the geometric sunset **by policy**.

3. **Rounding was to the nearest minute, and a five-minute tamkeen was recommended generally.**
 > «نظراً لأن الحصول على مواقيت الصلاة يكون **مُقرّباً إلى أقرب دقيقة**، وأنه من المستحسن كذلك تمكين وقت الصلاة بمقدار خمس دقائق»

 This closes the rounding question the 2015 paper leaves open (nearest, not floor/ceiling), and confirms that *tamkeen* is a recognised practice rather than our inference.

**How it changes the picture.** The modern archive (2022–2026) shows a Maghrib/Isha skew of only **~8 seconds**, not five minutes (§9, §12.4). So the five-minute *tamkeen* documented in 1975 has, by the 2020s, been **dropped or absorbed elsewhere** — which is itself a finding: the published times are now essentially the raw computation plus rounding, and the "safety margin" story belongs to the 20th-century practice, not to the current output. Anyone arguing that ESA "adds minutes for safety" today is quoting a 1975 convention that the modern data does not support.

**Its one limit:** the worked numerical examples are for **Riyadh in 1975** (φ 24.6° N, λ 46.7° E, Saudi zone meridian 45° E, `فط = −1.7° = −6.8 min`), not for an Egyptian city. So it limits no numeric test against Egypt — its value is documentary, not computational.

**Read off the page, not the text layer (2026-12-18).** The 58-page scan carries a text layer only on pages 1, 2 and 58; the article body is image. Rendering **PDF page 29 (journal p. 329 / 1375)** and reading the glyphs directly confirms the transcription: under «ملاحظات», item ٢ prints **«جاـ١٩°»** for Fajr — bare ١٩, with no half-degree mark — beside «جاـ١٧,٥°» for the shafaq and «جاـ١٨°» for the general value. The five-minute margin is item ١ on the same page. Neither the 19° → 19.5° change nor the dropping of the five minutes carries any explanation in the documents we hold; both remain open.

---

## 17. The Facebook prayer cards — five cities, a third confirmation, and the first true out-of-sample day

Two cards downloaded from ESA's own Facebook page and read directly (`sources/esa-facebook/2024-12-31-esa-facebook.jpg`, `sources/esa-facebook/2026-12-14-esa-facebook.jpg`).

**17.1 What a card is.** Portal branding, three date boxes (Hijri | weekday with a Coptic box beneath | Gregorian), then a **5-city × 6-prayer table**: المدينة | الفجر | الشروق | الظهر | العصر | المغرب | العشاء — note the order is different from the printed insakiyya, which runs عصر → مغرب. Only **القاهرة، الإسكندرية، طنطا، أسيوط، أسوان** appear. So this channel can never carry the full roster; it is a social-media summary, and it cannot add coverage the website lacks. What it can do is confirm.

**17.2 Card 1 — 31 December 2024. 30 of 30 values identical to the archive.**

| City | Fajr | Shuruq | Dhuhr | Asr | Maghrib | Isha |
|---|---|---|---|---|---|---|
| القاهرة | 05:18 | 06:51 | 11:58 | 14:46 | 17:05 | 18:28 |
| الإسكندرية | 05:25 | 06:58 | 12:03 | 14:49 | 17:08 | 18:32 |
| طنطا | 05:20 | 06:53 | 11:59 | 14:46 | 17:05 | 18:28 |
| أسيوط | 05:14 | 06:44 | 11:58 | 14:53 | 17:12 | 18:33 |
| أسوان | 05:03 | 06:31 | 11:51 | 14:52 | 17:12 | 18:30 |

Checked with `scripts/fb_card_check.mjs` against `observations` on exact `city_key`. **30/30 = 100 %.** This is the third independent ESA artifact to agree with the harvested site to the minute (after the live refetch of 1,944 rows and the printed Ramadan insakiyya's 174/174).

**17.3 Card 2 — 14 December 2026. The first genuinely out-of-sample test.** The archive ends **2026-12-09**; this card is **five days past** it. Every accuracy figure in §8 was fitted on 2022–2026 and then scored on 2022–2026, so it could always be accused of circularity. This card is data our parameters cannot have seen.

| | Result |
|---|---|
| Our inversion vs card (5 cities × 6) | **27/30 = 90.0 %** exact, **30/30 = 100 %** within ±1 min |
| The three misses | all 1 minute — Cairo Dhuhr (card 11:50, model 11:49), Alexandria Sunrise (06:50 vs 06:51), Asyut Sunrise (06:36 vs 06:37) |

That is consistent with era-specific accuracy (§12.3, 80.24 %) being an artefact of *rounding* rather than of overfitting: held out, the model lands inside ±1 minute everywhere and exactly nine times in ten on a five-city sample. **A caution this sample is small** — 30 values, one day, no southern-desert city — so it raises confidence, it does not certify 90 % as a general figure.

**17.4 A portal bug worth recording.** Card 2's Coptic box reads **«٠ كيهك ١٧٤٣»** — day **zero** of Kiahk, which does not exist. The prayer times are unaffected, but it shows the portal's Coptic calendar is computed without a floor and can emit an invalid day number. (The same generator family probably feeds the archive's Hijri field — see 17.5.)

**17.5 The `hijri` column is a frozen default for 2022–2025 and the computed data date from 2026 on.** Card 1 says the true date is **٢٩ جمادى الثانية ١٤٤٦**. The archive row for 2024-12-31 carries `hijri` = **«30 ربيـــــــع الأول 1448»** — a placeholder, not that day's Hijri date.

`scripts/hijri_audit.mjs` (the original, 116,483 non-2027 rows) and `collab/qwen/scripts/q4_hijri.py` (the full 2,169-date export) show the pattern:

| Check | Result |
|---|---|
| Distinct `hijri` labels in the full export | **708** across 2,169 dates; every date has one label, 0 dates vary by city |
| Rows sharing «30 ربيع الأول 1448» | **89,809** (77.1 % of 116,483 non-2027 rows) across **1,462 dates** |
| Those dates, split by regime | **1,461 dates = all of 2022-01-01 → 2025-12-31** (static default, 89,731 rows) plus **2026-09-12** (78 rows), whose computed label happens to be the same string |
| Computed dates | **708 = all 343 present 2026 dates (2026-01-01 → 2026-12-09) + all 365 2027 dates**; the 22 absent December 2026 dates are not in the export |
| 2026-01-01 label | 12 Rajab 1447; advances one Hijri day per Gregorian date (2026-09-11 29 Rabi I → 09-12 30 Rabi I → 09-13 1 Rabi II; 2027-01-01 23 Rajab 1448) |
| Fetch window of the original audit | 2026-12-07 15:14 → 17:14 |

Diagnosis: the page's `hijri` field has two regimes, not one timestamp. **2022–2025 carries one frozen default string** regardless of date or city; **from 2026-01-01 it carries the computed Hijri date of the requested `date`** (so 343 dates in 2026 and 365 in 2027 are proper sequential Hijri, 708 computed dates in all). Equality of 2026-09-12's computed label with the default is a one-date coincidence, not membership in the frozen regime — which is why counting distinct strings mislabels 1,462 static dates and 707 "transition" dates; the true split is **1,461 static dates (2022–2025) and 708 computed dates (2026–2027), with 2026-01-01 the default→computed switch** (QWEN-003, 11/12). Consequences:

- The `hijri` column **must not be used as a date key for 2022–2025**, and it is not a render or fetch timestamp anywhere; 2026–2027 values cover only present dates (708) and can be cross-checked against Umm al-Qura.
- The six prayer times are **unaffected**: card 1's 30/30 proves the extraction picked the right row's times.
- Anyone replaying this work should either drop the field or backfill it from Umm al-Qura; the earlier "today's Hijri" reading of §17.5 is replaced by the two-regime statement above.

**Render-time qualifier (ARENA-009, judged 2026-12-19; D-016).** D-012's "frozen for 2022–2025" describes the export **as served in the 2026 harvest**. Archived pages from the years themselves show computed data-date Hijri labels on 2024–2025: the judge fetched captures carrying 2024-05-24 «16 ذو القعدة 1445», 2024-09-24 «21 ربيع الأول 1446», 2024-12-02 «30 جمادى الأولى 1446» and 2025-02-12 «13 شعبان 1446» (plus 2026-06-12 «26 ذو الحجة 1447»). The page had 8 cells through 2024-01-28 (no Hijri column) and 9 from 2024-05-24. Thus the behaviour changed between 2025-02-12 and 2026-12-07; the two-regime counts (1,461 static dates, 708 computed dates) are unchanged for the 2026 export.

**17.6 Q7 closure — the ±5-minute precaution is absent from the decoded modern print and Facebook card (QWEN-006, QWEN-008; 2026-12-19).** The 1975 journal article prints the precaution «إضافة خمس دقائق… وطرح خمس دقائق… للتمكين للوقت»; the question was whether any modern printed channel still carries it. Two decoded printed witnesses match the served archive exactly: the Cairo Ramadan 1447 imsakiyya sheet (`data/emskaya_1447_cairo.json`, from `1447/القاهرة2.jpg`) equals the archive on **174/174** values across all 29 shared dates **2026-02-19 → 2026-03-19** (29 × 6; every column mean/min/max difference 0; Maghrib 17:47 → 18:06), and Facebook Card 1 (**2024-12-31**, five cities, six prayers) equals the archive on **30/30** values with Maghrib difference 0 in every city. Both cards (QWEN-006, QWEN-008; D-021) name the falsifiers and disclose limits: only Cairo is decoded among the 1447 sheets, the Facebook card uses the judge's committed transcription, and other sheets remain unread for lack of a vision channel. Card 2's date 2026-12-14 is absent from the contiguous 2022–2026 daily archive (ends 2026-12-09) and is model-only in §17.3; 2027 rows are a separate span. Exact-key matching is required: substring `قاه` matches both القاهرة and القاهرة الجديدة and would fabricate a 1-minute sunrise difference on Card 1's date. **Q7 is closed:** no shared printed/archive date shows a Maghrib disagreement ≥2 min; the 1975 precaution was dropped between 1975 and 2022.

**17.7 Dhuhr at the sunrise–Maghrib midpoint; no Jumu'ah adjustment (QWEN-007; 2026-12-19).** A formula-free check over all **28,470 rows of 2027** (78 cities) measures `Dhuhr − (Sunrise + Maghrib)/2`: mean **0.0**, median **0.0**, stdev **0.39**, min **−1.0**, max **+1.0** min; histogram `{−1: 401, 0: 27,714, +1: 355}`. Every city median is 0.0 and no city has `|median| ≥ 1`; the ±1 min extremes are rounding of three minute-rounded columns (27,714 / 28,470 rows are exactly 0). Splitting the weekdays gives Friday (`Jumu'ah`) n = **4,134**, mean 0.004, median 0.0, versus non-Friday n = **24,336**, mean 0.0, median 0.0 — **no Jumu'ah adjustment**. This confirms Dhuhr = solar noon +0 without an ephemeris and is distinct from ARENA-012's row-self-consistency scan. The card's null `exact_pct`/`pm1_pct` fields were unexplained (D-008 correction; D-022).

---

## 18. Egyptra.pro — a closed footnote: a commercial page that declares our parameters and still misses one minute in six

> **Status: closed, not treated as a source.** The project owner reviewed this site and ruled it out — *"discard it, there is no reason to take it serious"*. It contributed no data to the archive and no numbers to the 2027 validation. It is kept here only because the measurement below is a clean, cheap illustration of the report's central thesis ("same method ≠ same times"), and because a future reader may find the site and wonder whether it was considered. **Read it as a cautionary example, never as evidence about the Authority.**

Short answer to "is it useful?": **not as a history source**. Its only value was as a third opinion on how far a correct-method implementation can still drift, and even that is now background rather than part of the argument.

**18.1 What it is.** An **Egyptian travel operator's** prayer-times pages (Trustpilot 4.8, a booking WhatsApp number), built for search traffic — not an authority, not a mosque body. Coverage **31 cities** of Egypt (our roster is 82). Each city page carries today's six times, a next-7-days table, **the current month as 31 rows**, Jumu'ah time, a qibla bearing (136.1° for Cairo), nearest-mosque blurbs, a Ramadan imsakiyya, a copy-paste iframe widget, and SEO FAQs.

**18.2 Its declared method is our recovered method.** From the page's own «طريقة الحساب والمصدر»:

- Fajr **19.5°**, Isha **17.5°**
- Asr **shadow factor 1** (Shafi)
- Sunrise/Maghrib at **−0.833°**
- Zone `Africa/Cairo`, DST auto
- Coordinates for Cairo **30.0444 N, 31.2357 E** — the classical textbook values, **not** ESA's effective 31.283 that we invert from Dhuhr
- "verified within ±1 minute against Aladhan method 5"

So a third party, independently, states the same four parameters we recovered from the data alone (§6, §12.1) — and the same claim of agreement "within a minute". It is a clean citation for §6, sitting beside Bolbol 2015's Table 1.

**18.3 What it gets wrong, measured.** Against ESA's own published values, Cairo, the nine December 2026 days that are both in our archive and in its month table:

| date | ESA archive | Egyptra | difference |
|---|---|---|---|
| 12-01 | … 11:44 **14:35** … | … 11:44 **14:36** … | Asr +1 |
| 12-02 | … 11:44 **14:35** … | … 11:44 **14:36** … | Asr +1 |
| 12-03 | … 11:45 **14:35** … | … 11:45 **14:36** … | Asr +1 |
| 12-04 | **05:03 06:35** … | **05:04 06:36** … | Fajr +1, Sunrise +1 |
| 12-05 | … **11:45** … | … **11:46** … | Dhuhr +1 |
| 12-06 | identical | identical | — |
| 12-07 | **05:05** … **18:17** | **05:06** … **18:18** | Fajr +1, Isha +1 |
| 12-08 | … **06:38** … | … **06:39** … | Sunrise +1 |
| 12-09 | identical | identical | — |

**45/54 = 83.3 % exact, 54/54 = 100 % within ±1 minute.**

On the 2026-12-14 Facebook card (17.3) it scores **25/30 = 83.3 %** — behind our own inversion's 27/30 on the same values. Its misses there are Cairo Maghrib and Isha, Alexandria Sunrise, Tanta Isha, Aswan Isha.

**18.4 Why it misses, and why that matters.** The declared angles are identical to ESA's, so the difference is downstream:

1. **Coordinates.** Cairo 31.2357 vs ESA-effective 31.283 = **0.047° ≈ 11 seconds** of solar time. That alone cannot produce a whole minute, but it moves values across the rounding boundary — exactly the mechanism in §8.4.
2. **Asr, systematically +1 minute** (4 of 9 days). Its Asr routine evidently evaluates the shadow at a slightly different instant or rounds differently than ESA's. This is the third distinct Asr implementation we have measured against ESA, and it is off in one direction while the Bolbol paper's was off in another (§10, §15).
3. **Rounding.** With a rounded-minute target, an 11-second coordinate gap plus a sub-minute Asr difference is *sufficient* to produce 1-minute disagreements on ~17 % of cells. No further explanation is needed, and none should be invented.

That is the point of the whole report in one dataset: **same madhhab, same declared angles, same refraction, same time zone — and one minute of difference on one value in six.** "Matching methods" are not matching times.

**18.5 Two more things it tells us.**

- **Its Ramadan imsakiyya uses إمساك = فجر − 10 minutes.** ESA's printed Cairo 1447 sheet uses **−20** (§14.4). So third-party insakiyyas do not reproduce ESA's margin; they invent their own. This is useful negative evidence: the −20 and −120 conventions we recovered are ESA-specific, not a general Egyptian custom that a third party would stumble into.
- **Its Hijri/Coptic labels come from Umm al-Qura**, and its next Ramadan is stated as **1 Ramadan 1448 = Monday 8 February 2027** — consistent with the standard calendar, and a useful independent cross-check on date conversion (ESA's own Hijri field being unusable, 17.5).

**18.6 What it cannot do.** Probed on 2026-12-14:

- Adding `?date=2025-06-15` returns **identical values** (140,915 vs 140,755 characters; the same first fourteen timestamps). The date parameter is ignored.
- A scan of the 140 KB of HTML for `api`, `.json`, and `?date=` URLs returned **zero hits**.

So there is no history and no API: current day plus current month only. Whatever it might be worth as a live-widget comparison, it cannot build or check an archive, and it was not used as a predictor here — the 2027 question it was once earmarked for (§6 task 5) was answered directly from the Authority's own 2027 publication instead (§19.3).

---

## 19. The 2027 annual table — a leaked spreadsheet that turns out to be the Authority's own 2027 calendar

Everything before this section was built from **ESA's website**, which publishes one day at a time and never more than about a month ahead. So the central claim of §6 — that the Authority computes Fajr at 19.5°, Isha at 17.5°, Shafi Asr, at *these* coordinates — had only ever been tested against the same channel it was derived from. A hostile reader could always ask: *did you reverse-engineer the Authority, or did you reverse-engineer its webpage?*

In December 2026 a full 2027 annual table surfaced in the Egyptian press. This section is the test, and it turned out to be much stronger than expected: **the Authority went on to publish 2027 itself, and the leaked table matches that publication value for value.** Over 73 city blocks and 157,320 prayer times, **157,314 agree to the exact minute** — 100.00 % exact, and the six that do not are a single corrupted day at the head of one column. There is no model, no rounding tolerance and no reconstruction anywhere in that comparison: it is one Authority output scored against another.

That result is set out first (§19.3, §19.4), because it is the decisive one. The weaker but independent test — does a model fitted to the Authority's 2022–2026 website predict this table? — is set out after it (§19.6 to §19.8), and it agrees at 84.91 % exact and 99.99 % within one minute. The gap between 100 % and 84.91 % is not a disagreement about method; it is the noise floor of our own reconstruction, and it is discussed where it belongs.

### 19.1 Where the file came from, and how far that can be trusted

The table arrived as `685.pdf`, shared from a news story on **Vetogate** (فيتو):

| Fact | Value |
|---|---|
| Article | `https://www.vetogate.com/5786988` |
| Headline | «الهيئة المصرية العامة للمساحة تنتهي من إعداد الجداول المجمعة لمواقيت الصلاة لعام 2027» |
| Section | أخبار مصر |
| Published | 2026-12-08, 14:48:01 UTC (dateline «الثلاثاء 08/ديسمبر/2026 - 02:48 م») |
| Author | Organization «فيتو» — no journalist byline |
| File location | `https://cdn.vetogate.com/UploadCache/libfiles/604/0/0x0o/685.pdf` — embedded as an `<iframe>` in the article body |

PDF metadata, read with `pdfinfo`:

| Field | Value | Why it matters |
|---|---|---|
| `Author` | `shimaa` | a person's first name, not an institution |
| `Creator` | `Microsoft Excel 2019` | the table was **built in a spreadsheet**, not emitted by the website |
| `Producer` | `iLovePDF` | a free online PDF converter — the file was **not** produced by the Authority's own print pipeline |
| `CreationDate` | **2026-12-08 14:42:42 +02:00** | **six minutes** before the article went live |
| Pages / size | 814 pages, US Letter | A4 would be the Egyptian default; Letter is Excel's own default |
| Letterhead / stamp / signature | **none** | no institutional authentication of any kind |

This is worth stating plainly, because it splits into two claims that must never be merged:

- **Numerical fidelity — established, and strongly** (§19.3). The numbers inside are a genuine Authority computation, as the score below proves. No one can produce a table that matches our independent model to within a minute on 150,627 of 150,636 values by inventing numbers.
- **Chain of custody — consistent, and best explained by one path.** A file named `685.pdf`, authored by `shimaa`, built in Excel 2019 and converted with iLovePDF is not how the Authority publishes anything: its website emits one day at a time, and its printed calendar carries a letterhead this file lacks. What the metadata describes instead is a **workbook**: an Excel file maintained by a named staff member, handed to a journalist, and turned into a PDF by the newsroom. The timing supports it — the PDF was created at 14:42 and the article went live at 14:48, six minutes later, which is the pace of a file already in hand, not of a 814-page document produced to order. And Vetogate has no other route to a complete 2027 city-by-city table: the Authority had published nothing for 2027 at that date (its website still served 2026 only), so a fabricated or independently computed table could not have landed within a minute of our model on 150,627 values. The practical conclusion is that **this is the Authority's own working data, in the form it actually takes inside the building** — not a polished publication, and not a third-party reconstruction.

The non-professional appearance is therefore a property of the *process*, not evidence against the *source*. A government office that maintains a prayer-time table in Excel and hands the file to a reporter, in a country where that is how press handouts work, produces exactly this artefact: an Excel-2019 workbook with no letterhead, a personal first name in the author field, and a free online converter in the producer field.

**What the file does contain, beyond the daily grid.** The article's prose promised a **Ramadan imsakiyya** and **both Eid prayers**, and the file has all three — but as separate tables that a naive page-by-page parse walks straight past, because they change shape:

| Pages | Contents |
|---|---|
| 1–730 | the daily grid: 6 prayers × 365 days per city |
| **731–811** | the **Ramadan imsakiyya**, one page per city, **8 columns**, 29 days (**8 Feb – 8 Mar 2027**) |
| **812–814** | **Eid al-Fitr and Eid al-Adha** prayer times, one row per city |

The imsakiyya is not the same table with two extra columns bolted on; it has its own header scheme and its own date range. Its headers are split across paired cells named `Assr_H`/`Assr_M`, `zhohr_H`/`zhohr_M`, `shrq_H`/`shrq_M`, `fagr_H`/`fagr_M`, `emsak_H`/`emsak_M`, `sohor_H`/`sohor_M`, `Esha_H`/`Esha_M`, `Mghrb_H`/`Mghrb_M` — `_H` for hour, `_M` for minute, transliterated by whoever built the sheet. The eighth column is **Suhoor**, and it prints under a header mangled into `ohor_`.

Two independent checks confirm the table's internal construction, and both come out exact: **Fajr − Imsak = 20 minutes in all 2,262 rows**, and **Imsak − Suhoor = 120 minutes in all 2,262 rows**. That is the §14 margin — the same `fajr − 20` and `imsak − 120` recovered from the 1447 Cairo print — reappearing unchanged in an independently sourced 2027 table for all 78 cities.

### 19.2 What is actually inside the file — and its three defects

Extraction required defeating three separate defects, plus a clock convention that traps any parser, each of which would have silently corrupted a naive version of this work. They are documented here because a reader who repeats it will hit all of them.

**Defect 1 — 45,630 `#` characters.** The PDF is full of `#`, entirely in the **date column**. This is not corruption: it is **Excel's "column too narrow" placeholder**, baked into the PDF when the sheet was printed without widening column A. The date cell was never rendered as text at all — only its #-filled box was. Those rows are nonetheless **fully recoverable, and by counting rather than by guessing**: a hashed run is a **closed interval between two surviving printed dates**. On the city pages where the hashes appear, the run begins on the row immediately after one readable date and ends on the row immediately before the next, and the number of hashed rows equals the number of intervening calendar days exactly. The leak's own layout makes this self-checking — only a date that needs ten characters to print occupies twelve and overflows, so the hashed rows are exactly those with a two-digit month *and* a two-digit day. That is 22 + 21 + 22 = **65 rows per city**, and 65 × 78 = **5,070 hashed cells**, which is the exact count the extraction found, with **zero mismatch** against the positionally recovered dates. Had anyone been guessing, the counts would not have closed.

**Defect 2 — the dates are `M/D/YYYY`, not `D/M/YYYY`.** The surviving Latin-date cells on the city-header pages are in Excel's **US locale**, so `1/2/2027` means **2 January**, not 1 February. A reader applying the Egyptian day-first convention reverses every date in the first twelve days of each month — and, because the blocks are then refilled positionally, silently shifts an entire year's worth of rows. Only the city-header anchors could be read literally; all 365 dates per block were re-derived by forward and backward fill from those anchors and then cross-checked against the block length.

**Defect 3 — the numbers are in visual right-to-left order.** Within one row the six times appear ordered `isha, maghrib, asr, dhuhr, sunrise, fajr` — i.e. **right-to-left as printed**, which pdftotext faithfully reproduces as left-to-right. A parser that assumes the header order `fajr … isha` will produce a table in which Fajr and Isha are swapped, which still *looks* plausible (both are twilight values) and would softly ruin any comparison. The correct rule, recovered and now fixed in `scripts/pdf685_extract2.py`:

```python
s = s.replace('\u202b\u202a', '\u202b').replace('\u202c\u202c', '\u202c')
groups = re.findall(r'\u202b([^\u202c]*)\u202c', s)
# groups[0] = date cell, groups[-1] = city label, middles flatten to exactly 12 numbers
```

**Defect 4 — the times are printed on a 12-hour clock with no AM/PM marker.** For a reader of the printed page this is unremarkable: a Dhuhr of `11:45` or a Maghrib of `6:29` is unambiguous to anyone who knows which prayer they are looking at, and the Algerian-style 24-hour marking that Cairo does not use would not be an improvement. It is, however, a trap for a **parser**, because the sheet stores only hour-and-minute. Solar noon in Egypt runs from about 11:47 to about 13:10, so from roughly 13:00 onward Dhuhr is stored as `1:xx`; a machine that takes the stored hour at face value silently turns 13:05 into 01:05 — a twelve-hour error on every summer day west of about 30° E. This is a bug in *our* tooling, not a flaw in the table, and it is recorded here because it is exactly the sort of thing that produces fabricated "the PDF is wrong" conclusions. Fixed:

```js
if (p === 'dhuhr')                      { if (h !== 12 && h <= 3) h += 12; }  // "1:05" means 13:05
else if (p === 'asr' || p === 'maghrib' || p === 'isha') { if (h < 12) h += 12; }
```

**Inventory after clean extraction** (`data/pdf685.json`, `data/pdf685_labels.txt`): **75 city labels**, **26,591 rows**, uniformly **2027-01-01 → 2027-12-31**, **365 rows per city = 300 printed dates + 65 #-hashed dates**, zero gaps and zero duplicate dates. One label is true debris: `سيدي بر ي` (3 dates, a stroked-through row). Two others are not debris at all. **`15-May` is the Egyptian town of 15 مايو** — the romanised spelling of a place name, which the sheet's compiler typed in Latin instead of Arabic; its 19 rows are a genuine city block. And `شالتيى` (1 date) is a single-row fragment left by a page break.

**A gotcha for anyone re-using the extracted JSON:** the label strings carry invisible bidi and zero-width marks, so raw `===` string comparison against a normalised spelling fails silently. Every lookup must pass through `norm()`, which strips `\u0640 \u200e \u200f \u202a-\u202e \u2066-\u2069 \ufeff \u200b`, unifies `أإآٱ`→`ا`, `ى`→`ي`, `ة`→`ه`, and deletes all spaces.

### 19.3 The decisive test: the leak against the Authority's own 2027 calendar

The test that matters is the simplest one available, and it became possible only when the Authority put 2027 on its own website. From 2026-12-14 its daily page served **all 78 cities for all 365 days of 2027** — 28,470 timestamps, no gaps, and 2028-01-01 returns nothing, so the 2027 range is complete rather than truncated.

So the comparison is direct: **one Authority output scored against another Authority output, with nothing in between.** No fitted model, no coordinates, no angles, no rounding rule of ours. Every leaked number is compared to the number the Authority itself prints for the same city and the same day.

`scripts/leak_vs_esa_2027_all.mjs` performs it. Four things in it are worth stating, because each is a place where a careless version of this test fails silently.

**The leak prints a 12-hour clock with no AM/PM marker, and one prayer wraps.** Asr, Maghrib and Isha are unambiguous once their half of the day is assumed — a Maghrib of `05:06` is 17:06. Dhuhr is the trap: Egyptian solar noon runs from about 11:47 in midwinter to about 13:55 under summer time, so from roughly 13:00 onward the stored hour is `1`, and a reader that takes it at face value turns 13:05 into 01:05. The rule is `dhuhr && h < 10 → h + 12`; without it the score drops from 98.6 % to 96.6 % and, more tellingly, a histogram of differences grows a spike at exactly `−720` minutes — twelve hours — which is the fingerprint of the mistake.

**Labels cannot be trusted, so identity is decided by numbers.** Many headers are destroyed: `االسكندرية`, `ىبن سويف`, `مرس مطحروح`, `االقرص`, `رشم الشيخ`, `القصى`, `حاليب`, `توشىك`, `ى`, `ر`. Some are repairable by a normalisation pass (strip tatweel and harakat, strip invisible bidi marks, unify the alef variants, `ى`→`ي`, `ة`→`ه`, delete spaces); others are not — `ى` is a bare dot that was once a label. The procedure scores **every** leak block against **every** Authority city over all 365 days and takes a global greedy assignment, so a normalised name match wins first, then a declining exact-percentage, with the number of compared values as the final tie-breaker.

**A block must win its own best city, or it is not a city.** Two of the 75 blocks are page-continuation debris rather than towns: a header printed on page one survives, the tail of the column lands on page two under a mangled label whose trailing digits are page counters, and a handful of rows are all that is left. Detecting them by row count alone is wrong — `15-May` holds only 19 rows and is the genuine town of 15 مايو. Detecting them by fit alone is also wrong — a 3-row fragment can score a perfect 18/18 on the three days it kept. The test that works is structural: a real column always keeps **the city it scores best on**, because it has both the best ratio and the most rows; a fragment is displaced by a fuller claimant for the very city it matches. Scored this way there are **73 whole-city blocks and 2 debris fragments**, and every one of the 73 is accounted for.

**Arabic is never passed through the shell.** The console here is a legacy code page and mangles it; all Arabic lives in files, and the comparator writes UTF-8 and reports ASCII to the terminal. The same discipline applies to label slicing: a fixed-width cut through an Arabic string splits both a character and an RTL run, so labels are shortened only at a space boundary.

### 19.4 The decisive result: 100.00 %, and the six values that make up the rest

```
whole-city blocks compared : 73 of 75  (2 are page debris, see below)
values compared            : 157,320
identical to the minute    : 157,314
exact                      : 100.00 %
within ±1 minute           : 100.00 %
```

The histogram of differences is a single spike. There is no shoulder, no second cluster and no prayer that behaves differently:

```
minute-delta histogram (leak minus Authority live), all 157,320 values

     0 min :  157,314  (99.9962 %)
  + 11 min :        1        + 12 min :        1        + 16 min :        1
  + 27 min :        1        + 37 min :        1        + 43 min :        1
```

All six non-zero differences sit in **one block, on one day**:

| Prayer | leaked | Authority live | difference |
|---|---|---|---|
| Fajr | 05:29 | 04:52 | +37 |
| Sunrise | 07:02 | 06:19 | +43 |
| Dhuhr | 12:08 | 11:41 | +27 |
| Asr | 02:55 | 02:43 | +12 |
| Maghrib | 05:14 | 05:03 | +11 |
| Isha | 06:37 | 06:21 | +16 |

That is the whole of 2027-01-01 for the column whose header is `رى`. From 2027-01-02 onward that column matches **شلاتين** exactly, day after day, for 364 days. The first row is simply a different town's row left in place — one contaminated line at the head of a column, of the same family as the three defects described in §19.8, and no different in kind from a single mistyped cell.

**Every one of the 73 city blocks therefore reproduces the Authority's published 2027 output exactly, on all 365 days, at exact-minute resolution.** There is no tolerance being granted here and no rounding convention being assumed: 157,314 values are literally the same integer as the Authority's own.

**What this settles, and why it is stronger than any model score.** A model can agree with a table because both were built from the same assumptions; a model cannot *not* agree with a table for 157,314 consecutive values unless the two are the same object. Three independent properties of the leak confirm the same conclusion:

- It carries the Authority's own **Ramadan imsakiyya** for 1448 (pages 731–811) in which `fajr − imsak = 20` and `imsak − suhoor = 120` hold in all 2,262 rows — margins recovered independently from the 1447 Cairo print (§14).
- It carries the **Eid prayers** (pages 812–814): Cairo Fitr 06:37, Adha 06:26 — times the Authority does not put on its daily page at all.
- It is missing exactly the three newest settlements on the Authority's list (`العلمين`, `المنصورة الجديدة`, `بورسعيد الجديدة سلام`), and a hand-assembled table made from the 2027 workbook would naturally lag the city list by a season.

So the answer to the custody question in §19.1 changes shape. The document is not a polished publication — but its *contents* are not a reconstruction of the Authority's arithmetic either; they **are** the Authority's 2027 calendar, and the Authority has since published the same numbers itself.

### 19.5 The two debris fragments, named

Neither is a city, and neither is excluded because it disagreed — they are excluded because they have no city of their own to be:

| fragment | surviving rows | best city | agreement |
|---|---|---|---|
| `سيدي بر ي` | 3 | سيدى برانى | 18/18 = 100.00 % |
| `شالتيى` | 1 | شلاتين | 6/6 = 100.00 % |

Both are perfect matches on the rows they kept, and both were displaced: `سيدى برانى` is carried in full by the 356-row column labelled `ى`, and `شلاتين` by the 365-row column labelled `رى`. Counting the fragments again would enter the same dates twice.

### 19.6 The original v2.0 forward prediction: can a model fitted to 2022–2026 predict 2027?

The direct comparison above settles identity. A different question is whether the **method** was correctly understood, because a method is what lets anyone compute a year the Authority has not published. This section records the original v2.0 forward-prediction experiment: it took the per-city coordinates and angles fitted from the 2022–2026 archive (§12), predicted 2027, and scored the leaked table against that prediction. The numerical parameters never included 2027. The later D-030 v2.1 method-selection decision did consult the 2027 calendar once to choose the Asr convention, so the current v2.1 result is forward validation, not a blind test.

The comparison was made honest in three specific ways, and each one cost a wrong answer before it was fixed.

**Egypt has summer time in 2027**, and the table is printed in local wall-clock. Egypt switches to **UTC+3 on 2027-04-30** (last Friday of April) and back to **UTC+2 on 2027-10-29**. Scoring the summer months at +2 would introduce a **60-minute** error on about half the year, so the scorer carries the DST window explicitly — the same window the leak's own values imply, which is an independent confirmation that the table was generated for Egyptian civil time.

**Labels could not be trusted, so identity was decided numerically.** This is the same problem as in §19.3, with the extra difficulty that here there is no second Authority output to compare against — only a model. Four labels defeated spelling repair entirely and were recovered only by their numbers:

| printed label | actual city | exact % | within ±1 min % |
|---|---|---|---|
| `االقرص` | الأقصر | 87.0 | 100.0 |
| `المحلة ر` | المحلة الكبرى | 84.1 | 100.0 |
| `ربى العبد الجديدة` | بئر العبد الجديدة | — | — |
| `رى` | شلاتين | 88.2 | 99.7 |

(`رى` matters most: it was initially assumed to be a duplicate `باريس` block, and scores **0.0 %** against باريس — it is a completely different city whose label pdftotext destroyed.)

**±1 minute cannot separate Egyptian Delta cities**, which sit ~25 km apart (well under a minute of solar time): six pairs looked like duplicates under a one-minute tolerance but are genuinely distinct towns. The discriminator therefore has to be **exact-match rate**, not tolerance. This is the reason every headline figure in this report is quoted at exact-minute resolution and the ±1 column is treated as a sanity bound.

The procedure, `scripts/pdf685_final.mjs`: build the full **72 × 79 matrix** (every block against every fitted city, all 365 days, no subsampling — a per-date ephemeris cache makes this cheap); sort every pair by exact % descending; assign greedily when neither side is used and the pair reaches **≥ 95 % within ±1 min**; and report leftovers explicitly rather than guessing them.

### 19.7 The model result, and why 84.91 % is not a miss

> **Historical 2027 experiment — not the current model result.** This subsection
> preserves the earlier PDF-block comparison, scored with a pre-v2.1
> reconstruction. Its 84.91 % exact rate and the residual figures below are
> historical experiment results, not the current model's headline accuracy or
> residual profile. D-030 later consulted the 2027 calendar once to select the
> Asr convention, so 2027 is now described as forward validation, not a blind
> or untouched test. See `reports/reverse-engineering.md` §8.5 for v2.1
> results and FINDINGS §§12.16–12.17 for the corrected residual audit.

```
blocks assigned : 69 of 72
values compared : 150,636
exact           : 127,904 / 150,636 = 84.91 %
within ±1 min   : 150,627 / 150,636 = 99.99 %
```

**Nine values out of one hundred and fifty thousand are more than a minute away from our model.**

| Prayer | values | exact % | within ±1 min % |
|---|---|---|---|
| Fajr | 25,106 | 77.71 | 99.99 |
| Sunrise | 25,106 | 84.05 | 100.00 |
| Dhuhr | 25,106 | **97.81** | 100.00 |
| Asr | 25,106 | 87.83 | 100.00 |
| Maghrib | 25,106 | 83.73 | 100.00 |
| Isha | 25,106 | 78.34 | 99.99 |

Read this against §19.4. The leaked table is now known to be the Authority's own output, value for value. So this table is not a statement about the leak at all — **it is a statement about our reconstruction**, and the correct reading of 84.91 % is "our model reproduces the Authority's printed minute on five values in six, and is within one minute on essentially all of them."

That 80.24 % figure is the earlier noon-evaluated model's archive score (696,894 values; §12.3), while 81.20 % was its clean-period per-city result. The 2027 table had not been included in the original parameter fit, but D-030 later consulted it once when choosing the Asr convention. The project therefore reports 2027 as forward validation — not a blind or untouched final test — and the current v2.1 results are tabulated in `reports/reverse-engineering.md` §8.5.

**Dhuhr at 97.81 % is the ceiling, not a weakness.** Dhuhr is solar noon, and it is the one prayer the model reproduces almost perfectly in the archive too (94.7 %, §12). Its high value confirms the DST window and the 12-hour-clock handling are both correct: get either wrong and Dhuhr collapses.

**The residual is rounding noise, established by direct test.** The obvious alternative explanation for a large `+1` shoulder is a truncation convention — that the Authority floors where we round, which would shift values systematically. `scripts/pdf685_rounding.mjs` tested this on the 20 best-agreeing blocks (n = 7,298 per prayer), scoring raw floor / round / ceil against the printed minute:

| Prayer | floor % | round % | ceil % |
|---|---|---|---|
| Fajr | 53.36 | **77.64** | 46.29 |
| Sunrise | 54.52 | **82.64** | 45.44 |
| Dhuhr | 49.10 | **97.74** | 50.89 |
| Asr | 49.11 | **87.85** | 50.63 |
| Maghrib | 44.90 | **82.93** | 54.89 |
| Isha | 47.11 | **78.42** | 52.34 |

Floor and ceil both land near 50 % — a coin flip — while round lands at the same figures the model already produces. **The Authority rounds to the nearest minute; there is no truncation convention and nothing to correct.** Mean residual (table − rounded raw) is Fajr −0.031, Sunrise −0.042, Dhuhr +0.011, Asr +0.011, Maghrib +0.060, Isha +0.035 minutes — all effectively zero. The `+1` shoulder is ordinary rounding noise, and 15.09 % of values landing one minute off is what a difference of a few seconds around the half-minute boundary produces.

**Historical interpretation of the old model's Maghrib residual — superseded by D-027.** In this pre-v2.1 experiment, Maghrib's +0.060 min was the largest mean residual and was linked to the old §9 reading of an approximately eight-second Maghrib/Isha skew. The original write-up compared it with a 1–3 minute precaution mentioned by praytimes.org; that was a speculative explanation of an obsolete model residual, not evidence that ESA adopted such a precaution. The corrected v2.1 audit found Maghrib −0.0085 min and Isha +0.0004 min across 696,894 values, and D-027 withdrew the constant afternoon-bias interpretation (FINDINGS §§12.16–12.17; `reports/reverse-engineering.md` §8.5).

### 19.8 The three blocks the model could not place — and what they turned out to be

Three blocks failed to assign under the model. They were then solved individually by fitting **coordinates back out of their own numbers** (`scripts/pdf685_solve2d.mjs`: for each candidate latitude, longitude is solved in closed form because every prayer shifts −4 minutes per +1° east; latitude is then swept 22–33 N in 0.05° steps).

The interpretation rule, stated once so the tables below can be read at a glance: **83–88 % exact with 100 % within ±1 min = a healthy computation at that location.** Below 60 % exact = not computed there at all.

**الحمام — a verbatim copy of Fayoum's row.**

| coordinates used | exact % | within ±1 min % | mean |
|---|---|---|---|
| its own site (29.393 E, 30.827 N) | 1.7 | 4.9 | −5.78 |
| **الفـيــوم** (30.841 E, 29.277 N) | **82.5** | **100.0** | +0.05 |
| 2-D free solve | → (30.83, 29.30), 2.8 km from Fayoum | 84.0 | 100.0 | — |

And decisively: **365 of 365 days in الحمام's block are byte-identical to الفيوم's.** This is not a coordinate error; an entire city row was duplicated and relabelled.

**طابا — correct latitude, wrong longitude by 3.44° (13.8 minutes).**

| coordinates used | exact % | within ±1 min % | mean |
|---|---|---|---|
| its own site (34.393 E, 29.466 N) | **0.0** | **0.0** | +13.77 |
| **30.95 E, Taba's own latitude 29.47 N** | **85.2** | **100.0** | −0.01 |
| Fayoum's coordinates outright | 52.6 | 98.2 | −0.44 |

Taba sits at 34.39 E; the row behaves exactly as if it were at **30.95 E**, which is Fayoum's meridian. The latitude is Taba's own. This is why طابا is *not* a byte-clone of Fayoum (only 52.6 % exact when forced) — **it is a correct computation at the wrong longitude.** The 3.44° = 13.8 min displacement also explains, exactly, the +13.86 min residual an earlier subsampled pass reported. One cell got the wrong number pasted into it.

**بلطيم — a corrupted coordinate pair, partly consistent with a longitude/latitude swap.**

Fitted site: 31.095 E, 31.351 N.

| hypothesis | lon | lat | exact % | within ±1 min % | mean |
|---|---|---|---|---|---|
| own site (correct) | 31.09 | 31.35 | 2.0 | 31.5 | −1.79 |
| full transposition lat↔lon | 31.35 | 31.09 | 25.2 | 99.1 | −0.76 |
| **latitude cell received its own longitude (31.10)** | **31.54** | **31.09** | **83.6** | **100.0** | −0.00 |
| 2-D free solution | 31.54 | 31.10 | 83.5 | 100.0 | −0.00 |
| المنصورة | 31.39 | 31.02 | 40.4 | 99.7 | −0.60 |
| الحامول | 31.15 | 31.29 | 2.1 | 44.5 | −1.56 |
| دميـاط | 31.82 | 31.40 | 17.9 | 71.8 | +1.12 |

So بلطيم's row was computed at **lat 31.10, lon 31.54** — its latitude cell holds approximately its own *longitude* value, and it is ~0.44° too far east. A clean swap alone explains only 25 % exact, so this is a **partial corruption**, not a tidy transposition. (دميـاط's positive mean of +1.12 with only 17.9 % exact is a different-shaped mismatch, not a fit — a reminder that a near-zero mean is not by itself evidence of a match.)

**All three are defects in the Authority's own computation, not in the leak — and this was verified, not assumed.** The direct comparison of §19.4 puts each of these three blocks at **100.00 % agreement between the leaked table and the Authority's live 2027 page**, so the wrong numbers were published by the Authority itself. Checking the live calendar internals confirms it: for 2027, **الحمام and الفيوم are identical in all 2,190 values**; in 2022, 2024, 2025 and 2026 they agree on under 8 % of values, so the duplication happened while the 2027 table was assembled. (2023 shows 77.58 % agreement, which is the degraded year described in §12, not a copy.) The leak is faithful; the copy-paste is upstream.

This changes what these three blocks mean. They are not evidence that a spreadsheet was sloppily transcribed on the way to a journalist. They are evidence that **the Authority's annual table is assembled by hand in a spreadsheet**, that at least one city row can be duplicated wholesale, and that a wrong longitude and a swapped coordinate can survive into a published season undetected. Anyone who uses the Authority's annual table for scheduling should know that a specific subset of its cities is computed at the wrong place.

### 19.9 What this settles, and what it does not

**Settled:**

1. **The leaked table is the Authority's 2027 calendar.** 157,314 of 157,320 values identical to the Authority's own live publication, at exact-minute resolution, across 73 cities and all 365 days, with the six exceptions confined to a single polluted row (§19.4). **Confirmed a second time by an independent route:** a separate conversion of the PDF, built by different hands from the same workbook, scores **170,820 of 170,820 values identical against the live 2027 harvest** — 78 of 78 cities, 365 days each, all six prayers at 100.00 %, zero disagreements of any size. The judge re-scored that comparison from the committed artefacts in an independent implementation and reproduced it exactly. Two conversions, two harvests, one answer.
2. **The method in §6 and §12 is the Authority's method, not an artefact of its website.** A model fitted only to 2022–2026 reproduces the same calendar at **84.91 % exact and 99.99 % within one minute** across 150,636 values (§19.7) — and since the calendar is now known to be authoritative, that figure is a measurement of our reconstruction's precision, not of the table's quality.
3. **The Authority rounds to the nearest minute.** Floor and ceil are both coin-flips (§19.7).
4. **Egyptian civil time is used, with DST**, on the window implied independently by the data (§19.3).
5. **The Authority's annual table contains clerical defects that reach the public.** الحمام is a duplicate of الفيوم, طابا is computed on Fayoum's meridian, and بلطيم carries a corrupted coordinate pair — all three confirmed present in the Authority's own published 2027 output (§19.8).
6. **The daily grid and the Ramadan grid contradict each other inside the same document, and the contradiction is the Authority's.** For طابا, الحمام and مرسى مطروح the daily block and the Ramadan 1448 block differ on **174 of 174 values** (max 16, 8 and 12 minutes). The PDF is not at fault here: all three daily blocks are exactly what the live site serves today, 0 rows differing of 365 each. So the Authority publishes two different answers for the same city. **Which page is right is now settled per city (§19.11): the imsakiyya for طابا and الحمام, the daily grid for مرسى مطروح — no single page is sound for all three, and the cause is not a method disagreement but two digit-identical row substitutions plus one longitude-only error.**

**Not settled, and must not be claimed:**

1. **That the Authority *published* this PDF.** The numbers are the Authority's; the document is an Excel-2019 export converted by iLovePDF, with no letterhead, a personal first name in the author field, and an upload six minutes before the article ran. It is the Authority's working spreadsheet, passed along rather than published (§19.1).
2. **That the PDF adds anything to the Authority's published calendar.** It does not: the daily grid, the city list and every value are already on the website. What it adds is the **Ramadan imsakiyya** (pp. 731–811) and the **Eid times** (pp. 812–814), which the daily page does not carry — and those are the parts worth archiving.
3. **Anything about 2028 and beyond.** This is one year, and it says nothing about whether the parameters drift.

**One test remains worth running when it becomes possible:** whether the Authority's *printed* calendar differs from its website in the same three defective cities. If the printed book uses correct coordinates while the website does not, then the defect is in the web pipeline rather than in the underlying computation — and that would be worth telling them. §19.11 shows the 1448 imsakiyya has now settled the daily-versus-Ramadan contradiction for two of the three cities, and predicts what the printed booklet will say for the third.

**A note on why two routes were worth the trouble.** A single 100 % is a claim about a comparison. Two independent conversions agreeing to 170,820 values is a claim about the document. It also leaves the archive holding two separately built copies of 2027, which makes staleness detectable: if the live site ever moves away from that pair, both copies disagree with it at once.

### 19.10 The same calendar, rebuilt and shipped

If the model is right, it should be able to **produce** the year rather than merely score it. `scripts/gen_2027_cairo.mjs` does exactly that: it takes Cairo's fitted coordinates, the two angles, the Shafi Asr relation and the per-prayer rounding bias, and emits all 365 days of 2027 with no reference to the leaked table. The Egyptian summer-time window is derived from the calendar rather than written in — the last Friday of April to the last Thursday of October — so the generator works for any year.

The output ships in three forms, all in `data/`:

| File | Contents |
|---|---|
| `esa_2027_cairo.xlsx` | six sheets: 24-hour table, 12-hour table, a flat one-row-per-prayer diary, a side-by-side comparison against the Authority's table with per-value differences colour-coded, and a method/accuracy sheet |
| `esa_2027_cairo.sql` | portable SQL: two tables (`esa_prayer_times_2027_cairo`, `cairo_2027_vs_pdf`) plus a view joining them, 365 rows each, no dialect-specific syntax |
| `esa_2027_cairo.json` | machine-readable, with the method parameters recorded alongside the data |

Scored against the Authority's Cairo block — 2,190 values, one year, six prayers:

```
exact minute      1,843 / 2,190 = 84.16 %
within 1 minute   2,190 / 2,190 = 100.00 %
days matching on all six prayers: 129 of 365
largest difference anywhere: 1 minute
```

Per prayer: Fajr 78.63 %, Sunrise 86.58 %, Dhuhr **97.81 %**, Asr 86.30 %, Maghrib 81.10 %, Isha 74.52 % — every one at 100.00 % within a minute, and every mean offset inside ±0.08 minutes. Those figures are indistinguishable from the 72-city model result in §19.7, which is the point: Cairo is not a special case, and the generator contains no city-specific tuning beyond the coordinates themselves.

**The imsakiyya also checks out forward.** The 29 Ramadan days in the table (8 Feb – 8 Mar) score **80.46 % exact / 100.00 % within a minute** against the same model, and the two derived times reproduce exactly what the file itself asserts: `imsak = fajr − 20` and `suhoor = imsak − 120`, with no exception in 174 Cairo values. Sunrise and Maghrib, which are pure geometry, come out at 96.55 % exact there — better than in the annual grid, because a 29-day window contains no equinox.

**A user of these deliverables should prefer the Authority's own numbers to ours.** The Authority published 2027; this generator is not a substitute for it but a proof that the method is understood, and a means of computing years the Authority has not yet issued. Where the two differ by a minute, the Authority's minute is the right one.

### 19.11 Which page is right — the daily grid versus the Ramadan grid (2026-12-18)

§19.9 item 6 left the daily-versus-Ramadan contradiction open, because the archive holds no second Ramadan table to arbitrate with. It can be arbitrated after all, and not by another table: by asking **which of the two pages could have been computed at all**. Fitting a model to each city's printed times and recovering the position implied by those times separates a wrong *method* from a wrong *input*.

| city | daily grid implies | Ramadan grid implies | reference position | verdict |
|---|---|---|---|---|
| طابا | 29.464 N, 30.944 E — **334 km** off | 28.837 N, 34.933 E — 87 km off | 29.466 N, 34.393 E | **Ramadan grid is the sound side** |
| الحمام | 29.282 N, 30.823 E — **220 km** off | 30.183 N, 29.430 E — 72 km off | 30.827 N, 29.393 E | **Ramadan grid is the sound side** |
| مرسى مطروح | 31.374 N, 27.243 E — **0.9 km** off | 30.590 N, 30.004 E — **277 km** off | 31.38 N, 27.25 E | **daily grid is the sound side** |

So the answer is not "one of the Authority's pages is wrong". **Neither page is sound for all three cities**, and the two failures have entirely different causes.

**Two of the three are not computations at all — they are copied rows.** الحمام's entire daily block is **الفيوم's block, digit for digit**: all **365** shared dates, **365 identical**, **0 differing**, printed on pages 478–483 against الفيوم's 66–71. The position it implies sits **1.8 km** from the Authority's own الفيوم entry, which is what you would expect from a row pasted at a city whose coordinates are 1.8 km from the source city's. Likewise مرسى مطروح's Ramadan row is **الاسكندرية's row**: 29 days × 8 columns digit-identical, pages 735–736 against 732–733. طابا is the exception — its daily row carries its **own** latitude (29.464 against 29.466, agreement to 0.002°) with the **longitude** wrong (30.944 instead of 34.393), and it differs from الفيوم on 363 of 365 days, so it is a genuine computation at a wrong point, not a copy.

**A model-free confirmation, and it is the strongest part of the argument.** If the two grids differ by a *position*, the gap should be constant across every prayer, because longitude shifts all five times by the same number of minutes. If they differ by a *method*, the gap would vary prayer by prayer. Measured directly as Ramadan-grid minus daily-grid:

| city | Fajr | Sunrise | Dhuhr | Asr | Maghrib | spread |
|---|---|---|---|---|---|---|
| طابا | −15.72 | −15.69 | −15.62 | −15.76 | −15.86 | **0.24** |
| مرسى مطروح | −10.86 | −11.03 | −10.93 | −10.72 | −10.83 | **0.31** |

A gap constant to a quarter of a minute across five prayers with utterly different geometry is a **longitude**, not a method. 15.7 minutes ÷ 4 minutes per degree = 3.9°, which is the 3.45° position separation plus rounding.

**A control that rules out the obvious objection.** A 29-day window is short, and fitting anything to 29 days inflates the parameters — the Ramadan grid fits Fajr at 19.61–19.63° and a horizon of −0.98 to −1.00°. That looks like a defect until the same 29 dates of the **daily** table are run through the identical free fit, which inflates them identically (Fajr 19.70–19.75°, horizon −1.15 to −1.22°, rms 0.29). The inflation is a property of the window, not of the Ramadan table, and the comparison is therefore fair.

**The same fit applied to all 78 cities** shows how unusual the outliers are: the **median city sits 1.20 km** from its own reference position, and only **four of 78** land more than 25 km away — طابا 333.9 km, الحمام 220.1 km, حلايب 66.9 km (a fit that hits the longitude bound and should not be trusted), بلطيم 52.4 km. For context, Cairo 2027 fits at 0.71 min rms against Cairo 2025's 0.98 — the same engine, not a degraded one.

**Three predictions, offered so the finding can be wrong:**

1. The Authority's **printed 1448 booklet** will print مرسى مطروح's Ramadan row with Alexandria's digits.
2. The **2028** daily pages will move طابا about **+14 minutes** and الحمام about **+6 minutes**, and will not move مرسى مطروح.
3. The Ramadan block will **not** be corrected as a whole; the two copied rows will be fixed individually or not at all.

**One concession that belongs next to the earlier result.** This is the sharpest statement yet of why §19.4's 100 % needed the word *fidelity*. A digit-identical row substitution is indistinguishable, value by value, from a correct row — which is exactly why two independent conversions agreed to 170,820 values and still could not have detected it. **Agreement measures transcription, not correctness.** That is not a weakness in the leak finding; it is the reason a second kind of test was needed, and the reason every future harvest should run one: sort each city's series and look for exact duplicate runs. None of this changes the 2027 tables already shipped, which are Cairo's and Cairo is not one of the four outliers. And it is not confined to 2027: **§19.12 finds the same row substitution in Q4 2023 and Q4 2024** for كاترين ≡ الطور.


### 19.12 Whole-row substitution recurs — four spans in three city-pairs (2026-12-18)

§19.11 found two copied rows in the 2027 workbook and the 1448 imsakiyya. ARENA-007
asked the obvious next question — is this a 2027 accident or a recurring defect — and
tested it across the whole archive: **15,330 city-pairs** over 2022–2027 (2022: one
city, zero pairs; 2023: 81 cities, 3,240 pairs; 2024: 79, 3,081; 2025–2027: 78 cities,
3,003 each).

**The whole-year comparison is not enough.** Comparing every pair over all common dates
finds exactly **one** exact duplicate — الحمام ≡ الفيوم, 2027 — and 29 pairs agreeing
within ±1 min. But a **run-length scan** finds two more whole-row copies that a
whole-year test cannot see, because they cover only a quarter of the year:

| # | pair | span | shared dates | identical |
|---|---|---|---|---|
| 1 | الحمام ≡ الفيوم | 2027 full year | 365 | 365 |
| 2 | مرسى مطروح ≡ الاسكندرية | Ramadan 1448 (printed) | 29 | 29 |
| 3 | كاترين ≡ الطور | 2023-10-01 → 2023-12-31 | 92 | 92 |
| 4 | كاترين ≡ الطور | 2024-10-02 → 2024-12-31 | 91 | 91 |

**Four row-spans in three distinct city-pairs across two products.** The run-length
detector is the cheap permanent QA recipe: sort each city's dates and report the
longest run of consecutive shared dates on which two cities' six-tuples agree.

**Why كاترين ≡ الطور is a copy and not shared geometry.** The two fitted positions are
**47.4 km** apart. Running the model at each position shows the strip carries الطور's
times: in 2023 the 5-prayer RMS is 0.616 at الطور's own position against 1.213 at
كاترين's; for كاترين the same values reverse (1.213 at own, 0.616 at الطور). In 2024
it is 0.564 vs 1.129. And two points 47.4 km apart round to the same minute on all six
prayers **zero days per year**, with a maximum Oct–Dec difference of 1.93 min —
yet the Authority published identical values for 92 and 91 consecutive days.

**Innocent pairs, ruled out by the same model.** العاشر من رمضان ≡ بدر are 19.6 km apart
and their model predictions agree to the same rounded minute on 261 days per year
(max 0.45 min Oct–Dec); المحلة الكبري ≡ كفر الشيخ are 14.4 km apart with 291 such days
(max 0.37). Their longest observed runs are 11 and 13 days and are a resolution limit,
not a copy. The 29 ±1-min pairs have separations 9.0 / median 18.7 / max 46.5 km; the
maximum is المنصورة ≡ بلطيم — 365/365 within 1 min, 359 of them exactly 1 min apart,
only 6 exact (re-verified here) — a coordinate displacement, consistent with §19.11's
بلطيم outlier at 52.4 km from its own position. That is a third defect class.

**The raw pages confirm the Authority served both rows.** `data/raw/esa/2023-10-15.html.gz`
and `2024-10-15.html.gz` contain both labelled rows (الطـــور and كاترين) with identical
times and the same fetch metadata, so the duplication is not a harvest artefact.
Checking the boundaries in the same saved pages gives exactly the run-length dates:
**2023-09-30 distinct → 2023-10-01 identical → 2024-01-01 distinct**, and
**2024-10-01 distinct by one minute in Asr → 2024-10-02 identical → 2025-01-01
distinct**. Both windows are Q4 and end on 31 December — the mechanism is
undetermined, and the card says so. The values returned to each city's own position in
2025 (no long run for the pair that year).

**Boundary, scope and mechanism (ARENA-008, 2026-12-18).** A pair-year scan of all **15,330 city-pair-years** (pairs with ≥300 shared dates) finds **36 runs of ≥5 identical days**: **4 copies**, 31 collisions and 1 close-pair. The four copies are the 2027 الحمام ≡ الفيوم run (365 d), the two Q4 كاترين ≡ الطور runs (92 d and 91 d) and a **9-day run 2023-06-07 → 2023-06-15** (total **557 city-days**). The Q4 copy switches all six columns together: 2023-09-30 is 0/6 identical → 2023-10-01 6/6; 2024-10-01 5/6 → 2024-10-02 6/6 (the 10-01 5/6 also occurs on 9 other 2024 days, so it is ordinary rounding). The June 2023 run begins the day after a single-day **+16 min Maghrib error in الطور on 2023-06-06** (one row of the national 2023-06-06 Maghrib-band defect, §12.12) and ends when كاترين's Fajr and Sunrise drop 3 minutes on 06-16 while الطور's do not. **No table-wide regeneration:** at the copy boundaries the number of cities with a ≥1 min sunrise discontinuity is **0/81** (2023-10-01), **0/79** (2024-10-02) and **0/81** (2023-06-07), while the same detector recovers the May 2023 (19/81) and May 2024 (11/79) regression clusters. The copy is confined to one row; per-row state, quarter-batch row-fill and seasonal lookup fallback remain undecided. **The archive cannot date generation:** all 2023–2024 pages were fetched in the single 2026-12-07 run (731 distinct fetch timestamps for the pair, 15:26:07 → 17:14:37 Z), `data/raw/esa/` is the untracked re-fetchable cache in the owner's working tree, and the `hijri` column is frozen for those years (§17.5). ARENA-008 scored **11/12, promoted with corrections**: its own script prints a collision base rate of **25.1%** where the prose says 35.5%, 2024 has **9** other 5/6 days (not 10), the non-copy long runs are **32 = 31 collisions + 1 close-pair** (not 31), the 233 ever-identical figure is **pair-years over 92 distinct pairs** (not 233 pairs), and `data/raw/esa/` is present (untracked) though the JSON hardcodes `raw_dir_present: false`. Its headline boundary, scope and negative regeneration results stand. **D-011** records the required copy-report format.

**The copy was already being served: external brackets (ARENA-009, 2026-12-19).** A sweep of the Internet Archive's captures of `praytimes.aspx` finds **52 exact-URL CDX captures** (a 53rd carries `?utm_source=chatgpt.com`), of which **50 parse** into a city/time table; two are empty pages (2026-09-30, 2026-10-30), and 2023-07-13 first returned a "Temporarily Offline" notice before a retry. **Six of six captures whose rendered date falls inside a Q4 copy window are digit-identical for كاترين ≡ الطور, and 0 of 44 outside any window are identical.** The captures bracket the service:

| edge | before | after | bracket |
|---|---|---|---|
| 2023 Q4 onset (export 2023-10-01) | 2023-07-13 distinct | 2023-12-06 identical | 146 days, contains 10-01 |
| 2024 onset (export 2024-10-02) | 2024-09-26 distinct | 2024-10-07 identical | **11 days**, contains 10-02 |
| 2024 → 2025 stop (export 2025-01-01) | 2024-12-16 identical | 2025-01-08 distinct | **23 days**, contains 01-01 |

The 2023-12-06 capture (82 data rows: 81 cities plus a duplicated الطور row; «ديرب نجم» printed «ديارب نجم», whose values equal the export row) is an Authority-served witness for the pair, and 44 of 44 comparable captures agree with the export on every matched row of their rendered date (2022 is excluded because the export has only منوف full-year; 2022-04-04 is the one comparable date and agrees). The page carried 8 cells through 2024-01-28 and 9 from 2024-05-24, when a Hijri column was added. What this dates is **service, not authorship**; the crawler only captured the page's default date, so the archive cannot be asked for 2023-10-01 or 2024-10-02, and those brackets are consistency checks on the export. ARENA-009 scored **11/12, promoted with corrections** (its "82 of 82" wording, hardcoded "all 80 rows" print, and "four days" slip are corrected to the script's units; the script needs UTF-8 mode to run on Windows; D-016). The archived 2024–2025 pages also show computed data-date Hijri, qualifying §17.5's frozen-default wording by serving time; see §17.5.

**What this does not change.** The 2027 Cairo deliverables are unaffected. The finding
sharpens §19.11 from a 2027 workbook defect into a **class** with a detector, and adds
2023–2024 to the list of years whose printed rows contain copied city blocks.

---

## 20. The sources behind the "does anyone match Egypt?" question

### 20.1 Why this section exists

Everything above rests on one archive of one website. A fair reader is entitled to ask a different question: *is the Egyptian General Authority of Survey doing something unusual, or is it just one of many bodies computing the same prayers the same way, and everybody else is simply sloppy?*

There are four public sources that are routinely cited as the answer to that question. This section reads each one, states what it actually says, and states what it cannot support. They are: the International Astronomical Center's article on prayer-time calculation (`astronomycenter.net`), the PrayTimes.org method table (`praytimes.org`), a 2017 peer-reviewed-format paper (`sources/literature/2017-mohamoud.pdf`), and the IAC's own public calculator (`salatcalendar.com`). A fifth, the IAC's own Windows program, is measured value-for-value in §20.6.

The short answer, stated up front, is that **all four agree on the number 19.5° / 17.5°, and none of them reproduces the Authority's output.** The angle is not a secret and never was. What is not published anywhere is the per-city coordinate table and the rounding — and those are what actually determine the minute.

### 20.2 astronomycenter.net — the International Astronomical Center

**Who is behind it.** `astronomycenter.net` is the site of the **International Astronomical Center (IAC)**, مركز الفلك الدولي, a UAE-based organisation. The page is a Milonic-menu FrontPage-era build: page copyright 2007, article dated 2001, footer `Copyrights reserved IAC © 1998-2026`. It is not a blog; it is an institution that runs crescent-observation campaigns.

**Who wrote the article.** **محمد شوكت عودة (Mohammad Shawkat Odeh)**. His own bio line at the foot of the article states that he heads the **ICOP** crescent-observation project, heads the crescent-observation and prayer-times committee of the **Jordanian Astronomical Society**, is a founding member of the **Arab Union for Astronomy and Space Sciences**, and sits on the official crescent-confirmation committees of **Jordan and the UAE**. This is a person whose job is the thing we are reverse-engineering. He is a competent, credentialed witness — not an anonymous forum post.

**The sentence that matters.** In a section arguing about which depression angle is religiously correct, he writes:

> «وفي مصر على سبيل المثال فهم يعتمدون الزاوية 19.5º للفجر و17.5º للعشاء، ولكن لا يوجد حتى الآن بحث علمي حقيقي يبين أن بداية وقت صلاتي الفجر والعشاء يحين عندما تكون قيمة الزاوية غير 18º. فالزاوية 18º قد تم الحصول عليها بعد دراسة علمية دقيقة.»

*"In Egypt, for example, they adopt 19.5° for Fajr and 17.5° for Isha — but no real scientific study yet shows that the start of Fajr and Isha occurs at any angle other than 18°; the 18° figure was obtained through a precise scientific study."*

That single sentence does two things at once, and both belong in this report:

1. **It independently confirms our inversion.** An outside, credentialed astronomer names Egypt's convention as **19.5° / 17.5°**. We derived those numbers from ESA's own times without seeing this article; he states them from institutional knowledge. The agreement is not a coincidence and it is not something we retro-fitted.
2. **It is an explicit outside criticism of the Authority.** He is saying, politely, that no published study justifies 19.5/17.5 at all, and that 18/18 is the only angle with a scientific basis. So the Egyptian convention is well known *and* widely regarded as unjustified. Our report should not pretend the second half does not exist.

**What IAC's own method is.** The article lays out a complete calculation, and it is **not** Egypt's: a universal **18° / 18°**, sunrise and sunset at a zenith angle of **90.83333°** (that is 90°, plus a 16-arcminute solar semidiameter, plus 34.16 arcminutes of refraction, minus 0.0024° of parallax), and Asr via the standard shadow relation with a **refraction correction added to the Asr zenith angle** — a distinct Asr variant that neither ESA nor most apps use. Dhuhr is given as `12 + longitude difference − equation of time`, with longitude taken east-negative. It recommends **iterating**: evaluate the declination at local noon, then re-evaluate it at each prayer time, rather than using noon's declination throughout. Appendix 1 is a table of time-zone central meridians; Appendix 2 is an equation-of-time and declination table for the year 2000. Its references are Meeus's *Astronomical Algorithms* (1991), Ilyas (1989), the *Explanatory Supplement*, and a personal communication from Schaefer.

The article also handles **elevation**, which ESA does not: it gives a formula with three categories and notes that at 1000 m the horizon zenith angle becomes 91.948°.

**What it explicitly does not give us.** There is **no rounding rule anywhere in the article**, and **no claim to reproduce any authority's published table**. On the contrary, its advice for a city is to compute Fajr and sunrise at the city's **east edge** and everything else at the **west edge** — the exact opposite of ESA's practice of publishing one coordinate pair per city. The article ends by calling for studies to settle the 18°-versus-other question, which is an admission that the question is open in the literature.

### 20.3 praytimes.org — the convention census

PrayTimes.org (`https://praytimes.org/docs/methods`, DokuWiki, © 2007-2026) is the single most-copied prayer-time parameter table in the world; nearly every app's "method" dropdown is a paraphrase of it. Its method table reads, verbatim:

| Method | Abbr. | Region Used |
|---|---|---|
| Egyptian General Authority of Survey | Egypt | Africa, Syria, Lebanon, Malaysia |

and its parameters table:

| Method | Fajr Angle | Isha | Maghrib | Midnight |
|---|---|---|---|---|
| Egypt | 19.5° | 17.5° | = *Senset* | mid Sunset to Sunrise |

(The page's own typo, `Senset` for `Sunset`, is preserved above because it is a useful fingerprint: it tells you that every downstream table containing "Senset" was copied from here.)

That is the entire Egypt entry. It gives **no coordinates, no city list, no elevation, no rounding rule, no correction table, and no accuracy claim**. It is a statement of *convention*, not of *output*. It is also, notice, a **regional default**: the same "Egyptian" method is assigned to "Africa, Syria, Lebanon, Malaysia" — a category, not a reproduction of any one country's arithmetic.

### 20.4 `mohamoud_2017.pdf` — an academic citation of the same table

The file in `sources/` is:

- **Mohamoud A. Mohamoud**, Himilo Institute for Research and Development, Garowe, Puntland, Somalia
- *"Tracing the Shadow: Mathematical Calculation of Prayer Times Using Spherical Trigonometry"*
- *Middle-East Journal of Scientific Research* **25 (8): 1650-1663, 2017**, ISSN 1990-9233, IDOSI Publications
- DOI `10.5829/idosi.mejsr.2017.1650.1663`

The PDF is defective in the same way `685.pdf` is: the extractor turns degree signs into `?` and loses assorted symbols, which is why the file looks damaged when opened. The text is nevertheless complete. (One genuine defect worth noting: the running header says pages 1650-1663, but the page numbers printed inside the paper are 1656, 1658, 1662 — the paper's own pagination is inconsistent.)

**What it studies.** Spherical trigonometry from first principles, with case studies of **East African capitals** — Nairobi, Mogadishu, Addis Ababa, Djibouti — plus **Mecca as a benchmark**. It contains **no Egyptian data at all**. Its claimed novelty is visualising the relative zenith shadow height for every Julian day of the year, as a prerequisite for fixing the end of Zuhr and the start of Asr. It uses `θ = 90 + 18 = 108°` for Fajr/Isha and `90.83333°` for sunrise/sunset (16′ semidiameter + 34.16′ refraction, the same horizon as IAC).

**The one Egypt-relevant artefact** is its Table 1.0, "Depression angles used by different institutions for Isha'a and Fajr":

| Institution | Fajr | Isha'a |
|---|---|---|
| Muslim World League | 18 | 17 |
| Islamic Society of Northern America (ISNA) | 15 | 15 |
| **Egyptian General Authority of Survey** | **19.5** | **17.5** |
| Umm Al-Qura University, Mecca | 18.5 | 90 min after Maghrib or 120 min in Ramadan |
| University of Islamic Science, Karachi | 18 | 18 |
| Institute of Geophysics, University of Tehran | 17.5 | Not explicitly defined |
| Shi'a Ithna-Asharia, Leva Research Institute, Qum | 16 | 14 |

**What it supports, and what it does not.** It is a **third citation of 19.5 / 17.5**, published in 2017, in a paper with no stake in Egypt — parameter corroboration, fourteen years before this report was written. But look at the table next to PrayTimes' table: identical ISNA 15/15, identical MWL 18/17, identical Karachi 18/18, identical Qum 16/14. These are **not independent witnesses**; they are one convention census quoting itself. The honest reading, which §20.6 states, is that three sources repeating one table is one source, not three.

It states **no rounding rule**, compares **no ESA data**, and makes **no claim to match**. Egypt is not studied. It is a parameter citation and nothing more.

### 20.5 salatcalendar.com — the IAC's own calculator, measured

This is the most useful of the four, and it is the one that can be answered with numbers rather than quotes.

`salatcalendar.com` (تقويم الصلاة) is the **International Astronomical Center's consumer prayer-time site** — its `og:description` reads "Prayer Times by IAC" — co-branded on every printed table with an Islamic-affairs authority logo. It is built on CodeIgniter, and it computes each city from a single coordinate pair **plus an elevation term**. It is therefore the closest thing that exists to "an IAC answer to the ESA question".

Under every table it prints its own parameters. A representative footer, verbatim:

> `*الموقع - مصر، القاهرة الجديدة - طول: 31:28:11 E، عرض: 30:1:48 N - ارتفاع: 402.5 م - المنطقة الزمنية: Africa/Cairo - التوقيت الصيفي : تلقائي`
> `*طريقة الحساب - طريقة الحساب : تلقائي - زاوية الفجر: تلقائي - زاوية العشاء: تلقائي - تأثير الارتفاع : تلقائي - مذهب العصر:تلقائي - إضافة دقائق: تلقائي - الانكسار: قياسي`

So it publishes coordinates to the second, an elevation in metres, the time zone, and "automatic" DST — and then hides every angle behind the word **`تلقائي` ("automatic")**. Even a site that discloses almost everything does not disclose its depression angles. That is itself a finding worth recording: the angles are treated as uninteresting, which is exactly why they are repeated so casually and so unreliably.

**(A discrepancy in the site's own sources.** The footer prose above says the elevation is **402.5 m**, while the site's own session cookie for the same city carries `"Altitude":"302.5"`. Both figures are the site's. We quote it as "the site's stated elevation (302.5 m in its session data, 402.5 m in its printed footer)" and do not adjudicate between them.)

**The measurement.** The site has an unauthenticated JSON endpoint that returns a full date range as an HTML table (`POST index.php/app/get_period` with `from`/`to`), and a location setter (`POST index.php/app/set_location`) that snaps a submitted coordinate onto IAC's own city record and echoes that record back — including IAC's canonical latitude, longitude and elevation. Using ESA's own inverted per-city coordinates (§8.7) as the input, we can therefore ask IAC for its table for the same city and score the two against each other directly.

Comparing 2026, 343 days (the archive ends 2026-12-09), 6 prayers, and only the cities where IAC accepted the coordinate and snapped it onto its own record:

| ESA city | IAC city id | IAC elevation (m) | days | exact % | within ±1 min % |
|---|---|---|---|---|---|
| القاهرة الجديدة (like for like) | 10751 | 302.5 | 343 | **54.03** | 66.67 |
| القاهرة (cross-city control) | 10751 | 302.5 | 343 | 21.09 | 66.67 |
| طنطا | 10710 | 9.0 | 343 | **64.33** | — |
| الفيوم | 10721 | 22.0 | 343 | **63.56** | — |
| قنا | 10728 | 75.0 | 343 | **63.31** | — |
| دمياط | 10715 | 2.0 | 343 | **63.07** | — |
| المنيا | 10732 | 45.0 | 343 | **62.88** | — |
| بني سويف | 10730 | 29.0 | 343 | **62.63** | — |
| المنصورة | 18014 | 6.0 | 343 | **62.39** | — |
| الزقازيق | 10717 | 10.5 | 343 | **62.20** | — |
| سوهاج | 10714 | 64.0 | 343 | **61.56** | — |
| السويس | 10708 | 14.0 | 343 | **59.28** | — |
| مطروح | 10729 | 8.0 | 343 | **58.36** | — |
| الغردقة | 20124 | 12.5 | 343 | **57.24** | — |

**No city reaches a match.** Exact agreement clusters at **54-64 %**, which is the same order as our own reconstruction's 80 % overall rate and nowhere near a reproduction. Ten further cities could not be scored because ESA's fitted coordinate was more than about a kilometre from any IAC record; those are excluded rather than reported as zeros.

**Why the residual exists — proven, not guessed.** We then ran *our* model, with IAC's own coordinates and its stated elevation, and scored it against IAC's table. With no elevation term the model reproduces IAC's Fajr, Dhuhr, Asr and Isha at 100 % within ±1 minute but its sunrise and sunset are systematically wrong. Adding the standard elevation dip — `dip = arccos(R / (R + h))`, about **0.644°** at 402.5 m — fixes them: sunrise goes from 0.00 % to 64.72 % exact, sunset from 0.00 % to 58.31 % exact, and the **whole table reaches 100.00 % within ±1 minute and 75.27 % exact**.

That is the decisive result of this section. **The entire difference between IAC and ESA is the elevation term and which point in a city each calls the centre — not the angle, not the Asr school, not the rounding.** Two organisations, both using 19.5° / 17.5°, both rounding to the nearest minute, disagree on 40 % of values purely because one subtracts a horizon dip for altitude and the other does not. It is the cleanest possible demonstration of the report's core thesis: the published *method* is not the *result*.

It also disposes of another assumption. IAC's 2001 article recommends **18° / 18°**; IAC's own calculator in 2026 runs **19.5° / 17.5°**. The institution that argued publicly that 18° is the only defensible angle does not itself use 18° in its product. Had it done so, the numbers would have moved much further: switching Cairo from 19.5° to 18° moves Fajr **+7.1 minutes later** on an ordinary day and **+9.5 minutes later** at the June solstice, and Isha **+2.4 to +3.1 minutes later**. That is the size of the disagreement the angle debate is actually about — it is seasonal, one-directional, and smaller than the elevation term.

### 20.6 Accurate Times 5.7 — the one source we can read the settings of

The IAC also ships a Windows program, **المواقيت الدقيقة (Accurate Times) 5.7**, by م. محمد عودة — the same author as the §20.2 article. Its calculator logic is exposed in `salatcalendar.com`, which §20.5 measured statistically. This subsection is different: the program prints its own settings, so its arithmetic can be reproduced from the interface rather than inferred from scores.

**What the program is, and what it is not.** It is the only source in this report whose parameters are readable rather than guessed — and that is its whole value here. It is **not** a reproduction of the Authority. Measured over its own full-year 2026 export against the Authority's Cairo block it agrees on **504 of 2,046 values (24.63 %)**, with **zero days** matching on all six prayers. It is a *comparator*, and the useful thing about a comparator with published settings is that the disagreement can be attributed instead of merely counted.

> **Correction, 2026-12-18.** Earlier text in this subsection described a single day as a **6-of-6 reproduction**. That description is withdrawn. The 2026-12-18 values it used (`05:12 06:44 11:52 14:40 16:59 18:21`) are **not** what the program's own annual export prints for that date, which is `05:14 06:45 11:52 14:41 17:01 18:22`. The day was a coincidence of rounding at a horizon setting that the same program, on 364 other days, does not hold. A single day cannot carry a claim about a model's structure; the annual export can, and does not support it.

**The settings, as printed by the program.** Cairo on **18/12/2026**, lat `30:03:25.0`, lon `31:13:22.0`, elevation **50 m**, zone 2.00, summer time 24/04→29/10, Fajr **19.5°**, Isha **17.5°**, refraction 34′ at 10 °C / 1010 mb, madhhab Standard, city diameter 0 km, all five per-prayer adjustment fields **0 min**, ΔT **75.7 s**.

That block of settings is itself a result. It is the first time this project has read the program's angle fields directly rather than inferring them, and it closes the `تلقائي` gap §20.5 had to work around: the program is not computing Egypt at 18°, it is computing Egypt at 19.5/17.5 with an **elevation term**.

**The measurement that replaces it.** `scripts/at_reproduce.mjs` reimplements the documented arithmetic — Meeus solar position, ΔT applied as specified, Asr at shadow factor 1, horizon `−0.8333° + 0.0293·√(elevation)` — and can be pointed at either a day or the exported year. Scored against the Authority's Cairo block, the program's own 365-day 2026 export gives:

| prayer | exact | signed offset (AT − ESA), min |
|---|---|---|
| Fajr | 0.00 % | +1 to +2 |
| Sunrise | 69.50 % | 0 to +1 |
| Dhuhr | 78.30 % | 0 to +1 |
| Asr | 0.00 % | +1 to +2 |
| Maghrib | 0.00 % | +2 to +3 |
| Isha | 0.00 % | +1 to +2 |
| **All** | **24.63 %** (504 / 2,046) | — |

The offsets are **strictly positive and tight**, and their monthly means are flat across all twelve months — Maghrib 2.33–2.74 min, Fajr 1.39–1.70 min. A seasonal or daylight-saving artefact would vary with the sun; this does not. It is a **constant per-prayer clock offset**, and the obvious reading is that the program deliberately runs slightly late (§16 records the same instinct in the 1975 "تمكين للوقت" margin, which was +5 min on Maghrib).

**Inverting the program's own year confirms that.** Fitting its printed minutes at its printed coordinates gives Fajr **−19.254°**, Isha **−17.746°**, sunrise horizon **−0.831°**, sunset horizon **−1.336°**, with a Dhuhr transit residual of **−0.015 min (sd 0.30)**. So the year is a clean model — not noise — and the best constant offsets that make this project's own arithmetic reproduce it are:

| prayer | best constant | exact under that offset |
|---|---|---|
| Fajr | **+1.27 min** | 343 / 365 (94.0 %) |
| Sunrise | 0.01 min | 329 / 365 (90.1 %) |
| Dhuhr | −0.02 min | 358 / 365 (98.1 %) |
| Asr | **+1.41 min** | 330 / 365 (90.4 %) |
| Maghrib | **+2.45 min** | 327 / 365 (89.6 %) |
| Isha | **+1.24 min** | 334 / 365 (91.5 %) |

Residual scatter is 0.29–0.32 min on every prayer — pure ±0.5-minute rounding noise around a flat offset. An **angle-versus-clock test** settles which it is: the recovered Fajr angle is −19.237° in winter and −19.285° in summer, a spread of −0.049°, which is within a hair of the 0.053° that a constant +1.27-minute clock shift predicts and miles from the 0.000° a constant angle shift would give. **The program applies a constant offset; it does not compute a different angle.**

**Why it still disagrees with the Authority on the horizontals.** Sunset inverts to −1.336° while sunrise inverts to −0.831° — asymmetric, which is what an elevation dip plus refraction looks like when only one limb is affected. The Authority applies no elevation term at all, which is why sunrise and maghrib are the two prayers where the 50 m dip can move a minute (§20.5 reached the same decomposition by scoring 343 days of `salatcalendar.com`).

**Verdict: settled negative — nothing in the visible settings is to be adopted.** With the settings fully readable, the question "does the program contain an astronomy setting the Authority uses and we do not?" now has a measured answer, and it is no. Fajr 19.5° and Isha 17.5° are identical to the recovered values; Asr is Standard, likewise; the per-prayer adjustment fields are all zero, so the residual is not an adjustment either. The disagreement is a **constant per-prayer clock offset** worth +1.2 to +2.5 minutes, which §12.13 does not produce and the 1975 "تمكين للوقت" precedent only partly explains. The one structural difference — the 50 m elevation term — is **ruled out in direction as well as magnitude**: a 50 m dip moves the horizon from −0.833° to −1.040°, which advances sunrise by about 1.1 minutes and *delays* Maghrib by about 1.1 minutes, while the program's Maghrib sits **+2.45 min late** relative to the Authority and its Sunrise only +0.01. The elevation term cannot produce a late Maghrib at all; the offset can. So the elevation field is present in the program and irrelevant to the comparison, and its presence must not be read as evidence that ESA uses one — §12.7 rules that out independently by horizon inversion (per-city spread 0.0067°). `scripts/at_dip_probe.mjs` is the probe that fixes the sign and size of that dip.

**A note on currency.** The program is version 5.7, released 2022-07-11, and is distributed as a Windows download whose export is a plain text file. Its *interface and distribution* are old. Its *ephemeris* is not: the ΔT it prints, 75.7 s for 2026-12-18 and 75.4 s in the annual export header, matches the Espenak–Meeus polynomial to 0.03 s (`t = y − 2000`, `62.92 + 0.32217t + 0.005589t²` gives 75.67 s). It computes with a current solar theory; it simply has no modern way out.

A companion export of **moon times** (365 rows of moonrise, transit and moonset) was also read. It contains **no crescent-visibility or conjunction output**, so it cannot speak to the Ramadan question the imsakiyya raises, and it is recorded here only so that the next reader does not go looking for it again.

**The settings were re-read from the interface, not inferred (2026-12-20).** Eight screenshots of the running program were audited against the numbers above and every field agrees: Fajr **19.5**, Isha **17.5**, madhhab **Standard**, all five per-prayer adjustment fields **0 min**, refraction **34′ at 10 °C / 1010 mb**, ΔT **75.7 s** (Espenak–Meeus to 0.03 s), elevation **50 m**, Cairo **30:03:25.0 N / 31:13:22.0 E**. Nothing in this subsection now rests on inversion where a printed field exists. The inversion results are kept because they are what shows how large each documented setting is *worth* — the ΔT agreement to 0.03 s is the reason the program's ephemeris can be treated as current despite its 2022 release.

**The one part of the program that is a genuinely open lead.** Under the same interface the program carries a **رؤية الهلال** (crescent-visibility) module: مرجعية الموقع (مركزي / سطحي), حسابات (مركز الأرض / موقع الراصد), معيار النجاح — one of *يبدو القمر* / *يوم الانقران* / *يومان بعد الانقران* / *وقت معين*, and an 18:00 time field. This is a different subject from prayer times, and it matters because of §16 and D-016: the Authority publishes **1,461 static Hijri dates through 2025** and **708 computed dates from 2026-01-01**, so the question "how does the Authority decide a month began" is live and unexamined. It is also measurable rather than speculative — the program prints **7 رجب 1448** for 2026-12-18 where the Authority prints **9 رجب 1448**, a two-day gap that proves the two implementations are independent and gives the criterion room to show itself. §20.7 and D-016 both keep this open; nothing here is adopted.

### 20.7 What the sources collectively prove

Read together, the sources settle one question and leave the other open.

**Settled — the numbers are public and unanimous.** PrayTimes, the IAC article, the IAC calculator, Mohamoud (2017), Bolbol (2015), and the IAC's signed 2015 statement all name **19.5° for Fajr and 17.5° for Isha** as the Egyptian convention. Our inversion recovered exactly those numbers from ESA's times alone, with no document in hand. Any claim that the Authority's method is secret or unknown is false. It has been in a software table since the 2000s.

**Not settled, and never was — that these six texts are six witnesses.** Unanimity is not the same as corroboration. Not one of them cites an ESA document, an ESA page, or a computation against ESA output; the Authority's own saved pages contain no parameter statement at all; Bolbol's validation table is arithmetically wrong in magnitude and sign on its sunset row and computes its worked example at 18° while its own table says 19.5°; and the Fajr angle was **19°, not 19.5°**, in the 1975 Egyptian text they cannot have read. So the honest description of 19.5/17.5 is: **measured from the archive, and repeated by a convention census that has a single origin nobody in it names.** The ledger entry for this is D-005 in `collab/judge/DECISIONS.md`, and it exists because a card was built specifically to test the independence assumption rather than accept it.

**Settled — none of them reproduces the Authority, and we can now say exactly why.** The strongest test is the IAC calculator, because it is the one source that publishes its coordinates, its elevation, and enough data to score. Against ESA it reaches 54-64 % exact. Against *our model of IAC* it reaches 100 % within a minute once elevation is applied. So the gap is (a) the elevation term ESA omits and (b) the choice of city point — two things that no published method table ever records. That is why "method = Egypt" in an app never means "matches Egypt".

**Still open — whether 19.5/17.5 is justified.** The IAC's own position is that it is not, and that 18° is the only angle with a scientific study behind it. This report takes no position on the religious question; what it can say is that the Authority computes consistently at 19.5/17.5, that this is a deliberate institutional choice rather than an accident, and that the choice predates the software that copied it — the 1975 Al-Azhar article in §16 records the then-convention as 19°/17.5°, so the modern values are the end of a documented evolution, not a modern invention.

**And what none of them provides** is the only thing that would actually settle the minute: the Authority's own per-city coordinate table. It exists inside ESA's arithmetic — we recovered 79 cities' worth by inversion (§8.7) — but it is not published by PrayTimes, not published by the IAC, not tabulated in the 2017 paper, and hidden behind `تلقائي` on salatcalendar.com. **The angle is public; the coordinates are not.** That single sentence is the answer to "does anyone match Egypt", and it is why this report had to be built by inversion from the Authority's own output rather than by reading a specification.

### 20.8 An independent third party scores the 2027 table (2026-12-18)

Everything in §20.7 was written from inside this project. A fair objection is that
the report grades its own work. This subsection records the one measurement that is
not ours: an outside reconstruction, **Mihrab Methods v1**, scored against the
Authority's 2027 calendar as this project extracted it, with **no refitting** and no
access to our corrections.

**The headline is that a third party beats our shipped generator.** On the same
target — Cairo, 2027, six prayers, 365 days — Mihrab reaches **2,151 of 2,190 =
98.22 %** exact, where `scripts/gen_2027_cairo.mjs` reaches **1,843 of 2,190 =
84.16 %** (§19.10). Across all 77 places the two share it reaches **157,925 of
168,630 = 93.65 %** exact and **96.56 %** within a minute.

That is worth stating plainly rather than explaining away. Our generator is a proof
that the *method* is understood; it is not the best available predictor of the
Authority's minute, and this report should not be read as claiming it is. The
difference is not mysterious — Mihrab is fitted to the same archive and carries a
per-place register, while our generator uses one city's fitted point and two angles
— but the ranking is the ranking.

**And it independently confirms the worst defect in the Authority's table.** On
**طابا**, Mihrab scores **0 of 2,190**, with every prediction **13 or 14 minutes
earlier** than the published block. §19.8 and §19.11 reached the same conclusion by
inversion: the Authority computes طابا at 30.944 °E instead of 34.393 °E, a
longitude error worth about 14 minutes. A party with no access to our reasoning,
fitting its own coordinates to the same page, lands on the same 14 minutes. Rounding
cannot produce a gap that size, and nothing else in the table shows it.

**Where Mihrab's own errors are.** Errors over one minute are confined to **four
places: بلطيم, طابا, الحمام and بني سويف** — and three of those four are the
Authority's own defects (§19.8, §19.11). بلطيم carries a corrupted coordinate pair,
الحمام is a copy of الفيوم, طابا is the longitude error. So the places where an
independent reconstruction fails are, almost exactly, the places where the Authority
is wrong. That is a better argument for the reconstruction's soundness than its
headline score is.

**The correction table is the whole story, again.** Mihrab's own certification for
2026 reports **99.373 % exact before corrections and 100 % after 1,056
place/date/event corrections** over 168,630 values. This project scored Mihrab
against its own archive on 2024–2025 at **88.648 % exact / 99.82 % within a
minute** over 337,716 values. Both numbers describe the same thing §13.2 already
recorded: the perfect score is a correction list, not a superior engine. **This
report does not adopt those corrections**, and their existence is why "100 % match"
should never be quoted without the word *corrected*.

**SalahKit, and what a standard preset can do.** A second independent implementation
compared against 365 days of the Authority's Cairo timetable at central-Cairo
coordinates reaches exact matches of **Fajr 281, Sunrise 288, Dhuhr 293, Asr 304,
Maghrib 332, Isha 323** out of 365 — with **all six within one minute on every
date**. That is the practical ceiling of a correct method at a generic city point:
never more than a minute out, rarely exactly right. It is the same lesson as §20.7's
last paragraph, measured by someone else.

**The rounding rule, quantified from a larger sample.** Over **7,298 Dhuhr values in
20 PDF blocks**, floor / nearest / ceil match **49.10 % / 97.74 % / 50.89 %**. Nearest
wins for all six prayers. This confirms §19.7's finding — the Authority rounds rather
than truncates — on a sample four times larger and on the prayer where the geometry
is cleanest.

**The horizon cannot be pinned, and that is now a measured limit.** A five-parameter
fit to one 2022 city-year returns **−0.825°**, with a sensitivity width of **±0.24°**
for a 0.05-minute rise in RMSE. The archive therefore **cannot discriminate −0.833°
from −0.845°**. This matters for a specific reason: the outside review's own heading
proposes −0.845° as the Authority's effective horizon, while our committed generator
uses **−0.833°**, and on this evidence neither can be preferred from the data. The
correct statement is that the horizon is an *effective* parameter, absorbed into the
fitted latitude (§12.8), not an ESA constant that anyone has measured.

**One documentary gain worth recording.** The Dar al-Ifta fatwa of **20 March 2017**
records an **ESA report** that its own computer calculation at **19.5°** reproduced
handwritten Fajr tables from **1937 and 1943**, and separately quotes a 1997
astronomer giving **17.5° Isha / 19.5° Fajr**. This is the closest thing to an ESA
primary that exists in public: the Authority's own arithmetic compared against its
own historical tables. It does not overturn D-005 — it is still a document, not a
measurement, and it still does not state a coordinate — but it moves 19.5° from "a
convention census quoting itself" to "a convention the Authority has itself
defended". D-005 stands as written; this is recorded as the strongest evidence
against it that anyone has produced.

**What does not change.** The IAC names **Jordan and the UAE**, not Egypt, as
official users of Accurate Times (§20.6) — consistent with everything §20.6 now says
about it being a comparator. The NRIAG observation campaign of **1984–1987** at four
Egyptian sites measured the first visible white thread at about **14.7°** (extremes
**12.01°** and **15.08°**); Dar al-Ifta considered the proposed 14.7° and retained
19.5°. That is an observation of the *sky*, not of the Authority's table, and it
belongs with §16's documentary history rather than with the reconstruction.

**One caution about this subsection.** Most of it is a restatement of numbers this
project already held, filtered through a reader who had the repository in hand. The
genuinely new measurements are Mihrab's 2027 scores, SalahKit's six columns, the
7,298-value rounding test, the ±0.24° horizon insensitivity, and the NRIAG
observations. Those are used; the rest is confirmation, and confirmation by an
interested party is worth less than the arithmetic above it.

---

## Changelog

- **2026-12-06** — Initial report. Daily/monthly protocol, image archive, publication calendar via `Last-Modified`, coverage table, hidden-endpoint hunt, adhan calibration (−10 s; 93–99 % exact), Asr seasonal anomaly identified.
- **2026-12-07** — Tested Aladhan API `method=5` vs official Cairo Dec 2026: 64.5–90.3 % exact, all deviations +1 min. Added §8.6. Confirms "method=5 = ESA" is a myth.
- **2026-12-07** — Dar al‑Ifta `/ar/Partial/_TimePrayer?town=` identified as an ESA mirror: 24/24 values identical for 4 cities. Added §4b with its display bugs. Corrected §5 to separate "web pipeline is monthly" from "Authority has the year".
- **2026-12-07** — Solar inversion of ESA's own numbers (§8.7): real per-city coordinates, 19.50°/17.49°, Shafi Asr, DST recovered from data. **Retracted** the "non-iterative Asr" claim — it was an adhan artifact.
- **2026-12-07** — Radio Qur'an API discovered (§4c): `api.misrquran.gov.eg/api/PrayerTimes/GetTodaysTimes?lat=&lng=` — today-only JSON, UTC, 31/36 exact vs ESA (±1 min). Third independent implementation.
- **2026-12-07** — Added §13: cairoprayertime.com + Mihrab Methods certification record (Egypt: 168,630 times, **0 off**, 99.373 % by method alone, **1,056 corrections**, 2026 only) and the Gemini claim scorecard. Conclusion: "100 % match" = formula + published correction table; no 2027 exists anywhere.
- **2026-12-07** — Full harvest of ESA: 1 804 dates, 116 483 values, 82 cities, 2022‑01‑01 → 2026‑12‑09, zero gaps. Meeus ephemeris reconstruction reaches **99.667 % within ±1 min**; §12 added.
- **2026-12-07** — Era analysis found **18 cities with wrong coordinates for 8 months (May–Dec 2023)**, up to 16 min off, from a bad import; regression of the same bad table first used in Jan 2022, fixed Jan 2024. §12.2.
- **2026-12-08** — Tested Mihrab Methods against our own 520,668-value archive (§13.6): **100.000 %** on the certified 2026 span, **88.648 %** exact / **99.82 %** within ±1 min for 2024–2025 method-only, 82.077 % for 2022–2025 (2023 incident). Proves the "100 % match" is the 1,056-entry correction table, not a superior engine.
- **2026-12-13** — 2023 incident QC: 24 live re-fetches (2023-05..12, days 3/15/27), 1,944 rows, **0 cells differ** from the archive, so the bad times are live on ESA's site (§12.5). Emskaya 1447 decoded; its AI-generated OCR HTML proven wrong on 5 of 6 prayers for 2026-02-19.
- **2026-12-13** — Extracted the **Ramadan 1447 insakiyya** for Cairo from the printed JPEG (29 days, 8 times) and validated it against the archive: **174/174 = 100 % print = web**, zero disagreements (an apparent 1-minute anomaly on 14 March turned out to be a row-offset error of mine, caught by the user). Discovered the two conventions the website never publishes: **imsak = fajr - 20 min**, **suhoor = imsak - 120 min**, uniform across all 29 rows (§14). Transcription saved to `data/emskaya_1447_cairo.json`. Also read the **Bolbol 2015 paper** (PDF + DOCX) and reproduced its ESA test case 6/6: ESA is standard Shafi Asr and a -0.833 deg horizon; the paper's disagreements are its own 1.5x shadow and geometric-horizon errors (§15). Wrote `reports/qc.md` and `reports/reverse-engineering.md`.
- **2026-12-14** — Closed the `printingmain.aspx` lead for good: the three sibling pages were saved to `sources/` and read; all are presses-sector content (machine lists, printing history, directorate remit) with **zero prayer-time material** (§13.4.1). Positive by-product: printing is executed by a separate sector from the geodesy/calendar directorate that computes the times, which explains why print and web agree to the minute. Also promoted the **1975 Hussein Kamal al-Din Al-Azhar article** to its own section (§16): it states the then-Egyptian convention as **Fajr 19° / Isha 17.5°** (not 19.5°), documents a deliberate **+5 min Maghrib / −5 min Sunrise 'تمكين للوقت'**, and confirms **nearest-minute** rounding. Consequence: the modern 8-second skew means the 1975 five-minute margin is no longer applied — the 'safety margin' argument belongs to the 20th century, not to current output.
- **2026-12-14** — Verified the **Dar al-Ifta mirror** claim held for the certified span and cross-checked the **Facebook card** reproductions (5 cities × 6 times): the 31 Dec 2024 card matches the archive **30/30**; the 14 Dec 2026 card is five days *past* the archive end and is the **first true out-of-sample test** of the inversion — **27/30 = 90 % exact, 30/30 within ±1 min** (§17). In the same pass, found the archive's `hijri` column is a **page-timestamp artefact**: 343 labels for 116,483 rows and **89,809 (77.1 %) all say the same string** because the page prints *today's* Hijri; the times are unaffected but the field must never key a date (§17.5, `scripts/hijri_audit.mjs`). Assessed **egyptra.pro** at the user's request: a travel operator's SEO pages (31 cities, no history, no API) that **declare our exact recovered parameters** — Fajr 19.5°, Isha 17.5°, Shafi Asr, −0.833° — and still land **45/54 = 83.3 %** exact against ESA for Cairo 1–9 Dec 2026, with a systematic Asr +1 min; the thesis in miniature (§18).
- **2026-12-14** — Validated the **leaked 2027 annual table** (`685.pdf`, Vetogate article `5786988`, PDF made in Excel 2019 → iLovePDF, created **6 minutes before publication**, no letterhead). Extraction defeated three defects: 45,630 `#` chars are Excel's narrow-column placeholder (date column only), dates are **M/D/YYYY**, and numeric cells are in **visual right-to-left order**. Also found and fixed a **12-hour-clock bug in our own scorer** that had been turning Dhuhr 13:05 into 01:05 on every summer day west of 30 °E. Definitive label-free assignment (`scripts/pdf685_final.mjs`, exact% as discriminator because ±1 min cannot separate Delta cities): **69 of 72 blocks, 150,636 values, 84.91 % exact / 99.99 % within ±1 min**, full 365 days with correct 2027 DST. Proved ESA **rounds** rather than truncates (floor/ceil both ~50 %). Solved all three failing blocks: **الحمام is a byte-identical copy of الفيوم (365/365)**, **طابا is correct at 30.95 °E instead of 34.39 °E** (longitude-only, 13.8 min), **بلطيم is computed at (31.54, 31.10) instead of (31.095, 31.351)** — a partly-swapped coordinate pair. All clerical, none algorithmic. Added §19; downgraded §18 (Egyptra) to a closed footnote at the owner's instruction. **Custody vs arithmetic stated as two separate claims** — the numbers are the Authority's, the document's provenance is not established, and it contains neither the Ramadan imsakiyya nor the Eid prayers the article describes.
- **2026-12-14** — Added **§20**, the source review. Read the four public sources that are normally cited as the answer to "does anyone else compute Egypt's times": **astronomycenter.net** (International Astronomical Center; author Mohammad Shawkat Odeh, head of ICOP and of the Jordanian Astronomical Society's prayer-times committee), whose article **independently states Egypt's convention as 19.5°/17.5° while arguing no study justifies any angle but 18°**; **praytimes.org**, whose method table records `Egypt | 19.5° | 17.5°` with no coordinates, no rounding rule and no accuracy claim; **`sources/literature/2017-mohamoud.pdf`** (Mohamoud, *Middle-East Journal of Scientific Research* 25(8):1650–1663, 2017, DOI 10.5829/idosi.mejsr.2017.1650.1663), a spherical-trigonometry paper on East-African capitals whose Table 1.0 cites Egypt at 19.5/17.5 but which contains no Egyptian data — and showed that this table is **one convention census quoting itself**, not an independent witness; and **salatcalendar.com**, the IAC's own calculator, which publishes coordinates and elevation but hides its angles behind `تلقائي`. Reverse-engineered its unauthenticated `set_location` / `get_period` endpoints to score it against ESA: **no city exceeds 64 % exact**, and a forward model with IAC's coordinates **plus a 0.644° elevation dip reaches 100 % within ±1 min**, proving the entire residual is elevation and choice of city point, not the angle. Also measured the angle's real cost: 18° would move Cairo Fajr **+7.1 min (+9.5 in June)** and Isha **+2.4–3.1 min**. Wrote `reports/salatcalendar-vs-esa.md`, `scripts/salatcalendar_harvest.mjs`.
- **2026-12-16** — **Corrected four claims in §19** after the owner read the file directly and supplied the missing pages. (a) The 2027 PDF **does** contain the **Ramadan imsakiyya on pp. 731–811** — a separate 8-column table, one page per city, **29 days from 8 Feb 2027** (expected 1 Ramadan 1448, subject to crescent sighting), with headers split across paired cells `Assr_H/Assr_M … Mghrb_H/Mghrb_M` (`_H` = hour, `_M` = minute) and an eighth column that is **Suhoor**, printing under a header mangled to `ohor_`. (b) It **does** contain the **Eid prayers on pp. 812–814** (Eid al-Fitr and Eid al-Adha, one row per city). The earlier statement that it contains "neither" was wrong. Both are now recorded in §19.1, and the claim in §19.6 that the file is "six columns of times and nothing else" is retracted. (c) **`15-May` is the town of 15 مايو**, romanised by the sheet's compiler — not a misread date cell; §19.2's debris list is corrected. (d) The **missing AM/PM is not a defect**: for a human reader looking up a named prayer the meridian is unambiguous. It is only a parser trap, and §19.2 now says so. Also upgraded the **custody** discussion: the Excel-2019/no-letterhead/iLovePDF/`shimaa` profile is what a government office's *working spreadsheet* looks like when it is handed to a reporter, and Vetogate had no other route to a complete 2027 city-by-city table while ESA's site still served 2026 only. The `####` recovery rule was tightened to the count-checked form — a hashed run is a closed interval between two surviving printed dates, and 65 rows per city × 78 cities = 5,070 hashed cells, matching exactly with zero mismatch.
- **2026-12-16** — **Rebuilt the 2027 calendar from the model and shipped it.** `scripts/gen_2027_cairo.mjs` emits all 365 days of Cairo 2027 from the fitted coordinates, the two angles, Shafi Asr and the per-prayer rounding bias, with the summer-time window derived from the calendar (last Friday of April → last Thursday of October) rather than hardcoded. Output as `data/esa_2027_cairo.xlsx` (six sheets, including a colour-coded value-by-value comparison with the leaked table), `data/esa_2027_cairo.sql` (two tables plus a join view, 365 rows each, portable), and `data/esa_2027_cairo.json`. Score against the leaked Cairo block: **1,843/2,190 = 84.16 % exact, 2,190/2,190 = 100.00 % within ±1 min, 129 of 365 days perfect, largest difference anywhere 1 minute**, every mean offset inside ±0.08 min. Independently, the **imsakiyya block** (29 Ramadan days) scores **80.46 % exact / 100.00 % within ±1 min**, and the file's own margins are exact on **all 2,262 rows**: Fajr − Imsak = 20 min and Imsak − Suhoor = 120 min, matching the §14 Cairo 1447 print. Added as §19.7. Also established, for the record, that the **PDF renders correctly and only its embedded text layer is broken** (page 1 renders legibly at 200 dpi; its text layer reads `قسقسقسقسقسقس` for the header and fuses each row into `city + digits + M/D/YYYY`, and page 731's layer begins `Mghrb_MMghrb_HEsha_MEsha_H…`).
- **2026-12-17** — **The decisive test became possible, and the answer is that the leaked table is the Authority's own 2027 calendar.** ESA opened 2027 for public browsing, so a full-year harvest was run (`--from=2027-01 --to=2027-12`: 365 dates, 28,470 values, zero empty days, 78 cities each; 2028-01-01 still returns nothing). The leaked table was then scored against those rows **with no model anywhere in between** (`scripts/leak_vs_esa_2027_all.mjs` → `data/leak_vs_esa_2027_all.txt`): **157,314 of 157,320 values identical = 100.00 % exact**, 157,320/157,320 within ±1 min, across **73 city blocks × 365 days**, with **every one of the six prayers at 100.00 %**. All six non-zero differences are **2027-01-01 in the column labelled `رى`** (+37 Fajr, +43 Sunrise, +27 Dhuhr, +12 Asr, +11 Maghrib, +16 Isha) — a single foreign row at the head of the شلاتين column; the remaining 364 days of that column are exact. This required defeating four independent traps, all now documented in §19.3: a meridian-less 12-hour clock whose half-day is implied by the prayer; **Dhuhr printing `01:xx` for `13:xx` under summer time**, which alone is worth 14 percentage points; OCR-mangled Arabic headers resolved by score under a global assignment rather than by string equality; and page-continuation debris blocks that must be recognised as debris rather than scored as cities. Two of the 75 blocks are that debris (`سيدي بر ي` with 3 surviving rows agreeing 18/18 with سيدى برانى, `شالتيى` with 1 row agreeing 6/6 with شلاتين) and are reported but excluded from the totals. Three ESA cities are absent from the PDF (`العلمين`, `المنصورة الجديدة`, `بورسعيد الجديدة سلام`) — the newest on the list, which dates the workbook. **Consequence for framing:** the **84.91 %** model figure is now a statement about *our reconstruction's* precision, not about the table's quality; the table is the Authority's own output. Restructured §19 into §19.1–§19.10 with the direct comparison as the headline and the model test demoted to the independent corroboration it is; corrected the §18.6 sentence that still described Egyptra as a useful future-date predictor, and the §19.4 histogram, which had been accumulated over a slightly different block set than the totals it shared a page with.
- **2026-12-17** — **Checked whether the three clerical defects are upstream or introduced in transit.** Scored the Authority's own live 2027 blocks against each other: **الحمام and الفيوم are byte-identical across all 2,190 values of 2027**, while agreeing on under 8 % of values in 2022, 2024, 2025 and 2026 — so the duplication happened while the 2027 annual workbook was assembled, not in the PDF conversion. طابا (50.50 % against الفيوم) and بلطيم (46.48 % against المنصورة) are **not** clones but wrong-coordinate computations, matching §19.8. The conclusion sharpens §19.8: these defects are **in the Authority's published 2027 output**, so anyone scheduling from that table inherits them. `الجيزة` has no 2027 rows in the harvest, so Cairo-versus-Giza could not be included.
- **2026-12-17** — **Separated the fitted angles from the documented ones, and demoted the "independent confirmation" claim.** `FINDINGS.md` §8.1 now states plainly that 19.5°/17.5° are *current* values and not constants of the method: the 1975 Al-Azhar article (§16) gives Fajr as **19°** with Isha already 17.5°, so the pair did not arrive together and the Fajr angle was revised at some unrecorded point between 1975 and 2015. It further records that the six sources which print 19.5/17.5 — PrayTimes, Bolbol 2015, Mohamoud 2017, the IAC article, the IAC calculator, and the IAC's signed statement of 2015-07-05 — are a **convention census, not six measurements**: none cites an ESA document or an ESA page, and a regex sweep of the Authority's own saved pages returns zero parameter statements. §15 gained two additions: Bolbol's sunset row is wrong in **magnitude and sign** (`18:25:00 − 18:20:42.13` is **+4 m 17.87 s**; the paper prints 5 m 42.13 s), and the worked example that produces the paper's numbers states its own input as **18°**, so the paper validating ESA at 19.5° computed at 18°. §20.6 was rewritten from "the parameters are public and uncontested" to "the numbers are public and unanimous; that is not the same as corroborated". **No reconstruction number changed** — only what may be claimed about where the angles come from. Ledger entries D-005 and D-006 in `collab/judge/DECISIONS.md`; card `collab/qwen/findings/QWEN-001-documentary-parameter-timeline.md`, scored 11/12.

- **2026-12-18** — **Two agent cards promoted, and the record grew accordingly. No reconstruction number changed.** (a) A second, independently built conversion of the leaked 2027 PDF scores **170,820 of 170,820 values identical** to the live 2027 harvest — 78 cities × 365 days, all six prayers at 100.00 %, **zero differences of any size**. The judge did not re-run the author's Python; it re-scored the two committed artefacts in an independent implementation and reproduced the claim exactly. The leak question is now answered by **two conversions and two harvests**, which is a claim about the document rather than about one comparison (§19.9). A by-product: the archive holds two separately built copies of 2027, so staleness in either is detectable. (b) The **2022 June transient in `منوف`** — previously carried only in the collaboration state and absent from this report altogether — is written up as **§12.6**: the 325-split control kills the "two tables" reading (the split ranks 194th on segment offset and 215th on the model-free step), the full gradient table is given (+0.60 / +0.94 / +1.86 / +2.33 / +2.63 min across Fajr→Isha), and the anomaly is reproduced to **0.108 min rms** by **Δlon −0.423° / Δlat +0.261°**, where the best single parameter cannot get inside 0.784 min. The displaced point is 21.8 km from الدلنجات and 26.0 km from النوبارية الجديدة, which is consistent with a temporary coordinate state but does not establish a station swap. It is **not** a republication (a published change persists; this reverts inside a week) and **not** an export artefact. The section ends with the test it leaves behind: any other city-year showing a transient must show the same two-parameter signature, and nothing has been searched with that filter yet. (c) The daily grid and the Ramadan grid **contradict each other inside the Authority's own document** for طابا, الحمام and مرسى مطروح (174/174 values differ, up to 16 min), and the contradiction is the Authority's because all three daily blocks match the live site exactly — so the question is not "which extraction is wrong" but "which of the Authority's two pages is right" (§19.9, settled item 6). (d) **§20.6** records that the IAC's own Windows program, **Accurate Times 5.7**, was run for one day with its settings read directly off the interface — the first time the angle fields were read rather than inferred — and is reproduced **6 of 6 minutes** by this project's solar code once a 50 m horizon dip is applied; the elevation term is worth **1.07 min on each horizontal and exactly 0.00 on all four angular prayers**, which reaches by first principles the same two-cause decomposition §20.5 reached by scoring 343 days. Its printed ΔT of 75.7 s matches Espenak–Meeus to 0.03 s, so a 2022 interface is not a 2022 ephemeris.

- **2026-12-18** — **Two agent cards promoted, one earlier claim withdrawn, and two settings given a measured price. No shipped deliverable changed.** (a) **ARENA-005** swept **395 city-year blocks** over **876 candidate events** for the transient signature §12.6 left as an untested prediction, and found **exactly one instance** besides the original: `منوف` 2022-06-03, amplitude 3.64 min, Δlon −0.377° / Δlat +0.193°, two-parameter residual 0.082 min, persistence 0.41. Eight events clear amplitude, residual and ratio and fail only persistence — and **six of those eight are cities §12.2 already lists as wrong-coordinate cities**, which is the gate working: a bad coordinate table is the same geometry as a transient and is separated only by lasting. Written up as **§12.7**, including the one honest weakness: the sign control is **persistence-conditional** (5/1/1/1 without it, 1/0/0/0 with it), and 2022 is only one city deep, so the claim is "no second instance among 395 blocks" and never "no other city had one in 2022". (b) **ARENA-006** answered the question ARENA-003 relocated: the daily 2027 block and the Ramadan 1448 block contradict each other on 174/174 values for three cities, and **each side is wrong for a different reason**. `الحمام`'s entire daily block is `الفيوم`'s, **365 of 365 dates digit-identical** (re-derived here from `data/pdf685.json`, not by re-running Arena's code); `مرسى مطروح`'s Ramadan row is `الاسكندرية`'s, **29 of 29 × 8 fields identical**; `طابا` is neither — it carries its **own latitude** to 0.002° with only the **longitude** wrong. So the Ramadan grid is sound for طابا and الحمام and the daily grid is sound for مرسى مطروح, and **no single page is right for all three** (§19.11). The model-free confirmation is a gap constant to **0.24 min across five prayers**, which is a longitude and not a method. (c) **ARENA-003's 170,820-of-170,820 is fidelity, not accuracy** — a duplicated row is, value by value, exactly what a correct row looks like, which is why two independent conversions agreed on every value and still could not have caught it. Recorded as **D-007** and as the sharpest paragraph in §19.11. (d) **The 6-of-6 Accurate Times claim in §20.6 is withdrawn.** AT's own annual 2026 export prints `05:14 06:45 11:52 14:41 17:01 18:22` for 2026-12-18, not the `05:12 06:44 11:52 14:40 16:59 18:21` the earlier entry used; the day was a rounding coincidence at a horizon setting the program does not hold on the other 364 days. AT is restated as a **comparator**: **504 / 2,046 = 24.63 %** exact against ESA Cairo 2026, zero perfect days, with offsets that are **constant per prayer** (Fajr +1.27, Asr +1.41, Maghrib +2.45, Isha +1.24 min, Sunrise/Dhuhr ≈ 0) and flat in every month, and an angle-versus-clock test (−19.237° winter, −19.285° summer) confirming a clock offset rather than a different angle. (e) **New §12.8 prices the two settings §12.3 never named.** Removing the 50 m dip — which the fitted latitude already absorbs — scores **83.96 %** against **59.68 %** with it, and sunrise/maghrib collapse to about 5 % under the dip; **no published number is retracted**, because every committed script already used −0.833°. And holding the declination at local noon, as the published pipeline does, scores **77.24 %** where iterating it at each event's own instant scores **83.96 %** — **+6.72 points**, unchanged on Dhuhr, largest on Isha (69.6 → 81.4 %), with rms residuals identical in both variants, so the gain is entirely in how often a near-miss lands on the Authority's side of the rounding boundary. §12.3 was deliberately left alone rather than retro-fitted to a different sample. (f) **New §20.8 records the first outside measurement of this project's own 2027 table**: an independent reconstruction (Mihrab Methods v1) reaches **93.65 % exact / 96.56 % within a minute** over 77 places with no refitting, and **98.22 %** on Cairo against our generator's **84.16 %** — a third party beats our shipped predictor, and the report says so. It also scores **0 of 2,190 on طابا**, every value **13–14 min early**, independently confirming §19.8's longitude error; its errors over one minute are confined to **four places, three of which are the Authority's own defects**. Folded in with SalahKit's six columns (all within a minute on all 365 days), the **7,298-value** rounding test (floor/nearest/ceil = 49.10 / 97.74 / 50.89 %), the **±0.24°** horizon insensitivity that means the archive **cannot discriminate −0.833° from −0.845°**, and the Dar al-Ifta 2017 record of an **ESA report** reproducing handwritten **1937 and 1943** Fajr tables at 19.5°. Two new ledger entries: **D-007** (fidelity is not accuracy) and **D-008** (`exact_pct`/`pm1_pct` describe scoring coverage, not agreement).

- **2026-12-18** — **ARENA-007 promoted, 12/12; whole-row substitution is a recurring class, not a 2027 accident.** A run-length scan of **15,330 city-pairs** over 2022–2027 finds **four row-spans in three distinct city-pairs across two products**: الحمام ≡ الفيوم (2027, 365 days), مرسى مطروح ≡ الاسكندرية (Ramadan 1448, 29 days), and **كاترين ≡ الطور — 92 days in Q4 2023 and 91 days in Q4 2024** — the last two invisible to the whole-year comparison (which returns only one exact duplicate) and caught only by longest-run detection. The 47.4 km separated pair cannot share a rounded minute under the model (0 same-round days per year, max 1.93 min Oct–Dec), yet the Authority served identical values for 92 and 91 consecutive days; the strip matches الطور's fitted position (5-prayer RMS 0.616 vs 1.213 in 2023, 0.564 vs 1.129 in 2024). Raw saved pages confirm the duplicate rows are in the served HTML, and boundary dates confirm the exact windows (2023-09-30 distinct → 2023-10-01 identical → 2024-01-01 distinct; 2024-10-01 distinct by 1 min in Asr → 2024-10-02 identical → 2025-01-01 distinct). Innocent near-pairs are ruled out by the same model (العاشر من رمضان/بدر 19.6 km, 261 days/yr; المحلة الكبري/كفر الشيخ 14.4 km, 291 days/yr). Written up as **§19.12**; §12.2 timeline extended; §12.5 raw-page note added; new **D-009** requires longest-identical-run QA in every future harvest; **A7 closed** and **A8** opened. No shipped deliverable changed.

- **2026-12-18** — **QWEN-002 promoted in part, 9/12; the May 2023 regression toggled three times, and an astronomy-free scanner finds the 2024-01-01 exit exactly.** QWEN-002 ran a per-city change-point scan on the six time columns with no astronomy in the loop: **788 DST transitions**, **74 candidate events in 20 cities**, and two prominent multi-city dates (2023-05-03, 12 cities; 2024-01-01, 16 cities) with mixed signs and no national parameter step. The judge re-ran both scripts, verified the export contains only `esa_daily` (144,953 rows, 82 cities; 62 with no reported event, not the card's "~58"), and checked the raw series. The **2024-01-01** event is exactly the **16 May–Dec 2023 wrong-coordinate cities** of §12.2. The **May 2023** event is not one correction batch: **14 cities enter the wrong table on 3 May, return to the normal table on 7 May, and re-enter the wrong table on 10 May for the rest of the year**, confirmed in served raw pages for 2–11 May; `الحمام` and `طابا` were already wrong and do not switch in May. QWEN-002's 14-day merge merged the 3 May entry and the 10 May return into one event for those 12 cities, leaving only two late togglers plus two non-defect false positives on 10 May. The card's "20-city set = §12.2 plus `منوف`" is also wrong: §12.2 already includes `منوف`; QWEN-002 adds الصالحية الجديدة، الفشن الجديدة and شرم الشيخ (tiny/noise jumps) and omits راس غارب. Of the 74 candidates, **44 have a maximum raw one-day jump of at most 1 minute and 8 have zero**, so the card's framing of all 74 as level shifts is not accepted. What stands is the independent method and the verified measurements: the 16-city 1 January 2024 exit, the confinement of the large breaks to §12.2 cities, no national break, and an astronomy-free detection of the `منوف` June 2022 excursion on its first perturbed day (2022-06-01; §12.7's swept peak date is 2022-06-03). The "Authority correcting the wrong-coordinate cities in two passes" reading is rejected — May 2023 is a regression to the wrong table, January 2024 is the correction. New **D-010**; §12.2 timeline, §12.4 wording and §12.6 note updated. No shipped deliverable changed.

- **2026-12-18** — **ARENA-008 and QWEN-003 adjudicated and promoted with corrections, both 11/12.** ARENA-008 broadened the row-copy scan to **15,330 city-pair-years** and **36 runs of ≥5 days**: **4 copies** (the 2027 الحمام ≡ الفيوم run; كاترين ≡ الطور for 92 days in Q4 2023 and 91 in Q4 2024; and a **9-day run 2023-06-07 → 06-15**, 557 city-days in total), with 31 collisions and 1 close-pair. Boundaries are exact (all six columns switch at once; 0/81, 0/79 and 0/81 cities show a ≥1 min sunrise discontinuity at 2023-10-01, 2024-10-02 and 2023-06-07 while the May 2023 and May 2024 regressions are recovered), so the copy is row-confined, not a table regeneration; mechanism (per-row state, quarter-batch fill, seasonal fallback) is undecided and generation cannot be dated from the archive (731 fetch timestamps all 2026-12-07). Prose corrections: its script's collision base rate is 25.1% not 35.5%, 2024 has 9 other 5/6 days not 10, non-copy long runs are 32 (31 collisions + 1 close-pair), and 233 ever-identical is pair-years over 92 pairs; QWEN-003 corrected the `hijri` finding from "page-timestamp artefact" to two regimes: **1,461 static dates (2022–2025, 89,731 rows) carry one frozen default**, and **708 computed dates (343 present 2026 dates + 365 in 2027) from 2026-01-01** carry the data-date Hijri; 2026-09-12 is a computed coincidence with the default string (1,462 matching dates, 707 transitions). New **D-011** and **D-012**; §12.2, §17.5, §19.12 and Changelog updated; **A8 and Q4 closed**; no shipped deliverable changed.

- **2026-12-18** — **QWEN-004 promoted with corrections, 11/12; one national angle confirmed without a model, and its tail exposed a third defect class.** The card asks whether one national twilight angle is even the right shape, using no ephemeris at all: `Dhuhr − Fajr` is a DST-invariant measure of the Fajr depression, so at fixed latitude it should not depend on longitude. Across **119 same-latitude / different-longitude city pairs** (summer day length within 1 min, winter Dhuhr at least 8 min apart, ≥ 200 shared dates — the minimum actually present is 365) the interval difference has **median std 0.74 min** (max 2.36), **no pair with a mean offset above 1 min**, and a seasonal slope of **median 0.04 / max 0.129 min per 100 days**. The worked pair is الاسكندرية / السلوم: same day length, winter solar noon 19 minutes apart, interval std 0.84. Within **34 one-minute day-length bins** the per-date spread is **median 0.47, p90 0.50 min**, which is the size 1-minute rounding alone produces (√(2/12) = **0.408 min**). Three prose corrections: the “no city deviates by more than 2 min” clause is measured on **53 of 82 cities** (a bin needs ≥ 3 cities on a date; sizes {1:15, 2:7, 3:5, 4:2, 5:3, 7:1, 8:1}), so 29 cities sit outside coverage; the spread figures are **medians** — **68 of 20,209 date×bin cells exceed 2 min, max 22.63** (2023: 31, 2024: 1, 2027: 36); and `values: 119` counts pairs. **The tail is the interesting part.** Chasing those extreme cells produced a **third defect class, single-cell displacement**: ابوزنيمة Dhuhr **2024-06-17 −49 min** and ابوزنيمة Asr **2023-05-31 +60**; العريش Fajr **2023-05-30/31 +60/+59**; الصالحية الجديدة Dhuhr **2023-07-30 +59**. In every case **five columns are intact and one cell is displaced by about an hour on one or two dates** — the opposite signature to an era coordinate defect (all prayers, all dates, a few minutes) and to a row copy (six columns identical across two cities for months). The 36 cells above 2 min in 2027 are different again: small (2.3–2.6 min), confined to June–July in the 848-minute bin, consistent with quantisation at a bin edge. No seasonal drift exists to explain any of it: 2025 and 2026 agree within 1 minute on every same-day-of-year median, month by month, across all cities. New **§12.9** records the class, **§8.1** gains the formula-free confirmation with its coverage limit, and new **D-013** requires a spread statistic to publish its tail and its denominator. **Q5 closed.** No shipped deliverable changed.

- **2026-12-19** — **ARENA-009 promoted with corrections, 11/12; imsak/suhoor ruled out of scope (D-015).** (a) Internet Archive captures of `praytimes.aspx`: 52 exact-URL CDX captures (53rd carries `?utm_source=chatgpt.com`), 50 usable (2 empty; 2023-07-13 retried after a "Temporarily Offline" notice). **6/6** captures rendering dates inside a Q4 copy window are digit-identical for كاترين ≡ الطور, **0/44** outside are; brackets: 2023 onset 146 days (2023-07-13 distinct → 2023-12-06 identical), 2024 onset **11 days** (2024-09-26 distinct → 2024-10-07 identical), 2024→2025 stop **23 days** (2024-12-16 identical → 2025-01-08 distinct). Fidelity 44/44 comparable captures agree with the export; page added a Hijri column between 2024-01-28 (8 cells) and 2024-05-24 (9 cells). The brackets date service, not authorship; §19.12 updated, with E1 corrections to the card's row-count and day-count prose. Archived 2024–2025 pages show computed data-date Hijri, qualifying §17.5 as served in 2026 (D-016). (b) Owner directive: imsak/suhoor are not needed and are not to be pursued; **Q3 closed as not pursued (D-015)**, §14.5 marked out of scope, Cairo §14 results retained. Also, the parser-service OCR of the 1975 PDF and the GLM/Arena handover supplied by the owner agree with the judge's glyph read (bare ١٩ vs ١٧,٥ on PDF p. 29); nothing in §16 changes.

- **2026-12-19** — **ARENA-010, ARENA-011 and ARENA-012 adjudicated and promoted with corrections, all 11/12.** (a) **ARENA-010** tested extra model freedoms on 2025-01-01 → 2026-12-09 (78 cities, 708 days, even/odd held out): the five-parameter baseline holds at **85.88 % exact / 99.93 % ±1**, a separate sunrise/sunset horizon adds nothing (85.86/99.93), and the one gain is a **national four-term seasonal drift on the two angles** — SEASN scores **90.42 % / 99.98 %**, with Fajr −0.083 sin −0.014 cos and Isha +0.047 sin +0.008 cos degrees, 2025 and 2026 fits agreeing to two decimals; a free horizon lands at **0.844°** across 78 cities and implies at most **0.2 m** height, so "fitted elevation" is the horizon renamed. **Corrections:** the TWO two-regime row is vacuous because its split date is the first day of its own era (`split=0`, first regime fitted on an empty slice; the third parameter only adds ΔAIC +468); and the card's 6اكتوبر ephemeris paragraph (38 %, 85.57 %, "§12.3 partly an ephemeris artefact") is not in the script and is false — §12.3 already uses Meeus (`scripts/lib/sun.mjs`) and an independent port reproduces its 80.24 %/99.667 %; 85.57 % covers 708 days against `city_fit.json`'s 1,074-day 79.3 %. Written up as **§12.10**; **D-017/D-018**. (b) **ARENA-011** rebuilt the headline with its own Meeus ephemeris and pure per-era coordinate inversion: **79 cities, 114,988 rows, 689,928 values, 81.42 % exact / 98.32 % ±1**, reproducing §12.3's exact figure within +1.18 points but not its ±1 figure; the five worst cities hold **7.86 %** of exact misses and Dhuhr reproduces to 0.3 point. **Corrections:** `x1_headline.py:150` loads `data/city_fit.json` as a 79-city membership filter (recovered coordinates stay independent), contradicting the card's "nothing loaded except export"; the 6,966-value count difference is 8,946 values missing from `city_fit.json` (ديرب نجم/منوف/ابو تشت) minus the 2,004 values of 334 `منوف` rows outside Cairo's 1,470-date set, plus 24 values of the four non-monotone Sallum rows dropped by `x1_headline.py:160`, not a ≥100-day filter; exactness is better on three columns and worse on three, not four-and-two. Written up as **§12.11** and §12.3 sample definition; **D-019**. (c) **ARENA-012** scanned **144,953 rows** for self-consistency: **31 rows (0.021 %)** fail at least one check — **25 NOON, 7 TWILIGHT, 4 ORDER** (36 failures; 23 cities; 2023: 26, 2024: 5) — with **18** of the 25 NOON failures on **2023-06-06**. On that date the card's 21-row/60-unflagged/regression figures use a stricter unstated implied−printed > 2 min criterion (40 rows dataset-wide), not the script's `abs(dhuhr−(sunrise+maghrib)/2)>2` threshold; the one-column Maghrib band, the script-threshold and all-81-day regressions, Sallum's actual `[720,720,721,721]` Isha, Taba's four non-consecutive dates, Abu Zenima's single-cell Dhuhr and Siwa's two twilight cases are recorded in **§12.12**. The Maghrib band also corrects ARENA-008's note in §19.12: الطور's +16 min row is one member of a national 2023-06-06 band. New **D-020**. No shipped deliverable or scoring headline changed; four new ledger rules D-017–D-020.

- **2026-12-19** — **QWEN-006 and QWEN-008 promoted (12/12 each); QWEN-007 promoted with correction (11/12); Q7 closed.** `q7_margin.py` prints `Q7 values 174 nonzero 0`: the Cairo Ramadan 1447 printed sheet matches the archive on all 174 values (29 dates, 2026-02-19 → 2026-03-19). `q7b_facebook.py` prints `Q7b values 30 nonzero 0`: Facebook Card 1 (2024-12-31, five cities) matches on all 30 values, Maghrib difference 0. Thus the 1975 +5/−5 minute precaution is absent from both decoded modern printed channels and was dropped between 1975 and 2022; Q7 closed (D-021). Alias caution: exact `city_key` needed because `قاه` also matches القاهرة الجديدة (a 1-minute sunrise difference). `x2_dhuhr_midpoint.py` prints over all 28,470 rows of 2027: `Dhuhr − (Sunrise+Maghrib)/2` mean 0.0, median 0.0, stdev 0.39, range ±1.0 min (rounding), every city median 0.0, Friday n=4,134 mean 0.004 vs non-Friday n=24,336 mean 0.0 — no Jumu'ah adjustment (D-022). QWEN-007's `exact_pct: null`/`pm1_pct: null` fields were unexplained in the body (D-008 correction). §17.6–§17.7 added; Q7 closed in TASKS; no shipped deliverable changed.

- **2026-12-20** — **The ceiling moved: the declination is evaluated at the wrong instant, and fixing that lifts exactness from 80.24 % to 88.62 %.** The committed scorer applied the noon declination to all six prayers; the Authority applies the declination **at each prayer's own instant**, which in Cairo differs from noon by one to three minutes. Changing only the evaluation instant, holding sample, coordinates, ephemeris and rounding fixed, moves the definitional rate from **80.240 % to 86.615 %** exact (99.667 → 99.802 % ±1) with **Dhuhr unchanged to the digit** — the control that nothing else moved. Refreshing the **equation of time** at the event instant as well adds a further **+1.514 points** on the held-out year and is additive, not redundant. The gain replicates out of sample where it is **larger** (+8.664 points on the untouched 2027 block). Three consequences, all recorded in **§12.13** and **D-023**: the **per-city twilight angles are withdrawn** (19.52°/17.53° were inflated ~0.02° to absorb the noon error; refitted under the corrected model they score *worse* than nominal, so the canonical angles are exactly 19.5°/17.5° and 158 parameters disappear); the **horizon fits at −0.845°**, interior and flat-topped across −0.841…−0.849, with the physical −0.833° kept as a second reported tier; and the residual latitude pull is **compensation, not geography** — one global `+0.020°` parameter replaces 156 per-city refinements and recovers 1.377 of the 1.978 points they buy, while moving *away* from the independent `city_fit.json` reference in 78 of 79 cities. Reported states on n = 696,894 definitional / 164,250 held-out: v1 **80.240 / 99.667** and **80.691 → 89.355** on 2027; v2 physical **87.359 / 99.803** and **94.006 / 99.998**; v2 fitted **88.621 / 99.823** and **96.120 / 99.998**. **80.24 % is not retracted** — it is the v1 model's true score and every decision resting on it stands. A script defect was fixed in the same pass: `eras.mjs` had no date bound and was scoring the 2027 held-out block along with the fit set, printing 80.38 %; it now reproduces its own headline exactly. Three claims are falsified and closed: metric-gaming (tuning coordinates on the fit window *lowers* 2027), the rounding identity `P(disagree) ≈ E|e|/30 s` (true only for a uniform residual; the definitional relation is `P(|e| > 30 s)`), and an elevation term (per-city inverted-horizon spread 0.0067°, a universal constant).

- **2026-12-20** — **One fixed method serves every year and the weather is not a variable — measured, not assumed (§12.14, D-024).** `scripts/probe_one_method.mjs` fits the per-city coordinates on one year and scores every other year with them frozen. Fitting on **2025 alone** gives 2025 **90.100 %** exact / 99.999 % ±1 and the **unseen** 2026 **90.247 / 100.000** — the held-out year scores *above* the fitted year, so nothing decays with distance and there is nothing to retune. Fitting on **2024** leaves the next three years flat at 84.810 / 84.882 / 83.041. The 2022- and 2023-frozen runs are confounded by the 2023 wrong-coordinate incident (2024 falls to 55.972 %), which is an input defect, not a drift. Inverting the implied horizon month by month over 2025–2027 gives a within-year spread with **median 0.0021°** and max 0.0051°; over all **61 month-years** the mean is **−0.8472°** with sd 0.0286°, and the large spreads live entirely in the 2024 column where the coordinate registry changed. Real atmospheric variation between a cold morning and a hot evening moves the apparent horizon by **0.05–0.1°**, so the archive's constancy is **25–50× tighter than weather allows**: the Authority uses a fixed refraction, not a tracked one. The operational consequence is written into the record — a year that scores badly is evidence that the *inputs* moved, so the 2024 coordinate break and the 2027 mislabelled cities are **rows to quarantine or segment, never parameters to re-fit**, and no refraction or temperature term belongs in the canonical model. **§20.6 also gains two paragraphs.** The eight Accurate Times 5.7 screenshots were audited against the numbers already published: every figure quoted is read from a printed interface field, so nothing in that subsection rests on inversion where a printed field exists. And AT's **crescent-visibility module** is examined for the first time — it prints **7 رجب 1448** for 2026-12-18 where ESA prints **9 رجب 1448**, a two-day gap pure arithmetic hijri would not produce — and is **named but not adopted**, kept as the open lead. No shipped deliverable changed.
- **2026-12-20** — **v2 is declared the canonical model, and v1 is kept only as the contrast (D-025).** This is a statement of the shipped state, not a new measurement: every headline in this repository already came from `scripts/eras_v2.mjs`, and `scripts/eras.mjs` was already labelled a baseline. What was missing was one place saying which of the two the project stands behind, so that a reader arriving at `README.md`, `RESUME.md`, `collab/STATE.md`, `PLAN.md` or `reports/reverse-engineering.md` §8.5 is told the same thing instead of three. The canonical model is now named explicitly as the event-instant model — declination **and** equation of time at each prayer's own instant (§12.13), nominal 19.5° / 17.5° with no per-city angle fitting, one fixed method for every year with no refraction or weather term (§12.14), reported in two tiers so the physical reading (−0.833°, bias 0: **87.359 / 99.803** definitional, **94.006 / 99.998** held out) is never confused with the fitted one (−0.845°, one global +0.020° bias declared as compensation: **88.621 / 99.823** and **96.120 / 99.998**). The superseded v1 model keeps its own true score, **80.240 / 99.667** definitional and **80.691** on 2027, and **nothing in it is retracted** — every decision that rested on that figure was a correct measurement of the model it described. Two supporting edits: `.github/workflows/verify.yml` asserts the five v2 figures *and* the v1 baseline in the same job, so a documentation edit cannot outrun the code without failing the build; and the stale "current canonical" label on case A of `scripts/probe_angle_refit.mjs` — which named the noon fit as canonical — now reads "v1, superseded by D-025". No number moved, and no scored figure was recomputed.
- **2026-12-20** — **The three claimed numerical defects in v2 were measured, and none of them moves a published minute (§12.15, D-026).** An external review correctly spotted that Dhuhr is assigned `solarNoonMin` at its default 12:00 rather than solved at the true transit, that `sunPos()` consumes UT with no ΔT, and that `Hfun()` feeds an unclamped argument to `Math.acos`. All three are true of the source; `scripts/probe_v21_checks.mjs` re-scored each end to end before any edit. Solving Dhuhr at the transit moves **−27** exact values on the definitional window and **+32** on 2027 clean — with Dhuhr's own count unchanged at 109,939/116,149, because the transit correction is under 0.4 s. A ΔT of +69 s moves **+35** and **+7**. Neither is adopted: opposite-signed movement across two samples is rounding-boundary churn, and a ΔT fix applied to v2 alone would give v1 and v2 different suns, weakening the 80.240 → 88.621 comparison that carries the finding. The `acos` guard and the iteration-cap check were counted instead of added: **0** out-of-domain arguments, **0** non-finite times, **0** solvers hitting the cap across both tiers, so a clamp that never fires would only hide a future case that the probe would otherwise report. Acted on from the same review: `README.md`'s opening now carries the all-cities 2027 figure (**92.469 / 96.609** over 170,820) beside the cleaned one (96.120 / 99.998 over 164,250), and "no free parameter" now says explicitly that it covers the global physical constants, not the per-city per-era coordinates. Declined: an `esa_compatibility.json` layer reproducing the three defective 2027 blocks — it would raise the score by copying the Authority's errors and would destroy their present use as independent coordinate evidence.

- **2026-12-20** — **The residual under v2 carries no seasonal signal, and the §12.10 seasonal angle term does not survive the transfer to the shipped engine (§12.16, D-027).** A second external review asked four questions. All four are measured, and one of them withdraws a claim the project was making. **The residual probe was rebuilt** because it still computed transit as `solarNoonMin` plus the noon declination and never refreshed the equation of time at the event instant — a v1-style engine wearing v2's label. It now mirrors `eras_v2.score()` line for line, and the six per-prayer mean residuals on 696,894 values come out flat: fitted **fajr +0.0132, sunrise +0.0074, dhuhr −0.0004, asr −0.0127, maghrib −0.0085, isha +0.0004** minutes, with no clock-hour structure within ±0.08 min and no DST dependence. **The long-standing "~8 s evening bias" (RESUME open question 6) is therefore closed as a non-finding:** it is not a constant offset in any prayer, and the one large hour cell — Asr at 17:00, −2.32 min over 33,801 values — is the single published date 2023-05-31, when twenty cities printed Asr one hour late. Excluding |e| > 2 min, every prayer's RMSE sits **0.10–0.27 min above** the 1/√12 = 0.2887 min quantisation floor, with Dhuhr the tightest at 0.0980. The tail is **305 values = 0.044 %**, and a row-consistency audit finds **4 structural impossibilities in 116,483 rows** of the definitional window (all four the السلوم Isha rows printed as 12:00–12:01) against **0 in 28,470 rows of 2027**. **The seasonal term is withdrawn from the method:** §12.10's SEASN 85.88 → 90.42 was fitted against a noon-declination engine, and through the shipped engine the same four coefficients *lose* **30,617** definitional and **9,831** held-out 2027 values, while a refit on the shipped engine also fails to transfer (+438 physical, −536 fitted). No prayer's national daily-mean residual carries a first annual harmonic above **R² 0.05** (Isha is 0.0005), so there is no seasonal signal left to model. **Era boundaries verified rather than assumed:** 78 of 82 cities show a ≥ 0.25 min longitude step month to month, which is why `ERAS` exists; 2024-01-01 is a clean single-day switch (18 cities), 2023-01 rolled out over four days, and 2023-05 scattered across twenty-plus dates from 04-30 to 05-25 — the mechanical explanation of the eleven-city 2023-05 residual cluster that D-027 records as a limitation of the published table, not of the fit. No model code changed and no printed value moved.
- **2026-12-20** — **The residual stays flat out of sample, the tail is 93.7 % assigned to named defects, and per-city era breakpoints fail the hold-out (§12.17, D-028).** A third external review made one objection that §12.16 could not answer about itself — its residual means were computed on the same rows whose coordinates were fitted on them — and proposed one accuracy improvement. Both are now measured. **The forward probe** (`scripts/probe_residual_forward.mjs`) builds the table on a fit window and scores windows sharing no dates with it. It validates itself twice: its in-sample means reproduce §12.16 to the fourth decimal (+0.013 / +0.007 / −0.000 / −0.013 / −0.008 / +0.000 on 696,894 values) and its forward 2027 run reproduces the shipped **92.469 %** all-city and **96.120 %** clean exactly. Out of sample the residual is flat: 2027 clean means **+0.005 / −0.011 / −0.005 / −0.006 / −0.002 / −0.016** min with RMSE excluding |e| > 2 of **0.291–0.306**, every prayer within **0.018 min** of the 0.2887 floor; and 2026 gives means +0.018 / +0.001 / +0.004 / +0.001 / +0.008 / −0.011 with **all 28,468 values inside |e| ≤ 2** and exact 96.909 / 97.253 / 97.984 / 92.402 / 97.281 / 96.993. **The reviewer's qualification is right in sample and too pessimistic forward:** the in-sample excess is 0.098–0.265 min, but splitting it by era shows Dhuhr pinned at 0.294–0.316 in every era while the horizon-dependent prayers inflate to 0.45–0.49 in exactly the 2023-05..12 era whose boundary was a three-week staggered rollout — the excess is the latitude fit absorbing era-boundary slop, and it does not transfer. **One small structure survives** and it is not the retired term: a first annual harmonic of 0.071 min (fajr) to 0.131 min (asr) at R² 0.98–0.99 on both forward years, i.e. 0.013–0.028° against §12.10's 0.083°/0.047°, with Dhuhr's 0.008 min at R² 0.23 as the control that the method manufactures nothing. Asr is double every other prayer and the only one whose monthly mean changes sign — recorded as an open question, not a finding, and no seasonal term is reintroduced. **The tail is exhaustively classified** (`probe_tail_classify.mjs`, `data/tail_classification.csv` / `.md`): **304 values at |e| > 5.0 min** (§12.16's 305 used |e| > 4.9; the one difference is a 4.983 value), of which `source_batch_fault` 256 (84.21 %), `source_hour_displacement` 25 (8.22 %), `source_row_inconsistent` 4, `source_wrong_cell` 2, and **`unexplained` 17 (5.59 %)** — one corrupted row at شرم الشيخ 2023-06-24, one isolated بدر maghrib, and الحمام on two 2022 dates where all six prayers sit at a constant −6.2 min. **93.7 % of the tail is a named defect of the Authority's table and 5.59 % is not.** **Per-city era breakpoints are not adopted:** on equal parameter counts the search found 18 local boundaries across 17 cities (mostly the new-town cohort at +2 days on 2023-05-01) and gained **+197** on the detection window, **+1** on 2026, and **−3** on the 2027 hold-out — overfitting, and the second candidate improvement this week after the seasonal term to fail transfer. `RESUME.md` open questions 2 and 6 are corrected to withdraw the "~8 s PM bias". No model code changed, `ERAS` keeps its four global dates, the five CI strings are unchanged, and v1's 80.240 / 99.667 remains its true score.

- **2026-12-20** — **D-029: D-028 reporting errors corrected; the annual harmonic transfers for Asr only; Meeus agrees with NREL SPA to ~1 s and the SPA swap buys no score; no model change (§12.17, §12.18).** A third external review found reporting errors in D-028 and asked for two controlled tests. **Corrections** (applied in §12.17 and stated in §12.18.1): the clean-city forward denominator is **27,375 per prayer (164,250)**, all-city **28,470 (170,820)**; the 2026 breakpoint score was not a hold-out — the true fit ≤ 2025-12-31 gives **+3** fitted (96.470 → 96.472 %) and **+1** physical (94.073 → 94.074 %), with 18 boundaries / 17 cities in both fit windows and 2027 −3; the tail is **304** at |e| > 5, **285/304 = 93.75 %** high-confidence source-data anomaly signature, +2 likely wrong-cell = 287/304 = 94.41 %, **17/304 = 5.59 %** unresolved, "confirmed" withdrawn, `الحمام` pair a hypothesis only; confidence labels high-confidence 281, likely 6, unresolved 17; the physical-tier harmonic amplitudes and the 0.015°/0.016° "what remains" sentence are withdrawn as wrong tier/panel. **Harmonic** (`probe_harmonic_transfer.mjs`, `data/harmonic_transfer.md`): fitted tier, 75 clean cities present in both years, 27,373 matched city-days/year, first annual harmonic per prayer on individual city-days, L = 365.2422, no refit across years, B = 2000 city-cluster bootstrap seed 20261220. Amplitudes 2026/2027: fajr 0.033/0.020, sunrise 0.024/0.014, dhuhr 0.008/0.008 (control), **asr 0.108/0.115**, maghrib 0.028/0.020, isha 0.029/0.025 min; all amplitude CIs exclude zero including Dhuhr, so transfer is the test. Only **Asr** transfers: 26→27 RMSE 0.013 vs 0.082 (gain +0.069 [+0.061, +0.072], r 0.995), 27→26 0.012 vs 0.076 (+0.064 [+0.054, +0.068], r 0.994); Dhuhr −0.001 both ways; the rest overlap zero or sit at its edge. Not adopted; Asr's ≈0.11 min ≈ 6.6 s ≈ 0.025° early-October residual recorded as an open mechanistic question. **Independent ephemeris** (`scripts/lib/spa.mjs`, NREL SPA Reda & Andreas 2004 checked against Tables A4.1/A5.1/A2.1; `probe_ephemeris_spa.mjs`, `data/ephemeris_spa.md`): 8,764 instants, declination RMS 4.199″ (max 13.275″), EqT RMS 1.108 s (max 2.655 s); 21,910 city-days / 131,460 event values, SPA−Meeus mean −0.569 s, RMS 1.119 s, mean |Δ| 0.938 s, p95 1.994 s, max 3.267 s, rounded-minute flips **2,066 (1.572 %)**, geometry closure 11–21″ RMS; ΔT 69.2 vs 0 shifts events 0.011–0.036 s. Score test (`probe_ephemeris_spa_score.mjs`, `data/ephemeris_spa_score.md`, forward clean 75-city, each engine refits its own tables): 2027 Meeus **96.120 %** vs SPA(ΔT=0) **96.141 %** (paired +34), 2026 Meeus **96.450 %** vs SPA **96.265 %** (−303); SPA ΔT=69.2 gives +34 / −296; RMSE unchanged at 0.293–0.296; the sign is mixed, so **Meeus is retained** and the SPA port stays as a verification tool. `scripts/README.md` documents the new probes; `scripts/eras_v2.mjs`, `scripts/eras.mjs`, parameters, thresholds and the five CI strings are untouched, both tiers stand, and v1's 80.240 / 99.667 remains its true score.

- **2026-12-20** — **D-030: Asr noon-shadow convention adopted as v2.1 canonical model.** §12.19 added with full description of the noon-shadow convention, implementation in `scripts/eras_v2.mjs` (iteration changed from `asrAlt(s.decl)` to `asrAlt(dNoon)` for the hour-angle step), and impact on scores: era-aware sample **89.25% exact / 99.82% within ±1 min** (696,894 values), 2027 forward-validation clean 75-city subset **96.93% exact / 99.998% within ±1 min** (164,250 values; 93.24% / 96.61% over all 170,820).

- **2026-12-20** — **D-031: v2.1 release hardening after two independent reviews of D-030. No model change.** Documentation sweep (RESUME §4 Asr row, `collab/STATE.md`, `docs/cloud/` kit and notebooks, report §8.5 tier mix-up, FINDINGS TL;DR annotations), a 2027-is-forward-validation qualification, CI repair (the `IDENTICAL` check could never pass on a fresh checkout without a live database; `data/export/observations.sha256` is now committed and compared), SPA self-check hard assertions registered in CI, an Asr per-prayer CI grep, and the all-city Asr transit test (**mean 0.004 / max 0.028 min, 131 of 29,930 rounded-minute changes** → the 12:00 noon shadow stays). The NREL SPA report is now tracked under `sources/literature/`. Full detail in D-031.

- **2026-12-20** — **D-032: CI database provisioning fixed; the verify pipeline passes on a fresh checkout. No model change.** Follow-up to ChatGPT's D-031 review, which found the verify job still failed on a fresh clone: `eras_v2.mjs` opens `data/esa.sqlite` (gitignored, absent from a fresh checkout) but `rebuild_db.mjs --verify` only built a throwaway `data/.esa.verify.sqlite`, so verification passed while the engine that followed failed. Fixed by building the DB first — `node scripts/rebuild_db.mjs --force` in the verify job, before `--verify` and `eras_v2.mjs` — plus `set -euo pipefail` so failures cannot be masked. Fixed a latent v1-baseline check bug (grep `80.240` → `80.24%`). Proven on a fresh clone: `--force` builds 146669/2191/6 rows, `--verify` prints IDENTICAL (a66857e…), all six `eras_v2.mjs` greps match, `eras.mjs` prints 80.24%, SPA self-check passes, tree stays clean. README now states 2027 is forward validation (used once for Asr method selection, D-030; 2028 is the next blind set); `observations.sha256` documented as an observations/model-input digest. Full detail in D-032.
