// Fit ESA's effective coordinates and twilight angles for ALL 82 cities, using the
// modern era (2024-01-01 onward) in which ESA's own table is consistent.
// Emits data/city_fit.json + a markdown table for reports/reverse-engineering.md.
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const rows = db.prepare(
  `select date,city_key,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha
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
const sd = (a) => {
  const mu = a.reduce((s, x) => s + x, 0) / a.length;
  return Math.sqrt(a.reduce((s, x) => s + (x - mu) ** 2, 0) / a.length);
};

// --- timezone per date, recovered from Cairo's Dhuhr ---
const tzByDate = new Map();
for (const r of rows) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  const noon0 = solarNoonMin(y, m, d, 31.2357, 0);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - noon0) / 60));
}

const byCity = new Map();
for (const r of rows) {
  if (!tzByDate.has(r.date)) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const DEG = Math.PI / 180;
const depression = (Hmin, lat, decl) => {
  const c = Math.cos((Hmin / 4) * DEG); // minutes of time -> degrees -> cos
  return -(Math.asin(Math.sin(lat * DEG) * Math.sin(decl * DEG) + Math.cos(lat * DEG) * Math.cos(decl * DEG) * c) / DEG);
};

const out = [];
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

  // twilight angles, using the fitted lat/lon
  const fj = [], is = [];
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const { decl } = solar(y, m, d, 12, tz);
    const noon = solarNoonMin(y, m, d, lon, tz);
    fj.push(depression(noon - parseHM(r.fajr), lat, decl));
    is.push(depression(parseHM(r.isha) - noon, lat, decl));
  }
  const fajrAngle = median(fj), ishaAngle = median(is);

  // reproduction accuracy for this city under these parameters
  let exact = 0, total = 0, w1 = 0;
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const { decl } = solar(y, m, d, 12, tz);
    const noon = solarNoonMin(y, m, d, lon, tz);
    const H = (deg) => Math.acos(
      (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
      (Math.cos(lat * DEG) * Math.cos(decl * DEG))
    ) / DEG / 15 * 60;
    const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * DEG))) / DEG;
    const model = {
      fajr: noon - H(-fajrAngle), sunrise: noon - H(-0.833),
      dhuhr: noon, asr: noon + H(alt),
      maghrib: noon + H(-0.833), isha: noon + H(-ishaAngle),
    };
    for (const [k, v] of Object.entries(model)) {
      const off = parseHM(r[k]) - Math.round(v);
      total++; if (off === 0) exact++; if (Math.abs(off) <= 1) w1++;
    }
  }

  out.push({
    city, label: rs[0].city_label, days: rs.length,
    lon: +lon.toFixed(3), lat: +lat.toFixed(3), latSd: +sd(lats).toFixed(3),
    fajrAngle: +fajrAngle.toFixed(2), ishaAngle: +ishaAngle.toFixed(2),
    exactPct: +(100 * exact / total).toFixed(1), within1Pct: +(100 * w1 / total).toFixed(2),
  });
}

out.sort((a, b) => a.label.localeCompare(b.label, 'ar'));
writeFileSync(join(ROOT, 'data', 'city_fit.json'), JSON.stringify({
  era: '2024-01-01..2026-12-09',
  method: 'lon from mean solar noon (Dhuhr); lat from sunrise->sunset day length when |declination| > 12 deg; fajr/isha depression angles inverted from published times at the fitted lat/lon; medians over the era.',
  cities: out,
}, null, 1), 'utf8');

const mn = (k) => Math.min(...out.map((c) => c[k]));
const mx = (k) => Math.max(...out.map((c) => c[k]));
const ang = (k) => {
  const v = out.map((c) => c[k]).sort((a, b) => a - b);
  return { min: v[0], p25: v[v.length >> 2], med: v[v.length >> 1], p75: v[(3 * v.length) >> 2], max: v[v.length - 1] };
};

console.log(`fitted cities: ${out.length}`);
console.log('fajr angle', ang('fajrAngle'));
console.log('isha angle', ang('ishaAngle'));
console.log('lat range', mn('lat'), mx('lat'), ' lon range', mn('lon'), mx('lon'));
const tot = out.reduce((s, c) => s + c.days * 6, 0);
const ex = out.reduce((s, c) => s + c.days * 6 * c.exactPct / 100, 0);
const w1 = out.reduce((s, c) => s + c.days * 6 * c.within1Pct / 100, 0);
console.log(`per-city fit accuracy: ${((100 * ex / tot)).toFixed(2)}% exact, ${((100 * w1 / tot)).toFixed(3)}% within +/-1`);

console.log('\n| city | lat | lon | Fajr° | Isha° | exact | ±1 |');
console.log('|---|---:|---:|---:|---:|---:|---:|');
for (const c of out) console.log(`| ${c.label} | ${c.lat.toFixed(3)} | ${c.lon.toFixed(3)} | ${c.fajrAngle.toFixed(1)} | ${c.ishaAngle.toFixed(1)} | ${c.exactPct}% | ${c.within1Pct}% |`);
