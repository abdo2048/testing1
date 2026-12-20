// scripts/probe_era_boundaries.mjs
//
// scripts/probe_coord_breaks.mjs showed that the monthly longitude implied by
// published dhuhr steps by up to 16.8 minutes of time for a group of new cities,
// and that the steps sit at 2023-01, 2023-05 and 2024-01 — the same dates
// eras_v2.mjs uses as era boundaries. That is why the eras exist.
//
// This probe asks the next question: are the boundaries at the RIGHT dates?
// The residual probe isolated 2023-05-01..02 as a tail cluster, which would be
// explained if the Authority actually switched coordinates on 2023-05-03 rather
// than 2023-05-01, leaving two days fitted to the wrong level.
//
// Method: compute the daily implied longitude from published dhuhr for every
// city, then locate the single largest level change inside a window around each
// suspected boundary. Report the exact date and the size of the change.
//
// Usage: node scripts/probe_era_boundaries.mjs
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const WINDOWS = [
  { name: '2023-01 boundary (nominal 2023-01-01)', from: '2022-12-18', to: '2023-01-20' },
  { name: '2023-05 boundary (nominal 2023-05-01)', from: '2023-04-15', to: '2023-05-25' },
  { name: '2024-01 boundary (nominal 2024-01-01)', from: '2023-12-15', to: '2024-01-25' },
];

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

const all = db.prepare(
  `select city_key,date,dhuhr from observations
    where provider='esa_daily' and date between '2022-12-15' and '2024-01-25'
      and dhuhr is not null
    order by city_key,date`
).all();

const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

const lonOf = (r) => {
  const [y, m, d] = ymd(r.date);
  const tz = tzByDate.get(r.date);
  const { eqtime } = solar(y, m, d, 12, tz);
  return (720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4;
};

const byCity = new Map();
for (const r of all) {
  if (!tzByDate.has(r.date)) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const out = [];
const say = (s = '') => out.push(s);

const summary = new Map(); // date -> count of cities whose largest step is here

for (const w of WINDOWS) {
  say(`\n# ${w.name}`);
  const found = [];
  for (const [city, rs] of byCity) {
    const series = rs.filter((r) => r.date >= w.from && r.date <= w.to);
    if (series.length < 20) continue;
    // largest successive-day change in longitude, in minutes of time
    let best = { dmin: 0 };
    for (let i = 1; i < series.length; i++) {
      const a = solar(0, 1, 1, 0, 0); // no-op to keep imports honest
      void a;
      const dmin = (lonOf(series[i]) - lonOf(series[i - 1])) * 4;
      if (Math.abs(dmin) > Math.abs(best.dmin)) {
        best = { dmin, date: series[i].date, prev: series[i - 1].date };
      }
    }
    if (Math.abs(best.dmin) > 0.5) found.push({ city, ...best });
  }
  found.sort((a, b) => Math.abs(b.dmin) - Math.abs(a.dmin));
  say(`cities stepping > 0.5 min of time in the window: ${found.length} of ${byCity.size}`);
  for (const f of found) {
    say(`  step ${f.dmin > 0 ? '+' : ''}${f.dmin.toFixed(2).padStart(7)} min on ${f.date} (prev ${f.prev})  ${f.city}`);
    if (!summary.has(f.date)) summary.set(f.date, new Set());
    summary.get(f.date).add(f.city);
  }
}

say('\n# step dates, city counts');
for (const [date, set] of [...summary.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  say(`  ${date}  ${set.size} cities`);
}

writeFileSync(join(ROOT, 'data', 'era_boundaries.md'), out.join('\n') + '\n', 'utf8');
console.log(`wrote data/era_boundaries.md (${out.length} lines)`);
