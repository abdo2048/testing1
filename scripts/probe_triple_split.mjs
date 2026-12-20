// scripts/probe_triple_split.mjs
//
// The strongest validation available. probe_refine_wide.mjs established that
// refining coordinates under the event-instant model generalises inside the
// 2024+ era (93.898 -> 97.683 on 246,624 held-out values, 74/78 cities better,
// none worse). That is a two-way split of a single coordinate era.
//
// This probe is a triple split, which is what the project uses everywhere else:
//
//   FIT + REFINE  2024-01-01 .. 2026-12-09    (the 2024+ coordinate era)
//   TEST          2027-01-01 .. 2027-12-31    (never touched by any fit)
//
// 2027 is a separate year with its own harvest, and the era segmentation makes
// it the same coordinate vintage as 2024+, so a 2027 test isolates forecasting
// skill from era drift. Cities whose 2027 labels were shown to belong to other
// cities are excluded and reported separately.
//
// Reports the ladder so the contribution of each stage is visible:
//   V0  noon declination, noon EOT, geometric coordinates   (committed model)
//   V1  event declination, noon EOT, geometric coordinates  (eras_v2)
//   V2  event declination, event EOT, geometric coordinates
//   V3  V2 + wide coordinate refinement, ranked on the fit window only
//
// Usage: node scripts/probe_triple_split.mjs [--horizon -0.845] [--stride 3]
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const HORIZON = Number(opt('--horizon', '-0.845'));
const STRIDE = Number(opt('--stride', '3'));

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

function predictMin(y, m, d, tz, lon, lat, variant) {
  const noon = solarNoonMin(y, m, d, lon, tz);
  const dNoon = sunAt(y, m, d, 720, tz).decl;
  const transit = (t) => 720 + 60 * tz - 4 * lon - sunAt(y, m, d, t, tz).eqtime;

  if (variant === 'v0') {
    const asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - dNoon) * DEG))) / DEG;
    return [noon - Hfun(-19.5, lat, dNoon), noon - Hfun(HORIZON, lat, dNoon), noon,
            noon + Hfun(asrAlt, lat, dNoon), noon + Hfun(HORIZON, lat, dNoon),
            noon + Hfun(-17.5, lat, dNoon)];
  }

  const useEventEot = variant === 'v2' || variant === 'v3';
  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
    if (!Number.isFinite(t)) return NaN;
    for (let k = 0; k < 7; k++) {
      const s = sunAt(y, m, d, t, tz);
      const nn = useEventEot ? transit(t) : noon;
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
    const nn = useEventEot ? transit(ta) : noon;
    const nxt = nn + Hfun(asrAlt(s.decl), lat, s.decl);
    if (!Number.isFinite(nxt)) { ta = NaN; break; }
    if (Math.abs(nxt - ta) < 1e-8) { ta = nxt; break; }
    ta = nxt;
  }
  const dhuhr = useEventEot ? transit(noon) : noon;
  return [solve(-19.5, false), solve(HORIZON, false), dhuhr, ta,
          solve(HORIZON, true), solve(-17.5, true)];
}

function hit(rows, lon, lat, variant) {
  const per = [0, 0, 0, 0, 0, 0];
  const perN = [0, 0, 0, 0, 0, 0];
  let e = 0;
  for (const r of rows) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const p = predictMin(y, m, d, tz, lon, lat, variant);
    for (let i = 0; i < 6; i++) {
      const v = parseHM(r[KEYS[i]]);
      if (!Number.isFinite(v)) continue;
      perN[i]++;
      if (Number.isFinite(p[i]) && Math.round(p[i]) === v) { per[i]++; e++; }
    }
  }
  return { e, n: perN.reduce((a, b) => a + b, 0), per, perN };
}

const byCity = new Map();
for (const r of all) {
  if (!tzByDate.has(r.date)) continue;
  if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const acc = { v0: null, v1: null, v2: null, v3: null };
const mk = () => ({ e: 0, n: 0, per: [0, 0, 0, 0, 0, 0], perN: [0, 0, 0, 0, 0, 0] });
for (const k of Object.keys(acc)) acc[k] = mk();
const corrupt = { e: 0, n: 0 };

for (const [city, cityRows] of byCity) {
  const fit = cityRows.filter((r) => r.date >= FIT_FROM && r.date <= FIT_TO);
  const test = cityRows.filter((r) => r.date >= TEST_FROM && r.date <= TEST_TO);
  if (fit.length < 300 || !test.length) continue;

  const lon0 = median(fit.map((r) => lonFromDhuhr(r, tzByDate.get(r.date))));
  const lat0 = fitLat(fit, lon0);
  if (lat0 == null) continue;

  const sub = fit.filter((_, i) => i % STRIDE === 0);
  let bestC = { lon: lon0, lat: lat0, e: -1 };
  for (let i = -5; i <= 5; i++) {
    for (let j = -5; j <= 5; j++) {
      const lon = lon0 + i * 0.010, lat = lat0 + j * 0.010;
      if (lat < 15 || lat > 35) continue;
      const e = hit(sub, lon, lat, 'v2').e;
      if (e > bestC.e) bestC = { lon, lat, e };
    }
  }
  let best = { ...bestC };
  for (let i = -10; i <= 10; i++) {
    for (let j = -10; j <= 10; j++) {
      const lon = bestC.lon + i * 0.001, lat = bestC.lat + j * 0.001;
      if (lat < 15 || lat > 35) continue;
      const e = hit(sub, lon, lat, 'v2').e;
      if (e > best.e) best = { lon, lat, e };
    }
  }

  const isCorrupt = CORRUPT_2027.includes(city);
  const sink = isCorrupt ? corrupt : null;
  for (const [k, variant, lon, lat] of [
    ['v0', 'v0', lon0, lat0],
    ['v1', 'v1', lon0, lat0],
    ['v2', 'v2', lon0, lat0],
    ['v3', 'v3', best.lon, best.lat],
  ]) {
    const r = hit(test, lon, lat, variant);
    const t = sink ?? acc[k];
    t.e += r.e; t.n += r.n;
    if (sink) continue;
    for (let i = 0; i < 6; i++) { t.per[i] += r.per[i]; t.perN[i] += r.perN[i]; }
  }
}

const pct = (a, b) => ((a / b) * 100).toFixed(3);
console.log(`=== triple split: fit ${FIT_FROM}..${FIT_TO}   test ${TEST_FROM}..${TEST_TO} ===`);
console.log(`horizon ${HORIZON}   clean cities ${acc.v0 === null ? 0 : ''}n=${acc.v0.n}   excluded corrupt labels ${corrupt.n}`);
console.log('');
console.log(`V0 noon decl + noon EOT + geometric   ${pct(acc.v0.e, acc.v0.n)}%`);
console.log(`V1 event decl + noon EOT + geometric  ${pct(acc.v1.e, acc.v1.n)}%`);
console.log(`V2 event decl + event EOT + geometric ${pct(acc.v2.e, acc.v2.n)}%`);
console.log(`V3 V2 + wide coordinate refinement    ${pct(acc.v3.e, acc.v3.n)}%`);
console.log('');
console.log('per-prayer, V0 -> V3 (exact %):');
for (let i = 0; i < 6; i++) {
  const a = pct(acc.v0.per[i], acc.v0.perN[i]);
  const b = pct(acc.v3.per[i], acc.v3.perN[i]);
  console.log(`  ${KEYS[i].padEnd(8)} ${a.padStart(7)}  ->  ${b.padStart(7)}   (+${(b - a).toFixed(2)})`);
}
