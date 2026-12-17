import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const q = (sql, ...p) => db.prepare(sql).all(...p);
console.log('--- Cairo 2026-12-06 (expect 05:05 06:37 11:46 14:36 16:55 18:17)');
console.log(q("select date,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha from observations where date='2026-12-06' and city_label like '%قاهر%'"));
console.log('--- totals');
console.log(q('select count(distinct date) dates, count(*) values_, count(distinct city_key) cities from observations'));
console.log('--- rows per date, newest first');
console.log(q('select date,count(*) n from observations group by date order by date desc limit 5'));
console.log('--- days table');
console.log(q('select status,count(*) n from days group by status'));
