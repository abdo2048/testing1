// Compare the 2027 PDF table (data/pdf685.json) against our fitted ESA model.
//
// Two jobs:
//   1. LABEL MATCHING  - the PDF labels are mangled by pdftotext (tatweel, bidi
//      isolates, dropped letters, doubled alef). Match each PDF label to a
//      city_fit.json row by normalised Levenshtein distance, then print the whole
//      pairing table with its distance so a human can audit it.
//   2. FULL-YEAR SCORING - score all 365 days with correct 2027 DST instead of a
//      fixed winter offset.
//
// Dhuhr clock bug fixed here: the PDF prints a 12-hour clock. Dhuhr is ~11:55-13:30,
// so after 13:00 it prints as "1:xx". The old code returned h*60+m for dhuhr
// unconditionally, which silently turned 13:05 into 01:05 for every summer day west
// of ~30E. Now: hour 12 -> 12, hour 1-2 -> +12, else as-is.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sunPos, solarNoonMin, asrAltitude } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const pdf = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685.json'), 'utf8'));
const fit = JSON.parse(readFileSync(join(ROOT, 'data', 'city_fit.json'), 'utf8'));

const RAD = Math.PI / 180;
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const BIAS = { fajr: -4, sunrise: -4, dhuhr: 0, asr: 4, maghrib: 8, isha: 8 }; // seconds

