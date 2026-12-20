// scripts/probe_metric_fit.mjs
//
// Adjudication probe: is stepFun's 97.69% 2027 result a better MODEL, or only a
// better-fitting OBJECTIVE?
//
// eras_v2.mjs fits each city's reference latitude/longitude geometrically:
//   longitude  <- published Dhuhr (solar noon), exact by definition
//   latitude   <- published sunrise/sunset day length, exact by definition
// The coordinates are therefore estimates of real geography and are never
// tuned to maximise the exact-match rate.
//
// stepFun's esa-accuracy-benchmark.py does the opposite: it fixes the twilight
// angles and the horizon, then optimises latitude and longitude per city to
// maximise the same exact-match rate it later reports (fit_city + exact_grid,
// training window 2024-01-01..2026-12-09, scored 2027). Optimising a metric
// directly beats estimating geography, on that metric, by construction.
//
// This probe does exactly what stepFun does, inside this repo's own model
// (event-instant declination, nominal 19.5/17.5, the eras_v2 horizon), so the
// comparison is controlled: same model, same split, same objective, only the
// coordinate-fitting METHOD differs.
//
// Usage: node scripts/probe_metric_fit.mjs [--horizon -0.845]
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const argv = process.argv.slice(2);
const hi = argv.indexOf('--horizon');
const HORIZON = Number(hi >= 0 ? argv[hi + 1] : '-0.845');

const TRAIN_FROM = '2024-01-01', TRAIN_TO = '2026-12-09';
const TEST_FROM = '2027-01-01', TEST_TO = '2027-12-31';
const CORRUPT_2027 = ['طابا', 'الحمام', 'بلطيم'];

const all = db.prepare(
  `select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations where provider='esa_daily' order by city_key,date`
).all();

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  if (!a.length) return null;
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
const Hfun = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
  (Math.cos(lat * DEG) * Math.cos(decl * DEG))
) / DEG / 15 * 60;
const declAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz).decl;

const lonFromDhuhr = (r, tz) => {
  const [y, m, d] = ymd(r.date);
  const { eqtime } = solar(y, m, d, 12, tz);
  return (720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4;
};

function fitLat(rs, lon) {
  const lats = [];
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const rise = parseHM(r.sunrise), set = parseHM(r.maghrib);
    const noon = solarNoonMin(y, m, d, lon, tz);
    let dRise = declAt(y, m, d, rise, tz);
    let dSet = declAt(y, m, d, set, tz);
    let lat = null;
    for (let k = 0; k < 6; k++) {
      lat = latFromDayLength(set - rise, (dRise + dSet) / 2);
      if (!lat || lat < 15 || lat > 35) break;
      dRise = declAt(y, m, d, noon - Hfun(HORIZON, lat, dRise), tz);
      dSet = declAt(y, m, d, noon + Hfun(HORIZON, lat, dSet), tz);
    }
    if (lat && lat > 15 && lat < 35) lats.push(lat);
  }
  return median(lats);
}

const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

function predictMin(y, m, d, tz, lon, lat) {
  const noon = solarNoonMin(y, m, d, lon, tz);
  const dNoon = declAt(y, m, d, 720, tz);
  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
    for (let k = 0; k < 6; k++) {
      const dl = declAt(y, m, d, t, tz);
      const nxt = after ? noon + Hfun(deg, lat, dl) : noon - Hfun(deg, lat, dl);
      if (Math.abs(nxt - t) < 1e-7) { t = nxt; break; }
      t = nxt;
    }
    return t;
  };
  let ta = noon + Hfun(Math.atan(1 / (1 + Math.tan(Math.abs(lat - dNoon) * DEG))) / DEG, lat, dNoon);
  for (let k = 0; k < 6; k++) {
    const dl = declAt(y, m, d, ta, tz);
    const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - dl) * DEG))) / DEG;
    const nxt = noon + Hfun(alt, lat, dl);
    if (Math.abs(nxt - ta) < 1e-7) { ta = nxt; break; }
    ta = nxt;
  }
  return [solve(-19.5, false), solve(HORIZON, false), noon, ta, solve(HORIZON, true), solve(-17.5, true)];
}

