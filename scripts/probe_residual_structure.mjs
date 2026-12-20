// Probe 1e: residual structure under the event-instant method with nominal
// 19.5 / 17.5 angles.  Question: is there a constant per-prayer offset left
// (i.e. ESA applies a clock correction we have not found), or are residuals
// centred at zero (i.e. the method is now essentially exact and what remains
// is pure minute quantisation)?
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
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => { const mu = mean(a); return Math.sqrt(mean(a.map((x) => (x - mu) ** 2))); };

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
const Hfun = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
  (Math.cos(lat * DEG) * Math.cos(decl * DEG))
) / DEG / 15 * 60;
const declAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz).decl;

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
  cities.push({ city, rs, lon: median(lons), lat: median(lats) });
}

// residuals in MINUTES (unrounded model minus published), per prayer
const res = { fajr: [], sunrise: [], dhuhr: [], asr: [], maghrib: [], isha: [] };
const byMonth = new Map();
const byCityRes = new Map();

for (const c of cities) {
  for (const r of c.rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const noon = solarNoonMin(y, m, d, c.lon, tz);
    const dNoon = declAt(y, m, d, 720, tz);
    const solve = (deg, after) => {
      let t = after ? noon + Hfun(deg, c.lat, dNoon) : noon - Hfun(deg, c.lat, dNoon);
      for (let k = 0; k < 6; k++) {
        const dl = declAt(y, m, d, t, tz);
        t = after ? noon + Hfun(deg, c.lat, dl) : noon - Hfun(deg, c.lat, dl);
      }
      return t;
    };
    let ta = noon + Hfun(Math.atan(1 / (1 + Math.tan(Math.abs(c.lat - dNoon) * DEG))) / DEG, c.lat, dNoon);
    for (let k = 0; k < 6; k++) {
      const dl = declAt(y, m, d, ta, tz);
      const alt = Math.atan(1 / (1 + Math.tan(Math.abs(c.lat - dl) * DEG))) / DEG;
      ta = noon + Hfun(alt, c.lat, dl);
    }
    const model = {
      fajr: solve(-19.5, false), sunrise: solve(-0.833, false), dhuhr: noon,
      asr: ta, maghrib: solve(-0.833, true), isha: solve(-17.5, true),
    };
    const mk = r.date.slice(0, 7);
    if (!byMonth.has(mk)) byMonth.set(mk, {});
    if (!byCityRes.has(c.city)) byCityRes.set(c.city, {});
    for (const [k, v] of Object.entries(model)) {
      const e = v - parseHM(r[k]);
      res[k].push(e);
      byMonth.get(mk)[k] = byMonth.get(mk)[k] ?? [];
      byMonth.get(mk)[k].push(e);
      byCityRes.get(c.city)[k] = byCityRes.get(c.city)[k] ?? [];
      byCityRes.get(c.city)[k].push(e);
    }
  }
}

console.log('=== residual structure, event-instant + nominal angles (minutes) ===');
console.log('prayer   n        mean     median   sd      |mean|>0.05?');
for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
  const a = res[k];
  const mu = mean(a);
  console.log(
    `  ${k.padEnd(8)} ${String(a.length).padStart(6)}  ${mu.toFixed(4).padStart(8)}  ${median(a).toFixed(4).padStart(8)}  ${sd(a).toFixed(3).padStart(6)}   ${Math.abs(mu) > 0.05 ? 'YES' : 'no'}`
  );
}

// overall
const all = Object.values(res).flat();
console.log(`\n  ALL      ${all.length}  mean ${mean(all).toFixed(4)} min  sd ${sd(all).toFixed(3)} min`);

// how much of the residual is sub-minute
const abs = all.map(Math.abs);
for (const thr of [0.05, 0.1, 0.25, 0.5]) {
  console.log(`  |e| <= ${thr} min: ${((abs.filter((x) => x <= thr).length / abs.length) * 100).toFixed(2)}%`);
}

// monthly means - is anything seasonal left?
console.log('\n=== monthly mean residual (min) ===');
console.log('month    fajr    sunrise  dhuhr   asr     maghrib  isha');
const months = [...byMonth.keys()].sort();
for (const mk of months) {
  const o = byMonth.get(mk);
  const cells = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
    .map((k) => (o[k] && o[k].length ? mean(o[k]).toFixed(3).padStart(8) : '       -'));
  console.log(`${mk}  ${cells.join('')}`);
}

// per-city worst offenders
const cityStats = [...byCityRes.entries()].map(([city, o]) => {
  const a = Object.values(o).flat();
  return { city, mean: mean(a), sd: sd(a), n: a.length };
});
cityStats.sort((a, b) => Math.abs(b.mean) - Math.abs(a.mean));
console.log('\n=== top 10 cities by |mean residual| ===');
for (const c of cityStats.slice(0, 10)) {
  console.log(`  mean ${c.mean.toFixed(3).padStart(8)}  sd ${c.sd.toFixed(3)}  n ${c.n}`);
}
console.log(`\n  city |mean| > 0.1 min: ${cityStats.filter((c) => Math.abs(c.mean) > 0.1).length} / ${cityStats.length}`);
