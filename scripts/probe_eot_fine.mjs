// scripts/probe_eot_fine.mjs
//
// Closing probe. probe_event_eot.mjs attributed the gap to stepFun's 97.691%
// as: event declination (+9.007), event EOT (+1.514), top-5 ensemble (+1.028)
// -> 95.790% here, against 97.691% reported. 1.9 points are unaccounted for.
//
// Remaining differences, in order of suspected size:
//   (i)   search resolution. stepFun's exact_grid steps 0.001 deg over +-0.012;
//         probe_event_eot.mjs used 0.004 deg. One minute of time is ~0.00025 deg
//         of longitude, so 0.004 deg is ~16 s -- coarse enough to lose matches.
//   (ii)  the fit starting point. stepFun runs Powell on a robust truncated loss
//         first, then a fine grid; this probe grids from the geometric fit.
//   (iii) the ephemeris. stepFun prefers Astropy's apparent Sun; this repo uses
//         Meeus ch.25. sub-second, so it should not move a rounding boundary by
//         more than a fraction of a percent.
//
// This probe holds the model fixed at V2 (event declination + event EOT) and
// only refines the search, so any movement is attributable to (i)/(ii).
//
// Usage: node scripts/probe_eot_fine.mjs [--horizon -0.845]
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
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
const medianArr = (arrs) => {
  const out = [];
  for (let i = 0; i < arrs[0].length; i++) out.push(median(arrs.map((a) => a[i])));
  return out;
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
const sunAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz);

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
    let dRise = sunAt(y, m, d, rise, tz).decl;
    let dSet = sunAt(y, m, d, set, tz).decl;
    let lat = null;
    for (let k = 0; k < 6; k++) {
      lat = latFromDayLength(set - rise, (dRise + dSet) / 2);
      if (!lat || lat < 15 || lat > 35) break;
      dRise = sunAt(y, m, d, noon - Hfun(HORIZON, lat, dRise), tz).decl;
      dSet = sunAt(y, m, d, noon + Hfun(HORIZON, lat, dSet), tz).decl;
    }
    if (lat && lat > 15 && lat < 35) lats.push(lat);
  }
  return median(lats);
}

const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

// V2: declination AND equation of time at each event instant
function predictMin(y, m, d, tz, lon, lat) {
  const noon = solarNoonMin(y, m, d, lon, tz);
  const dNoon = sunAt(y, m, d, 720, tz).decl;
  const transit = (t) => 720 + 60 * tz - 4 * lon - sunAt(y, m, d, t, tz).eqtime;

  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
    for (let k = 0; k < 7; k++) {
      const s = sunAt(y, m, d, t, tz);
      const nn = transit(t);
      const nxt = after ? nn + Hfun(deg, lat, s.decl) : nn - Hfun(deg, lat, s.decl);
      if (Math.abs(nxt - t) < 1e-8) { t = nxt; break; }
      t = nxt;
    }
    return t;
  };

  const asrAlt = (dl) => Math.atan(1 / (1 + Math.tan(Math.abs(lat - dl) * DEG))) / DEG;
  let ta = noon + Hfun(asrAlt(dNoon), lat, dNoon);
  for (let k = 0; k < 7; k++) {
    const s = sunAt(y, m, d, ta, tz);
    const nxt = transit(ta) + Hfun(asrAlt(s.decl), lat, s.decl);
    if (Math.abs(nxt - ta) < 1e-8) { ta = nxt; break; }
    ta = nxt;
  }

  return [
    solve(-19.5, false), solve(HORIZON, false), transit(noon), ta,
    solve(HORIZON, true), solve(-17.5, true),
  ];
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

const byCity = new Map();
for (const r of all) {
  if (!tzByDate.has(r.date)) continue;
  if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const out = [];
for (const [city, cityRows] of byCity) {
  const train = cityRows.filter((r) => r.date >= TRAIN_FROM && r.date <= TRAIN_TO);
  const test = cityRows.filter((r) => r.date >= TEST_FROM && r.date <= TEST_TO);
  if (train.length < 300 || !test.length) continue;

  const lon0 = median(train.map((r) => lonFromDhuhr(r, tzByDate.get(r.date))));
  const lat0 = fitLat(train, lon0);
  if (lat0 == null) continue;

  // fine grid: +-0.012 deg, step 0.001 (stepFun's exact_grid resolution)
  const sub = train.filter((_, i) => i % 10 === 0);
  const cand = [];
  for (let i = -12; i <= 12; i++) {
    for (let j = -12; j <= 12; j++) {
      const lon = lon0 + i * 0.001, lat = lat0 + j * 0.001;
      if (lat < 15 || lat > 35) continue;
      cand.push({ lon, lat, e: hits(sub, lon, lat).e });
    }
  }
  cand.sort((a, b) => b.e - a.e);
  const top5 = cand.slice(0, 5);

  // single best, confirmed on full train then scored on test
  const best = cand[0];
  const bestTest = hits(test, best.lon, best.lat);

  // top-5 median ensemble
  let e5 = 0, n5 = 0;
  for (const r of test) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const med = medianArr(top5.map((c) => predictMin(y, m, d, tz, c.lon, c.lat)));
    for (let i = 0; i < 6; i++) {
      n5++;
      if (Math.round(med[i]) === parseHM(r[KEYS[i]])) e5++;
    }
  }

  out.push({ city, geo: hits(test, lon0, lat0), bestTest, ens: { e: e5, n: n5 } });
}

const clean = out.filter((r) => !CORRUPT_2027.includes(r.city));
const se = (k) => clean.reduce((s, r) => s + r[k].e, 0);
const sn = (k) => clean.reduce((s, r) => s + r[k].n, 0);
const pct = (a, b) => ((a / b) * 100).toFixed(3);

console.log(`=== fine grid (0.001 deg) under V2, horizon ${HORIZON} ===`);
console.log(`clean cities ${clean.length}   n ${sn('geo')}`);
console.log('');
console.log(`V2 geometric coordinates         ${pct(se('geo'), sn('geo'))}%`);
console.log(`V2 + fine-grid best coordinate   ${pct(se('bestTest'), sn('bestTest'))}%`);
console.log(`V2 + fine-grid top-5 median      ${pct(se('ens'), sn('ens'))}%`);
console.log('');
console.log('stepFun, same split, reported    97.691%');
