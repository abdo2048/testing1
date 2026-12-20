// Probe 1a + 1c.
//
// 1a: does evaluating the solar declination at each prayer's own instant
//     (fixed-point iteration) change the headline, and in which direction
//     per prayer?  Baseline is the committed model (decl at local noon).
//
// 1c: MinimaxM3's rounding model. If residual e (seconds) is roughly uniform
//     on [-30,+30], P(disagree on the minute) ~= E|e| / 30.  We measure the
//     empirical residual distribution and compare.
//
// Both are scored on the definitional sample: 2022-01-01 .. 2026-12-09,
// 116,149 rows / 696,894 values, which reproduces the published 80.240/99.667.
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const FROM = '2022-01-01';
const TO = '2026-12-09';

const rows = db.prepare(
  "select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha from observations where provider='esa_daily'"
).all().filter((r) => r.date >= FROM && r.date <= TO);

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
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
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
    const { eqtime, decl } = solar(y, m, d, 12, tz);
    lons.push((720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4);
    if (Math.abs(decl) > 12) {
      const lat = latFromDayLength(parseHM(r.maghrib) - parseHM(r.sunrise), decl);
      if (lat && lat > 20 && lat < 33) lats.push(lat);
    }
  }
  return { lon: median(lons), lat: median(lats), n: rs.length };
};

const byCity = new Map();
for (const r of rows) {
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
  for (const [id, l] of byEra) fits[id] = fit(l);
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

const RAD = Math.PI / 180;
const H = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
  (Math.cos(lat * RAD) * Math.cos(decl * RAD))
) / RAD / 15 * 60;

function run(eventInstant) {
  let exact = 0, total = 0, w1 = 0;
  const per = {};
  const residuals = [];
  for (const c of table) {
    for (const [era, o] of Object.entries(c.offs)) {
      const list = byCity.get(c.city).filter((r) => eraOf(r.date).id === era);
      const lon = c.refLon + o.dmin / 4;
      const lat = c.refLat + (o.dlat ?? 0);
      if (lon == null || lat == null) continue;
      for (const r of list) {
        const [y, m, d] = ymd(r.date);
        const tz = tzByDate.get(r.date);
        const noon = solarNoonMin(y, m, d, lon, tz);
        const declNoon = solar(y, m, d, 12, tz).decl;

        // baseline: everything from the noon declination
        let decl = declNoon;
        let model;
        if (!eventInstant) {
          model = {
            fajr: noon - H(-19.5, lat, decl),
            sunrise: noon - H(-0.833, lat, decl),
            dhuhr: noon,
            asr: noon + H(Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * RAD))) / RAD, lat, decl),
            maghrib: noon + H(-0.833, lat, decl),
            isha: noon + H(-17.5, lat, decl),
          };
        } else {
          // fixed-point: declination evaluated at each event's own clock instant
          const solve = (deg, isAfternoon) => {
            let t = isAfternoon ? noon + H(deg, lat, declNoon) : noon - H(deg, lat, declNoon);
            for (let i = 0; i < 6; i++) {
              const hour = (((t / 60) % 24) + 24) % 24;
              const dLocal = solar(y, m, d, hour, tz).decl;
              t = isAfternoon ? noon + H(deg, lat, dLocal) : noon - H(deg, lat, dLocal);
            }
            return t;
          };
          const solveAsr = () => {
            let t = noon + H(Math.atan(1 / (1 + Math.tan(Math.abs(lat - declNoon) * RAD))) / RAD, lat, declNoon);
            for (let i = 0; i < 6; i++) {
              const hour = (((t / 60) % 24) + 24) % 24;
              const dLocal = solar(y, m, d, hour, tz).decl;
              const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - dLocal) * RAD))) / RAD;
              t = noon + H(alt, lat, dLocal);
            }
            return t;
          };
          model = {
            fajr: solve(-19.5, false),
            sunrise: solve(-0.833, false),
            dhuhr: noon,
            asr: solveAsr(),
            maghrib: solve(-0.833, true),
            isha: solve(-17.5, true),
          };
        }

        for (const [k, v] of Object.entries(model)) {
          per[k] ??= [0, 0, 0];
          const off = parseHM(r[k]) - v;           // signed minutes, unrounded model
          residuals.push(off * 60);                 // seconds
          const rounded = parseHM(r[k]) - Math.round(v);
          per[k][1]++;
          if (rounded === 0) { per[k][0]++; exact++; }
          if (Math.abs(rounded) <= 1) { per[k][2]++; w1++; }
          total++;
        }
      }
    }
  }
  return { exact, total, w1, per, residuals };
}

