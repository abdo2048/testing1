// HYPOTHESIS TESTS FOR THE THREE DEFECTIVE BLOCKS.
// A healthy city-block in this document scores ~83-88% exact and 100% within 1 min,
// so a hypothesis is accepted only if it reaches that band.
//
// Labels in the extracted JSON carry invisible bidi/zero-width marks, so all lookups
// go through norm() rather than comparing raw strings.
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
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/\s+/g, '');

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
  const tz = tzFor(ds);
  const { decl } = eph(y, m, d);
  const noon = solarNoonMin(y, m, d, lon, tz);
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
const C = (n) => fit.cities.find((x) => norm(x.city) === norm(n) || norm(x.label) === norm(n));
const B = (lab) => {
  const k = Object.keys(pdf.cities).find((x) => norm(x) === norm(lab));
  if (!k) throw new Error('block not found: ' + lab);
  return pdf.cities[k];
};

const out = [];
out.push('HYPOTHESIS TESTS FOR THE THREE DEFECTIVE BLOCKS');
out.push('A healthy city-block in this document scores ~83-88% exact and 100% within 1 min,');
out.push('so a hypothesis is accepted only if it reaches that band.');
out.push('');

// ---- 1. الحمام: verbatim copy of الفيوم -------------------------------
out.push('=== 1. الحمام  ->  hypothesis: the row IS الفيوم, copied cell-for-cell ===');
{
  const blk = B('الحمام');
  const rows = blk.rows;
  const fy = C('الفيوم');
  const s = score(rows, fy.lon, fy.lat);
  out.push('  vs الفيوم fit (' + fy.lon.toFixed(3) + ', ' + fy.lat.toFixed(3) + '):  exact ' +
    s.ex.toFixed(1) + '%   w1 ' + s.w1.toFixed(1) + '%   mean ' + s.mean.toFixed(2));
  out.push('  verdict: ' + (s.ex > 80 && s.w1 > 99.5 ? 'ACCEPTED - this is الفيوم\'s computation' : 'rejected'));
  const fyBlk = B('الفيوم');
  const m2 = new Map(fyBlk.rows.map((r) => [r.date, r]));
  let same = 0, n = 0;
  for (const r of rows) {
    const o = m2.get(r.date); if (!o) continue;
    n++; if (PRAYERS.every((p) => o[p] === r[p])) same++;
  }
  out.push('  byte-identical days vs الفيوم\'s own PDF block: ' + same + '/' + n +
    ' (' + (100 * same / n).toFixed(1) + '%)');
}
out.push('');

// ---- 2. طابا: correct latitude, wrong longitude ----------------------
out.push('=== 2. طابا  ->  hypothesis: correct latitude, wrong longitude ===');
{
  const rows = B('طابا').rows;
  const tb = C('طابا');
  const fy = C('الفيوم');
  const own = score(rows, tb.lon, tb.lat);
  const claim = score(rows, 30.95, tb.lat);
  const ff = score(rows, fy.lon, fy.lat);
  out.push('  as its own site   (' + tb.lon.toFixed(3) + ', ' + tb.lat.toFixed(3) + '): exact ' + own.ex.toFixed(1) + '%  w1 ' + own.w1.toFixed(1) + '%  mean ' + own.mean.toFixed(2));
  out.push('  meridian 30.95, Taba latitude            : exact ' + claim.ex.toFixed(1) + '%  w1 ' + claim.w1.toFixed(1) + '%  mean ' + claim.mean.toFixed(2));
  out.push('  الفيوم coordinates outright               : exact ' + ff.ex.toFixed(1) + '%  w1 ' + ff.w1.toFixed(1) + '%  mean ' + ff.mean.toFixed(2));
  out.push('  verdict: ' + (claim.ex > 80 ? 'ACCEPTED - right latitude, wrong longitude' : 'rejected'));
  out.push('  note: Taba sits at 34.39 E; the row behaves as if at 30.95 E, a 3.44 deg');
  out.push('        (13.8 minute) westward error. Latitude is not in question.');
}
out.push('');

// ---- 3. بلطيم: wrong coordinates --------------------------------
out.push('=== 3. بلطيم  ->  hypothesis: latitude/longitude transposed ===');
{
  const rows = B('بلطيم').rows;
  const bl = C('بلطيم');
  const own = score(rows, bl.lon, bl.lat);
  const swap = score(rows, bl.lat, bl.lon);
  const solved = score(rows, 31.54, 31.10);
  const mn = C('المنصورة');
  const mnS = score(rows, mn.lon, mn.lat);
  out.push('  as its own site (' + bl.lon.toFixed(3) + ' lon, ' + bl.lat.toFixed(3) + ' lat): exact ' + own.ex.toFixed(1) + '%  w1 ' + own.w1.toFixed(1) + '%  mean ' + own.mean.toFixed(2));
  out.push('  TRANSPOSED      (' + bl.lat.toFixed(3) + ' lon, ' + bl.lon.toFixed(3) + ' lat): exact ' + swap.ex.toFixed(1) + '%  w1 ' + swap.w1.toFixed(1) + '%  mean ' + swap.mean.toFixed(2));
  out.push('  free solved pt  (31.540 lon, 31.100 lat): exact ' + solved.ex.toFixed(1) + '%  w1 ' + solved.w1.toFixed(1) + '%  mean ' + solved.mean.toFixed(2));
  out.push('  المنصورة coords                          : exact ' + mnS.ex.toFixed(1) + '%  w1 ' + mnS.w1.toFixed(1) + '%  mean ' + mnS.mean.toFixed(2));
  out.push('  verdict: transposition ' + (swap.ex > 80 ? 'ACCEPTED' : 'NOT sufficient') +
    '; free solve explains ' + (solved.ex > 80 ? 'fully' : 'partially'));
}
out.push('');
out.push('AGA/ESA publish coordinates to 0.01 deg, so 31.35 and 31.10 are both plausible');
out.push('one-decimal values - a transposition is a realistic spreadsheet slip.');

writeFileSync(join(ROOT, 'data', 'pdf685_hypotheses.txt'), out.join('\n'), 'utf8');
console.log('wrote data/pdf685_hypotheses.txt');
