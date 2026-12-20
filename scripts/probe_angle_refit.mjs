// Probe 1d: are the recovered twilight angles (19.52 / 17.53) biased by the
// noon-declination approximation?  Refit Fajr/Isha angles under event-instant
// declination and compare.
//
// If event-instant fitting pulls the angles to exactly 19.5 / 17.5 and raises
// accuracy, then the noon approximation was contaminating the fit, and the
// canonical method should be restated as event-instant with nominal angles.
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const rows = db.prepare(
  `select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily' and date >= '2024-01-01' and date <= '2026-12-09'
    order by city_key,date`
).all();

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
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

const byCity = new Map();
for (const r of rows) {
  if (!tzByDate.has(r.date)) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const DEG = Math.PI / 180;
const depression = (Hmin, lat, decl) => {
  const c = Math.cos((Hmin / 4) * DEG);
  return -(Math.asin(Math.sin(lat * DEG) * Math.sin(decl * DEG) + Math.cos(lat * DEG) * Math.cos(decl * DEG) * c) / DEG);
};
const Hfun = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
  (Math.cos(lat * DEG) * Math.cos(decl * DEG))
) / DEG / 15 * 60;

// declination at an arbitrary clock hour (minutes from local midnight)
const declAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz).decl;

// event-instant angle implied by a published time, solved by fixed point
function impliedAngle(y, m, d, tz, lat, lon, tmin, isFajr) {
  let ang = isFajr ? -19.5 : -17.5;
  let t = tmin;
  for (let i = 0; i < 12; i++) {
    const noon = solarNoonMin(y, m, d, lon, tz);
    const dl = declAt(y, m, d, t, tz);
    ang = depression(isFajr ? noon - t : t - noon, lat, dl);
    const hh = isFajr ? noon - Hfun(ang, lat, dl) : noon + Hfun(ang, lat, dl);
    if (Math.abs(hh - t) < 1e-9) { t = hh; break; }
    t = hh;
  }
  return ang;
}

function scoreCity(rs, lon, lat, fajrAngle, ishaAngle, eventInstant) {
  let exact = 0, total = 0, w1 = 0;
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const noon = solarNoonMin(y, m, d, lon, tz);
    const dNoon = declAt(y, m, d, 720, tz);
    let f, s, a, mg, i;
    if (!eventInstant) {
      f = noon - Hfun(fajrAngle, lat, dNoon);
      s = noon - Hfun(-0.833, lat, dNoon);
      mg = noon + Hfun(-0.833, lat, dNoon);
      i = noon + Hfun(ishaAngle, lat, dNoon);
      const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - dNoon) * DEG))) / DEG;
      a = noon + Hfun(alt, lat, dNoon);
    } else {
      const solve = (deg, after) => {
        let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
        for (let k = 0; k < 6; k++) {
          const dl = declAt(y, m, d, t, tz);
          t = after ? noon + Hfun(deg, lat, dl) : noon - Hfun(deg, lat, dl);
        }
        return t;
      };
      f = solve(fajrAngle, false);
      s = solve(-0.833, false);
      mg = solve(-0.833, true);
      i = solve(ishaAngle, true);
      let t = noon + Hfun(Math.atan(1 / (1 + Math.tan(Math.abs(lat - dNoon) * DEG))) / DEG, lat, dNoon);
      for (let k = 0; k < 6; k++) {
        const dl = declAt(y, m, d, t, tz);
        const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - dl) * DEG))) / DEG;
        t = noon + Hfun(alt, lat, dl);
      }
      a = t;
    }
    const model = { fajr: f, sunrise: s, dhuhr: noon, asr: a, maghrib: mg, isha: i };
    for (const [k, v] of Object.entries(model)) {
      const off = parseHM(r[k]) - Math.round(v);
      total++;
      if (off === 0) exact++;
      if (Math.abs(off) <= 1) w1++;
    }
  }
  return { exact, total, w1 };
}