function hits(rows, lon, lat) {
  let e = 0, n = 0;
  for (const r of rows) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const p = predictMin(y, m, d, tz, lon, lat);
    for (let i = 0; i < 6; i++) {
      n++;
      if (Math.round(p[i]) === parseHM(r[KEYS[i]])) e++;
    }
  }
  return { e, n };
}

// ---- search budget ------------------------------------------------------
// Fitting only needs enough days to resolve the optimum; scoring uses all.
const subOf = (rows) => rows.filter((_, i) => i % 10 === 0);
const COARSE = { span: 0.06, n: 9 };   // step 0.015 deg ~ 1.7 km
const FINE = { span: 0.015, n: 9 };    // step 0.00375 deg ~ 0.4 km

function ascend(rows, lon, lat) {
  let best = { lon, lat, e: hits(rows, lon, lat).e };
  for (const g of [COARSE, FINE]) {
    const c = { ...best };
    const step = (2 * g.span) / (g.n - 1);
    for (let i = 0; i < g.n; i++) {
      for (let j = 0; j < g.n; j++) {
        const la = c.lon - g.span + i * step;
        const lb = c.lat - g.span + j * step;
        if (lb < 15 || lb > 35) continue;
        const e = hits(rows, la, lb).e;
        if (e > best.e) best = { lon: la, lat: lb, e };
      }
    }
  }
  return best;
}

// ---- per city -----------------------------------------------------------
const byCity = new Map();
for (const r of all) {
  if (!tzByDate.has(r.date)) continue;
  if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const results = [];
for (const [city, rows] of byCity) {
  const train = rows.filter((r) => r.date >= TRAIN_FROM && r.date <= TRAIN_TO);
  const test = rows.filter((r) => r.date >= TEST_FROM && r.date <= TEST_TO);
  if (train.length < 300 || !test.length) continue;

  const lon0 = median(train.map((r) => lonFromDhuhr(r, tzByDate.get(r.date))));
  const lat0 = fitLat(train, lon0);
  if (lat0 == null) continue;

  const sub = subOf(train);
  const best = ascend(sub, lon0, lat0);

  results.push({
    city,
    geo: hits(test, lon0, lat0),
    tuned: hits(test, best.lon, best.lat),
    trainGeo: hits(train, lon0, lat0),
    trainTuned: hits(train, best.lon, best.lat),
    dLon: best.lon - lon0,
    dLat: best.lat - lat0,
  });
}

// ---- report -------------------------------------------------------------
const clean = results.filter((r) => !CORRUPT_2027.includes(r.city));
const se = (a, k) => a.reduce((s, r) => s + r[k].e, 0);
const sn = (a, k) => a.reduce((s, r) => s + r[k].n, 0);
const pct = (a, b) => ((a / b) * 100).toFixed(3);

console.log(`=== metric-fit probe, horizon ${HORIZON} ===`);
console.log(`cities: ${results.length}   fit ${TRAIN_FROM}..${TRAIN_TO}   scored ${TEST_FROM}..${TEST_TO}`);
console.log(`corrupt-label cities removed from headline: ${results.length - clean.length}`);
console.log('');
console.log('                    TRAIN exact         2027 exact');
console.log(`geometric          ${pct(se(clean, 'trainGeo'), sn(clean, 'trainGeo'))}%            ${pct(se(clean, 'geo'), sn(clean, 'geo'))}%`);
console.log(`metric-tuned       ${pct(se(clean, 'trainTuned'), sn(clean, 'trainTuned'))}%            ${pct(se(clean, 'tuned'), sn(clean, 'tuned'))}%`);
console.log(`denominators       ${sn(clean, 'trainGeo')} / ${sn(clean, 'geo')} values`);
console.log('');
const moved = clean.filter((r) => Math.hypot(r.dLon, r.dLat) > 0.005);
console.log(`cities whose fitted coordinate moved >0.005 deg: ${moved.length}/${clean.length}`);
console.log('largest moves (deg) and their 2027 exact% change:');
for (const r of [...clean].sort((a, b) => Math.hypot(b.dLon, b.dLat) - Math.hypot(a.dLon, a.dLat)).slice(0, 8)) {
  console.log(`  dLon ${r.dLon.toFixed(4).padStart(8)}  dLat ${r.dLat.toFixed(4).padStart(8)}   ` +
    `${pct(r.geo.e, r.geo.n)}% -> ${pct(r.tuned.e, r.tuned.n)}%`);
}
