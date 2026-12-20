// Probe 1a held-out: does event-instant declination also improve on the 2027
// block, which was never used in any fitting? 2027 is ESA's own published
// output (harvested, not computed), so it is a genuine out-of-sample test.
//
// Fits era coordinates on 2022-01-01..2026-12-09 ONLY, then scores both the
// baseline and the event-instant model on 2027.
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const FIT_FROM = '2022-01-01';
const FIT_TO = '2026-12-09';
const TEST_FROM = '2027-01-01';
const TEST_TO = '2027-12-31';

const all = db.prepare(
  "select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha from observations where provider='esa_daily'"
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

const ERAS = [
  { id: '2022-01', from: '2022-01-01', to: '2022-01-31' },
  { id: '2022-02..12', from: '2022-02-01', to: '2022-12-31' },
  { id: '2023-01..04', from: '2023-01-01', to: '2023-04-30' },
  { id: '2023-05..12', from: '2023-05-01', to: '2023-12-31' },
  { id: '2024+', from: '2024-01-01', to: '2099-12-31' },
];
const eraOf = (date) => ERAS.find((e) => date >= e.from && date <= e.to);

const fitRows = all.filter((r) => r.date >= FIT_FROM && r.date <= FIT_TO && tzByDate.has(r.date));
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

const byCityFit = new Map();
for (const r of fitRows) {
  if (!byCityFit.has(r.city_key)) byCityFit.set(r.city_key, []);
  byCityFit.get(r.city_key).push(r);
}

const table = [];
for (const [city, rs] of byCityFit) {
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

const testRows = all.filter((r) => r.date >= TEST_FROM && r.date <= TEST_TO && tzByDate.has(r.date));
const byCityTest = new Map();
for (const r of testRows) {
  if (!byCityTest.has(r.city_key)) byCityTest.set(r.city_key, []);
  byCityTest.get(r.city_key).push(r);
}

const RAD = Math.PI / 180;
const H = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
  (Math.cos(lat * RAD) * Math.cos(decl * RAD))
) / RAD / 15 * 60;

function run(eventInstant) {
  let exact = 0, total = 0, w1 = 0;
  const per = {};
  for (const c of table) {
    const list = byCityTest.get(c.city);
    if (!list) continue;
    // 2027 falls in the '2024+' era -> offset inherited from the fit
    const o = c.offs['2024+'];
    const lon = c.refLon + (o ? o.dmin / 4 : 0);
    const lat = c.refLat + (o ? (o.dlat ?? 0) : 0);
    if (lon == null || lat == null) continue;
    for (const r of list) {
      const [y, m, d] = ymd(r.date);
      const tz = tzByDate.get(r.date);
      const noon = solarNoonMin(y, m, d, lon, tz);
      const declNoon = solar(y, m, d, 12, tz).decl;
      let model;
      if (!eventInstant) {
        model = {
          fajr: noon - H(-19.5, lat, declNoon),
          sunrise: noon - H(-0.833, lat, declNoon),
          dhuhr: noon,
          asr: noon + H(Math.atan(1 / (1 + Math.tan(Math.abs(lat - declNoon) * RAD))) / RAD, lat, declNoon),
          maghrib: noon + H(-0.833, lat, declNoon),
          isha: noon + H(-17.5, lat, declNoon),
        };
      } else {
        const solve = (deg, after) => {
          let t = after ? noon + H(deg, lat, declNoon) : noon - H(deg, lat, declNoon);
          for (let i = 0; i < 6; i++) {
            const hour = (((t / 60) % 24) + 24) % 24;
            const dl = solar(y, m, d, hour, tz).decl;
            t = after ? noon + H(deg, lat, dl) : noon - H(deg, lat, dl);
          }
          return t;
        };
        const solveAsr = () => {
          let t = noon + H(Math.atan(1 / (1 + Math.tan(Math.abs(lat - declNoon) * RAD))) / RAD, lat, declNoon);
          for (let i = 0; i < 6; i++) {
            const hour = (((t / 60) % 24) + 24) % 24;
            const dl = solar(y, m, d, hour, tz).decl;
            const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - dl) * RAD))) / RAD;
            t = noon + H(alt, lat, dl);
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
        const off = parseHM(r[k]) - Math.round(v);
        per[k][1]++;
        if (off === 0) { per[k][0]++; exact++; }
        if (Math.abs(off) <= 1) { per[k][2]++; w1++; }
        total++;
      }
    }
  }
  return { exact, total, w1, per };
}

const base = run(false);
const evt = run(true);

console.log('=== 2027 HELD-OUT (fit on 2022..2026-12-09 only) ===');
console.log(`rows scored: ${base.total / 6}   values: ${base.total}`);
console.log(`\n  BASELINE      exact ${base.exact}/${base.total} = ${((base.exact / base.total) * 100).toFixed(3)}%   +-1 ${((base.w1 / base.total) * 100).toFixed(3)}%`);
console.log(`  EVENT-INSTANT exact ${evt.exact}/${evt.total} = ${((evt.exact / evt.total) * 100).toFixed(3)}%   +-1 ${((evt.w1 / evt.total) * 100).toFixed(3)}%`);
console.log(`  DELTA         ${(((evt.exact / evt.total) - (base.exact / base.total)) * 100 >= 0 ? '+' : '')}${(((evt.exact / evt.total) - (base.exact / base.total)) * 100).toFixed(3)} pts exact`);
console.log('\n  per-prayer (baseline -> event-instant, exact %)');
for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
  const b = (base.per[k][0] / base.per[k][1]) * 100;
  const e = (evt.per[k][0] / evt.per[k][1]) * 100;
  console.log(`    ${k.padEnd(8)} ${b.toFixed(2)}% -> ${e.toFixed(2)}%  (${e - b >= 0 ? '+' : ''}${(e - b).toFixed(2)} pts)`);
}