const base = run(false);
const evt = run(true);

const show = (name, r) => {
  console.log(`\n=== ${name} ===`);
  console.log(`  exact   ${r.exact}/${r.total} = ${((r.exact / r.total) * 100).toFixed(3)}%`);
  console.log(`  within1 ${r.w1}/${r.total} = ${((r.w1 / r.total) * 100).toFixed(3)}%`);
  for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const [a, b, c] = r.per[k];
    console.log(`    ${k.padEnd(8)} exact ${((a / b) * 100).toFixed(2)}%   ±1 ${((c / b) * 100).toFixed(2)}%`);
  }
};

show('1a BASELINE  (decl at noon) — must reproduce 80.240 / 99.667', base);
show('1a EVENT-INSTANT (iterated decl)', evt);

console.log('\n=== 1a per-prayer delta (event-instant minus baseline, exact %) ===');
for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
  const b = (base.per[k][0] / base.per[k][1]) * 100;
  const e = (evt.per[k][0] / evt.per[k][1]) * 100;
  console.log(`  ${k.padEnd(8)} ${b.toFixed(2)}% -> ${e.toFixed(2)}%  (${(e - b >= 0 ? '+' : '')}${(e - b).toFixed(2)} pts)`);
}
console.log(`  HEADLINE ${((base.exact / base.total) * 100).toFixed(3)}% -> ${((evt.exact / evt.total) * 100).toFixed(3)}%  (${(((evt.exact / evt.total) - (base.exact / base.total)) * 100 >= 0 ? '+' : '')}${(((evt.exact / evt.total) - (base.exact / base.total)) * 100).toFixed(3)} pts)`);

// ---- 1c: rounding model ----
const res = base.residuals.slice().sort((a, b) => a - b);
const absMean = res.reduce((s, x) => s + Math.abs(x), 0) / res.length;
const mean = res.reduce((s, x) => s + x, 0) / res.length;
const sd = Math.sqrt(res.reduce((s, x) => s + (x - mean) ** 2, 0) / res.length);
const q = (p) => res[Math.floor(p * (res.length - 1))];
const within = (lim) => res.filter((x) => Math.abs(x) <= lim).length / res.length;

console.log('\n=== 1c residual distribution (seconds, unrounded model vs published minute) ===');
console.log(`  n            ${res.length}`);
console.log(`  mean         ${mean.toFixed(3)} s`);
console.log(`  E|e|         ${absMean.toFixed(3)} s`);
console.log(`  sd           ${sd.toFixed(3)} s`);
console.log(`  p01 ${q(0.01).toFixed(1)}  p25 ${q(0.25).toFixed(1)}  p50 ${q(0.5).toFixed(1)}  p75 ${q(0.75).toFixed(1)}  p99 ${q(0.99).toFixed(1)}`);
for (const lim of [5, 10, 15, 20, 25, 30, 45, 60, 90]) {
  console.log(`  |e| <= ${String(lim).padStart(3)} s : ${(within(lim) * 100).toFixed(3)}%`);
}

// MinimaxM3: if e ~ Uniform(-30,30) then E|e| = 15 s and P(disagree) = 0.5.
// General: P(|e|>30) is the disagreement rate; model claim is P ~ E|e|/30.
const disagree = res.filter((x) => Math.abs(x) > 30).length / res.length;
console.log('\n=== 1c MODEL CHECK ===');
console.log(`  observed P(|e| > 30 s)              = ${(disagree * 100).toFixed(3)}%`);
console.log(`  measured disagreement (1 - exact)   = ${(((base.total - base.exact) / base.total) * 100).toFixed(3)}%`);
console.log(`  MinimaxM3 prediction  E|e|/30 s     = ${((absMean / 30) * 100).toFixed(3)}%   [E|e| = ${absMean.toFixed(2)} s]`);
console.log(`  uniform(-30,30) benchmark E|e|      = 15.000 s -> predicts 50.000%  ${absMean > 14 && absMean < 16 ? '(measured E|e| is near-uniform)' : '(measured E|e| is NOT uniform)'}`);