const hm = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const H = (alt, lat, decl) => {
  const c = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
    (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  return Math.abs(c) > 1 ? null : (Math.acos(c) * 180) / Math.PI;
};

// ---- PDF 12-hour clock -> minutes since midnight -------------------------
function pdfMin(p, val) {
  const [h0, m] = val.split(':').map(Number);
  let h = h0;
  if (p === 'dhuhr') {
    if (h === 12) h = 12;
    else if (h <= 3) h += 12; // "1:05" is 13:05
  } else if (p === 'asr' || p === 'maghrib' || p === 'isha') {
    if (h < 12) h += 12;
  }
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
  for (const k of PRAYERS) o[k] = Math.round(raw[k] + BIAS[k] / 60);
  return o; // minutes since midnight
}

// ---- Arabic normalisation ------------------------------------------------
// Strip bidi/tatweel marks, unify letter shapes, then DELETE all spaces so that
// "كفر الشيخ" and "كفرالشيخ" collapse to the same key.
function normAr(s) {
  return (s || '')
    .replace(/[\u0640\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ـ/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// Hand-set aliases where the mangling is not recoverable by edit distance.
// Key = normalised PDF label, value = normalised city_fit label.
const ALIAS = {
  'اكتوبر6': '6اكتوبر',
  '6اكتوبر': '6اكتوبر',
  'سفنكس': 'سفنكسالجديده',
  'موط': 'موط(الداخله)',
  'سيوه': 'واحهسيوه',
  'سيدييري': 'سيديبراني',
  'سيديبر ي': 'سيديبراني',
};

// pick the biggest run per normalised label
const labels = {};
for (const [lab, c] of Object.entries(pdf.cities)) {
  const k = normAr(lab);
  if (!k) continue;
  if (!labels[k] || (c.n_dates || 0) > labels[k].dates) {
    labels[k] = { lab, raw: lab, dates: c.n_dates || 0, rows: c.rows || [] };
  }
}

const fitRows = fit.cities.map((c) => ({
  c,
  k1: normAr(c.label || ''),
  k2: normAr(c.city || ''),
}));

function bestFit(key) {
  const target = ALIAS[key] || key;
  let best = null;
  for (const f of fitRows) {
    for (const k of [f.k1, f.k2]) {
      if (!k) continue;
      const d = lev(target, k);
      const contained = k.includes(target) || target.includes(k);
      // score: exact wins; containment allowed up to 5 edits; otherwise edit distance
      const score = d === 0 ? -1 : (contained ? d - 0.5 : d);
      if (!best || score < best.score) best = { score, d, contained, k, f };
    }
  }
  return best;
}

// ---- build pairing table -------------------------------------------------
const pairs = [];
const suite = [];
for (const key of Object.keys(labels)) {
  const L = labels[key];
  if (L.dates < 300) { suite.push({ key, lab: L.lab, dates: L.dates, note: 'short/ignored' }); continue; }
  const b = bestFit(key);
  // accept when: exact, or contained, or edit distance <= 2.
  const ok = b && (b.d === 0 || b.contained || b.d <= 2);
  pairs.push({
    key, lab: L.lab, dates: L.dates,
    match: ok ? b.f.c : null, d: b ? b.d : null, contained: b ? b.contained : false,
    fitLabel: b ? (b.f.c.label || b.f.c.city) : '',
    ok: !!ok,
  });
}
pairs.sort((a, b) => (a.ok === b.ok ? b.dates - a.dates : a.ok ? -1 : 1));

const out = [];
out.push('=== LABEL PAIRING (PDF label -> city_fit row) ===');
out.push('ok   d  c  dates  PDF label                                  -> fit label');
for (const p of pairs) {
  out.push(
    (p.ok ? 'YES' : 'no ').padEnd(4) +
    String(p.d).padStart(3) + ' ' +
    (p.contained ? 'C' : ' ') + ' ' +
    String(p.dates).padStart(5) + '  ' +
    (p.lab || '').padEnd(42) + ' -> ' + (p.ok ? p.fitLabel : '(no match)')
  );
}
const okPairs = pairs.filter((p) => p.ok);
const usedFit = new Set(okPairs.map((p) => p.match.label || p.match.city));
const unused = fit.cities.filter((c) => !usedFit.has(c.label || c.city));
out.push('');
out.push(`paired: ${okPairs.length} of ${pairs.length} labels with >=300 dates; ignored short runs: ${suite.length}`);
out.push('');
out.push('=== city_fit rows the PDF does NOT contain ===');
for (const c of unused) out.push('  ' + (c.label || c.city) + '   (' + c.city + ')');
out.push('');
if (suite.length) {
  out.push('=== ignored short runs ===');
  for (const s of suite) out.push('  ' + String(s.dates).padStart(4) + '  ' + s.lab);
  out.push('');
}

// ---- DST for 2027 --------------------------------------------------------
// Egypt: clocks go forward 00:00 on the last Friday of April (30 Apr 2027) and
// back at 24:00 on the last Thursday of October (28 Oct 2027).
const DST_START = '2027-04-30';
const DST_END = '2027-10-28';
const tzFor = (d) => (d >= DST_START && d <= DST_END ? 3 : 2);

// ---- score full year -----------------------------------------------------
const perCity = [];
let tot = 0, tex = 0, tw1 = 0;
for (const p of okPairs) {
  const prm = p.match;
  let n = 0, ex = 0, w1 = 0;
  const per = {}; const diffs = [];
  for (const k of PRAYERS) per[k] = { n: 0, ex: 0, w1: 0, sum: 0 };
  for (const r of labels[p.key].rows) {
    const [y, m, d] = r.date.split('-').map(Number);
    const tz = tzFor(r.date);
    const mod = model(prm, y, m, d, tz);
    for (const k of PRAYERS) {
      if (!r[k]) continue;
      const a = pdfMin(k, r[k]);
      const b = mod[k];
      const diff = a - b;
      n++; per[k].n++;
      per[k].sum += diff;
      if (diff === 0) { ex++; per[k].ex++; }
      if (Math.abs(diff) <= 1) { w1++; per[k].w1++; }
      diffs.push(diff);
    }
  }
  const rec = { city: p.match.city, lab: p.lab, fitLab: p.fitLabel, d: p.d, n, ex, w1, per, diffs };
  perCity.push(rec);
  tot += n; tex += ex; tw1 += w1;
}
perCity.sort((a, b) => (100 * a.ex / a.n) - (100 * b.ex / b.n));

out.push('=== FULL-YEAR SCORE (365 days, DST-aware) ===');
out.push(`cities: ${perCity.length}`);
out.push(`all values: ${tex}/${tot} = ${(100 * tex / tot).toFixed(2)}% exact, ${tw1}/${tot} = ${(100 * tw1 / tot).toFixed(2)}% within 1 min`);
out.push('');
out.push('city'.padEnd(20) + 'd'.padStart(3) + 'n'.padStart(7) + 'exact%'.padStart(8) + 'w1%'.padStart(7) + '   mean  |fajr sunrise dhuhr  asr maghrib isha (w1% per prayer)');
for (const c of perCity) {
  const mean = c.diffs.reduce((a, b) => a + b, 0) / (c.diffs.length || 1);
  const pw = PRAYERS.map((k) => (100 * c.per[k].w1 / (c.per[k].n || 1)).toFixed(0).padStart(4)).join('  ');
  out.push(
    (c.fitLab || c.city).padEnd(20).padStart(20) + String(c.d).padStart(3) + String(c.n).padStart(7) +
    (100 * c.ex / c.n).toFixed(1).padStart(8) + (100 * c.w1 / c.n).toFixed(1).padStart(7) +
    mean.toFixed(2).padStart(8) + '  | ' + pw
  );
}

// histogram over all diffs
const hist = new Map();
for (const c of perCity) for (const d of c.diffs) hist.set(d, (hist.get(d) || 0) + 1);
const ks = [...hist.keys()].sort((a, b) => a - b);
out.push('');
out.push('=== DIFF HISTOGRAM (minutes, PDF - model) ===');
out.push(ks.filter((k) => k >= -12 && k <= 12).map((k) => `${k >= 0 ? '+' : ''}${k}:${hist.get(k)}`).join('  '));
const outliers = ks.filter((k) => k < -12 || k > 12);
out.push('outside -12..+12: ' + outliers.map((k) => `${k}:${hist.get(k)}`).join('  '));

writeFileSync(join(ROOT, 'data', 'pdf685_score2.txt'), out.join('\n'), 'utf8');
console.log(`paired ${okPairs.length}/${pairs.length}; scored ${perCity.length} cities, ${tex}/${tot} exact (${(100 * tex / tot).toFixed(2)}%), ${(100 * tw1 / tot).toFixed(2)}% within 1 min`);
