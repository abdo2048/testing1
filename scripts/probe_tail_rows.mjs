// scripts/probe_tail_rows.mjs
//
// The rebuilt residual probe (scripts/probe_residual_structure.mjs) shows no
// constant offset left under v2, but a discrete tail: clusters of residuals at
// almost exactly -60.4 and +600.9 minutes. A tail on a whole-minute grid is not
// quantisation, so it has to be either an error in the Authority's published
// rows or a fault in this repo's extraction. This probe dumps the raw rows so
// the difference can be seen rather than assumed.
//
// Writes UTF-8 to a file because city names are Arabic and PowerShell stdout
// mangles them.
//
// Usage: node scripts/probe_tail_rows.mjs
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const q = (sql, ...a) => db.prepare(sql).all(...a);

const out = [];
const say = (s = '') => out.push(s);

say('# Raw observation rows behind the residual tail');
say();

// (1) the 600-minute isha run: which city sits at 31.500 / 25.165?
say('## 1. isha ~ +600 min, 2023-06-12..16');
const c1 = q(
  `select distinct city_key, count(*) n from observations
    where provider='esa_daily' group by city_key`
);
// locate by geometry is not needed here; dump the rows that are absurd
const bad1 = q(
  `select city_key,date,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily' and date between '2023-06-10' and '2023-06-18'
      and isha is not null
    order by city_key,date`
);
const byCity = new Map();
for (const r of bad1) {
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}
for (const [city, rs] of byCity) {
  const ishas = rs.map((r) => r.isha);
  // flag cities whose isha sequence is not monotone-ish / not in the evening
  const mins = ishas.map((s) => {
    const [h, m] = s.split(':').map(Number);
    return h * 60 + m;
  });
  const spread = Math.max(...mins) - Math.min(...mins);
  if (spread > 90) {
    say(`- city_key ${city}  (spread ${spread} min)`);
    for (const r of rs) say(`  ${r.date}  dhuhr ${r.dhuhr}  maghrib ${r.maghrib}  isha ${r.isha}`);
  }
}
say();

// (2) the +-60 clusters: 2023-05-30 fajr, 2023-05-31 asr, other prayers?
say('## 2. rows near 2023-05-30 / 2023-05-31 with a whole-hour-looking break');
const bad2 = q(
  `select city_key,date,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily' and date between '2023-05-27' and '2023-06-03'
    order by date,city_key`
);
const byDate = new Map();
for (const r of bad2) {
  if (!byDate.has(r.date)) byDate.set(r.date, []);
  byDate.get(r.date).push(r);
}
for (const [date, rs] of [...byDate].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  // look for an hour-shaped step between consecutive days in the same city
  say(`${date}  n=${rs.length}`);
  const sample = rs.slice(0, 3).map((r) => `${r.city_key}: f ${r.fajr} a ${r.asr} i ${r.isha}`);
  for (const s of sample) say(`    ${s}`);
}
say();

// (3) how many rows in the whole definition window are non-monotone in a way
// that cannot be physical? sunset before sunrise, isha before maghrib, etc.
say('## 3. structural impossibilities in the archive, 2022-01-01..2026-12-09');
const hm = (s) => {
  if (!s) return null;
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};
const rows = q(
  `select city_key,date,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily' and date between '2022-01-01' and '2026-12-09'`
);
let nBad = 0;
const examples = [];
for (const r of rows) {
  const f = hm(r.fajr), sr = hm(r.sunrise), dh = hm(r.dhuhr),
        a = hm(r.asr), mg = hm(r.maghrib), is = hm(r.isha);
  const problems = [];
  if (f != null && sr != null && f >= sr) problems.push('fajr>=sunrise');
  if (sr != null && dh != null && sr >= dh) problems.push('sunrise>=dhuhr');
  if (dh != null && a != null && dh >= a) problems.push('dhuhr>=asr');
  if (a != null && mg != null && a >= mg) problems.push('asr>=maghrib');
  if (mg != null && is != null && mg >= is) problems.push('maghrib>=isha');
  if (problems.length) {
    nBad++;
    if (examples.length < 25) examples.push(`${r.date} ${r.city_key} ${problems.join(',')}  f${r.fajr} s${r.sunrise} d${r.dhuhr} a${r.asr} m${r.maghrib} i${r.isha}`);
  }
}
say(`rows with a structural violation: ${nBad} of ${rows.length}`);
for (const e of examples) say(`  ${e}`);
say();

// (4) same thing but for the 2027 held-out set
const rows27 = q(
  `select city_key,date,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily' and date between '2027-01-01' and '2027-12-31'`
);
let nBad27 = 0;
const ex27 = [];
for (const r of rows27) {
  const f = hm(r.fajr), sr = hm(r.sunrise), dh = hm(r.dhuhr),
        a = hm(r.asr), mg = hm(r.maghrib), is = hm(r.isha);
  const problems = [];
  if (f != null && sr != null && f >= sr) problems.push('fajr>=sunrise');
  if (sr != null && dh != null && sr >= dh) problems.push('sunrise>=dhuhr');
  if (dh != null && a != null && dh >= a) problems.push('dhuhr>=asr');
  if (a != null && mg != null && a >= mg) problems.push('asr>=maghrib');
  if (mg != null && is != null && mg >= is) problems.push('maghrib>=isha');
  if (problems.length) {
    nBad27++;
    if (ex27.length < 15) ex27.push(`${r.date} ${r.city_key} ${problems.join(',')}  f${r.fajr} s${r.sunrise} d${r.dhuhr} a${r.asr} m${r.maghrib} i${r.isha}`);
  }
}
say(`## 4. 2027 held-out, structural violations: ${nBad27} of ${rows27.length}`);
for (const e of ex27) say(`  ${e}`);

writeFileSync(join(ROOT, 'data', 'tail_rows.md'), out.join('\n') + '\n', 'utf8');
console.log(`wrote data/tail_rows.md  (${out.length} lines)`);
