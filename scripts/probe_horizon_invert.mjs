// Probe 1f: invert for the effective horizon depression and twilight angles
// under EVENT-INSTANT declination, and check convergence against the canonical
// -0.833 and against stepFun's independently-fitted isf = -0.845.
//
// Method: for each published time, solve for the depression angle that
// reproduces it exactly (event-instant declination). Take the median across
// all rows. This is O(n) and avoids a grid search.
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
const declAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz).decl;
const hAngle = (tmin, noon) => (Math.abs(tmin - noon) / 60) * 15; // degrees

// effective depression/altitude implied by a published time, event-instant decl
function implied(lat, dec, Hdeg) {
  return Math.asin(
    Math.sin(lat * DEG) * Math.sin(dec * DEG) +
    Math.cos(lat * DEG) * Math.cos(dec * DEG) * Math.cos(Hdeg * DEG)
  ) / DEG;
}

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

const pool = { sunrise: [], maghrib: [], fajr: [], isha: [] };
const perCity = new Map();

for (const c of cities) {
  perCity.set(c.city, { sunrise: [], maghrib: [], fajr: [], isha: [] });
  for (const r of c.rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const noon = solarNoonMin(y, m, d, c.lon, tz);
    for (const k of ['sunrise', 'maghrib', 'fajr', 'isha']) {
      const t = parseHM(r[k]);
      const dec = declAt(y, m, d, t, tz);
      const v = implied(c.lat, dec, hAngle(t, noon));
      pool[k].push(v);
      perCity.get(c.city)[k].push(v);
    }
  }
}

console.log(`cities: ${cities.length}`);
console.log('\n=== implied depression/altitude (degrees), event-instant declination ===');
console.log('  prayer     median    mean-ish spread(sd)   canonical     stepFun');
const sdOf = (a) => {
  const mu = a.reduce((s, x) => s + x, 0) / a.length;
  return Math.sqrt(a.reduce((s, x) => s + (x - mu) ** 2, 0) / a.length);
};
const annot = {
  sunrise: ['-0.833', '-0.845'], maghrib: ['-0.833', '-0.845'],
  fajr: ['-19.5', '-19.5'], isha: ['-17.5', '-17.5'],
};
for (const k of ['sunrise', 'maghrib', 'fajr', 'isha']) {
  const a = pool[k];
  console.log(
    `  ${k.padEnd(9)} ${median(a).toFixed(4).padStart(8)}   ${sdOf(a).toFixed(3).padStart(8)}        ${annot[k][0].padStart(6)}     ${annot[k][1]}`
  );
}

// per-city medians: is the horizon shift universal or city-specific?
console.log('\n=== per-city median implied horizon (sunrise & maghrib) ===');
const cityH = [...perCity.entries()].map(([city, o]) => ({
  city,
  rise: median(o.sunrise),
  set: median(o.maghrib),
}));
cityH.sort((a, b) => (a.rise + a.set) - (b.rise + b.set));
const avg = cityH.map((c) => (c.rise + c.set) / 2);
console.log(`  across cities: median ${median(avg).toFixed(4)}  min ${Math.min(...avg).toFixed(4)}  max ${Math.max(...avg).toFixed(4)}  sd ${sdOf(avg).toFixed(4)}`);
console.log(`  sunrise - maghrib asymmetry: median ${median(cityH.map((c) => c.rise - c.set)).toFixed(4)}`);

// symmetry check: does sunrise implied == maghrib implied?
const diff = cities.flatMap((c) => {
  const o = perCity.get(c.city);
  return [median(o.sunrise) - median(o.maghrib)];
});
console.log(`  per-city (sunrise - maghrib) median ${median(diff).toFixed(4)} deg  (0 = perfectly symmetric)`);
