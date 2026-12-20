// Probe 5: is the 2027 block label-correct?
//
// Probe 4 showed طابا's 2027 Dhuhr implies longitude 30.945 while the city is
// at 34.90. Two hypotheses:
//   H1 the 2027 rows are genuine but ESA moved طابا (implausible: 3.9 deg)
//   H2 the 2027 harvest attached city labels to the wrong rows
//
// Test: for طابا's 2027 rows, find which city's 2024 rows the times actually
// match. If a clean permutation match exists, H2 holds.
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
  "select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha,source_url from observations where provider='esa_daily'"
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
  if (tz == null) return null;
  const { eqtime } = solar(y, m, d, 12, tz);
  return (720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4;
};

const byCityYear = new Map();
for (const r of all) {
  const y = r.date.slice(0, 4);
  const k = `${r.city_key}|${y}`;
  if (!byCityYear.has(k)) byCityYear.set(k, []);
  byCityYear.get(k).push(r);
}

const cities = [...new Set(all.map((r) => r.city_key))];
const lon2024 = new Map(), lon2027 = new Map();
for (const c of cities) {
  const a = (byCityYear.get(`${c}|2024`) ?? []).map(lonOf).filter((x) => x != null);
  const b = (byCityYear.get(`${c}|2027`) ?? []).map(lonOf).filter((x) => x != null);
  if (a.length) lon2024.set(c, median(a));
  if (b.length) lon2027.set(c, median(b));
}

console.log(`cities: ${cities.length}   with 2024: ${lon2024.size}   with 2027: ${lon2027.size}`);

// Which cities moved between 2024 and 2027?
const moved = [];
for (const c of cities) {
  if (!lon2024.has(c) || !lon2027.has(c)) continue;
  const d = (lon2027.get(c) - lon2024.get(c)) * 4;
  if (Math.abs(d) >= 1) moved.push({ c, d, a: lon2024.get(c), b: lon2027.get(c) });
}
moved.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
console.log(`\n=== cities whose 2027 longitude differs from 2024 by >= 1 min: ${moved.length} ===`);
for (const m of moved) console.log(`  ${m.d >= 0 ? '+' : ''}${m.d.toFixed(2).padStart(7)} min   ${m.a.toFixed(3)} -> ${m.b.toFixed(3)}   ${m.c}`);

// Cross-match: does each moved city's 2027 longitude equal some other city's 2024 longitude?
console.log('\n=== cross-match moved cities against all 2024 longitudes ===');
for (const m of moved) {
  let best = null;
  for (const [c, l] of lon2024) {
    if (c === m.c) continue;
    const d = Math.abs(l - m.b) * 4;
    if (!best || d < best.d) best = { c, d, l };
  }
  console.log(`  ${m.c.padEnd(20)} 2027 lon ${m.b.toFixed(3)}  ~=  ${best.c} (${best.l.toFixed(3)}) gap ${best.d.toFixed(2)} min`);
}

// Is the whole 2027 set a permutation? compare sorted longitude multisets
const s24 = [...lon2024.values()].sort((a, b) => a - b);
const s27 = [...lon2027.values()].sort((a, b) => a - b);
if (s24.length === s27.length) {
  let maxGap = 0;
  for (let i = 0; i < s24.length; i++) maxGap = Math.max(maxGap, Math.abs(s24[i] - s27[i]));
  console.log(`\n  sorted-longitude multiset max gap 2024 vs 2027: ${(maxGap * 4).toFixed(2)} min`);
  console.log(`  (near 0 => the same set of places, just relabelled)`);
}

// Direct spot check: طابا 2027 row vs طابا 2024 row, same calendar day
console.log('\n=== طابا 2027-06-15 vs 2024-06-15 ===');
for (const y of ['2024', '2027']) {
  const r = (byCityYear.get(`طابا|${y}`) ?? []).find((x) => x.date === `${y}-06-15`);
  if (r) console.log(`  ${r.date}: f=${r.fajr} s=${r.sunrise} d=${r.dhuhr} a=${r.asr} m=${r.maghrib} i=${r.isha}`);
}
