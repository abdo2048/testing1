import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('data/esa.sqlite');
const rows = db.prepare(
  "select city_key, city_label, count(*) n, min(date) mn, max(date) mx from observations where provider='esa_daily' and date>='2027-01-01' group by city_key order by n asc limit 10"
).all();
for (const r of rows) console.log(r.n, r.mn, r.mx, JSON.stringify(r.city_label));
