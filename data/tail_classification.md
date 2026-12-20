# Classification of every residual in the tail

Window 2022-01-01..2026-12-09, fitted tier (horizon -0.845, latitude bias +0.020),
residual e = model - published in minutes. Tail defined as |e| > 5 min.

values in the tail: **304** of 696894

## By class

| class | values | share | sum \|e\| (min) | confidence | cities | dates | prayers |
|---|---:|---:|---:|---|---:|---:|---|
| source_batch_fault | 256 | 84.21% | 2763.0 | high-confidence source-data anomaly signature | 25 | 6 | asr,dhuhr,fajr,isha,maghrib,sunrise |
| source_hour_displacement | 25 | 8.22% | 1500.7 | high-confidence source-data anomaly signature/likely | 22 | 3 | asr,dhuhr,fajr |
| source_row_inconsistent | 4 | 1.32% | 2402.3 | high-confidence source-data anomaly signature | 1 | 4 | isha |
| source_wrong_cell | 2 | 0.66% | 99.6 | likely | 2 | 2 | dhuhr,isha |
| unexplained | 17 | 5.59% | 122.4 | unresolved | 3 | 4 | asr,dhuhr,fajr,isha,maghrib,sunrise |

## Accounting of the tail

- first three classes (batch fault + hour displacement + row inconsistent): 285/304 = 93.75%
- plus likely wrong cell (residual over 30 min, not a whole-hour multiple): 287/304 = 94.41%
- unresolved (unexplained): 17/304 = 5.59%
- total: 304/304 = 100.00%
- by confidence label: high-confidence source-data anomaly signature 281, likely 6, unresolved 17
  (within source_hour_displacement: 21 high-confidence signature, 4 likely because fewer than two adjacent days are sane)

"High-confidence source-data anomaly signature" names the shape of the anomaly in the
published values (row order violated, adjacent days sane, or many cities sharing one
date+prayer displacement). It does not claim an independently documented Authority
mechanism. The 17 unexplained values remain unresolved and are not assigned to a
source-fault class; the الحمام 2022-01-01/13 pair is only a hypothesis.

## Largest 25 values

| city | date | prayer | published | model | e (min) | class | confidence |
|---|---|---|---:|---:|---:|---|---|
| السلوم | 2023-06-13 | isha | 12:00 | 22:01 | 600.87 | source_row_inconsistent | high-confidence source-data anomaly signature |
| السلوم | 2023-06-15 | isha | 12:01 | 22:02 | 600.74 | source_row_inconsistent | high-confidence source-data anomaly signature |
| السلوم | 2023-06-12 | isha | 12:00 | 22:00 | 600.39 | source_row_inconsistent | high-confidence source-data anomaly signature |
| السلوم | 2023-06-14 | isha | 12:01 | 22:01 | 600.32 | source_row_inconsistent | high-confidence source-data anomaly signature |
| بلطيم | 2023-05-31 | asr | 17:33 | 16:33 | -60.44 | source_hour_displacement | high-confidence source-data anomaly signature |
| واحة سيوة | 2023-05-30 | fajr | 05:38 | 04:38 | -60.42 | source_hour_displacement | likely |
| كاترين | 2023-05-31 | asr | 17:15 | 16:15 | -60.39 | source_hour_displacement | high-confidence source-data anomaly signature |
| كفر الشيخ | 2023-05-31 | asr | 17:33 | 16:33 | -60.35 | source_hour_displacement | high-confidence source-data anomaly signature |
| الفرافرة | 2023-05-31 | asr | 17:35 | 16:35 | -60.32 | source_hour_displacement | high-confidence source-data anomaly signature |
| واحة سيوة | 2023-05-31 | asr | 17:50 | 16:50 | -60.25 | source_hour_displacement | high-confidence source-data anomaly signature |
| القصير | 2023-05-31 | asr | 17:07 | 16:07 | -60.20 | source_hour_displacement | high-confidence source-data anomaly signature |
| العريش | 2023-05-30 | fajr | 04:57 | 03:57 | -60.19 | source_hour_displacement | likely |
| برنيس | 2023-05-31 | asr | 16:56 | 15:56 | -60.16 | source_hour_displacement | high-confidence source-data anomaly signature |
| مرسي علم | 2023-05-31 | asr | 17:02 | 16:02 | -60.13 | source_hour_displacement | high-confidence source-data anomaly signature |
| 6اكتوبر | 2023-05-31 | asr | 17:30 | 16:30 | -60.07 | source_hour_displacement | high-confidence source-data anomaly signature |
| العلمين | 2023-05-31 | asr | 17:40 | 16:40 | -60.06 | source_hour_displacement | high-confidence source-data anomaly signature |
| موط (الداخلة ) | 2023-05-31 | asr | 17:27 | 16:27 | -59.97 | source_hour_displacement | high-confidence source-data anomaly signature |
| سفاجة | 2023-05-31 | asr | 17:10 | 16:10 | -59.96 | source_hour_displacement | high-confidence source-data anomaly signature |
| البويطي | 2023-05-31 | asr | 17:34 | 16:34 | -59.95 | source_hour_displacement | high-confidence source-data anomaly signature |
| دهب | 2023-05-31 | asr | 17:12 | 16:12 | -59.94 | source_hour_displacement | high-confidence source-data anomaly signature |
| نجع حمادي | 2023-05-31 | asr | 17:15 | 16:15 | -59.92 | source_hour_displacement | high-confidence source-data anomaly signature |
| واحة سيوة | 2023-05-31 | fajr | 05:37 | 04:37 | -59.91 | source_hour_displacement | likely |
| سيدي براني | 2023-05-31 | asr | 17:54 | 16:54 | -59.87 | source_hour_displacement | high-confidence source-data anomaly signature |
| راس سدر | 2023-05-31 | asr | 17:22 | 16:22 | -59.83 | source_hour_displacement | high-confidence source-data anomaly signature |
| ابوزنيمة | 2023-05-31 | asr | 17:19 | 16:19 | -59.81 | source_hour_displacement | high-confidence source-data anomaly signature |

## The unexplained residual budget: 17 values

| city | date | prayer | published | e (min) |
|---|---|---|---:|---:|
| شرم الشيخ | 2023-06-24 | isha | 20:58 | 14.69 |
| شرم الشيخ | 2023-06-24 | maghrib | 19:30 | 12.48 |
| بدر | 2023-08-15 | maghrib | 19:35 | 8.62 |
| الحمام | 2022-01-01 | isha | 18:36 | -6.87 |
| الحمام | 2022-01-13 | maghrib | 17:22 | -6.86 |
| الحمام | 2022-01-13 | fajr | 05:29 | -6.38 |
| الحمام | 2022-01-01 | maghrib | 17:12 | -6.38 |
| الحمام | 2022-01-13 | isha | 18:44 | -6.34 |
| الحمام | 2022-01-01 | fajr | 05:27 | -6.31 |
| الحمام | 2022-01-01 | dhuhr | 12:06 | -6.28 |
| الحمام | 2022-01-13 | sunrise | 07:01 | -6.24 |
| الحمام | 2022-01-13 | asr | 15:02 | -6.17 |
| الحمام | 2022-01-13 | dhuhr | 12:11 | -6.15 |
| الحمام | 2022-01-01 | sunrise | 07:00 | -6.08 |
| الحمام | 2022-01-01 | asr | 14:53 | -5.99 |
| شرم الشيخ | 2023-06-24 | fajr | 04:11 | -5.47 |
| شرم الشيخ | 2023-06-24 | dhuhr | 12:40 | 5.10 |
