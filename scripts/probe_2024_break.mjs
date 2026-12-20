// Probe 4: the 2024 coordinate break.
//
// The era table in scripts/eras.mjs uses '2024+' as its reference era, so any
// coordinate change ESA made AT 2024 becomes the baseline and is invisible.
// This probe measures, per city, the Dhuhr-implied longitude in each era and
// tests whether 2024+ differs from the 2023-05..12 era.
//
// Consequence: cities with a 2024+ break are systematically mis-centred in
// the canonical model, and the "clean city" count is overstated.
import { DatabaseSync } from 'node:sqlite';
import { solar, solarNoonMin, parseHM } from './lib/sun.mjs';

const db = new DatabaseSync('data/esa.sqlite');
const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

const all = db.prepare(
  "select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha from observations where provider='esa_daily'"
).all();

const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

const byCity = new Map();
for (const r of all) {
  if (!tzByDate.has(r.date) || !r.dhuhr) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const eraLon = (rs, from, to) => {
  const v = rs.filter((r) => r.date >= from && r.date <= to).map((r) => {
    const [y, m, d] = ymd(r.date);
    const { eqtime } = solar(y, m, d, 12, tzByDate.get(r.date));
    return (720 + 60 * tzByDate.get(r.date) - eqtime - parseHM(r.dhuhr)) / 4;
  });
  return v.length >= 5 ? median(v) : null;
};

const rows = [];
for (const [city, rs] of byCity) {
  const a = eraLon(rs, '2023-05-01', '2023-12-31');
  const b = eraLon(rs, '2024-01-01', '2026-12-09');
  const c = eraLon(rs, '2027-01-01', '2027-12-31');
  if (a == null || b == null) continue;
  rows.push({ city, lon2023: a, lon2024: b, lon2027: c, dmin: (b - a) * 4 });
}
rows.sort((x, y) => Math.abs(y.dmin) - Math.abs(x.dmin));

console.log(`cities measured: ${rows.length}`);
console.log('\n=== Dhuhr-implied longitude: 2023-05..12 vs 2024+ (minutes) ===');
console.log('  |delta| >= 1.0 min  (a real city move):');
const big = rows.filter((r) => Math.abs(r.dmin) >= 1.0);
for (const r of big) {
  console.log(`    ${r.dmin >= 0 ? '+' : ''}${r.dmin.toFixed(2).padStart(7)} min  lon ${r.lon2023.toFixed(3)} -> ${r.lon2024.toFixed(3)}   ${r.city}`);
}
console.log(`  count: ${big.length} / ${rows.length}`);
console.log(`  count |delta| >= 0.5 min: ${rows.filter((r) => Math.abs(r.dmin) >= 0.5).length}`);
console.log(`  count |delta| >= 0.25 min: ${rows.filter((r) => Math.abs(r.dmin) >= 0.25).length}`);
console.log(`  median |delta|: ${median(rows.map((r) => Math.abs(r.dmin))).toFixed(3)} min`);

// did the break persist into 2027, or revert?
console.log('\n=== does the 2024 value persist into 2027? ===');
const pers = big.filter((r) => r.lon2027 != null);
let persist = 0;
for (const r of pers) {
  const d = (r.lon2027 - r.lon2024) * 4;
  if (Math.abs(d) < 0.5) persist++;
  else console.log(`    reverted/moved again: ${r.city}  2024 ${r.lon2024.toFixed(3)} -> 2027 ${r.lon2027.toFixed(3)}`);
}
console.log(`  persists: ${persist} / ${pers.length}`);
