// Probe 3: why do طابا / بلطيم / الحمام / برنيس fail?
// Compare fitted coordinates against real-world coordinates, and inspect the
// raw published row structure for those cities.
import { DatabaseSync } from 'node:sqlite';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const db = new DatabaseSync('data/esa.sqlite');
const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

const all = db.prepare(
  "select date,city_key,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha,raw_times from observations where provider='esa_daily'"
).all();

const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

const suspects = ['طابا', 'بلطيم', 'الحمام', 'برنيس'];
const byCity = new Map();
for (const r of all) {
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

console.log('=== suspect cities: raw row integrity ===');
for (const s of suspects) {
  const rs = byCity.get(s);
  if (!rs) { console.log(`  ${s}: NOT IN DB`); continue; }
  const bad = rs.filter((r) => !r.sunrise || !r.maghrib || r.sunrise === '' || r.maghrib === '');
  const fajrOnly = rs.filter((r) => r.fajr && !r.sunrise);
  console.log(`  ${s.padEnd(10)} rows ${rs.length}  ${rs[0].date}..${rs[rs.length - 1].date}  missing sunrise/maghrib: ${bad.length}  fajr-only: ${fajrOnly.length}`);
}

console.log('\n=== sample raw rows (2024 era) ===');
for (const s of suspects) {
  const r = byCity.get(s)?.find((x) => x.date === '2024-06-15');
  if (!r) continue;
  console.log(`  ${s}: ${r.date} f=${r.fajr} s=${r.sunrise} d=${r.dhuhr} a=${r.asr} m=${r.maghrib} i=${r.isha}`);
  if (r.raw_times) console.log(`     raw: ${String(r.raw_times).slice(0, 160)}`);
}

console.log('\n=== fitted coordinates (2024+ era) vs plausible geography ===');
const KNOWN = {
  'طابا': { lat: 29.49, lon: 34.90 },
  'بلطيم': { lat: 31.58, lon: 31.09 },
  'الحمام': { lat: 30.84, lon: 29.42 },
  'برنيس': { lat: 23.95, lon: 35.48 },
};
for (const s of suspects) {
  const rs = (byCity.get(s) ?? []).filter((r) => r.date >= '2024-01-01' && r.date <= '2026-12-09' && tzByDate.has(r.date));
  const lons = [], lats = [];
  for (const r of rs) {
    if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const { eqtime, decl } = solar(y, m, d, 12, tz);
    lons.push((720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4);
    if (Math.abs(decl) > 12) {
      const lat = latFromDayLength(parseHM(r.maghrib) - parseHM(r.sunrise), decl);
      if (lat && lat > 15 && lat < 35) lats.push(lat);
    }
  }
  const k = KNOWN[s];
  console.log(
    `  ${s.padEnd(10)} fit lat ${median(lats)?.toFixed(3) ?? '-'}  lon ${median(lons)?.toFixed(3) ?? '-'}   |  known lat ${k.lat} lon ${k.lon}   n_lat ${lats.length}`
  );
}

// Taba deep dive: what does Dhuhr imply?
console.log('\n=== طابا: Dhuhr-implied longitude by era ===');
const taba = (byCity.get('طابا') ?? []).filter((r) => r.dhuhr && tzByDate.has(r.date));
const eras = [
  ['2022', '2022-01-01', '2022-12-31'], ['2023a', '2023-01-01', '2023-04-30'],
  ['2023b', '2023-05-01', '2023-12-31'], ['2024+', '2024-01-01', '2026-12-09'],
];
for (const [id, f, t] of eras) {
  const rs = taba.filter((r) => r.date >= f && r.date <= t);
  const lons = rs.map((r) => {
    const [y, m, d] = ymd(r.date);
    const { eqtime } = solar(y, m, d, 12, tzByDate.get(r.date));
    return (720 + 60 * tzByDate.get(r.date) - eqtime - parseHM(r.dhuhr)) / 4;
  });
  console.log(`  ${id.padEnd(6)} n ${String(rs.length).padStart(4)}  lon median ${median(lons)?.toFixed(4) ?? '-'}  (real 34.90)`);
}
