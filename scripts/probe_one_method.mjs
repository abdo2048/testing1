// Probe: does ONE fixed method serve every year, or does ESA's model have to move?
//
// Two independent questions, both answered from the archive alone:
//
//  A. FREEZE.  Fit coordinates on 2022-01-01..2023-12-31 only, then score each
//     later year separately with those frozen values and the fixed nominal
//     angles 19.5 / 17.5 and horizon -0.833.  If the accuracy does not decay as
//     the years move away from the fit window, one parameter set serves all
//     years and nothing is being retuned annually.
//
//  B. WEATHER.  If ESA modelled refraction from actual atmospheric conditions,
//     the effective horizon they imply would wobble from year to year for the
//     same calendar month (pressure and temperature vary).  Invert the horizon
//     they imply, per month per year, and compare the same month across years.
//     A constant horizon means a constant refraction constant, not weather.
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const rows = db.prepare(
  `select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily' and date >= '2022-01-01'
    order by city_key,date`
).all();

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => { const mu = mean(a); return Math.sqrt(mean(a.map((x) => (x - mu) ** 2))); };

const DEG = Math.PI / 180;

// timezone per date, from Cairo's Dhuhr alone
const tzByDate = new Map();
for (const r of rows) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

const Hfun = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
  (Math.cos(lat * DEG) * Math.cos(decl * DEG))
) / DEG / 15 * 60;
const declAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz).decl;

const byCity = new Map();
for (const r of rows) {
  if (!tzByDate.has(r.date)) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

// ---- fit window (override on the command line) ---------------------------
const FIT_FROM = process.argv[2] ?? '2022-01-01';
const FIT_TO = process.argv[3] ?? '2023-12-31';
const fitLon = new Map(), fitLat = new Map();
for (const [city, rs] of byCity) {
  const lons = [], lats = [];
  for (const r of rs) {
    if (r.date > FIT_TO) continue;
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const { eqtime, decl } = solar(y, m, d, 12, tz);
    lons.push((720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4);
    if (Math.abs(decl) > 12) {
      const lat = latFromDayLength(parseHM(r.maghrib) - parseHM(r.sunrise), decl);
      if (lat && lat > 20 && lat < 33) lats.push(lat);
    }
  }
  if (!lats.length) continue;
  fitLon.set(city, median(lons));
  fitLat.set(city, median(lats));
}

// ---- score: fixed nominal parameters, frozen coordinates -----------------
const model = (y, m, d, lon, lat, tz) => {
  const noon = solarNoonMin(y, m, d, lon, tz);
  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, declAt(y, m, d, 720, tz))
                  : noon - Hfun(deg, lat, declAt(y, m, d, 720, tz));
    for (let k = 0; k < 8; k++) t = after ? noon + Hfun(deg, lat, declAt(y, m, d, t, tz))
                                         : noon - Hfun(deg, lat, declAt(y, m, d, t, tz));
    return t;
  };
  let ta = noon;
  for (let k = 0; k < 8; k++) {
    const dl = declAt(y, m, d, ta, tz);
    const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - dl) * DEG))) / DEG;
    ta = noon + Hfun(alt, lat, dl);
  }
  return { fajr: solve(-19.5, false), sunrise: solve(-0.833, false), dhuhr: noon,
           asr: ta, maghrib: solve(-0.833, true), isha: solve(-17.5, true) };
};

const perYear = new Map();
const horizonByMonthYear = new Map();
const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

for (const [city, rs] of byCity) {
  if (!fitLat.has(city)) continue;
  const lon = fitLon.get(city), lat = fitLat.get(city);
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const md = model(y, m, d, lon, lat, tz);
    const yr = r.date.slice(0, 4);
    if (!perYear.has(yr)) perYear.set(yr, { n: 0, exact: 0, w1: 0 });
    const P = perYear.get(yr);
    for (const k of K) {
      const e = md[k] - parseHM(r[k]);
      P.n++; if (Math.abs(e) <= 0.5) P.exact++; if (Math.abs(e) <= 1.5) P.w1++;
    }
    // implied horizon from sunrise and maghrib separately, per month-year
    const mk = r.date.slice(0, 7);
    if (!horizonByMonthYear.has(mk)) horizonByMonthYear.set(mk, { sr: [], mg: [] });
    const H = horizonByMonthYear.get(mk);
    for (const [k, arr] of [['sunrise', H.sr], ['maghrib', H.mg]]) {
      const dl = declAt(y, m, d, parseHM(r[k]), tz);
      const cosH = (parseHM(r[k]) - md.dhuhr) / 4 * DEG; // hour angle in radians
      const sinH = Math.sin(Math.abs(cosH));
      const s = Math.sin(lat * DEG) * Math.sin(dl * DEG) + Math.cos(lat * DEG) * Math.cos(dl * DEG) * Math.cos(cosH);
      if (Math.abs(s) < 1) arr.push(Math.asin(s) / DEG);
    }
  }
}

console.log(`=== A. coordinates frozen on ${FIT_FROM}..${FIT_TO}, nominal 19.5/17.5/-0.833, event instant ===`);
console.log('year    n         exact      within 1 min');
for (const yr of [...perYear.keys()].sort()) {
  const P = perYear.get(yr);
  console.log(`  ${yr}  ${String(P.n).padStart(7)}  ${(100 * P.exact / P.n).toFixed(3).padStart(8)}%  ${(100 * P.w1 / P.n).toFixed(3).padStart(8)}%`);
}

console.log('\n=== B. implied horizon (deg), same calendar month across years ===');
console.log('month            2022     2023     2024     2025     2026     2027   spread   spread25-27');
const months = [];
for (const mk of horizonByMonthYear.keys()) {
  const mm = mk.slice(5);
  if (!months.includes(mm)) months.push(mm);
}
months.sort();
let allVals = [];
const stableSpread = [];
for (const mm of months) {
  const cells = [];
  for (const yr of ['2022', '2023', '2024', '2025', '2026', '2027']) {
    const H = horizonByMonthYear.get(`${yr}-${mm}`);
    const v = H && H.sr.length ? median([...H.sr, ...H.mg]) : null;
    cells.push(v);
    if (v !== null) allVals.push(v);
  }
  const got = cells.filter((v) => v !== null);
  const sp = got.length > 1 ? Math.max(...got) - Math.min(...got) : NaN;
  const late = cells.slice(3).filter((v) => v !== null);
  const sp2 = late.length > 1 ? Math.max(...late) - Math.min(...late) : NaN;
  if (!isNaN(sp2)) stableSpread.push(sp2);
  console.log(`  ${mm}  ${cells.map((v) => (v === null ? '     -  ' : v.toFixed(4).padStart(8))).join(' ')}  ${isNaN(sp) ? '   -' : sp.toFixed(4)}   ${isNaN(sp2) ? '   -' : sp2.toFixed(4)}`);
}
console.log(`\n  all month-years: mean ${mean(allVals).toFixed(4)} deg  sd ${sd(allVals).toFixed(4)} deg  n ${allVals.length}`);
console.log(`  within-year spread (2025-2027 only): median ${median(stableSpread).toFixed(4)} deg, max ${Math.max(...stableSpread).toFixed(4)} deg`);