// --- fit lat/lon (unchanged) then refit twilight angles both ways ---
const cities = [];
for (const [city, rs] of byCity) {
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
  if (!lats.length) continue;
  const lon = median(lons), lat = median(lats);

  const fjNoon = [], isNoon = [], fjEv = [], isEv = [];
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const noon = solarNoonMin(y, m, d, lon, tz);
    const dNoon = solar(y, m, d, 12, tz).decl;
    fjNoon.push(depression(noon - parseHM(r.fajr), lat, dNoon));
    isNoon.push(depression(parseHM(r.isha) - noon, lat, dNoon));
    fjEv.push(impliedAngle(y, m, d, tz, lat, lon, parseHM(r.fajr), true));
    isEv.push(impliedAngle(y, m, d, tz, lat, lon, parseHM(r.isha), false));
  }
  cities.push({
    city, rs, lon, lat,
    fjNoon: median(fjNoon), isNoon: median(isNoon),
    fjEv: median(fjEv), isEv: median(isEv),
  });
}

const tot = (list, fa, ia, ev) => {
  let e = 0, t = 0, w = 0;
  for (const c of list) {
    const r = scoreCity(c.rs, c.lon, c.lat, fa, ia, ev);
    e += r.exact; t += r.total; w += r.w1;
  }
  return { e, t, w };
};

const m = (k) => (a) => median(a.map((c) => c[k]));

console.log(`cities fitted: ${cities.length}`);
console.log(`\n=== recovered twilight angles (median across cities) ===`);
console.log(`  NOON-decl fit : fajr ${m('fjNoon')(cities).toFixed(3)}   isha ${m('isNoon')(cities).toFixed(3)}`);
console.log(`  EVENT-decl fit: fajr ${m('fjEv')(cities).toFixed(3)}   isha ${m('isEv')(cities).toFixed(3)}`);
const sdOf = (k) => {
  const v = cities.map((c) => c[k]);
  const mu = v.reduce((a, b) => a + b, 0) / v.length;
  return Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / v.length);
};
console.log(`  spread (sd)   : noon   fajr ${sdOf('fjNoon').toFixed(3)}  isha ${sdOf('isNoon').toFixed(3)}`);
console.log(`                  event  fajr ${sdOf('fjEv').toFixed(3)}  isha ${sdOf('isEv').toFixed(3)}`);

console.log(`\n=== accuracy (2024-01-01..2026-12-09, ${cities.length} cities) ===`);
const variants = [
  ['noon decl,  per-city fitted angles', () => tot(cities, null, null, false)],
];
// per-city fitted angles need a per-city loop
function scoreWithAngleSource(ev, source) {
  let e = 0, t = 0, w = 0;
  for (const c of cities) {
    const fa = -(source === 'fitNoon' ? c.fjNoon : source === 'fitEv' ? c.fjEv : source === 'nominal' ? 19.5 : c.fjNoon);
    const ia = -(source === 'fitNoon' ? c.isNoon : source === 'fitEv' ? c.isEv : source === 'nominal' ? 17.5 : c.isNoon);
    const r = scoreCity(c.rs, c.lon, c.lat, fa, ia, ev);
    e += r.exact; t += r.total; w += r.w1;
  }
  return { e, t, w };
}

const cases = [
  ['A  noon decl   + per-city angles fit at noon   (v1, superseded by D-025)', false, 'fitNoon'],
  ['B  noon decl   + per-city angles fit at event  ', false, 'fitEv'],
  ['C  noon decl   + nominal 19.5 / 17.5           ', false, 'nominal'],
  ['D  event decl  + per-city angles fit at noon   ', true, 'fitNoon'],
  ['E  event decl  + per-city angles fit at event  ', true, 'fitEv'],
  ['F  event decl  + nominal 19.5 / 17.5           ', true, 'nominal'],
];
for (const [label, ev, src] of cases) {
  const { e, t, w } = scoreWithAngleSource(ev, src);
  console.log(`  ${label}  exact ${((e / t) * 100).toFixed(3)}%  ±1 ${((w / t) * 100).toFixed(3)}%   (${e}/${t})`);
}
