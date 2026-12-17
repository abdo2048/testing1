// What are the three anomalous cities, really?
//
// 41 of 44 matched cities hit 100.0% within +/-1 minute. Three do not:
//   طابا   mean +13.86 min, every value at +13/+14
//   الحمام mean  -5.26 min
//   بلطيم  mean  -1.61 min
// A constant per-city offset is a LONGITUDE offset (or a swapped coordinate).
// Test: score each anomalous PDF row against ALL 79 fitted cities and see which
// one it actually is. If the PDF row matches another city perfectly, the PDF has
// a coordinate bug. If it matches nothing, then our fit entry is the suspect.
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
  if (p === 'dhuhr' || p === 'fajr' || p === 'sunrise') return h * 60 + m;
  if (h < 12) h += 12;
  return h * 60 + m;
}
function model(prm, y, m, d, tz) {
  const { decl } = sunPos(y, m, d, 10);
  const noon = solarNoonMin(y, m, d, prm.lon, tz);
  const hF = H(prm.fajrAngle ? -prm.fajrAngle : -19.5, prm.lat, decl);
  const hS = H(-0.833, prm.lat, decl);
  const hI = H(prm.ishaAngle ? -prm.ishaAngle : -17.5, prm.lat, decl);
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
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ').trim();

const out = [];
const anomalies = ['طابا', 'الحمام', 'بلطيم', 'برنيس', 'بورسعيد'];

// fit entries for the suspects
out.push('=== FIT ENTRIES FOR SUSPECTS ===');
for (const c of fit.cities) {
  const k = norm(c.label || c.city);
  for (const a of anomalies) {
    if (k === norm(a)) out.push(`  ${a.padEnd(10)} -> ${JSON.stringify(c)}`);
  }
}
out.push('');

// PDF rows for the suspects (winter window, tz=+2)
const pdfRows = {};
for (const [lab, c] of Object.entries(pdf.cities)) {
  if (anomalies.includes(lab)) pdfRows[lab] = c.rows.filter((r) => r.date <= '2027-02-28');
}

for (const a of anomalies) {
  const rows = pdfRows[a];
  if (!rows) { out.push(`--- ${a}: NOT FOUND in pdf.cities ---`); continue; }
  out.push(`=== ${a}: scored against all ${fit.cities.length} fitted cities (${rows.length} days) ===`);
  const scored = [];
  for (const prm of fit.cities) {
    let sum = 0, n = 0, sd = 0;
    const perP = {};
    for (const p of PRAYERS) perP[p] = 0;
    for (const r of rows) {
      const [y, m, d] = r.date.split('-').map(Number);
      const mod = model(prm, y, m, d, 2);
      for (const p of PRAYERS) {
        const [mh, mm] = mod[p].split(':').map(Number);
        const diff = pdfTo24(p, r[p]) - (mh * 60 + mm);
        sum += diff; n++; perP[p] += diff;
      }
    }
    const mean = sum / n;
    scored.push({ prm, mean, absMean: Math.abs(mean), perP: Object.fromEntries(PRAYERS.map((p) => [p, +(perP[p] / rows.length).toFixed(2)])) });
  }
  scored.sort((x, y) => x.absMean - y.absMean);
  for (const s of scored.slice(0, 6)) {
    out.push(
      '  ' + (s.prm.label || s.prm.city).padEnd(22) +
      ' mean=' + s.mean.toFixed(2).padStart(7) +
      '  lon=' + s.prm.lon.toFixed(3).padStart(7) +
      ' lat=' + s.prm.lat.toFixed(3).padStart(7) +
      '  per-prayer ' + JSON.stringify(s.perP)
    );
  }
  out.push('');
}

writeFileSync(join(ROOT, 'data', 'pdf685_anomaly.txt'), out.join('\n'), 'utf8');
console.log(out.slice(0, 8).join('\n'));
