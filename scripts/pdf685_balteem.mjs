// Pin down the بلطيم block's entered coordinates exactly.
// The 2-D solve returned (31.54 E, 31.10 N), where 31.10 is suspiciously equal to
// بلطيم's own longitude (31.095). That suggests the latitude cell received the
// longitude value. We test a ladder of explicit hypotheses so the report can state
// the defect in one sentence instead of "somewhere in the Delta".
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sunPos, solarNoonMin, asrAltitude } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const pdf = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685.json'), 'utf8'));
const fit = JSON.parse(readFileSync(join(ROOT, 'data', 'city_fit.json'), 'utf8'));

const RAD = Math.PI / 180;
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const norm = (s) => (s || '')
  .replace(/[\u0640\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff\u200b]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, '');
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
const tzFor = (ds) => (ds >= '2027-04-30' && ds <= '2027-10-28' ? 3 : 2);
const EPH = new Map();
function eph(y, m, d) {
  const k = y * 10000 + m * 100 + d;
  let e = EPH.get(k);
  if (!e) { e = sunPos(y, m, d, 10); EPH.set(k, e); }
  return e;
}
function model(p, ds, lon, lat) {
  const [y, m, d] = ds.split('-').map(Number);
  const { decl } = eph(y, m, d);
  const noon = solarNoonMin(y, m, d, lon, tzFor(ds));
  switch (p) {
    case 'fajr': return Math.round(noon - H(-19.5, lat, decl) * 4);
    case 'sunrise': return Math.round(noon - H(-0.833, lat, decl) * 4);
    case 'dhuhr': return Math.round(noon);
    case 'asr': return Math.round(noon + H(asrAltitude(lat, decl, 1), lat, decl) * 4);
    case 'maghrib': return Math.round(noon + H(-0.833, lat, decl) * 4);
    case 'isha': return Math.round(noon + H(-17.5, lat, decl) * 4);
  }
}
function score(rows, lon, lat) {
  let n = 0, ex = 0, w1 = 0, sum = 0;
  for (const r of rows) for (const p of PRAYERS) {
    if (!r[p]) continue;
    const v = model(p, r.date, lon, lat);
    const pm = pdfMin(p, r[p]);
    const df = pm - v;
    n++; sum += df;
    if (df === 0) ex++;
    if (Math.abs(df) <= 1) w1++;
  }
  return { n, ex: 100 * ex / n, w1: 100 * w1 / n, mean: sum / n };
}
const key = (lab) => Object.keys(pdf.cities).find((x) => norm(x) === norm(lab));
const rows = pdf.cities[key('بلطيم')].rows;
const bl = fit.cities.find((c) => norm(c.city) === norm('بلطيم'));

const out = [];
out.push('بلطيم: WHICH COORDINATE PAIR WAS ACTUALLY ENTERED?');
out.push('');
out.push('بلطيم fitted site: lon ' + bl.lon.toFixed(3) + '   lat ' + bl.lat.toFixed(3));
out.push('');
out.push('hypothesis                                              lon      lat    exact%     w1%   mean');
const rowsH = [
  ['own site (correct)', bl.lon, bl.lat],
  ['full transposition: lat<->lon', bl.lat, bl.lon],
  ['latitude cell got its longitude (31.10); lon as solved', 31.54, bl.lon],
  ['latitude 31.10, longitude = own latitude 31.35', bl.lat, bl.lon],
  ['2-D free solution', 31.54, 31.10],
  ['المنصورة', fit.cities.find((c) => norm(c.city) === norm('المنصورة')).lon,
    fit.cities.find((c) => norm(c.city) === norm('المنصورة')).lat],
  ['الحامول', fit.cities.find((c) => norm(c.city) === norm('الحامول')).lon,
    fit.cities.find((c) => norm(c.city) === norm('الحامول')).lat],
  ['دمياط', fit.cities.find((c) => norm(c.city) === norm('دمياط')).lon,
    fit.cities.find((c) => norm(c.city) === norm('دمياط')).lat],
];
for (const [name, lon, lat] of rowsH) {
  if (lon === undefined) continue;
  const s = score(rows, lon, lat);
  out.push(name.padEnd(56) + lon.toFixed(2).padStart(7) + lat.toFixed(2).padStart(8) +
    s.ex.toFixed(1).padStart(9) + s.w1.toFixed(1).padStart(8) + s.mean.toFixed(2).padStart(7));
}
out.push('');
out.push('Interpretation rule: 83-88% exact / 100% within 1 min = a healthy computation at that');
out.push('location. Below 60% exact = the block was NOT computed there.');

writeFileSync(join(ROOT, 'data', 'pdf685_balteem.txt'), out.join('\n'), 'utf8');
console.log('wrote data/pdf685_balteem.txt');
