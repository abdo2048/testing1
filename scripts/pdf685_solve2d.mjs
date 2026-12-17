// 2-D coordinate solve for the three displaced blocks, done the cheap way.
//
// WHY: longitude is a pure additive time shift, so for any candidate latitude we can
// solve longitude in closed form (mean residual / -4 min per degree) instead of
// sweeping it. That reduces a 2-D search to a 1-D sweep over latitude.
//
// We report, for each block, the (lat, lon) that maximises exact%, and the identity of
// the nearest real fitted city to that solution. If a block is a straight copy of
// another city's row, the solution should land on that city's coordinates.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sunPos, solarNoonMin, asrAltitude } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const pdf = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685.json'), 'utf8'));
const fit = JSON.parse(readFileSync(join(ROOT, 'data', 'city_fit.json'), 'utf8'));

const RAD = Math.PI / 180;
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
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
// All prayers except dhuhr are offsets from solar noon; dhuhr is noon itself.
// For fixed latitude, every prayer moves -4 min per +1 deg longitude. So:
//   lon* = mean(pdfMin - rawAtLon0) / -4   (for the non-dhuhr prayers)
// but we include dhuhr too since it follows the same rule.
function rawAtLon0(p, ds, lat) {
  const [y, m, d] = ds.split('-').map(Number);
  const tz = tzFor(ds);
  const { decl } = eph(y, m, d);
  const noon = solarNoonMin(y, m, d, 0, tz); // longitude 0 baseline
  switch (p) {
    case 'fajr': return noon - H(-19.5, lat, decl) * 4;
    case 'sunrise': return noon - H(-0.833, lat, decl) * 4;
    case 'dhuhr': return noon;
    case 'asr': return noon + H(asrAltitude(lat, decl, 1), lat, decl) * 4;
    case 'maghrib': return noon + H(-0.833, lat, decl) * 4;
    case 'isha': return noon + H(-17.5, lat, decl) * 4;
  }
}
// score with a given constant minute offset applied
function scoreAt(rows, lat, offset) {
  let n = 0, ex = 0, w1 = 0;
  for (const r of rows) for (const p of PRAYERS) {
    if (!r[p]) continue;
    const v = Math.round(rawAtLon0(p, r.date, lat) + offset);
    const pm = pdfMin(p, r[p]);
    n++;
    if (pm === v) ex++;
    if (Math.abs(pm - v) <= 1) w1++;
  }
  return { n, ex: ex / n, w1: w1 / n };
}
// For a latitude: the offset that centres the residuals, then a small local search
// (+/-2 min in 0.25 steps) to squeeze the exact% maximum.
function bestOffset(rows, lat) {
  let s = 0, n = 0;
  for (const r of rows) for (const p of PRAYERS) {
    if (!r[p]) continue;
    s += pdfMin(p, r[p]) - rawAtLon0(p, r.date, lat); n++;
  }
  const centre = s / n;
  let best = null;
  for (let d = -2; d <= 2.0001; d += 0.25) {
    const sc = scoreAt(rows, lat, centre + d);
    if (!best || sc.ex > best.ex) best = { ...sc, offset: centre + d };
  }
  return best;
}

const out = [];
out.push('TWO-DIMENSIONAL COORDINATE SOLVE FOR THE DISPLACED BLOCKS');
out.push('Method: for each candidate latitude, the best-fitting longitude is solved in closed');
out.push('form (residual mean divided by -4 min per degree) and then refined +/-2 min.');
out.push('Latitude is swept 22..33 E in 0.05 deg steps. Result is the coordinate pair that');
out.push('maximises exact-minute agreement, plus the nearest real city to that pair.');
out.push('');

const blocks = Object.entries(pdf.cities).filter(([, c]) => (c.n_dates || 0) >= 300);
for (const lab of ['طابا', 'بلطيم', 'الحمام']) {
  const c = blocks.find(([l]) => l === lab);
  if (!c) { out.push(lab + ': not found'); continue; }
  const rows = c[1].rows;
  let best = null;
  for (let lat = 22.0; lat <= 33.0; lat += 0.05) {
    const sc = bestOffset(rows, lat);
    if (!best || sc.ex > best.ex) best = { ...sc, lat };
  }
  const lon = 0 - best.offset / 4; // offset minutes at lon 0 -> degrees east
  // refine longitude independently by a fine sweep around the closed-form answer
  let fine = best;
  for (let d = -0.3; d <= 0.3001; d += 0.01) {
    const lonT = lon + d;
    let n = 0, ex = 0, w1 = 0;
    for (const r of rows) for (const p of PRAYERS) {
      if (!r[p]) continue;
      const v = Math.round(rawAtLon0(p, r.date, best.lat) - lonT * 4);
      const pm = pdfMin(p, r[p]);
      n++; if (pm === v) ex++; if (Math.abs(pm - v) <= 1) w1++;
    }
    if (ex / n > fine.ex) fine = { n, ex: ex / n, w1: w1 / n, lat: best.lat, lon: lonT };
  }
  const solLon = fine.lon !== undefined ? fine.lon : lon;
  out.push('=== ' + lab + ' ===');
  out.push('  solution : lon ' + solLon.toFixed(2) + '  lat ' + fine.lat.toFixed(2) +
    '   exact ' + (100 * fine.ex).toFixed(1) + '%   w1 ' + (100 * fine.w1).toFixed(1) + '%');
  // three nearest real cities to the solution
  const near = fit.cities
    .map((x) => ({ x, d: Math.hypot((x.lon - solLon) * Math.cos(fine.lat * RAD), x.lat - fine.lat) }))
    .sort((a, b) => a.d - b.d).slice(0, 3);
  out.push('  nearest real cities to that point:');
  for (const q of near) {
    out.push('    ' + (q.x.label || q.x.city).padEnd(26) + 'lon ' + q.x.lon.toFixed(3) + '  lat ' + q.x.lat.toFixed(3) +
      '   dist ' + (q.d * 111).toFixed(1) + ' km');
  }
  out.push('');
}

writeFileSync(join(ROOT, 'data', 'pdf685_solve2d.txt'), out.join('\n'), 'utf8');
console.log('wrote data/pdf685_solve2d.txt');
