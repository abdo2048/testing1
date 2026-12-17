// DEFINITIVE BLOCK -> CITY ASSIGNMENT, then a final full-year score.
//
// Why this script exists: labels are mangled beyond spelling repair, and the
// ±1-minute tolerance cannot tell neighbouring Delta cities apart (they are ~25 km
// apart). So identity is decided numerically, using EXACT-match rate as the
// discriminator, with one city per block and one block per city.
//
// Assignment is greedy on exact% but restricted to block/city pairs that are
// genuinely plausible (w1 >= 95%), so a wrong-coordinate block cannot steal a city
// it only vaguely resembles. Anything left unassigned is reported, not guessed.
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
// cache the ephemeris: 365 dates x constant -> compute once
const EPH = new Map();
function eph(y, m, d) {
  const k = y * 10000 + m * 100 + d;
  let e = EPH.get(k);
  if (!e) { e = sunPos(y, m, d, 10); EPH.set(k, e); }
  return e;
}
function model(prm, ds, tz) {
  const [y, m, d] = ds.split('-').map(Number);
  const { decl } = eph(y, m, d);
  const noon = solarNoonMin(y, m, d, prm.lon, tz);
  const hF = H(-19.5, prm.lat, decl);
  const hS = H(-0.833, prm.lat, decl);
  const hI = H(-17.5, prm.lat, decl);
  const hA = H(asrAltitude(prm.lat, decl, 1), prm.lat, decl);
  return {
    fajr: Math.round(noon - hF * 4 + BIAS.fajr / 60),
    sunrise: Math.round(noon - hS * 4 + BIAS.sunrise / 60),
    dhuhr: Math.round(noon + BIAS.dhuhr / 60),
    asr: Math.round(noon + hA * 4 + BIAS.asr / 60),
    maghrib: Math.round(noon + hS * 4 + BIAS.maghrib / 60),
    isha: Math.round(noon + hI * 4 + BIAS.isha / 60),
  };
}
const tzFor = (ds) => (ds >= '2027-04-30' && ds <= '2027-10-28' ? 3 : 2);

function score(rows, prm) {
  let n = 0, ex = 0, w1 = 0, sum = 0;
  const per = {};
  for (const p of PRAYERS) per[p] = { n: 0, ex: 0, w1: 0 };
  for (const r of rows) {
    const mod = model(prm, r.date, tzFor(r.date));
    for (const p of PRAYERS) {
      if (!r[p]) continue;
      const df = pdfMin(p, r[p]) - mod[p];
      n++; sum += df; per[p].n++;
      if (df === 0) { ex++; per[p].ex++; }
      if (Math.abs(df) <= 1) { w1++; per[p].w1++; }
    }
  }
  return { n, ex, w1, mean: sum / (n || 1), per };
}

// --- every block x every city (full 365 days, no subsampling) -------------
const blocks = Object.entries(pdf.cities)
  .filter(([, c]) => (c.n_dates || 0) >= 300)
  .map(([lab, c]) => ({ lab, rows: c.rows }));

const M = []; // {b, c, ex, w1, n, mean, per}
for (const b of blocks) for (const c of fit.cities) M.push({ b, c, ...score(b.rows, c) });

// --- greedy assignment ----------------------------------------------------
M.sort((a, x) => (x.ex / x.n) - (a.ex / a.n));
const usedB = new Set(), usedC = new Set();
const assigned = [];
const MIN_W1 = 0.95;
for (const m of M) {
  if (usedB.has(m.b.lab) || usedC.has(m.c.city)) continue;
  if (m.w1 / m.n < MIN_W1) continue;
  usedB.add(m.b.lab); usedC.add(m.c.city);
  assigned.push(m);
}

const out = [];
out.push('DEFINITIVE ASSIGNMENT: PDF block -> city_fit row, decided numerically');
out.push('exact% discriminates; w1% is the tolerance check. Blocks below 95% w1 are not assigned.');
out.push('');
out.push('PDF label'.padEnd(26) + 'n'.padStart(5) + ' -> city'.padEnd(28) + 'exact%'.padStart(8) + 'w1%'.padStart(7) + 'mean'.padStart(7) + '  runner-up');
const assignedByCity = new Map(assigned.map((m) => [m.c.city, m]));
for (const m of assigned.sort((a, b) => (a.c.label || '').localeCompare(b.c.label || ''))) {
  const ru = M.filter((x) => x.b === m.b && x.c !== m.c).sort((a, b) => (b.ex / b.n) - (a.ex / a.n))[0];
  out.push(
    (m.b.lab || '').padEnd(26) + String(m.b.rows.length).padStart(5) + ' -> ' +
    (m.c.label || m.c.city).padEnd(28).padStart(28) +
    (100 * m.ex / m.n).toFixed(1).padStart(8) + (100 * m.w1 / m.n).toFixed(1).padStart(7) + m.mean.toFixed(2).padStart(7) +
    '  ' + (ru ? `${(ru.c.label || ru.c.city)} ${(100 * ru.ex / ru.n).toFixed(0)}/${(100 * ru.w1 / ru.n).toFixed(0)}` : '')
  );
}

