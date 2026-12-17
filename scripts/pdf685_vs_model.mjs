// Compare the 2027 PDF table (data/pdf685.json) against our fitted ESA model.
// This is the decisive provenance test: a genuine ESA-derived table should match
// our inversion (19.5/17.5, Shafi, ESA-effective coordinates) at ~80% exact.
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

// PDF clock -> 24h. Printed 12-hour; asr/maghrib/isha need +12.
function pdfTo24(p, val) {
  const [h0, m] = val.split(':').map(Number);
  let h = h0;
  if (p === 'dhuhr') return hm(h * 60 + m); // 12 = noon
  if (p === 'fajr' || p === 'sunrise') return hm(h * 60 + m);
  // asr, maghrib, isha are afternoon/evening
  if (h < 12) h += 12;
  return hm(h * 60 + m);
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

// normalise a mangled PDF label to a key we can match against city_fit labels
const norm = (s) => (s || '')
  .replace(/[\u0640\u200e\u200f\u202a-\u202e\ufeff]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ')
  .trim();

// pick the biggest clean run per normalised label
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

function score(labelKey, tz) {
  const src = labels[labelKey];
  const prm = fitByKey[labelKey];
  if (!src || !prm) return null;
  const per = {}; let n = 0, exact = 0, within1 = 0;
  for (const p of PRAYERS) per[p] = { n: 0, ex: 0, w1: 0 };
  const diffs = [];
  for (const r of src.rows) {
    const [y, m, d] = r.date.split('-').map(Number);
    const mod = model(prm, y, m, d, tz);
    for (const p of PRAYERS) {
      const a = pdfTo24(p, r[p]);
      const [ah, am] = a.split(':').map(Number);
      const [mh, mm] = mod[p].split(':').map(Number);
      const diff = (ah * 60 + am) - (mh * 60 + mm);
      n++; per[p].n++;
      if (diff === 0) { exact++; per[p].ex++; }
      if (Math.abs(diff) <= 1) { within1++; per[p].w1++; }
      diffs.push(diff);
    }
  }
  return { n, exact, within1, per, diffs };
}

const out = [];
const targets = [];
// Egypt is UTC+2 in winter, UTC+3 in summer 2027 (DST reinstated: last Fri April -> last Thu Oct).
// We score the winter window only (Jan-Feb, Nov-Dec) so a single fixed tz=2 is valid.
const cityList = Object.keys(labels).filter((k) => fitByKey[k]);
for (const k of cityList) targets.push(k);

let tot = 0, tex = 0, tw1 = 0;
const perCity = [];
for (const k of targets) {
  // restrict to Jan 1 - Feb 28 (tz = 2)
  const s = labels[k];
  const saved = s.rows;
  s.rows = saved.filter((r) => r.date <= '2027-02-28');
  const r = s.rows.length ? score(k, 2) : null;
  s.rows = saved;
  if (!r) continue;
  perCity.push({ city: k, lab: s.lab, ...r });
  tot += r.n; tex += r.exact; tw1 += r.within1;
}
perCity.sort((a, b) => b.n - a.n);
out.push(`matched cities: ${perCity.length}`);
out.push(`winter window (Jan 1 - Feb 28, tz=+2): ${tex}/${tot} = ${(100 * tex / tot).toFixed(2)}% exact, ${tw1}/${tot} = ${(100 * tw1 / tot).toFixed(2)}% within 1 min`);
out.push('');
out.push('city'.padEnd(22) + 'n'.padStart(5) + 'exact'.padStart(8) + '%'.padStart(8) + '±1'.padStart(8));
for (const c of perCity) {
  out.push(
    (c.lab || '').padEnd(22) + String(c.n).padStart(5) +
    String(c.exact).padStart(8) + (100 * c.exact / c.n).toFixed(1).padStart(8) +
    (100 * c.within1 / c.n).toFixed(1).padStart(8));
}
writeFileSync(join(ROOT, 'data', 'pdf685_vs_model.txt'), out.join('\n'), 'utf8');
console.log(out.slice(0, 3).join('\n'));
console.log('cities matched:', perCity.length);
