// Compare mihrab-methods (Egypt) against our harvested ESA archive.
// Usage: node compare_mihrab.mjs [--all] [--from=YYYY-MM-DD] [--to=YYYY-MM-DD]
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { places, timesFor } from 'mihrab-methods/egypt';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const norm = (s) => (s || '')
  .replace(/[\u0640\u064B-\u0652\u0670\u06D6-\u06ED]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[\s\u00A0\-_.]/g, '')
  .trim();

const placeByNorm = new Map();
for (const p of places) placeByNorm.set(norm(p.name), p);

const rows = db.prepare("select city_key, city_label, date, fajr, sunrise, dhuhr, asr, maghrib, isha from observations where provider='esa_daily' order by date").all();
const arg = (k) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : null; };
const FROM = arg('from'), TO = arg('to');
const rowsF = (FROM || TO) ? rows.filter(r => (!FROM || r.date >= FROM) && (!TO || r.date <= TO)) : rows;
console.log('rows', rowsF.length, 'of', rows.length, 'places', places.length, FROM || '', TO || '');

const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const stats = {}; // `${status}|${prayer}` -> {n, exact, d:{diff:count}}
let unmatched = new Map();

const bump = (status, p, diff) => {
  const k = status + '|' + p;
  const s = (stats[k] ||= { n: 0, exact: 0, hist: {} });
  s.n++; if (diff === 0) s.exact++; s.hist[diff] = (s.hist[diff] || 0) + 1;
};

let computed = 0, cache = new Map();
for (const r of rowsF) {
  const key = norm(r.city_label);
  const p = placeByNorm.get(key);
  if (!p) { unmatched.set(r.city_label, (unmatched.get(r.city_label) || 0) + 1); continue; }
  const ck = p.id + '|' + r.date;
  let day = cache.get(ck);
  if (!day) { day = timesFor(p, r.date); cache.set(ck, day); }
  computed++;
  for (const pr of PRAYERS) {
    const printed = day.times[pr]?.printed;
    if (!printed) continue;
    const [h, m] = printed.split(':').map(Number);
    const [oh, om] = r[pr].split(':').map(Number);
    bump(day.status, pr, (h * 60 + m) - (oh * 60 + om));
  }
  if (computed % 20000 === 0) console.log('  ...', computed);
}

console.log('\nmatched place rows:', computed);
if (unmatched.size) {
  console.log('UNMATCHED labels:', unmatched.size);
  console.log([...unmatched.entries()].slice(0, 20).map(([k, v]) => `${k} (${v})`).join(' | '));
}

for (const status of [...new Set(Object.keys(stats).map(k => k.split('|')[0]))]) {
  console.log('\n=== status:', status);
  let tn = 0, te = 0;
  for (const pr of PRAYERS) {
    const s = stats[status + '|' + pr];
    if (!s) continue;
    tn += s.n; te += s.exact;
    const top = Object.entries(s.hist).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([d, c]) => `${d}:${c}`).join('  ');
    console.log(`${pr.padEnd(8)} exact ${(100 * s.exact / s.n).toFixed(2)}%  n=${s.n}   [${top}]`);
  }
  if (tn) console.log(`ALL      exact ${(100 * te / tn).toFixed(3)}%  n=${tn}`);
}