// --- unassigned blocks ----------------------------------------------------
const unassignedBlocks = blocks.filter((b) => !usedB.has(b.lab));
out.push('');
out.push('=== BLOCKS NOT ASSIGNED (' + unassignedBlocks.length + ') ===');
for (const b of unassignedBlocks) {
  const near = M.filter((x) => x.b === b).sort((a, x) => (x.ex / x.n) - (a.ex / a.n)).slice(0, 3);
  out.push((b.lab || '').padEnd(26) + near.map((x) => `${(x.c.label || x.c.city)} ${(100 * x.ex / x.n).toFixed(1)}/${(100 * x.w1 / x.n).toFixed(1)}`).join('  |  '));
}

// --- fitted cities no block claims ---------------------------------------
const neverAssigned = fit.cities.filter((c) => !usedC.has(c.city));
out.push('');
out.push('=== FITTED CITIES ABSENT FROM THE PDF (' + neverAssigned.length + ') ===');
for (const c of neverAssigned) out.push('  ' + (c.label || c.city) + '   (' + c.city + ')');

// --- duplicates: a block that is a byte-for-byte copy of another ----------
out.push('');
out.push('=== NUMERIC DUPLICATES (block reproduces another block with ~100% exact) ===');
const byExact = assigned.filter((m) => m.ex / m.n > 0.8);
for (let i = 0; i < byExact.length; i++) {
  for (let j = i + 1; j < byExact.length; j++) {
    const a = byExact[i], b = byExact[j];
    if (a.c.city === b.c.city) continue;
    // do the two blocks' raw values agree?
    const ra = new Map(a.b.rows.map((r) => [r.date, r]));
    let same = 0, tot = 0;
    for (const r of b.b.rows) {
      const o = ra.get(r.date);
      if (!o) continue;
      tot++;
      if (PRAYERS.every((p) => o[p] === r[p])) same++;
    }
    if (tot && same / tot > 0.5) out.push(`  ${a.b.lab}  ==  ${b.b.lab}   (${same}/${tot} identical days)`);
  }
}

// --- final score ----------------------------------------------------------
let T = 0, TE = 0, TW = 0;
const agg = {};
for (const p of PRAYERS) agg[p] = { n: 0, ex: 0, w1: 0 };
for (const m of assigned) {
  T += m.n; TE += m.ex; TW += m.w1;
  for (const p of PRAYERS) { agg[p].n += m.per[p].n; agg[p].ex += m.per[p].ex; agg[p].w1 += m.per[p].w1; }
}
out.push('');
out.push('=== FINAL HEADLINE ===');
out.push(`blocks assigned: ${assigned.length}   values compared: ${T}`);
out.push(`exact    : ${TE}/${T} = ${(100 * TE / T).toFixed(2)}%`);
out.push(`within 1 : ${TW}/${T} = ${(100 * TW / T).toFixed(2)}%`);
out.push('');
out.push('per prayer'.padEnd(12) + 'n'.padStart(8) + 'exact%'.padStart(9) + 'w1%'.padStart(8));
for (const p of PRAYERS) {
  out.push(p.padEnd(12) + String(agg[p].n).padStart(8) + (100 * agg[p].ex / agg[p].n).toFixed(2).padStart(9) + (100 * agg[p].w1 / agg[p].n).toFixed(2).padStart(8));
}

// --- same numbers, excluding the bad blocks ------------------------------
const BAD = new Set();
for (const m of assigned) if (m.ex / m.n < 0.7) BAD.add(m.b.lab);
let T2 = 0, TE2 = 0, TW2 = 0;
for (const m of assigned) { if (BAD.has(m.b.lab)) continue; T2 += m.n; TE2 += m.ex; TW2 += m.w1; }
out.push('');
out.push(`=== EXCLUDING THE ${BAD.size} BLOCKS WITH <70% EXACT ===`);
out.push('block labels: ' + [...BAD].join(', '));
out.push(`exact    : ${TE2}/${T2} = ${(100 * TE2 / T2).toFixed(2)}%`);
out.push(`within 1 : ${TW2}/${T2} = ${(100 * TW2 / T2).toFixed(2)}%`);

writeFileSync(join(ROOT, 'data', 'pdf685_final.txt'), out.join('\n'), 'utf8');
writeFileSync(join(ROOT, 'data', 'pdf685_mapping.json'), JSON.stringify(
  assigned.map((m) => ({ pdfLabel: m.b.lab, fitCity: m.c.city, fitLabel: m.c.label, lon: m.c.lon, lat: m.c.lat, n: m.n, exact: m.ex, w1: m.w1 })), null, 1), 'utf8');
console.log(`assigned ${assigned.length}/${blocks.length} blocks | ${(100 * TE / T).toFixed(2)}% exact | ${(100 * TW / T).toFixed(2)}% w1 | clean ${(100 * TE2 / T2).toFixed(2)}% / ${(100 * TW2 / T2).toFixed(2)}%`);
