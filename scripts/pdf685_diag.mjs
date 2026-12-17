// Diagnose the ±1 shortfall in the 685.pdf vs model comparison.
//
// Two competing explanations for the 94.06% ±1 (vs 99.667% against ESA's site):
//   (a) LABEL MISMATCH — some PDF label normalises onto the wrong city_fit row,
//       giving multi-minute offsets that are constant per city.
//   (b) SYSTEMATIC BIAS — a per-prayer offset (rounding rule, Dhuhr convention)
//       giving offsets of 1-2 minutes everywhere.
// The diff histogram separates them cleanly: (a) produces fat tails, (b) does not.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sunPos, solarNoonMin, asrAltitude } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const pdf = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685.json'), 'utf8'));
const fit = JSON.parse(readFileSync(join(ROOT, 'data', 'city_fit.json'), 'utf8'));

const RAD = Math.PI / 180;
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const BIAS = { fajr: -4, sunrise: -4, dhuhr: 0, asr: 4, maghrib: 8, isha: 8 };
const hm = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const H = (alt, lat, decl) => {
  const c = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
    (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  return Math.abs(c) > 1 ? null : (Math.acos(c) * 180) / Math.PI;
};

function pdfTo24(p, val) {
  const [h0, m] = val.split(':').map(Number);
  let h = h0;
  if (p === 'dhuhr') return h * 60 + m;
  if (p === 'fajr' || p === 'sunrise') return h * 60 + m;
  if (h < 12) h += 12;
  return h * 60 + m;
}

function model(prm, y, m, d, tz) {
  const { decl } = sunPos(y, m, d, 10);
  const noon = solarNoonMin(y, m, d, prm.lon, tz);
  const hF = H(-19.5, prm.lat, decl);
  const hS = H(-0.833, prm.lat, decl);
  const hI = H(-17.5, prm.lat, decl);
  const hA = H(asrAltitude(prm.lat, decl, 1), prm.lat, decl);
  const raw = {
    fajr: noon - hF * 4, sunrise: noon - hS * 4, dhuhr: noon,
    asr: noon + hA * 4, maghrib: noon + hS * 4, isha: noon + hI * 4,
  };
  const o = {};
  for (const k of PRAYERS) o[k] = hm(raw[k] + BIAS[k] / 60);
  return o;
}

const norm = (s) => (s || '')
  .replace(/[\u0640\u200e\u200f\u202a-\u202e\ufeff]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ')
  .trim();

// biggest clean run per normalised label
const labels = {};
for (const [lab, c] of Object.entries(pdf.cities)) {
  const k = norm(lab);
  if (!labels[k] || c.n_dates > labels[k].dates) labels[k] = { lab, dates: c.n_dates, rows: c.rows };
}

const fitByKey = {};
for (const c of fit.cities) {
  const k = norm(c.label || c.city || '');
  fitByKey[k] = c;
}

const out = [];
out.push('=== FIT KEYS AVAILABLE ===');
out.push(Object.keys(fitByKey).length + ' fit keys, ' + Object.keys(labels).length + ' pdf labels');
out.push('');

// what does city_fit.json actually look like?
out.push('sample fit entry: ' + JSON.stringify(fit.cities[0]));
out.push('');

// MATCH REPORT: which pdf labels matched, which did not
const matched = [], unmatchedPdf = [];
for (const k of Object.keys(labels)) {
  if (fitByKey[k]) matched.push(k); else unmatchedPdf.push(k);
}
out.push('=== PDF LABELS WITH NO FIT ROW (' + unmatchedPdf.length + ') ===');
for (const k of unmatchedPdf.sort()) out.push('  ' + k + '   [raw: ' + labels[k].lab + ']');
out.push('');
const fitUnused = Object.keys(fitByKey).filter((k) => !labels[k]);
out.push('=== FIT ROWS NOT USED BY PDF (' + fitUnused.length + ') ===');
for (const k of fitUnused.sort()) out.push('  ' + k + '   [raw: ' + fitByKey[k].label + ']');
out.push('');

// --- collect per city / per prayer diffs, winter window tz=2
const rowsFor = (k) => labels[k].rows.filter((r) => r.date <= '2027-02-28');
const hist = new Map();          // diff -> count (all prayers)
const perPrayer = {};            // prayer -> {n, hist:Map, sum}
for (const p of PRAYERS) perPrayer[p] = { n: 0, sum: 0, hist: new Map() };
const perCity = [];

for (const k of matched) {
  const prm = fitByKey[k];
  let n = 0, ex = 0, w1 = 0, sum = 0;
  const cityHist = new Map();
  for (const r of rowsFor(k)) {
    const [y, m, d] = r.date.split('-').map(Number);
    const mod = model(prm, y, m, d, 2);
    for (const p of PRAYERS) {
      const a = pdfTo24(p, r[p]);
      const [mh, mm] = mod[p].split(':').map(Number);
      const diff = a - (mh * 60 + mm);
      n++; sum += diff;
      if (diff === 0) ex++;
      if (Math.abs(diff) <= 1) w1++;
      hist.set(diff, (hist.get(diff) || 0) + 1);
      cityHist.set(diff, (cityHist.get(diff) || 0) + 1);
      perPrayer[p].n++; perPrayer[p].sum += diff;
      perPrayer[p].hist.set(diff, (perPrayer[p].hist.get(diff) || 0) + 1);
    }
  }
  if (!n) continue;
  const mean = sum / n;
  const maxAbs = Math.max(...[...cityHist.keys()].map(Math.abs));
  perCity.push({ k, lab: labels[k].lab, n, ex, w1, mean, maxAbs, cityHist });
}
perCity.sort((a, b) => a.ex / a.n - b.ex / b.n); // worst first

out.push('=== DIFF HISTOGRAM (all matched cities, Jan1-Feb28, tz=+2) ===');
const keys = [...hist.keys()].sort((a, b) => a - b);
const total = [...hist.values()].reduce((a, b) => a + b, 0);
for (const d of keys) {
  const c = hist.get(d);
  const bar = '#'.repeat(Math.max(0, Math.round((c / total) * 260)));
  out.push(`${String(d).padStart(4)}  ${String(c).padStart(6)}  ${(100 * c / total).toFixed(2).padStart(6)}%  ${bar}`);
}
out.push('');

out.push('=== PER PRAYER ===');
out.push('prayer     n      mean    ' + keys.map((d) => String(d).padStart(7)).join(''));
for (const p of PRAYERS) {
  const q = perPrayer[p];
  out.push(
    p.padEnd(10) + String(q.n).padStart(6) + (q.sum / q.n).toFixed(3).padStart(9) + '   ' +
      keys.map((d) => String(q.hist.get(d) || 0).padStart(7)).join('')
  );
}
out.push('');

out.push('=== PER CITY, WORST FIRST ===');
out.push('city                    n   exact%   w1%    mean  maxAbs');
for (const c of perCity) {
  out.push(
    (c.lab || c.k).padEnd(22) + String(c.n).padStart(5) +
      (100 * c.ex / c.n).toFixed(1).padStart(9) +
      (100 * c.w1 / c.n).toFixed(1).padStart(7) +
      c.mean.toFixed(2).padStart(8) + String(c.maxAbs).padStart(8)
  );
}

writeFileSync(join(ROOT, 'data', 'pdf685_diag.txt'), out.join('\n'), 'utf8');
console.log('cities', perCity.length, 'values', total);
console.log('wrote data/pdf685_diag.txt');
