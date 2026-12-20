// scripts/probe_coord_breaks.mjs
//
// Follow-up to scripts/probe_2023_05_tail.mjs. That probe flagged 11 cities
// whose published dhuhr sits 2.5-16.4 minutes from this repo's fitted solar
// noon throughout 2023-04-26..2023-05-07. A residual that persists for weeks is
// not a one-day table fault; it is either a real coordinate change in the
// Authority's tables or a fault in the repo's era fit.
//
// This probe measures, for every city, the month-by-month median dhuhr residual
// across 2022-2026 using the 2024+ era longitude only, so a genuine coordinate
// break shows up as a step in a series rather than as a single bad day. Cities
// whose residual steps by more than 1 minute between consecutive months are
// reported alongside the month the step occurs.
//
// Usage: node scripts/probe_coord_breaks.mjs
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

const all = db.prepare(
  `select city_key,date,dhuhr from observations
    where provider='esa_daily' and date between '2022-01-01' and '2026-12-09'
      and dhuhr is not null
    order by city_key,date`
).all();

const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

const lonOf = (r) => {
  const [y, m, d] = ymd(r.date);
  const tz = tzByDate.get(r.date);
  const { eqtime } = solar(y, m, d, 12, tz);
  return (720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4;
};

const byCity = new Map();
for (const r of all) {
  if (!tzByDate.has(r.date)) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const out = [];
const say = (s = '') => out.push(s);
say('# Longitude stability per city, 2022-2026');
say();
say('For each city: the fitted longitude implied by published dhuhr,');
say('per month (median). A stable city varies by seconds of time.');
say('Steps are reported where consecutive months differ by > 0.25 min of time');
say('(0.0625 deg), which is far beyond month-to-month solar noise.');
say();

const report = [];
for (const [city, rs] of byCity) {
  const byMonth = new Map();
  for (const r of rs) {
    const mk = r.date.slice(0, 7);
    if (!byMonth.has(mk)) byMonth.set(mk, []);
    byMonth.get(mk).push(lonOf(r));
  }
  const series = [...byMonth.entries()]
    .map(([mk, a]) => ({ mk, lon: median(a), n: a.length }))
    .filter((x) => x.n >= 10)
    .sort((a, b) => (a.mk < b.mk ? -1 : 1));
  if (series.length < 12) continue;
  const steps = [];
  for (let i = 1; i < series.length; i++) {
    const dmin = (series[i].lon - series[i - 1].lon) * 4; // minutes of time
    if (Math.abs(dmin) > 0.25) steps.push({ at: series[i].mk, dmin, from: series[i - 1].lon, to: series[i].lon });
  }
  const all4 = series.map((s) => s.lon);
  const spread = (Math.max(...all4) - Math.min(...all4)) * 4;
  report.push({ city, series, steps, spread, nMonths: series.length });
}

report.sort((a, b) => b.spread - a.spread);
say(`cities with >= 12 months of data: ${report.length}`);
say();
say('## top 20 cities by total longitude spread (minutes of time)');
for (const c of report.slice(0, 20)) {
  say(`  spread ${c.spread.toFixed(3).padStart(8)} min   months ${String(c.nMonths).padStart(2)}   steps ${c.steps.length}   ${c.city}`);
  for (const s of c.steps.slice(0, 6)) {
    say(`      step at ${s.at}  ${s.dmin > 0 ? '+' : ''}${s.dmin.toFixed(2)} min  ->  lon ${s.to.toFixed(4)}`);
  }
}
say();

const withSteps = report.filter((c) => c.steps.length);
say(`## cities with at least one > 0.25 min step: ${withSteps.length} of ${report.length}`);
const stepMonths = new Map();
for (const c of withSteps) {
  for (const s of c.steps) {
    if (!stepMonths.has(s.at)) stepMonths.set(s.at, 0);
    stepMonths.set(s.at, stepMonths.get(s.at) + 1);
  }
}
const hot = [...stepMonths.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
say('## months carrying the most city-level longitude steps');
for (const [mk, n] of hot) say(`  ${mk}  ${n} cities`);
say();

// the eleven from the 2023-05 window, tracked month by month
const eleven = ['النوبارية الجديدة', 'بدر', 'رشيد الجديدة', 'رفح الجديدة', 'شرق العوينات',
  'بني مزار الجديدة', 'سفنكس الجديدة', 'المنصورة الجديدة', 'حدائق العاصمة', 'بئر العبد الجديدة'];
say('## month series for the 2023-05 cluster');
for (const city of eleven) {
  const c = report.find((x) => x.city === city);
  if (!c) { say(`\n### ${city}  (no series)`); continue; }
  const bad = c.series.filter((s) => {
    // compare each month against the city's 2025+ median
    const base = median(c.series.filter((x) => x.mk >= '2025-01').map((x) => x.lon));
    return Math.abs((s.lon - base) * 4) > 1;
  });
  say(`\n### ${city}   spread ${c.spread.toFixed(2)} min, months off by > 1 min: ${bad.length}/${c.series.length}`);
  say(`    ${bad.map((b) => b.mk).join(' ')}`);
}

writeFileSync(join(ROOT, 'data', 'coord_breaks.md'), out.join('\n') + '\n', 'utf8');
console.log(`wrote data/coord_breaks.md (${out.length} lines); cities with steps: ${withSteps.length}/${report.length}`);
