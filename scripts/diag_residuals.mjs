// Where do the big residuals live? (city? month? isolated days?)
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solarNoonMin, solar, fmt } from './lib/sun.mjs';
import { latFromDayLength, parseHM } from './lib/solar.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const rows = db.prepare("select date,city_key,city_label,dhuhr,sunrise,maghrib,fajr,isha from observations where provider='esa_daily' order by city_key,date").all();

const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : null; };
const Y = (s) => Number(s.slice(0, 4));
const M = (s) => Number(s.slice(5, 7));
const D = (s) => Number(s.slice(8, 10));
const ymd = (s) => [Y(s), M(s), D(s)];

// tz per date from Cairo
const byDate = new Map();
for (const r of rows) if (r.city_key === 'القاهرة') byDate.set(r.date, r);
const tzByDate = new Map();
for (const [date, r] of byDate) {
  const [yy, mm, dd] = ymd(date);
  const noon0 = solarNoonMin(yy, mm, dd, 31.2357, 0);
  tzByDate.set(date, Math.round((parseHM(r.dhuhr) - noon0) / 60));
}

const cities = new Map();
for (const r of rows) {
  if (!cities.has(r.city_key)) cities.set(r.city_key, []);
  cities.get(r.city_key).push(r);
}

const out = [];
for (const [key, rs] of cities) {
  const usable = rs.filter(r => tzByDate.has(r.date));
  if (usable.length < 60) continue;
  const lons = usable.map(r => {
    const tz = tzByDate.get(r.date);
    const { eqtime } = solar(...ymd(r.date), 12, tz);
    return (720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4;
  });
  const lon = med(lons);
  const lats = [];
  for (const r of usable) {
    const { decl } = solar(...ymd(r.date), 12);
    if (Math.abs(decl) < 12) continue;
    const lat = latFromDayLength(parseHM(r.maghrib) - parseHM(r.sunrise), decl);
    if (lat != null && lat > 20 && lat < 33) lats.push(lat);
  }
  const lat = med(lats);

  // residual of dhuhr vs fitted lon, per month
  const byMonth = new Map();
  let bad = 0;
  for (const r of usable) {
    const tz = tzByDate.get(r.date);
    const noon = solarNoonMin(...ymd(r.date), lon, tz);
    const res = parseHM(r.dhuhr) - noon;
    if (Math.abs(res) > 4) bad++;
    const mk = r.date.slice(0, 7);
    if (!byMonth.has(mk)) byMonth.set(mk, []);
    byMonth.get(mk).push(res);
  }
  // biggest month-to-month swing in mean residual
  const means = [...byMonth.entries()].map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]).sort();
  const vals = means.map(e => e[1]);
  const swing = Math.max(...vals) - Math.min(...vals);
  out.push({ key, n: usable.length, lat: +lat.toFixed(3), lon: +lon.toFixed(3), bad, badPct: +(100 * bad / usable.length).toFixed(1), swing: +swing.toFixed(2), first: usable[0].date, last: usable.at(-1).date, means });
}

out.sort((a, b) => b.badPct - a.badPct);
console.log('city                        n     lat    lon   bad(dhuhr>4m)  swing  range');
for (const o of out.slice(0, 25)) {
  console.log(`${o.key.padEnd(24)} ${String(o.n).padStart(5)} ${String(o.lat).padStart(6)} ${String(o.lon).padStart(7)}   ${String(o.badPct).padStart(5)}%   ${String(o.swing).padStart(5)}  ${o.first}..${o.last}`);
}
console.log('\n--- monthly mean dhuhr residual for worst 4:');
for (const o of out.slice(0, 4)) {
  console.log(o.key, o.means.map(([k, v]) => `${k}:${v.toFixed(1)}`).join(' '));
}
console.log('\n--- lon sanity: cities with lon outside 24.5..37');
console.log(out.filter(o => o.lon < 24.5 || o.lon > 37).map(o => `${o.key} ${o.lon}`).join(' | ') || 'none');

