// Map ESA's own data-quality eras: for each city, fit longitude/latitude per era
// and express each era's offset in minutes relative to the city's own modern fit.
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM, fmt } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const rows = db.prepare(
  "select date,city_key,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha from observations where provider='esa_daily' order by city_key,date"
).all();

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

// ---- timezone per date, from Cairo ----
const tzByDate = new Map();
for (const r of rows) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  const noon0 = solarNoonMin(y, m, d, 31.2357, 0);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - noon0) / 60));
}

const ERAS = [
  { id: '2022-01', from: '2022-01-01', to: '2022-01-31' },
  { id: '2022-02..12', from: '2022-02-01', to: '2022-12-31' },
  { id: '2023-01..04', from: '2023-01-01', to: '2023-04-30' },
  { id: '2023-05..12', from: '2023-05-01', to: '2023-12-31' },
  { id: '2024+', from: '2024-01-01', to: '2099-12-31' },
];
const eraOf = (date) => ERAS.find((e) => date >= e.from && date <= e.to);

// ---- scoring window ----
// The published headline (80.24 % exact / 99.667 % ±1 over 696,894 values) is defined on
// 2022-01-01 .. 2026-12-09, the dates the Authority has published and this project has
// harvested. 2027 is a *held-out* block and must never enter the fit or the score here,
// or the script silently stops reproducing its own headline (it printed 80.38 / 99.096
// without this bound, because 2027's ±1 rate is far lower). See FINDINGS §12.3, D-017.
const DEF_FROM = '2022-01-01';
const DEF_TO = '2026-12-09';

// ---- group by city ----
const byCity = new Map();
for (const r of rows) {
  if (!tzByDate.has(r.date)) continue; // 2022-02..12 single unknown city
  if (r.date < DEF_FROM || r.date > DEF_TO) continue; // 2027 is held out
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}
console.log(`cities with tz-known rows: ${byCity.size}   (scoring window ${DEF_FROM}..${DEF_TO})`);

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
  for (const [id, list] of byEra) fits[id] = fit(list);
  const ref = fits['2024+']?.lon ?? fits['2023-05..12']?.lon;
  const refLat = fits['2024+']?.lat ?? fits['2023-05..12']?.lat;
  const offs = {};
  for (const e of ERAS) {
    const f = fits[e.id];
    if (!f || f.n < 5 || !ref) continue;
    offs[e.id] = {
      n: f.n,
      dmin: (f.lon - ref) * 4, // + = ESA used a longitude east of the modern fit
      dlat: f.lat && refLat ? f.lat - refLat : null,
    };
  }
  table.push({ city, label: rs[0].city_label, refLon: ref, refLat, offs });
}

// ---- report: city-eras that are clearly shifted ----
const flagged = [];
for (const c of table) {
  for (const [era, o] of Object.entries(c.offs)) {
    if (era === '2024+' || o.n < 5) continue;
    if (Math.abs(o.dmin) >= 1.0) flagged.push({ ...c, era, ...o });
  }
}
flagged.sort((a, b) => Math.abs(b.dmin) - Math.abs(a.dmin));

console.log(`\n=== city-eras shifted >= 1 min (${flagged.length}) ===`);
console.log('city'.padEnd(22), 'era'.padEnd(13), 'n'.padStart(5), 'shift_min'.padStart(10), 'as_lat_shift'.padStart(12));
for (const f of flagged) {
  console.log(
    f.city.padEnd(22),
    f.era.padEnd(13),
    String(f.n).padStart(5),
    (f.dmin >= 0 ? '+' : '') + f.dmin.toFixed(2).padStart(9),
    f.dlat == null ? ''.padStart(12) : (((f.dlat >= 0 ? '+' : '') + f.dlat.toFixed(3)).padStart(12))
  );
}

// ---- how many cities are clean in every era ----
const badCities = new Set(flagged.map((f) => f.city));
console.log(`\ncities affected: ${badCities.size} / ${table.length}`);
console.log('clean cities:', table.length - badCities.size);

// ---- era counts ----
const byEraCount = {};
for (const f of flagged) byEraCount[f.era] = (byEraCount[f.era] ?? 0) + 1;
console.log('flagged city-eras by era:', byEraCount);

// ---- accuracy with era-specific parameters (models what was published) ----
let exact = 0, total = 0, within1 = 0;
const perPrayer = { fajr: [0, 0, 0], sunrise: [0, 0, 0], dhuhr: [0, 0, 0], asr: [0, 0, 0], maghrib: [0, 0, 0], isha: [0, 0, 0] };
for (const c of table) {
  for (const [era, o] of Object.entries(c.offs)) {
    const list = byCity.get(c.city).filter((r) => eraOf(r.date).id === era);
    const lon = c.refLon + o.dmin / 4;
    const lat = c.refLat + (o.dlat ?? 0);
    if (lon == null || lat == null) continue;
    for (const r of list) {
      const [y, m, d] = ymd(r.date);
      const tz = tzByDate.get(r.date);
      const { decl } = solar(y, m, d, 12, tz);
      const noon = solarNoonMin(y, m, d, lon, tz);
      const H = (deg) => Math.acos(
        (Math.sin((deg * Math.PI) / 180) - Math.sin((lat * Math.PI) / 180) * Math.sin((decl * Math.PI) / 180)) /
        (Math.cos((lat * Math.PI) / 180) * Math.cos((decl * Math.PI) / 180))
      ) * (180 / Math.PI) / 15 * 60;
      const fajr = noon - H(-19.5), sunrise = noon - H(-0.833), maghrib = noon + H(-0.833), isha = noon + H(-17.5);
      const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * Math.PI / 180))) * 180 / Math.PI;
      const asr = noon + H(alt);
      const model = { fajr, sunrise, dhuhr: noon, asr, maghrib, isha };
      for (const [k, v] of Object.entries(model)) {
        const got = Math.round(v);
        const off = parseHM(r[k]) - got;
        perPrayer[k][1]++;
        if (off === 0) { perPrayer[k][0]++; exact++; }
        if (Math.abs(off) <= 1) { perPrayer[k][2]++; within1++; }
        total++;
      }
    }
  }
}
console.log(`\n=== accuracy with era-specific lon/lat: ${exact}/${total} = ${((exact / total) * 100).toFixed(2)}%  |  within ±1 min ${within1}/${total} = ${((within1 / total) * 100).toFixed(3)}%`);
for (const [k, [a, b, c]] of Object.entries(perPrayer)) {
  console.log(' ', k.padEnd(8), `${a}/${b}`, `${((a / b) * 100).toFixed(1)}%`, ` ±1: ${((c / b) * 100).toFixed(2)}%`);
}
