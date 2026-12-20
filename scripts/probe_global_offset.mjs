// scripts/probe_global_offset.mjs
//
// probe_lat_bias.mjs settled what the coordinate refinement actually is. My
// geometric latitude fitter agrees with the independent reference in
// data/city_fit.json to a mean of -0.002 deg (sd 0.005). But the refinement then
// drags latitude AWAY from that reference in 78 of 79 cities, by about +0.021 deg
// north. So the refined coordinates are not recovered geography: they are a
// 156-parameter compensation for a one-sided model bias.
//
// The obvious question is how much of that compensation one number can do.
//
//   Model: the same event-instant model as eras_v2, but every city's latitude is
//          shifted by the same global delta before use. Longitude is NOT shifted
//          (the refinement left longitude unbiased: median -0.001 deg).
//
//   Search: delta over -0.010 .. +0.060 deg, horizon over -0.821 .. -0.857,
//           refined on the fit window 2024-01-01..2026-12-09 only.
//   Report: held-out 2027, corrupt-label cities excluded.
//
// If one global delta recovers most of the 96.740% that per-city refinement
// reached, the honest description of this model becomes "one fitted bias
// parameter", not "156 recovered coordinates".
//
// Usage: node scripts/probe_global_offset.mjs
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const FIT_FROM = '2024-01-01', FIT_TO = '2026-12-09';
const TEST_FROM = '2027-01-01', TEST_TO = '2027-12-31';
const CORRUPT_2027 = ['طابا', 'الحمام', 'بلطيم'];

const all = db.prepare(
  `select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations where provider='esa_daily' order by city_key,date`
).all();

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

const DEG = Math.PI / 180;
const Hfun = (deg, lat, decl) => {
  const c = (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
            (Math.cos(lat * DEG) * Math.cos(decl * DEG));
  if (c < -1 || c > 1) return NaN;
  return Math.acos(c) / DEG / 15 * 60;
};
const sunAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz);
const lonFromDhuhr = (r, tz) => {
  const [y, m, d] = ymd(r.date);
  return (720 + 60 * tz - solar(y, m, d, 12, tz).eqtime - parseHM(r.dhuhr)) / 4;
};

const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

// predict with an explicit horizon so the horizon can be swept
function predictMin(y, m, d, tz, lon, lat, horizon) {
  const noon = solarNoonMin(y, m, d, lon, tz);
  const dNoon = sunAt(y, m, d, 720, tz).decl;
  const transit = (t) => 720 + 60 * tz - 4 * lon - sunAt(y, m, d, t, tz).eqtime;
  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
    if (!Number.isFinite(t)) return NaN;
    for (let k = 0; k < 7; k++) {
      const s = sunAt(y, m, d, t, tz);
      const nn = transit(t);
      const nxt = after ? nn + Hfun(deg, lat, s.decl) : nn - Hfun(deg, lat, s.decl);
      if (!Number.isFinite(nxt)) return NaN;
      if (Math.abs(nxt - t) < 1e-8) { t = nxt; break; }
      t = nxt;
    }
    return t;
  };
  const asrAlt = (dl) => Math.atan(1 / (1 + Math.tan(Math.abs(lat - dl) * DEG))) / DEG;
  let ta = noon + Hfun(asrAlt(dNoon), lat, dNoon);
  for (let k = 0; k < 7 && Number.isFinite(ta); k++) {
    const s = sunAt(y, m, d, ta, tz);
    const nxt = transit(ta) + Hfun(asrAlt(s.decl), lat, s.decl);
    if (!Number.isFinite(nxt)) { ta = NaN; break; }
    if (Math.abs(nxt - ta) < 1e-8) { ta = nxt; break; }
    ta = nxt;
  }
  return [solve(-19.5, false), solve(horizon, false), transit(noon), ta,
          solve(horizon, true), solve(-17.5, true)];
}

