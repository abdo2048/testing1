// scripts/probe_2023_05_tail.mjs
//
// scripts/probe_residual_structure.mjs isolates a tail cluster that is not a
// one-hour clock fault: 8 cities x every prayer on 2023-05-01 and 2023-05-02,
// shifted by about -6.9 minutes uniformly. A uniform shift across all six
// prayers on one day is a longitude-shaped error, so this probe asks whether
// those rows are shifted against their own neighbours (a published-table
// fault) or whether the cities' era fits are wrong (a model fault).
//
// Method: recompute the model's solar noon exactly as eras_v2 does (fitted
// longitude per city-era, recovered tz), then report the dhuhr residual day by
// day for every city in the window, and dump the raw rows of every city whose
// residual exceeds 2 minutes.
//
// Usage: node scripts/probe_2023_05_tail.mjs
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const WIN_FROM = '2023-04-26', WIN_TO = '2023-05-07';
const FIT_FROM = '2023-05-01', FIT_TO = '2023-12-31';

const hm = (s) => {
  if (!s) return null;
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};
const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

const all = db.prepare(
  `select city_key,date,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily' and date between ? and ?
    order by city_key,date`
).all('2023-01-01', '2023-12-31');

// tz from Cairo, exactly as eras_v2 recovers it
const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة' || !r.dhuhr) continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

// fitted longitude per city for the 2023-05..12 era
const lonByCity = new Map();
const byCity = new Map();
for (const r of all) {
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}
for (const [city, rs] of byCity) {
  const fitRows = rs.filter((r) => r.date >= FIT_FROM && r.date <= FIT_TO && r.dhuhr && tzByDate.has(r.date));
  if (fitRows.length < 20) continue;
  lonByCity.set(city, median(fitRows.map((r) => {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const { eqtime } = solar(y, m, d, 12, tz);
    return (720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4;
  })));
}

const out = [];
const say = (s = '') => out.push(s);
say('# 2023-05-01/02 residual cluster');
say();
say('dhuhr residual (model solar noon minus published) per city-day, window');
say(`${WIN_FROM} .. ${WIN_TO}. Longitude fitted on 2023-05-01..2023-12-31.`);
say();

const flagged = [];
const byDay = new Map();
for (const [city, rs] of byCity) {
  const lon = lonByCity.get(city);
  if (lon == null) continue;
  for (const r of rs) {
    if (r.date < WIN_FROM || r.date > WIN_TO || !r.dhuhr) continue;
    const tz = tzByDate.get(r.date);
    if (tz == null) continue;
    const [y, m, d] = ymd(r.date);
    const noon = solarNoonMin(y, m, d, lon, tz);
    const res = noon - parseHM(r.dhuhr);
    if (!byDay.has(r.date)) byDay.set(r.date, []);
    byDay.get(r.date).push({ city, res, lon, noon, pub: parseHM(r.dhuhr), raw: r });
    if (Math.abs(res) > 2) flagged.push({ city, date: r.date, res, lon, raw: r, tz });
  }
}

say('## dhuhr residual by day (median / max |r| across cities)');
for (const date of [...byDay.keys()].sort()) {
  const a = byDay.get(date);
  const rs = a.map((x) => x.res);
  const mx = rs.reduce((s, x) => (Math.abs(x) > Math.abs(s) ? x : s), 0);
  say(`  ${date}  n ${String(a.length).padStart(3)}  median ${median(rs).toFixed(4).padStart(10)}  max|r| ${mx.toFixed(4).padStart(10)}`);
}
say();

say(`## cities with |dhuhr residual| > 2 min in the window: ${new Set(flagged.map((f) => f.city)).size}`);
for (const city of new Set(flagged.map((f) => f.city))) {
  const f = flagged.filter((x) => x.city === city);
  say(`  ${city}  lon ${f[0].lon.toFixed(4)}  days ${f.map((x) => `${x.date}(${x.res.toFixed(2)})`).join(' ')}`);
}
say();

say('## raw rows for flagged cities');
for (const city of new Set(flagged.map((f) => f.city))) {
  say(`\n### ${city}   (tz by date: ${[...new Set(flagged.filter((x) => x.city === city).map((x) => x.tz))].join(',')})`);
  for (const r of byCity.get(city)) {
    if (r.date < WIN_FROM || r.date > WIN_TO) continue;
    say(`  ${r.date}  ${r.fajr} ${r.sunrise} ${r.dhuhr} ${r.asr} ${r.maghrib} ${r.isha}`);
  }
}

writeFileSync(join(ROOT, 'data', 'tail_2023_05.md'), out.join('\n') + '\n', 'utf8');
console.log(`wrote data/tail_2023_05.md (${out.length} lines), flagged cities ${new Set(flagged.map((f) => f.city)).size}`);
