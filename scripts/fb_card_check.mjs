// Check the two ESA Facebook cards against (a) the archive and (b) our fitted model.
// Card 1 = 2024-12-31 (inside the archive). Card 2 = 2026-12-14 (5 days past the archive end).
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sunPos, solarNoonMin, latFromDayLength, asrAltitude } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const fit = JSON.parse(readFileSync(join(ROOT, 'data', 'city_fit.json'), 'utf8'));

const RAD = Math.PI / 180;
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const BIAS = { fajr: -4, sunrise: -4, dhuhr: 0, asr: 4, maghrib: 8, isha: 8 }; // seconds
const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const hm = (min) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

const H = (alt, lat, decl) => {
  const c = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) / (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  return Math.abs(c) > 1 ? null : Math.acos(c) * 180 / Math.PI;
};

function modelFor(p, y, m, d, tz) {
  const { eqtime, decl } = sunPos(y, m, d, 10);
  const noon = solarNoonMin(y, m, d, p.lon, tz);
  const hF = H(-19.5, p.lat, decl), hS = H(-0.833, p.lat, decl), hI = H(-17.5, p.lat, decl);
  const hA = H(asrAltitude(p.lat, decl, 1), p.lat, decl);
  const raw = { fajr: noon - hF * 4, sunrise: noon - hS * 4, dhuhr: noon, asr: noon + hA * 4, maghrib: noon + hS * 4, isha: noon + hI * 4 };
  const out = {}; for (const k of PRAYERS) out[k] = hm(raw[k] + BIAS[k] / 60); return out;
}

// name -> substring used to find the archive city_key
const CITIES = [
  ['القاهرة', 'قاه'],
  ['الإسكندرية', 'سكندري'],
  ['طنطا', 'طنطا'],
  ['أسيوط', 'سيوط'],
  ['أسوان', 'سوان'],
];

// card 1: 2024-12-31  (isha, maghrib, asr, dhuhr, sunrise, fajr as printed)
const CARD1 = {
  'القاهرة': { fajr: '05:18', sunrise: '06:51', dhuhr: '11:58', asr: '14:46', maghrib: '17:05', isha: '18:28' },
  'الإسكندرية': { fajr: '05:25', sunrise: '06:58', dhuhr: '12:03', asr: '14:49', maghrib: '17:08', isha: '18:32' },
  'طنطا': { fajr: '05:20', sunrise: '06:53', dhuhr: '11:59', asr: '14:46', maghrib: '17:05', isha: '18:28' },
  'أسيوط': { fajr: '05:14', sunrise: '06:44', dhuhr: '11:58', asr: '14:53', maghrib: '17:12', isha: '18:33' },
  'أسوان': { fajr: '05:03', sunrise: '06:31', dhuhr: '11:51', asr: '14:52', maghrib: '17:12', isha: '18:30' },
};
// card 2: 2026-12-14
const CARD2 = {
  'القاهرة': { fajr: '05:10', sunrise: '06:43', dhuhr: '11:50', asr: '14:38', maghrib: '16:56', isha: '18:19' },
  'الإسكندرية': { fajr: '05:17', sunrise: '06:50', dhuhr: '11:55', asr: '14:41', maghrib: '16:59', isha: '18:23' },
  'طنطا': { fajr: '05:12', sunrise: '06:45', dhuhr: '11:51', asr: '14:37', maghrib: '16:56', isha: '18:20' },
  'أسيوط': { fajr: '05:06', sunrise: '06:36', dhuhr: '11:50', asr: '14:44', maghrib: '17:03', isha: '18:24' },
  'أسوان': { fajr: '04:55', sunrise: '06:23', dhuhr: '11:43', asr: '14:43', maghrib: '17:03', isha: '18:22' },
};

function findKey(sub) {
  const rows = db.prepare("select distinct city_key from observations where city_key like ?").all(`%${sub}%`);
  return rows.map(r => r.city_key);
}
function fitted(sub) {
  const hit = fit.cities.filter(c => (c.label || '').includes(sub) || (c.city || '').includes(sub));
  return hit[0];
}

console.log('=== CARD 1 — 2024-12-31 (inside archive) ===');
let ok = 0, n = 0;
for (const [name, sub] of CITIES) {
  const keys = findKey(sub);
  const row = keys.length === 1 ? db.prepare("select fajr,sunrise,dhuhr,asr,maghrib,isha,hijri from observations where provider='esa_daily' and date='2024-12-31' and city_key=?").get(keys[0]) : null;
  const line = [];
  if (!row) { console.log(`${name}: keys=${JSON.stringify(keys)} -> no unique archive row`); continue; }
  for (const p of PRAYERS) {
    n++; const same = row[p] === CARD1[name][p]; if (same) ok++;
    line.push(`${p} ${CARD1[name][p]}${same ? '=' : '#'}${row[p]}`);
  }
  console.log(`${name.padEnd(12)} ${line.join('  ')}   [hijri: ${row.hijri}]`);
}
console.log(`card1 vs archive: ${ok}/${n}`);

console.log('\n=== CARD 2 — 2026-12-14 (past archive end) — card vs our model ===');
let ok2 = 0, n2 = 0;
for (const [name, sub] of CITIES) {
  const p = fitted(sub);
  if (!p) { console.log(`${name}: no fitted params`); continue; }
  const m = modelFor(p, 2026, 12, 14, 2);
  const line = [];
  for (const k of PRAYERS) {
    n2++; const same = m[k] === CARD2[name][k]; if (same) ok2++;
    line.push(`${k} ${CARD2[name][k]}${same ? '=' : '#'}${m[k]}`);
  }
  console.log(`${name.padEnd(12)} ${line.join('  ')}   [fit lat ${p.lat.toFixed(3)} lon ${p.lon.toFixed(3)} n=${p.days}]`);
}
console.log(`card2 vs model: ${ok2}/${n2}`);