// geometric latitude, fitted under the event-instant model at a reference horizon
function fitLat(rs, lon, horizon) {
  const lats = [];
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const rise = parseHM(r.sunrise), set = parseHM(r.maghrib);
    const noon = solarNoonMin(y, m, d, lon, tz);
    let dRise = sunAt(y, m, d, rise, tz).decl;
    let dSet = sunAt(y, m, d, set, tz).decl;
    let lat = null;
    for (let k = 0; k < 6; k++) {
      lat = latFromDayLength(set - rise, (dRise + dSet) / 2);
      if (!lat || lat < 15 || lat > 35) break;
      dRise = sunAt(y, m, d, noon - Hfun(horizon, lat, dRise), tz).decl;
      dSet = sunAt(y, m, d, noon + Hfun(horizon, lat, dSet), tz).decl;
    }
    if (lat && lat > 15 && lat < 35) lats.push(lat);
  }
  return median(lats);
}

const byCity = new Map();
for (const r of all) {
  if (!tzByDate.has(r.date)) continue;
  if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

// build the city table once, with geometric coordinates at the physical horizon
const cities = [];
for (const [city, cityRows] of byCity) {
  const fit = cityRows.filter((r) => r.date >= FIT_FROM && r.date <= FIT_TO);
  const test = cityRows.filter((r) => r.date >= TEST_FROM && r.date <= TEST_TO);
  if (fit.length < 300 || !test.length) continue;
  const lon = median(fit.map((r) => lonFromDhuhr(r, tzByDate.get(r.date))));
  const lat = fitLat(fit, lon, -0.833);
  if (lat == null) continue;
  cities.push({ city, lon, lat, fit, test, corrupt: CORRUPT_2027.includes(city) });
}

function score(rows, dLat, horizon, split) {
  let e = 0, n = 0;
  for (const c of cities) {
    if (c.corrupt) continue;
    for (const r of c[split]) {
      const [y, m, d] = ymd(r.date);
      const tz = tzByDate.get(r.date);
      const p = predictMin(y, m, d, tz, c.lon, c.lat + dLat, horizon);
      for (let i = 0; i < 6; i++) {
        const v = parseHM(r[KEYS[i]]);
        if (!Number.isFinite(v)) continue;
        n++;
        if (Number.isFinite(p[i]) && Math.round(p[i]) === v) e++;
      }
    }
  }
  return { e, n };
}

console.log('=== one global latitude offset vs horizon, cities excluded: corrupt 2027 labels ===');

// coarse sweep on the FIT window
const dLats = [];
for (let i = 0; i <= 7; i++) dLats.push(i * 0.010);   // 0 .. 0.070
const hor = [];
for (let h = -0.821; h >= -0.861; h -= 0.004) hor.push(Number(h.toFixed(3)));

let bestFit = { dLat: 0, horizon: -0.833, pct: -1 };
const grid = [];
for (const dLat of dLats) {
  for (const h of hor) {
    const s = score(null, dLat, h, 'fit');
    const p = s.e / s.n * 100;
    grid.push({ dLat, horizon: h, p });
    if (p > bestFit.pct) bestFit = { dLat, horizon: h, pct: p };
  }
}

console.log('');
console.log('fit-window exact %, by dLat (rows) x horizon (cols)');
process.stdout.write('  dLat  ');
for (const h of hor) process.stdout.write(h.toFixed(3).padStart(8));
console.log('');
for (const dLat of dLats) {
  process.stdout.write(`  ${dLat.toFixed(3)} `);
  for (const h of hor) {
    const g = grid.find((x) => x.dLat === dLat && x.horizon === h);
    process.stdout.write(g.p.toFixed(3).padStart(8));
  }
  console.log('');
}

console.log('');
console.log(`best on fit window: dLat ${bestFit.dLat.toFixed(3)}  horizon ${bestFit.horizon}  fit ${bestFit.pct.toFixed(3)}%`);

const testBest = score(null, bestFit.dLat, bestFit.horizon, 'test');
console.log(`  held-out 2027   : ${(testBest.e / testBest.n * 100).toFixed(3)}%  (${testBest.e}/${testBest.n})`);

// reference points for comparison
for (const [label, dLat, h] of [
  ['zero offset, physical horizon', 0.000, -0.833],
  ['zero offset, fitted horizon   ', 0.000, -0.845],
]) {
  const s = score(null, dLat, h, 'test');
  console.log(`  ${label}: 2027 ${(s.e / s.n * 100).toFixed(3)}%`);
}
