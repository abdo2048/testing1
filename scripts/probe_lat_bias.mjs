// scripts/probe_lat_bias.mjs
//
// Why does coordinate refinement pull every city NORTH by ~0.032 deg?
//
// probe_refine_wide.mjs found a median dLat of +0.032 deg (p10 +0.018, p90
// +0.054) while dLon was centred on zero (median -0.001). A genuine geographic
// re-estimate should scatter in both directions; a one-sided pull means either
//
//   (a) my geometric latitude fitter is biased low, and the refinement is
//       recovering the true latitude, or
//   (b) the event-instant model contains a north-south asymmetry (e.g. an
//       uncorrected refraction or horizon term) that coordinates absorb.
//
// This probe distinguishes them by comparing three latitude estimates against
// the independent reference in data/city_fit.json:
//
//   latRef   data/city_fit.json (fitted on the whole clean era, noon model)
//   latGeo   my day-length fit, geometric longitude, event-instant declination
//   latRef2  same fitter after wide coordinate refinement
//
// If latRef2 is closer to latRef than latGeo is, my fitter is biased low and the
// refinement corrects it (case a). If both sit below latRef by a similar amount,
// the refinement is absorbing model bias (case b), and the refined coordinates
// must NOT be described as recovered geography.
//
// Usage: node scripts/probe_lat_bias.mjs [--horizon -0.845]
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const HORIZON = Number(opt('--horizon', '-0.845'));

const FIT_FROM = '2024-01-01', FIT_TO = '2026-12-09';
const ref = new Map(
  JSON.parse(readFileSync(join(ROOT, 'data', 'city_fit.json'), 'utf8')).cities
    .map((c) => [c.city, c])
);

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
function predictMin(y, m, d, tz, lon, lat) {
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
  return [solve(-19.5, false), solve(HORIZON, false), transit(noon), ta,
          solve(HORIZON, true), solve(-17.5, true)];
}

function hits(rows, lon, lat) {
  let e = 0, n = 0;
  for (const r of rows) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const p = predictMin(y, m, d, tz, lon, lat);
    for (let i = 0; i < 6; i++) {
      const v = parseHM(r[KEYS[i]]);
      if (!Number.isFinite(v)) continue;
      n++;
      if (Number.isFinite(p[i]) && Math.round(p[i]) === v) e++;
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

const rows = [];
for (const [city, cityRows] of byCity) {
  const rr = ref.get(city);
  if (!rr) continue;
  const fit = cityRows.filter((r) => r.date >= FIT_FROM && r.date <= FIT_TO);
  if (fit.length < 300) continue;

  const lon0 = median(fit.map((r) => lonFromDhuhr(r, tzByDate.get(r.date))));
  const latGeo = fitLat(fit, lon0);
  if (latGeo == null) continue;

  // refine exactly as probe_refine_wide.mjs, but record the latitude
  const sub = fit;
  let bestC = { lon: lon0, lat: latGeo, e: -1 };
  for (let i = -5; i <= 5; i++) {
    for (let j = -5; j <= 5; j++) {
      const lon = lon0 + i * 0.010, lat = latGeo + j * 0.010;
      if (lat < 15 || lat > 35) continue;
      const e = hits(sub, lon, lat).e;
      if (e > bestC.e) bestC = { lon, lat, e };
    }
  }
  let best = { ...bestC };
  for (let i = -10; i <= 10; i++) {
    for (let j = -10; j <= 10; j++) {
      const lon = bestC.lon + i * 0.001, lat = bestC.lat + j * 0.001;
      if (lat < 15 || lat > 35) continue;
      const e = hits(sub, lon, lat).e;
      if (e > best.e) best = { lon, lat, e };
    }
  }

  rows.push({ city, latRef: rr.lat, latGeo, latRef2: best.lat });
}

const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
const stats = (a) => `mean ${(a.reduce((s, x) => s + x, 0) / a.length).toFixed(4)}  median ${q(a, 0.5).toFixed(4)}  p10 ${q(a, 0.1).toFixed(4)}  p90 ${q(a, 0.9).toFixed(4)}  sd ${Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length).toFixed(4)}`;

const dGeo = rows.map((r) => r.latGeo - r.latRef);
const dRef2 = rows.map((r) => r.latRef2 - r.latRef);

console.log(`=== latitude bias, horizon ${HORIZON}, cities ${rows.length} ===`);
console.log(`fit ${FIT_FROM}..${FIT_TO}; reference = data/city_fit.json`);
console.log('');
console.log(`latGeo  - latRef : ${stats(dGeo)}`);
console.log(`latRef2 - latRef : ${stats(dRef2)}`);
console.log('');
const closer = rows.filter((r) => Math.abs(r.latRef2 - r.latRef) < Math.abs(r.latGeo - r.latRef)).length;
console.log(`refinement moves latitude CLOSER to city_fit.json in ${closer}/${rows.length} cities`);
console.log('');
rows.sort((a, b) => (a.latGeo - a.latRef) - (b.latGeo - b.latRef));
console.log('worst-fit cities (latGeo lowest vs reference):');
for (const r of rows.slice(0, 6)) {
  console.log(`  ${r.city.padEnd(18)} ref ${r.latRef.toFixed(3)}  geo ${r.latGeo.toFixed(3)}  refined ${r.latRef2.toFixed(3)}  (dRef2 ${(r.latRef2 - r.latRef).toFixed(3)})`);
}
