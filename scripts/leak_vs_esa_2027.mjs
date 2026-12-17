// Compare the leaked 2027 annual table against ESA's OWN live 2027 calendar.
//
// Until now the leak could only be tested against our reconstruction of the
// method ("does it look like the Authority?"). ESA now serves the whole of
// 2027, so this asks the direct question instead: does the leaked table equal
// what the Authority itself publishes, date by date, for all 365 days?
//
// Inputs
//   data/pdf685_cairo_2027.json  - Cairo 2027 rows read out of the leaked PDF
//   data/esa.sqlite              - ESA's own published 2027 (provider='esa_daily')
// Output
//   data/leak_vs_esa_2027.txt    - score table (UTF-8; console is cp1256)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DATA = join(ROOT, 'data');
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const diff = (a, b) => {
  let d = toMin(a) - toMin(b);
  if (d > 720) d -= 1440;   // survives any 12h/24h mix-up
  if (d < -720) d += 1440;
  return d;
};

// ---- load the leak ---------------------------------------------------------
const leakPath = join(DATA, 'pdf685_cairo_2027.json');
if (!existsSync(leakPath)) {
  console.error('missing ' + leakPath + ' — extract the Cairo block first');
  process.exit(1);
}
const leak = new Map();
for (const r of JSON.parse(readFileSync(leakPath, 'utf8'))) leak.set(r.date, r);

// ---- load ESA's own 2027 ---------------------------------------------------
const db = new DatabaseSync(join(DATA, 'esa.sqlite'), { readOnly: true });
const esa = new Map();
for (const r of db.prepare(
  `select date, fajr, sunrise, dhuhr, asr, maghrib, isha
     from observations
    where provider='esa_daily' and city_key='القاهرة'
      and date >= '2027-01-01' and date <= '2027-12-31'
    order by date`
).all()) esa.set(r.date, r);

// ---- score -----------------------------------------------------------------
const out = [];
const missingLeak = [];
const missingEsa = [];
const perPrayer = Object.fromEntries(PRAYERS.map((p) => [p, { n: 0, exact: 0, w1: 0, sum: 0 }]));
const hist = new Map();          // signed minute difference -> count
const dayScores = [];            // [date, exactCount, maxAbs]
let total = 0;

for (const [date, L] of [...leak.entries()].sort()) {
  const E = esa.get(date);
  if (!E) { missingEsa.push(date); continue; }
  let exact = 0;
  let maxAbs = 0;
  for (const p of PRAYERS) {
    if (!L[p] || !E[p]) { missingLeak.push(`${date} ${p}`); continue; }
    const d = diff(L[p], E[p]);
    const s = perPrayer[p];
    s.n += 1;
    total += 1;
    if (d === 0) { s.exact += 1; exact += 1; }
    if (Math.abs(d) <= 1) s.w1 += 1;
    s.sum += d;
    if (Math.abs(d) > maxAbs) maxAbs = Math.abs(d);
    hist.set(d, (hist.get(d) || 0) + 1);
  }
  dayScores.push([date, exact, maxAbs]);
}

const sum = (k) => PRAYERS.reduce((a, p) => a + perPrayer[p][k], 0);
const pct = (a, b) => (b ? ((100 * a) / b).toFixed(2) : '—');

out.push('LEAKED 2027 TABLE  vs  ESA LIVE 2027  (Cairo, all 365 days)');
out.push('='.repeat(62));
out.push(`leak dates        : ${leak.size}`);
out.push(`ESA dates present : ${esa.size}`);
out.push(`dates compared    : ${dayScores.length}`);
out.push(`leak dates with no ESA row   : ${missingEsa.length}${missingEsa.length ? ' -> ' + missingEsa.slice(0, 6).join(', ') : ''}`);
out.push(`unreadable cells  : ${missingLeak.length}`);
out.push('');
out.push(`total values      : ${total}`);
out.push(`exact             : ${sum('exact')} = ${pct(sum('exact'), total)}%`);
out.push(`within 1 minute   : ${sum('w1')} = ${pct(sum('w1'), total)}%`);
out.push('');
out.push('prayer'.padEnd(10) + 'n'.padStart(6) + 'exact'.padStart(8) + 'exact%'.padStart(9) +
         '+-1%'.padStart(8) + 'mean'.padStart(8));
for (const p of PRAYERS) {
  const s = perPrayer[p];
  out.push(
    p.padEnd(10) +
    String(s.n).padStart(6) +
    String(s.exact).padStart(8) +
    pct(s.exact, s.n).padStart(9) +
    pct(s.w1, s.n).padStart(8) +
    (s.n ? (s.sum / s.n).toFixed(2) : '—').padStart(8)
  );
}
out.push('');
out.push('signed difference histogram (leak - ESA, minutes)');
for (const d of [...hist.keys()].sort((a, b) => a - b)) {
  out.push(`  ${String(d).padStart(4)}  ${String(hist.get(d)).padStart(7)}`);
}

const perfect = dayScores.filter((d) => d[1] === 6).length;
const worst = [...dayScores].sort((a, b) => a[1] - b[1] || b[2] - a[2]).slice(0, 12);
out.push('');
out.push(`days identical on all six prayers : ${perfect} / ${dayScores.length}`);
out.push(`largest single difference         : ${Math.max(0, ...dayScores.map((d) => d[2]))} min`);
out.push('');
out.push('worst days (date, exact/6, max |diff|):');
for (const [d, e, m] of worst) out.push(`  ${d}  ${e}/6  ${m} min`);

writeFileSync(join(DATA, 'leak_vs_esa_2027.txt'), out.join('\n'), 'utf8');
console.log('wrote data/leak_vs_esa_2027.txt');
