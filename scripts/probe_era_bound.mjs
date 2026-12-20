// Probe: does the published headline reproduce under an explicit year bound?
// Replicates the eras.mjs scoring loop exactly, but parameterised by date range,
// so we can see which sample produces 80.24 / 99.667.
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const rows = db.prepare(
  "select date,city_key,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha from observations where provider='esa_daily' order by city_key,date"
).all();

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

const tzByDate = new Map();
for (const r of rows) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  const noon0 = solarNoonMin(y, m, d, 31.2357, 0);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - noon0) / 60));
}

const ERAS = [
  { id: '2022-01', from: '2022-01-01', to: '2022-01-31' },
  { id: '2022-02..12', from: '2022-02-01', to: '2022-12-31' },
  { id: '2023-01..04', from: '2023-01-01', to: '2023-04-30' },
  { id: '2023-05..12', from: '2023-05-01', to: '2023-12-31' },
  { id: '2024+', from: '2024-01-01', to: '2099-12-31' },
];
const eraOf = (date) => ERAS.find((e) => date >= e.from && date <= e.to);

const fit = (rs) => {
  const lons = [], lats = [];
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const { decl } = solar(y, m, d, 12, tz);
    lons.push((720 + 60 * tz - (solar(y, m, d, 12, tz).eqtime) - parseHM(r.dhuhr)) / 4);
    if (Math.abs(decl) > 12) {
      const lat = latFromDayLength(parseHM(r.maghrib) - parseHM(r.sunrise), decl);
      if (lat && lat > 20 && lat < 33) lats.push(lat);
    }
  }
  return { lon: median(lons), lat: median(lats), n: rs.length };
};

function score(from, to, label) {
  const inWindow = rows.filter((r) => r.date >= from && r.date <= to);
  const byCity = new Map();
  for (const r of inWindow) {
    if (!tzByDate.has(r.date)) continue;
    if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
    byCity.get(r.city_key).push(r);
  }
  const table = [];
  for (const [city, rs] of byCity) {
    const byEra = new Map();
    for (const r of rs) {
      const e = eraOf(r.date);
      if (!e) continue;
      if (!byEra.has(e.id)) byEra.set(e.id, []);
      byEra.get(e.id).push(r);
    }
    const fits = {};
    for (const [id, list] of byEra) fits[id] = fit(list);
    const ref = fits['2024+']?.lon ?? fits['2023-05..12']?.lon;
    const refLat = fits['2024+']?.lat ?? fits['2023-05..12']?.lat;
    const offs = {};
    for (const e of ERAS) {
      const f = fits[e.id];
      if (!f || f.n < 5 || !ref) continue;
      offs[e.id] = { n: f.n, dmin: (f.lon - ref) * 4, dlat: f.lat && refLat ? f.lat - refLat : null };
    }
    table.push({ city, refLon: ref, refLat, offs });
  }

  let exact = 0, total = 0, within1 = 0;
  const per = {};
  for (const c of table) {
    for (const [era, o] of Object.entries(c.offs)) {
      const list = byCity.get(c.city).filter((r) => eraOf(r.date).id === era);
      const lon = c.refLon + o.dmin / 4;
      const lat = c.refLat + (o.dlat ?? 0);
      if (lon == null || lat == null) continue;
      for (const r of list) {
        if (r.date < from || r.date > to) continue;
        const [y, m, d] = ymd(r.date);
        const tz = tzByDate.get(r.date);
        const { decl } = solar(y, m, d, 12, tz);
        const noon = solarNoonMin(y, m, d, lon, tz);
        const H = (deg) => Math.acos(
          (Math.sin((deg * Math.PI) / 180) - Math.sin((lat * Math.PI) / 180) * Math.sin((decl * Math.PI) / 180)) /
          (Math.cos((lat * Math.PI) / 180) * Math.cos((decl * Math.PI) / 180))
        ) * (180 / Math.PI) / 15 * 60;
        const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * Math.PI / 180))) * 180 / Math.PI;
        const model = {
          fajr: noon - H(-19.5), sunrise: noon - H(-0.833), dhuhr: noon,
          asr: noon + H(alt), maghrib: noon + H(-0.833), isha: noon + H(-17.5),
        };
        for (const [k, v] of Object.entries(model)) {
          per[k] ??= [0, 0, 0];
          const off = parseHM(r[k]) - Math.round(v);
          per[k][1]++;
          if (off === 0) { per[k][0]++; exact++; }
          if (Math.abs(off) <= 1) { per[k][2]++; within1++; }
          total++;
        }
      }
    }
  }
  console.log(`\n=== ${label}  (${from} .. ${to}) ===`);
  console.log(`  exact   ${exact}/${total} = ${((exact / total) * 100).toFixed(3)}%`);
  console.log(`  within1 ${within1}/${total} = ${((within1 / total) * 100).toFixed(3)}%`);
  for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const [a, b, c] = per[k];
    console.log(`    ${k.padEnd(8)} exact ${((a / b) * 100).toFixed(2)}%   ±1 ${((c / b) * 100).toFixed(2)}%`);
  }
  return { exact, total, within1 };
}

// published headline claims 116,149 rows / 696,894 values on Cairo's 1,470 dates
const cairoDates2022to2026 = [...new Set(rows.filter((r) => r.city_key === 'القاهرة' && r.date <= '2026-12-31').map((r) => r.date))];
console.log('Cairo dates 2022..2026 :', cairoDates2022to2026.length);
console.log('Cairo dates 2022..2027 :', [...new Set(rows.filter((r) => r.city_key === 'القاهرة').map((r) => r.date))].length);

score('2022-01-01', '2026-12-31', 'A: 2022-2026 only (proposed headline bound)');
score('2022-01-01', '2027-12-31', 'B: everything (what eras.mjs does today)');
score('2024-01-01', '2026-12-31', 'C: clean era 2024-2026 only');
