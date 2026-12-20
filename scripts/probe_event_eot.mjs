// scripts/probe_event_eot.mjs
//
// Attribution probe. stepFun reports 97.691% exact on 75 clean cities for 2027
// (train 2024-01-01..2026-12-09). This repo's v2 engine scored 93.247% on the
// same cities, same split, same objective, back when it still held the equation
// of time at local noon. That measurement is what motivated this probe. Two
// ingredients differed:
//
//   (A) equation of time. The v1 engine (eras.mjs) holds the equation of time
//       at local noon and refreshes only the declination at each event instant.
//       stepFun's model6 refreshes BOTH declination and equation of time at
//       every event instant — and eras_v2 now does the same, so variant V2
//       below is the shipped model and V1 is the historical intermediate this
//       probe was written to separate from it (FINDINGS §12.13).
//   (B) ensemble. stepFun predicts with the median of its top-5 candidate
//       parameter sets (exact_grid), selected on training data. Averaging
//       neighbouring parameter estimates suppresses quantisation noise.
//
// Both are cheap. This probe turns them on one at a time so the 4.4-point gap
// can be attributed rather than guessed at.
//
//   V0  noon EOT   + noon declination      (repo v1 model, eras.mjs)
//   V1  noon EOT   + event declination     (v2 before the event-instant refresh)
//   V2  event EOT  + event declination     (shipped eras_v2)
//   V3  V2 + median of top-5 parameter sets
//
// Usage: node scripts/probe_event_eot.mjs [--horizon -0.845]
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
const declAt = (y, m, d, tmin, tz) => sunAt(y, m, d, tmin, tz).decl;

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

// variant: 'v0' noon EOT + noon decl; 'v1' noon EOT + event decl;
//          'v2' event EOT + event decl
function predictMin(y, m, d, tz, lon, lat, variant) {
  const noon = solarNoonMin(y, m, d, lon, tz);
  const sNoon = sunAt(y, m, d, 720, tz);
  const dNoon = sNoon.decl;

  if (variant === 'v0') {
    // declination and EOT both frozen at noon
    const asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - dNoon) * DEG))) / DEG;
    return [
      noon - Hfun(-19.5, lat, dNoon),
      noon - Hfun(HORIZON, lat, dNoon),
      noon,
      noon + Hfun(asrAlt, lat, dNoon),
      noon + Hfun(HORIZON, lat, dNoon),
      noon + Hfun(-17.5, lat, dNoon),
    ];
  }

  // event-instant: solve for t, refreshing declination and (v2) the transit
  // time from the equation of time at that instant.
  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
    for (let k = 0; k < 6; k++) {
      const s = sunAt(y, m, d, t, tz);
      const nn = variant === 'v2'
        ? 720 + 60 * tz - 4 * lon - s.eqtime
        : noon;
      const nxt = after ? nn + Hfun(deg, lat, s.decl) : nn - Hfun(deg, lat, s.decl);
      if (Math.abs(nxt - t) < 1e-7) { t = nxt; break; }
      t = nxt;
    }
    return t;
  };

  // Asr: shadow ratio 1, using the transit declination
  let ta = noon + Hfun(Math.atan(1 / (1 + Math.tan(Math.abs(lat - dNoon) * DEG))) / DEG, lat, dNoon);
  for (let k = 0; k < 6; k++) {
    const s = sunAt(y, m, d, ta, tz);
    const nn = variant === 'v2' ? 720 + 60 * tz - 4 * lon - s.eqtime : noon;
    const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - s.decl) * DEG))) / DEG;
    const nxt = nn + Hfun(alt, lat, s.decl);
    if (Math.abs(nxt - ta) < 1e-7) { ta = nxt; break; }
    ta = nxt;
  }

  const dhuhr = variant === 'v2'
    ? 720 + 60 * tz - 4 * lon - sunAt(y, m, d, noon, tz).eqtime
    : noon;

  return [solve(-19.5, false), solve(HORIZON, false), dhuhr, ta, solve(HORIZON, true), solve(-17.5, true)];
}

