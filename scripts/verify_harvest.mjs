import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const q = (sql, ...p) => db.prepare(sql).all(...p);

console.log('=== overall');
console.log(q(`select count(distinct date) dates, count(*) vals, count(distinct city_key) cities,
  min(date) first, max(date) last from observations where provider='esa_daily'`)[0]);

console.log('\n=== cities per month (2022-2023)');
for (const r of q(`select substr(date,1,7) m, count(distinct date) d,
      round(count(*)*1.0/count(distinct date),1) avg_rows, count(distinct city_key) cities
    from observations where provider='esa_daily' and date < '2023-04'
    group by m order by m`)) console.log(r);

console.log('\n=== 2022-01 detail');
console.log(q(`select count(distinct date) d, count(*) n, count(distinct city_key) c
  from observations where date like '2022-01%'`)[0]);
console.log(q(`select date, city_label, fajr, dhuhr, maghrib from observations
  where date='2022-01-15' order by city_label limit 6`));

console.log('\n=== missing dates per year');
for (const y of ['2022', '2023', '2024', '2025', '2026']) {
  const have = new Set(q(`select distinct date from observations where date like '${y}-%'`).map(r => r.date));
  const start = new Date(`${y}-01-01T00:00:00Z`), end = new Date(`${y}-12-31T00:00:00Z`);
  const miss = [];
  for (let t = start.getTime(); t <= end.getTime(); t += 86400000) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (d > '2026-12-09') break;
    if (!have.has(d)) miss.push(d);
  }
  console.log(`${y}: ${have.size} dates, missing ${miss.length}${miss.length ? ' → ' + miss.slice(0, 8).join(' ') : ''}`);
}

console.log('\n=== Dar al-Ifta snapshots vs ESA');
const darPath = join(ROOT, 'data', 'dar_wayback.json');
if (!existsSync(darPath)) { console.log('no dar_wayback.json'); process.exit(0); }
const dar = JSON.parse(readFileSync(darPath, 'utf8'));
const rows = Array.isArray(dar) ? dar : dar.rows || [];
console.log('dar snapshots:', rows.length);
let same = 0, diff = 0, noesa = 0;
const P = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
for (const r of rows) {
  const date = r.date || r.day;
  const city = r.city_label || r.city || 'القاهرة';
  const esa = db.prepare(`select * from observations where provider='esa_daily' and date=? and city_label=? limit 1`).get(date, city)
    || db.prepare(`select * from observations where provider='esa_daily' and date=? and city_key=? limit 1`).get(date, 'القاهرة');
  if (!esa) { noesa++; console.log(`  ${date} ${city}: no ESA row`); continue; }
  const bad = P.filter(p => String(r[p] || '').padStart(5, '0') !== String(esa[p] || '').padStart(5, '0'));
  if (bad.length === 0) { same++; console.log(`  ${date} ${city}: MATCH`); }
  else { diff++; console.log(`  ${date} ${city}: DIFF ${bad.map(p => `${p} ${r[p]} vs ${esa[p]}`).join(', ')}`); }
}
console.log(`\nDar: ${same} match, ${diff} differ, ${noesa} missing-ESA`);
