// Settle the identity of the anomalous PDF blocks with literal, auditable evidence.
//
// The subsampled grid in pdf685_identity.mjs says several blocks are duplicates of
// OTHER cities rather than of themselves. Before any of that goes in the report,
// print the actual times: for a handful of dates, show the PDF block next to the
// candidate city's model output, so a human can read the numbers off.
//
// Also separates exact% from within-1% because Egypt's Delta cities are only ~25 km
// apart: at a 1-minute tolerance two different cities look identical, so the
// discriminator has to be the exact-match rate.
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
const H = (alt, lat, decl) => {
  const c = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
    (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  return Math.abs(c) > 1 ? null : (Math.acos(c) * 180) / Math.PI;
};
function pdfMin(p, val) {
  const [h0, m] = val.split(':').map(Number);
  let h = h0;
  if (p === 'dhuhr') { if (h !== 12 && h <= 3) h += 12; }
  else if (p === 'asr' || p === 'maghrib' || p === 'isha') { if (h < 12) h += 12; }
  return h * 60 + m;
}
const fmt = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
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
  return o;
}
const tzFor = (d) => (d >= '2027-04-30' && d <= '2027-10-28' ? 3 : 2);

const cityOf = (needle) => fit.cities.find((c) => (c.label || '').includes(needle) || (c.city || '').includes(needle));
const blockOf = (needle) => {
  const hits = Object.entries(pdf.cities).filter(([lab, c]) => lab.includes(needle) && (c.n_dates || 0) >= 300);
  return hits.length === 1 ? { lab: hits[0][0], rows: hits[0][1].rows } : null;
};

const out = [];
out.push('LITERAL SIDE-BY-SIDE: PDF block values vs candidate-city model values');
out.push('All times 24h. Only the first 3 dates of each month are shown.');
out.push('');

const SUSPECTS = [
  ['طابا', ['الفيوم', '6أكتوبر', 'الأقصر']],
  ['بلطيم', ['بلطيم', 'المنصورة', 'دمياط']],
  ['الحمام', ['الحمام', 'الفيوم', 'العلمين']],
  ['كفرالشيخ', ['كفر الشيخ', 'المحلة الكبرى', 'طنطا']],
  ['المحلة ر', ['المحلة الكبرى', 'كفر الشيخ']],
  ['باريس', ['باريس', 'شلاتين', 'الخارجة']],
];

for (const [blab, cands] of SUSPECTS) {
  const b = blockOf(blab);
  if (!b) { out.push(`--- ${blab}: BLOCK NOT FOUND (ambiguous label) ---`); out.push(''); continue; }
  out.push('='.repeat(100));
  out.push(`BLOCK "${b.lab}"  (${b.rows.length} rows)`);
  out.push('='.repeat(100));

  // accuracy table against each candidate
  out.push('candidate'.padEnd(20) + 'lon'.padStart(8) + 'lat'.padStart(8) + 'exact%'.padStart(9) + 'w1%'.padStart(8) + 'mean'.padStart(8));
  for (const cn of cands) {
    const c = cityOf(cn);
    if (!c) { out.push('  ' + cn + ' NOT IN FIT'); continue; }
    let n = 0, ex = 0, w1 = 0, sum = 0;
    for (const r of b.rows) {
      const [y, m, d] = r.date.split('-').map(Number);
      const mod = model(c, y, m, d, tzFor(r.date));
      for (const k of PRAYERS) {
        if (!r[k]) continue;
        const diff = pdfMin(k, r[k]) - mod[k];
        n++; sum += diff;
        if (diff === 0) ex++;
        if (Math.abs(diff) <= 1) w1++;
      }
    }
    out.push(
      (c.label || c.city).padEnd(20) + c.lon.toFixed(3).padStart(8) + c.lat.toFixed(3).padStart(8) +
      (100 * ex / n).toFixed(1).padStart(9) + (100 * w1 / n).toFixed(1).padStart(8) + (sum / n).toFixed(2).padStart(8)
    );
  }
  out.push('');

  // literal values on the first 3 days of January, April, July and October
  const sample = [];
  for (const mon of ['01', '04', '07', '10']) {
    for (const day of ['01', '02', '03']) sample.push(`2027-${mon}-${day}`);
  }
  out.push('date        source          ' + PRAYERS.map((p) => p.slice(0, 5).padStart(7)).join(''));
  for (const ds of sample) {
    const r = b.rows.find((x) => x.date === ds);
    if (!r) continue;
    out.push(ds + '  PDF             ' + PRAYERS.map((p) => String(pdfMin(p, r[p]) === 0 ? '' : fmt(pdfMin(p, r[p]))).padStart(7)).join(''));
    for (const cn of cands) {
      const c = cityOf(cn);
      if (!c) continue;
      const [y, m, d] = ds.split('-').map(Number);
      const mod = model(c, y, m, d, tzFor(ds));
      const diffs = PRAYERS.map((p) => pdfMin(p, r[p]) - mod[p]);
      out.push(ds + '  ' + (c.label || c.city).slice(0, 12).padEnd(14).padStart(16) +
        PRAYERS.map((p, i) => (fmt(mod[p]) + (diffs[i] === 0 ? '=' : (diffs[i] > 0 ? '+' : '') + diffs[i])).padStart(7)).join(''));
    }
    out.push('');
  }
}

// Full-year accuracy for the two blocks whose identity is still open.
out.push('='.repeat(100));
out.push('PARIS DISAMBIGUATION: the PDF has two blocks that normalise to "باريس"');
out.push('='.repeat(100));
for (const [lab, c] of Object.entries(pdf.cities)) {
  if (!lab.includes('باريس') && !(lab.trim() === 'رى')) continue;
  if ((c.n_dates || 0) < 300) continue;
  let n = 0, ex = 0, w1 = 0;
  for (const r of c.rows) {
    const [y, m, d] = r.date.split('-').map(Number);
    const mod = model(cityOf('باريس'), y, m, d, tzFor(r.date));
    for (const k of PRAYERS) { if (!r[k]) continue; const df = pdfMin(k, r[k]) - mod[k]; n++; if (df === 0) ex++; if (Math.abs(df) <= 1) w1++; }
  }
  out.push(`  label="${lab}" n_dates=${c.n_dates} vs Paris: exact=${(100 * ex / n).toFixed(1)}% w1=${(100 * w1 / n).toFixed(1)}%`);
}

writeFileSync(join(ROOT, 'data', 'pdf685_verify.txt'), out.join('\n'), 'utf8');
console.log('wrote pdf685_verify.txt', out.length, 'lines');
