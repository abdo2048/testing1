import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const cairo = db.prepare("select fajr,sunrise,dhuhr,asr,maghrib,isha,hijri,fetched_at from observations where provider='esa_daily' and date='2024-12-31' and city_key='القاهرة'").get();
console.log('cairo 2024-12-31:', JSON.stringify(cairo));

const distinct = db.prepare("select count(distinct hijri) n from observations").get();
console.log('distinct hijri labels:', distinct.n);
const top = db.prepare("select hijri, count(*) c, min(date) d0, max(date) d1, min(fetched_at) f0, max(fetched_at) f1 from observations group by hijri order by c desc limit 8").all();
for (const r of top) console.log(`  ${r.c.toString().padStart(6)}  ${r.hijri}   dates ${r.d0}..${r.d1}   fetched ${r.f0}..${r.f1}`);

const cairoHist = db.prepare("select date,hijri from observations where provider='esa_daily' and city_key='القاهرة' and date in ('2022-03-01','2023-07-01','2024-12-31','2025-06-01','2026-12-06') order by date").all();
for (const r of cairoHist) console.log('  ', r.date, '->', r.hijri);
