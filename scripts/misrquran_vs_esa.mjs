import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const key = (s) => s.replace(/[\u0640\u064B-\u0652]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();

const DATE = process.argv[2] || '2026-12-07';
const TZOFF = 2;
const CITIES = [
  ['القاهرة', 30.0444, 31.2357],
  ['الاسكندرية', 31.2001, 29.9187],
  ['اسوان', 24.0889, 32.8998],
  ['الاقصر', 25.6872, 32.6396],
  ['مطروح', 31.3543, 27.2373],
  ['الغردقة', 27.2579, 33.8116],
];
const P = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const hm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

const all = db.prepare('select * from observations where date=?').all(DATE);
const byKey = new Map(all.map(r => [key(r.city_key || r.city_label), r]));
console.log(`ESA rows on ${DATE}: ${all.length}`);

let exact = 0, total = 0;
console.log('\ncity'.padEnd(16), P.map(p => p.padStart(9)).join(''));
for (const [label, lat, lng] of CITIES) {
  const esa = byKey.get(key(label));
  if (!esa) { console.log(label.padEnd(16), 'no ESA row'); continue; }
  const u = `https://api.misrquran.gov.eg/api/PrayerTimes/GetTodaysTimes?lat=${lat}&lng=${lng}&dayLightSaving=false&timezone=Africa%2FCairo`;
  const j = await (await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } })).json();
  const diffs = P.map(p => {
    const d = hm(j[p]) + TZOFF * 60 - hm(esa[p]);
    total++; if (d === 0) exact++;
    return `${d > 0 ? '+' : ''}${d}`.padStart(9);
  });
  console.log(label.padEnd(16), diffs.join(''));
}
console.log(`\nexact ${exact}/${total} = ${((exact / total) * 100).toFixed(1)}%`);

console.log('\n--- more endpoint names');
for (const n of ['GetTimesByDate', 'GetTimesByDay', 'GetPrayerTimes', 'GetMonthlyPrayerTimes',
  'GetTodaysTimesByCity', 'GetCityTimes', 'GetAll', 'Get', 'Calculate']) {
  const r = await fetch(`https://api.misrquran.gov.eg/api/PrayerTimes/${n}?lat=30.0444&lng=31.2357&dayLightSaving=false&timezone=Africa%2FCairo`,
    { headers: { 'User-Agent': 'Mozilla/5.0' } });
  console.log(`${r.status} ${n}`);
}