function hits(rows, lon, lat, variant) {
  let e = 0, n = 0;
  for (const r of rows) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const p = predictMin(y, m, d, tz, lon, lat, variant);
    for (let i = 0; i < 6; i++) {
      n++;
      if (Math.round(p[i]) === parseHM(r[KEYS[i]])) e++;
    }
  }
  return { e, n };
}

// top-k parameter sets around the geometric fit, selected on TRAIN exact hits
function topK(train, lon0, lat0, k) {
  const sub = train.filter((_, i) => i % 10 === 0);
  const cand = [];
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      const lon = lon0 + i * 0.004, lat = lat0 + j * 0.004;
      if (lat < 15 || lat > 35) continue;
      const s = hits(sub, lon, lat, 'v2');
      cand.push({ lon, lat, e: s.e });
    }
  }
  cand.sort((a, b) => b.e - a.e);
  return cand.slice(0, k);
}

const byCity = new Map();
for (const r of all) {
  if (!tzByDate.has(r.date)) continue;
  if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const rows = [];
for (const [city, cityRows] of byCity) {
  const train = cityRows.filter((r) => r.date >= TRAIN_FROM && r.date <= TRAIN_TO);
  const test = cityRows.filter((r) => r.date >= TEST_FROM && r.date <= TEST_TO);
  if (train.length < 300 || !test.length) continue;
  const lon0 = median(train.map((r) => lonFromDhuhr(r, tzByDate.get(r.date))));
  const lat0 = fitLat(train, lon0);
  if (lat0 == null) continue;

  // V3: median of top-5 candidate predictions
  const cands = topK(train, lon0, lat0, 5);
  let e3 = 0, n3 = 0;
  for (const r of test) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const ps = cands.map((c) => predictMin(y, m, d, tz, c.lon, c.lat, 'v2'));
    const med = medianArr(ps);
    for (let i = 0; i < 6; i++) {
      n3++;
      if (Math.round(med[i]) === parseHM(r[KEYS[i]])) e3++;
    }
  }

  rows.push({
    city,
    v0: hits(test, lon0, lat0, 'v0'),
    v1: hits(test, lon0, lat0, 'v1'),
    v2: hits(test, lon0, lat0, 'v2'),
    v3: { e: e3, n: n3 },
  });
}

const clean = rows.filter((r) => !CORRUPT_2027.includes(r.city));
const se = (k) => clean.reduce((s, r) => s + r[k].e, 0);
const sn = (k) => clean.reduce((s, r) => s + r[k].n, 0);
const pct = (a, b) => ((a / b) * 100).toFixed(3);

console.log(`=== event-EOT / ensemble attribution, horizon ${HORIZON} ===`);
console.log(`clean cities ${clean.length}   n ${sn('v0')}   scored ${TEST_FROM}..${TEST_TO}`);
console.log('');
console.log(`V0  noon EOT + noon decl        ${pct(se('v0'), sn('v0'))}%`);
console.log(`V1  noon EOT + event decl       ${pct(se('v1'), sn('v1'))}%   (eras_v2)`);
console.log(`V2  event EOT + event decl      ${pct(se('v2'), sn('v2'))}%`);
console.log(`V3  V2 + top-5 median ensemble  ${pct(se('v3'), sn('v3'))}%`);
console.log('');
console.log('increments:');
console.log(`  declination -> event   ${(se('v1') / sn('v1') * 100 - se('v0') / sn('v0') * 100).toFixed(3)} pts`);
console.log(`  EOT -> event           ${(se('v2') / sn('v2') * 100 - se('v1') / sn('v1') * 100).toFixed(3)} pts`);
console.log(`  top-5 ensemble         ${(se('v3') / sn('v3') * 100 - se('v2') / sn('v2') * 100).toFixed(3)} pts`);
