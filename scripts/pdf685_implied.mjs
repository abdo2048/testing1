// Implied-coordinate solver: what lon/lat would actually produce the PDF's numbers?
//
// For each PDF block, search (lon, lat) on a grid and, for each candidate, compute
// how many of the block's 6x365 values it reproduces exactly. The best candidate is
// the geometry ESA must have used to print that block. Then compare it to
// city_fit.json's value for the same label:
//   * implied == fitted            -> block is genuinely that city
//   * implied == some OTHER city   -> the block is labelled wrong (copy/paste)
//   * implied == textbook coord    -> block came from a different coordinate source
//
// Uses both winter (tz=+2) and summer (tz=+3) so DST is handled per-date.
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
const FAST = ['sunrise', 'dhuhr', 'maghrib'];

function hm(min) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
function H(alt, lat, decl) {
  const c = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
    (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  return Math.abs(c) > 1 ? null : (Math.acos(c) * 180) / Math.PI;
}
function pdfTo24(p, val) {
  const [h0, m] = val.split(':').map(Number);
  let h = h0;
  if (p === 'dhuhr' || p === 'fajr' || p === 'sunrise') return h * 60 + m;
  if (h < 12) h += 12;
  return h * 60 + m;
}

// Egypt DST 2027: +3 from last Friday of April 02:00 until last Thursday of October 24:00.
const DST_START = '2027-04-30'; // last Friday of April 2027
const DST_END = '2027-10-28';   // last Thursday of October 2027
const tzFor = (d) => (d >= DST_START && d <= DST_END ? 3 : 2);

const norm = (s) => (s || '')
  .replace(/[\u0640\u200e\u200f\u202a-\u202e\ufeff]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ').trim();

// precompute ephemeris once per date (declination + equation of time via solarNoonMin)
const DATES = [];
for (let mo = 1; mo <= 12; mo++) {
  const dim = new Date(Date.UTC(2027, mo, 0)).getUTCDate();
  for (let da = 1; da <= dim; da++) {
    const ds = `2027-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`;
    DATES.push({ ds, mo, da, tz: tzFor(ds), decl: sunPos(2027, mo, da, 10).decl });
  }
}
const DATEBYDS = new Map(DATES.map((d) => [d.ds, d]));

function scoreAt(lon, lat, rows, onlyFast) {
  let n = 0, ex = 0;
  const list = onlyFast ? FAST : PRAYERS;
  for (const r of rows) {
    const meta = DATEBYDS.get(r.date);
    if (!meta) continue;
    const noon = solarNoonMin(2027, meta.mo, meta.da, lon, meta.tz);
    const d = meta.decl;
    const hS = H(-0.833, lat, d);
    const v = {
      sunrise: noon - hS * 4, dhuhr: noon, maghrib: noon + hS * 4,
    };
    if (!onlyFast) {
      const hF = H(-19.5, lat, d);
      const hI = H(-17.5, lat, d);
      const hA = H(asrAltitude(lat, d, 1), lat, d);
      v.fajr = noon - hF * 4; v.asr = noon + hA * 4; v.isha = noon + hI * 4;
    }
    for (const p of list) {
      const [mh, mm] = hm(v[p] + BIAS[p] / 60).split(':').map(Number);
      n++;
      if (pdfTo24(p, r[p]) === mh * 60 + mm) ex++;
    }
  }
  return { n, ex, pct: n ? (100 * ex) / n : 0 };
}

function solve(rows, lon0, onlyFast) {
  let best = { lon: lon0, lat: 30, pct: -1 };
  let step = 0.5;
  let cur = { lon: lon0, lat: 30 };
  for (let it = 0; it < 6; it++) {
    let improved = false;
    for (let dlon = -step; dlon <= step + 1e-9; dlon += step) {
      for (let lat = 20; lat <= 33; lat += step) {
        const s = scoreAt(cur.lon + dlon, lat, rows, onlyFast);
        if (s.pct > best.pct) { best = { lon: cur.lon + dlon, lat, ...s }; improved = true; }
      }
    }
    if (!improved) break;
    cur = { lon: best.lon, lat: best.lat };
    step /= 4;
  }
  return best;
}

const out = [];
out.push('Implied-coordinate solve per PDF block (full 365 days, DST-aware).');
out.push('pct = fraction of the block\'s values reproduced exactly by a best-fit geometry.');
out.push('');

const fitByKey = {};
for (const c of fit.cities) fitByKey[norm(c.label || c.city)] = c;

const targets = process.argv.slice(2);
const pick = targets.length ? targets : Object.keys(pdf.cities).filter((l) => (pdf.cities[l].n_dates || 0) > 350);

out.push('block                     n   exact%   implied lon    lat   | fitted lon    lat   | delta lon  delta lat');
const results = [];
for (const lab of pick) {
  const c = pdf.cities[lab];
  const rows = c.rows;
  const f = fitByKey[norm(lab)];
  const lon0 = f ? f.lon : 31.0;
  const s = solve(rows, lon0, false);
  const rec = { lab, n: s.n, pct: s.pct, lon: s.lon, lat: s.lat, fit: f || null };
  results.push(rec);
  out.push(
    lab.padEnd(24) + String(s.n).padStart(5) + s.pct.toFixed(2).padStart(8) + '  ' +
      s.lon.toFixed(3).padStart(11) + s.lat.toFixed(3).padStart(7) + '   | ' +
      (f ? f.lon.toFixed(3).padStart(6) + f.lat.toFixed(3).padStart(7) : '   n/a   n/a') + '   | ' +
      (f ? ((s.lon - f.lon).toFixed(3).padStart(7) + (s.lat - f.lat).toFixed(3).padStart(10)) : '')
  );
}
writeFileSync(join(ROOT, 'data', 'pdf685_implied.txt'), out.join('\n'), 'utf8');
writeFileSync(join(ROOT, 'data', 'pdf685_implied.json'), JSON.stringify(results, null, 1), 'utf8');
console.log('blocks solved:', results.length);
