// Two questions, both cheap:
//  1) Is the residual tail (PDF minus model) a rounding-convention artefact?
//     If ESA truncates rather than rounds, our model is systematically ~+0.5 min late
//     for sunrise/maghrib (which move ~1 min per 15 s of time) and the diff histogram
//     would carry a +1 shoulder. We test floor vs round on the best-agreement blocks.
//  2) What longitude did بلطيم and طابا actually get computed at? Latitude is known
//     well enough from day length; longitude is a pure time shift, so we solve it.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sunPos, solarNoonMin, asrAltitude } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const pdf = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685.json'), 'utf8'));
const fit = JSON.parse(readFileSync(join(ROOT, 'data', 'city_fit.json'), 'utf8'));
const map = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685_mapping.json'), 'utf8'));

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
// raw (unrounded) minutes for one prayer
function raw(p, ds, lon, lat) {
  const [y, m, d] = ds.split('-').map(Number);
  const tz = tzFor(ds);
  const { decl } = eph(y, m, d);
  const noon = solarNoonMin(y, m, d, lon, tz);
  switch (p) {
    case 'fajr': return noon - H(-19.5, lat, decl) * 4;
    case 'sunrise': return noon - H(-0.833, lat, decl) * 4;
    case 'dhuhr': return noon;
    case 'asr': return noon + H(asrAltitude(lat, decl, 1), lat, decl) * 4;
    case 'maghrib': return noon + H(-0.833, lat, decl) * 4;
    case 'isha': return noon + H(-17.5, lat, decl) * 4;
  }
}

const out = [];
out.push('ROUNDING-CONVENTION TEST');
out.push('For each prayer: how often does PDF equal floor(raw), round(raw), ceil(raw)?');
out.push('If ESA truncates, floor wins on sunrise/maghrib and the +1 shoulder collapses.');
out.push('');

// use the top 20 best-agreeing assigned blocks so the tail does not pollute this
const rows = [];
const blocks = Object.entries(pdf.cities).filter(([, c]) => (c.n_dates || 0) >= 300);
const byLabel = new Map(fit.cities.map((c) => [c.label, c]));
const strat = [];
for (const m of map) {
  const blk = blocks.find(([lab]) => lab === m.pdfLabel);
  const city = fit.cities.find((c) => c.city === m.fitCity);
  if (!blk || !city) continue;
  strat.push({ lab: m.pdfLabel, rows: blk[1].rows, city });
}
strat.sort((a, b) => b.city.exactPct - a.city.exactPct);
const pool = strat.slice(0, 20);

const tally = {};
for (const p of PRAYERS) tally[p] = { n: 0, floor: 0, round: 0, ceil: 0 };
for (const s of pool) for (const r of s.rows) for (const p of PRAYERS) {
  if (!r[p]) continue;
  const v = raw(p, r.date, s.city.lon, s.city.lat);
  const pm = pdfMin(p, r[p]);
  tally[p].n++;
  if (pm === Math.floor(v)) tally[p].floor++;
  if (pm === Math.round(v)) tally[p].round++;
  if (pm === Math.ceil(v)) tally[p].ceil++;
}
out.push('prayer'.padEnd(10) + 'n'.padStart(8) + 'floor%'.padStart(10) + 'round%'.padStart(10) + 'ceil%'.padStart(10));
for (const p of PRAYERS) {
  const t = tally[p];
  out.push(p.padEnd(10) + String(t.n).padStart(8) +
    (100 * t.floor / t.n).toFixed(2).padStart(10) +
    (100 * t.round / t.n).toFixed(2).padStart(10) +
    (100 * t.ceil / t.n).toFixed(2).padStart(10));
}

// Does a fixed sub-minute offset (ESA's own tamkeen) explain the remainder?
out.push('');
out.push('MEAN RESIDUAL PER PRAYER (PDF minus round(raw)), top-20 blocks');
out.push('A value near 0.0 means no offset. A consistent +/-0.4 means a convention shift.');
for (const p of PRAYERS) {
  let n = 0, sum = 0;
  for (const s of pool) for (const r of s.rows) {
    if (!r[p]) continue;
    const v = raw(p, r.date, s.city.lon, s.city.lat);
    sum += pdfMin(p, r[p]) - v; n++;
  }
  out.push('  ' + p.padEnd(10) + (sum / n).toFixed(3).padStart(8));
}

// ---- longitude solve for the two displaced blocks -----------------------
out.push('');
out.push('=== LONGITUDE SOLVE: what meridian was each displaced block computed at? ===');
out.push('Latitude is held at the city\'s fitted value; longitude is swept 28..36 E and the');
out.push('best exact% is reported together with the implied time offset from the true site.');
function solveLong(blockRows, lat) {
  let best = null;
  for (let lon = 28.0; lon <= 36.01; lon += 0.02) {
    let n = 0, ex = 0, w1 = 0, sum = 0;
    for (const r of blockRows) for (const p of PRAYERS) {
      if (!r[p]) continue;
      const v = Math.round(raw(p, r.date, lon, lat));
      const pm = pdfMin(p, r[p]);
      n++; sum += pm - v;
      if (pm === v) ex++;
      if (Math.abs(pm - v) <= 1) w1++;
    }
    const sc = ex / n;
    if (!best || sc > best.ex) best = { lon, ex: sc, w1: w1 / n, mean: sum / n, n };
  }
  return best;
}
for (const lab of ['طابا', 'بلطيم', 'الحمام']) {
  const c = blocks.find(([l]) => l === lab);
  if (!c) continue;
  const trueCity = fit.cities.find((x) => x.city === lab) ||
    fit.cities.find((x) => (x.label || '').replace(/ـ/g, '') === lab);
  if (!trueCity) { out.push(`  ${lab}: no fitted row`); continue; }
  const b = solveLong(c[1].rows, trueCity.lat);
  const dLon = b.lon - trueCity.lon;
  out.push('');
  out.push('  ' + lab);
  out.push('    fitted site          : lon ' + trueCity.lon.toFixed(3) + '  lat ' + trueCity.lat.toFixed(3));
  out.push('    best-fit meridian    : lon ' + b.lon.toFixed(2) + '   exact ' + (100 * b.ex).toFixed(1) + '%  w1 ' + (100 * b.w1).toFixed(1) + '%  mean ' + b.mean.toFixed(2));
  out.push('    displacement         : ' + dLon.toFixed(3) + ' deg  =  ' + (dLon * 4).toFixed(1) + ' min of solar time');
  out.push('    nearest real city    : ' + (() => {
    let best = null;
    for (const x of fit.cities) {
      const d = Math.hypot(x.lon - b.lon, (x.lat - trueCity.lat) * 1.0);
      if (!best || d < best.d) best = { d, x };
    }
    return best.x.label + ' (' + best.x.lon.toFixed(2) + ', ' + best.x.lat.toFixed(2) + ')';
  })());
}

writeFileSync(join(ROOT, 'data', 'pdf685_rounding.txt'), out.join('\n'), 'utf8');
console.log('wrote data/pdf685_rounding.txt');
