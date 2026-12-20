// Probe: verify the claim that eras.mjs's provider filter is unbounded
// and quantify how many observation values fall inside vs outside the era window.
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solarNoonMin, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const rows = db.prepare(
  "select date,city_key,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha from observations where provider='esa_daily' order by city_key,date"
).all();

const ymd = (s) => s.split('-').map(Number);

console.log('raw rows from provider=esa_daily :', rows.length);
console.log('raw values  (rows x 6)          :', rows.length * 6);

const dates = [...new Set(rows.map((r) => r.date))].sort();
console.log('date span                        :', dates[0], '->', dates[dates.length - 1]);
console.log('distinct dates                   :', dates.length);

// reproduce the tz gate exactly as eras.mjs does it
const cairoDates = new Set(rows.filter((r) => r.city_key === 'القاهرة').map((r) => r.date));
console.log('dates with a Cairo tz reference   :', cairoDates.size);

const ERAS = [
  { id: '2022-01', from: '2022-01-01', to: '2022-01-31' },
  { id: '2022-02..12', from: '2022-02-01', to: '2022-12-31' },
  { id: '2023-01..04', from: '2023-01-01', to: '2023-04-30' },
  { id: '2023-05..12', from: '2023-05-01', to: '2023-12-31' },
  { id: '2024+', from: '2024-01-01', to: '2099-12-31' },
];
const eraOf = (d) => ERAS.find((e) => d >= e.from && d <= e.to);

let passGate = 0, noTz = 0, noEra = 0;
const droppedDates = new Set();
for (const r of rows) {
  if (!cairoDates.has(r.date)) { noTz++; droppedDates.add(r.date); continue; }
  if (!eraOf(r.date)) { noEra++; droppedDates.add(r.date); continue; }
  passGate++;
}
console.log('rows passing tz+era gate          :', passGate, '=', passGate * 6, 'values');
console.log('rows dropped for missing tz       :', noTz);
console.log('rows dropped for no matching era  :', noEra);
console.log('distinct dates dropped            :', droppedDates.size);
console.log('dropped dates sample             :', [...droppedDates].sort().slice(0, 12).join(', '));

// rows that survive the gate but lose data later in the scoring loop
// (lon/lat null), which would be a second, silent reduction
console.log('\n--- by year (raw) ---');
const byYear = {};
for (const r of rows) {
  const y = r.date.slice(0, 4);
  byYear[y] = (byYear[y] ?? 0) + 1;
}
for (const [y, n] of Object.entries(byYear).sort()) console.log(' ', y, String(n).padStart(7), 'rows', String(n * 6).padStart(9), 'values');
