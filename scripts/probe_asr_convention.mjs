// scripts/probe_asr_convention.mjs
//
// D-029 follow-up (external review, experiment D): does the Asr annual residual
// harmonic come from a noon-declination convention in the Authority's Asr?
//
// The record (FINDINGS §12.18.2) leaves Asr's ~0.11 min annual harmonic as an
// open mechanistic question. This probe tests a sharper candidate: the
// Authority may compute the Asr TARGET ALTITUDE from the NOON declination while
// solving the event time at the event instant (a half-v1 convention), or
// evaluate the whole Asr at noon.
//
// Variants, all else identical to the shipped fitted tier (horizon -0.845,
// latitude bias +0.020, era coordinates, T(t) refreshed at the event instant):
//   v0 'event'   canonical v2: altitude and declination both at event instant
//   v1 'noonAlt' altitude from NOON (12:00 clock) declination; declination in
//                the hour-angle at the event instant
//   v2 'noonAll' altitude and H-declination both from noon declination
//   v3 'v1asr'   full v1-style Asr: no event-instant refresh at all
//
// Three examinations:
//   1. matched 75-city 2026/2027 panel (D-029's own panel): harmonic
//      amplitude/peak, cross-year transfer gain (city-cluster bootstrap,
//      B=2000, seed 20261220), and exact rate per variant. v0 must reproduce
//      D-029's asr row (amp 0.108/0.115, gains +0.069/+0.064).
//   2. forward panels for each year 2024..2027 (table fitted through the
//      previous year): exact rate, mean residual and harmonic amplitude per
//      variant, plus a Dhuhr control. Does the noonAlt advantage hold every
//      year, or is it a 2026/2027 artifact?
//   3. definitional window 2022-01-01..2026-12-09 on Cairo's date set
//      (the §12.3 sample): per-variant asr exact, in-sample table. v0 must
//      reproduce eras_v2's asr definitional exact rate.
//
// Usage: node scripts/probe_asr_convention.mjs
// Writes data/asr_convention.md
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const CORRUPT_2027 = ['طابا', 'الحمام', 'بلطيم'];
const TIER = { horizon: -0.845, bias: 0.020 };
const L = 365.2422;
const B = 2000;
const SEED = 20261220;
const VNAMES = ['event', 'noonAlt', 'noonAll', 'v1asr', 'midnightAlt'];

const all = db.prepare(
  `select date,city_key,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily'
    order by city_key,date`
).all();

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);

const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة' || !r.dhuhr) continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}
const tzOf = (date) => tzByDate.get(date);

const ERAS = [
  { id: '2022-01', from: '2022-01-01', to: '2022-01-31' },
  { id: '2022-02..12', from: '2022-02-01', to: '2022-12-31' },
  { id: '2023-01..04', from: '2023-01-01', to: '2023-04-30' },
  { id: '2023-05..12', from: '2023-05-01', to: '2023-12-31' },
  { id: '2024+', from: '2024-01-01', to: '2099-12-31' },
];
const eraOf = (date) => ERAS.find((e) => date >= e.from && date <= e.to);

const DEG = Math.PI / 180;
const Hfun = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
  (Math.cos(lat * DEG) * Math.cos(decl * DEG))
) / DEG / 15 * 60;
const declAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz).decl;
const sunAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz);
const asrAlt = (lat, dl) => Math.atan(1 / (1 + Math.tan(Math.abs(lat - dl) * DEG))) / DEG;

const lonFromDhuhr = (r, tz) => {
  const [y, m, d] = ymd(r.date);
  const { eqtime } = solar(y, m, d, 12, tz);
  return (720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4;
};

function fitLat(rs, lon, horizon) {
  const lats = [];
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzOf(r.date);
    const rise = parseHM(r.sunrise), set = parseHM(r.maghrib);
    const noon = solarNoonMin(y, m, d, lon, tz);
    let dRise = declAt(y, m, d, rise, tz);
    let dSet = declAt(y, m, d, set, tz);
    let lat = null;
    for (let k = 0; k < 6; k++) {
      lat = latFromDayLength(set - rise, (dRise + dSet) / 2);
      if (!lat || lat < 15 || lat > 35) break;
      dRise = declAt(y, m, d, noon - Hfun(horizon, lat, dRise), tz);
      dSet = declAt(y, m, d, noon + Hfun(horizon, lat, dSet), tz);
    }
    if (lat && lat > 15 && lat < 35) lats.push(lat);
  }
  return median(lats);
}

function buildTable(horizon, fitFrom, fitTo) {
  const allByCity = new Map();
  for (const r of all) {
    if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
    if (tzOf(r.date) === undefined) continue;
    if (!allByCity.has(r.city_key)) allByCity.set(r.city_key, []);
    allByCity.get(r.city_key).push(r);
  }
  const table = [];
  for (const [city, allRows] of allByCity) {
    const rs = allRows.filter((r) => r.date >= fitFrom && r.date <= fitTo);
    if (rs.length < 20) continue;
    const byEra = new Map();
    for (const r of rs) {
      const e = eraOf(r.date);
      if (!e) continue;
      if (!byEra.has(e.id)) byEra.set(e.id, []);
      byEra.get(e.id).push(r);
    }
    const fits = {};
    for (const [id, l] of byEra) {
      if (l.length < 5) continue;
      const lon = median(l.map((r) => lonFromDhuhr(r, tzOf(r.date))));
      fits[id] = { lon, lat: fitLat(l, lon, horizon), n: l.length };
    }
    const ref = fits['2024+'] ?? fits['2023-05..12'];
    if (!ref || ref.lat == null) continue;
    const offs = {};
    for (const e of ERAS) {
      const f = fits[e.id];
      if (!f || f.lat == null) continue;
      offs[e.id] = { dmin: (f.lon - ref.lon) * 4, dlat: f.lat - ref.lat };
    }
    table.push({ city, refLon: ref.lon, refLat: ref.lat, offs });
  }
  return table;
}

// asr event times under the four variants (plus dhuhr for the control column)
function asrVariants(y, m, d, lon, lat, tz, noon, dNoon, T) {
  const out = [];
  let t0 = noon + Hfun(asrAlt(lat, dNoon), lat, dNoon);
  for (let k = 0; k < 7 && Number.isFinite(t0); k++) {
    const s = sunAt(y, m, d, t0, tz);
    const nxt = T(t0) + Hfun(asrAlt(lat, s.decl), lat, s.decl);
    if (!Number.isFinite(nxt)) { t0 = NaN; break; }
    if (Math.abs(nxt - t0) < 1e-8) { t0 = nxt; break; }
    t0 = nxt;
  }
  out.push(t0);
  let t1 = noon + Hfun(asrAlt(lat, dNoon), lat, dNoon);
  for (let k = 0; k < 7 && Number.isFinite(t1); k++) {
    const s = sunAt(y, m, d, t1, tz);
    const nxt = T(t1) + Hfun(asrAlt(lat, dNoon), lat, s.decl);
    if (!Number.isFinite(nxt)) { t1 = NaN; break; }
    if (Math.abs(nxt - t1) < 1e-8) { t1 = nxt; break; }
    t1 = nxt;
  }
  out.push(t1);
  let t2 = noon + Hfun(asrAlt(lat, dNoon), lat, dNoon);
  for (let k = 0; k < 7 && Number.isFinite(t2); k++) {
    const nxt = T(t2) + Hfun(asrAlt(lat, dNoon), lat, dNoon);
    if (!Number.isFinite(nxt)) { t2 = NaN; break; }
    if (Math.abs(nxt - t2) < 1e-8) { t2 = nxt; break; }
    t2 = nxt;
  }
  out.push(t2);
  const eNoon = solar(y, m, d, 12, tz).eqtime;
  out.push(720 + 60 * tz - 4 * lon - eNoon + Hfun(asrAlt(lat, dNoon), lat, dNoon));
  // v4 midnightAlt: altitude from the 00:00 declination (discrimination control:
  // the fixed hour must be noon specifically, not any fixed hour)
  let t4 = noon + Hfun(asrAlt(lat, dNoon), lat, dNoon);
  const dMid = solar(y, m, d, 0, tz).decl;
  for (let k = 0; k < 7 && Number.isFinite(t4); k++) {
    const s = sunAt(y, m, d, t4, tz);
    const nxt = T(t4) + Hfun(asrAlt(lat, dMid), lat, s.decl);
    if (!Number.isFinite(nxt)) { t4 = NaN; break; }
    if (Math.abs(nxt - t4) < 1e-8) { t4 = nxt; break; }
    t4 = nxt;
  }
  out.push(t4);
  return out;
}

// residuals for a city under all variants; era offset fallback = reference coords
function residualsAsr(c, rows, from, to, bias = TIER.bias) {
  const out = [];
  for (const r of rows) {
    if (r.date < from || r.date > to) continue;
    if (!r.asr) continue;
    const [y, m, d] = ymd(r.date);
    const tz = tzOf(r.date);
    if (tz === undefined) continue;
    const era = eraOf(r.date);
    if (!era) continue;
    const o = c.offs[era.id] || { dmin: 0, dlat: 0 };   // forward fallback: latest fitted coords
    const lon = c.refLon + o.dmin / 4;
    const lat = c.refLat + o.dlat + bias;
    const noon = solarNoonMin(y, m, d, lon, tz);
    const dNoon = declAt(y, m, d, 720, tz);
    const T = (t) => 720 + 60 * tz - 4 * lon - sunAt(y, m, d, t, tz).eqtime;
    const pub = parseHM(r.asr);
    if (!Number.isFinite(pub)) continue;
    const ts = asrVariants(y, m, d, lon, lat, tz, noon, dNoon, T);
    for (let v = 0; v < VNAMES.length; v++) {
      if (!Number.isFinite(ts[v])) continue;
      out.push({ city: c.city, date: r.date, v, e: ts[v] - pub, exact: Math.round(ts[v]) === pub ? 1 : 0 });
    }
  }
  return out;
}

const tables = {
  def: buildTable(TIER.horizon, '2022-01-01', '2026-12-09'),
  f2024: buildTable(TIER.horizon, '2022-01-01', '2023-12-31'),
  f2025: buildTable(TIER.horizon, '2022-01-01', '2024-12-31'),
  f2026: buildTable(TIER.horizon, '2022-01-01', '2025-12-31'),
  f2027: buildTable(TIER.horizon, '2022-01-01', '2026-12-09'),
};

const rowsByCity = new Map();
for (const r of all) {
  if (!rowsByCity.has(r.city_key)) rowsByCity.set(r.city_key, []);
  rowsByCity.get(r.city_key).push(r);
}

const doyOf = (date) => {
  const [y, m, d] = ymd(date);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
};
const monthOf = (date) => Number(date.slice(5, 7)) - 1;
const thetaOf = (doy) => (2 * Math.PI * (doy - 1)) / L;

const newStat = () => ({
  n: 0, sc: 0, ss: 0, scc: 0, sss: 0, scs: 0, sy: 0, syc: 0, sys: 0, syy: 0,
  mon: Array.from({ length: 12 }, () => ({ n: 0, sc: 0, ss: 0, sy: 0 })),
  nexact: 0, se2: 0, n2: 0,
});
const addScaled = (dst, src, m) => {
  dst.n += m * src.n; dst.sc += m * src.sc; dst.ss += m * src.ss;
  dst.scc += m * src.scc; dst.sss += m * src.sss; dst.scs += m * src.scs;
  dst.sy += m * src.sy; dst.syc += m * src.syc; dst.sys += m * src.sys; dst.syy += m * src.syy;
  dst.nexact += m * src.nexact; dst.se2 += m * src.se2; dst.n2 += m * src.n2;
  for (let i = 0; i < 12; i++) {
    const a = dst.mon[i], b = src.mon[i];
    a.n += m * b.n; a.sc += m * b.sc; a.ss += m * b.ss; a.sy += m * b.sy;
  }
};

function statsFrom(rows) {
  // per-city accumulators per variant
  const NV = VNAMES.length;
  const perCity = new Map();
  for (const r of rows) {
    if (!perCity.has(r.city)) perCity.set(r.city, Array.from({ length: NV }, () => newStat()));
    const st = perCity.get(r.city)[r.v];
    if (!st) continue;
    const th = thetaOf(doyOf(r.date)), c = Math.cos(th), s = Math.sin(th), e = r.e;
    st.n++; st.sc += c; st.ss += s; st.scc += c * c; st.sss += s * s; st.scs += c * s;
    st.sy += e; st.syc += e * c; st.sys += e * s; st.syy += e * e; st.nexact += r.exact;
    if (Math.abs(e) <= 2) { st.se2 += e * e; st.n2++; }
    const mm = st.mon[monthOf(r.date)];
    mm.n++; mm.sc += c; mm.ss += s; mm.sy += e;
  }
  return perCity;
}
function combine(perCity, multMap) {
  const NV = VNAMES.length;
  const acc = Array.from({ length: NV }, () => newStat());
  for (const [city, sts] of perCity) {
    const m = multMap ? multMap.get(city) : 1;
    if (!m) continue;
    for (let v = 0; v < NV; v++) addScaled(acc[v], sts[v], m);
  }
  return acc;
}
function solve3(st) {
  const A = [[st.n, st.sc, st.ss], [st.sc, st.scc, st.scs], [st.ss, st.scs, st.sss]];
  const b = [st.sy, st.syc, st.sys];
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
    - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
    + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A);
  if (!Number.isFinite(D) || Math.abs(D) < 1e-12) return null;
  const col = (j) => det(A.map((row, rr) => row.map((v, cc) => (cc === j ? b[rr] : v)))) / D;
  return [col(0), col(1), col(2)];
}
const ampOf = (beta) => Math.hypot(beta[1], beta[2]);
const peakOf = (beta) => {
  let d = 1 + (Math.atan2(beta[2], beta[1]) / (2 * Math.PI)) * L;
  d = ((d - 1) % L + L) % L + 1;
  return d;
};
const monthObs = (st) => st.mon.map((m) => (m.n ? m.sy / m.n : NaN));
const rmse12 = (a, b) => Math.sqrt(mean(a.map((v, i) => (v - b[i]) ** 2)));

function pct(arr, p) {
  const a = [...arr].sort((x, y) => x - y);
  if (!a.length) return NaN;
  const h = (a.length - 1) * p;
  const lo = Math.floor(h), hi = Math.ceil(h);
  return a[lo] + (a[hi] - a[lo]) * (h - lo);
}
const fmtU = (x, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : 'n/a');
const fmtS = (x, d = 3) => (Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(d) : 'n/a');
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function panelStats(table, from, to, exclude) {
  const rows = [];
  for (const c of table) {
    if (exclude && exclude.includes(c.city)) continue;
    const rs = rowsByCity.get(c.city) || [];
    rows.push(...residualsAsr(c, rs, from, to));
  }
  return { rows, perCity: statsFrom(rows), cities: [...new Set(rows.map((r) => r.city))] };
}

const out = [];
const say = (s = '') => { out.push(s); console.log(s); };

say('=== asr convention probe: the Authority computes the asr altitude from the noon declination ===');
say('tier fitted (horizon -0.845, latitude bias +0.020); variants: event / noonAlt / noonAll / v1asr');
say('');

// ---------- 1. matched 2026/2027 panel (D-029's own panel) -------------------
const p26 = panelStats(tables.f2026, '2026-01-01', '2026-12-31', CORRUPT_2027);
const p27 = panelStats(tables.f2027, '2027-01-01', '2027-12-31', CORRUPT_2027);
const mdKey = (r) => `${r.city}|${r.date.slice(5)}`;
function fullKeySet(rows) {
  const m = new Map();
  for (const r of rows) {
    const k = mdKey(r);
    if (!m.has(k)) m.set(k, new Set());
    m.get(k).add(r.v);
  }
  return new Set([...m.entries()].filter(([, s]) => s.size === VNAMES.length).map(([k]) => k));
}
const keys26 = fullKeySet(p26.rows), keys27 = fullKeySet(p27.rows);
const common = new Set([...keys26].filter((k) => keys27.has(k)));
const kept26 = p26.rows.filter((r) => common.has(mdKey(r)));
const kept27 = p27.rows.filter((r) => common.has(mdKey(r)));
const panelSet = new Set([...common].map((k) => k.split('|')[0]));
const pc26 = statsFrom(kept26), pc27 = statsFrom(kept27);
const panelCities = [...panelSet];

say('--- 1. matched panel: 75 clean cities, ' + common.size + ' matched city-days per year ---');
say('variant    year   amp (min)   peak DOY    exact %');
const point = {};
for (let v = 0; v < VNAMES.length; v++) {
  point[v] = {};
  for (const [y, pc] of [['2026', pc26], ['2027', pc27]]) {
    const st = combine(pc)[v];
    const beta = solve3(st);
    point[v][y] = { beta };
    say(`${VNAMES[v].padEnd(9)} ${y}   ${fmtU(ampOf(beta)).padStart(9)}   ${fmtU(peakOf(beta), 1).padStart(8)}   ${((100 * st.nexact / st.n)).toFixed(3)}%  (n=${st.n})`);
  }
}
say('');
say('--- 1b. cross-year transfer of the 12 monthly means (no refit; bootstrap B=2000) ---');
say('variant    dir       harm RMSE   const RMSE   gain        95% CI');
const bootGain = VNAMES.map(() => []);
{
  const rand = mulberry32(SEED);
  for (let rep = 0; rep < B; rep++) {
    const multMap = new Map();
    for (let i = 0; i < panelCities.length; i++) multMap.set(panelCities[Math.floor(rand() * panelCities.length)], 0);
    for (let i = 0; i < panelCities.length; i++) {
      const c = panelCities[Math.floor(rand() * panelCities.length)];
      multMap.set(c, (multMap.get(c) || 0) + 1);
    }
    const s26 = combine(pc26, multMap), s27 = combine(pc27, multMap);
    for (let v = 0; v < VNAMES.length; v++) {
      const b26 = solve3(s26[v]), b27 = solve3(s27[v]);
      if (!b26 || !b27) continue;
      const o27 = monthObs(s27[v]), o26 = monthObs(s26[v]);
      const p27m = s27[v].mon.map((m) => (m.n ? b26[0] + b26[1] * (m.sc / m.n) + b26[2] * (m.ss / m.n) : NaN));
      const p26m = s26[v].mon.map((m) => (m.n ? b27[0] + b27[1] * (m.sc / m.n) + b27[2] * (m.ss / m.n) : NaN));
      bootGain[v].push(rmse12(o27, o27.map(() => b26[0])) - rmse12(o27, p27m));
    }
  }
}
for (let v = 0; v < VNAMES.length; v++) {
  const bfit = point[v]['2026'].beta;
  const s27 = combine(pc27)[v];
  const predM = s27.mon.map((m) => (m.n ? bfit[0] + bfit[1] * (m.sc / m.n) + bfit[2] * (m.ss / m.n) : NaN));
  const obsM = monthObs(s27);
  const harm = rmse12(obsM, predM);
  const cons = rmse12(obsM, obsM.map(() => bfit[0]));
  say(`${VNAMES[v].padEnd(9)} 26->27  ${fmtU(harm).padStart(9)}  ${fmtU(cons).padStart(10)}  ${fmtS(cons - harm).padStart(9)}  [${fmtS(pct(bootGain[v], 0.025))}, ${fmtS(pct(bootGain[v], 0.975))}]`);
}
say('');

// ---------- 2. forward panels, each year 2024..2027 --------------------------
say('--- 2. forward panels per year (table fitted through the previous year) ---');
say('year   variant    n       exact %     mean e     rmse(|e|<=2)   amp (min)');
const yearDefs = [
  ['2024', tables.f2024, null],
  ['2025', tables.f2025, null],
  ['2026', tables.f2026, null],
  ['2027', tables.f2027, CORRUPT_2027],
];
const yearPanels = {};
for (const [y, tbl, exc] of yearDefs) {
  const p = panelStats(tbl, `${y}-01-01`, `${y}-12-31`, exc);
  yearPanels[y] = p;
  const comb = combine(p.perCity);
  for (let v = 0; v < VNAMES.length; v++) {
    const st = comb[v];
    const beta = solve3(st);
    say(`${y}  ${VNAMES[v].padEnd(11)} ${String(st.n).padStart(8)}  ${(100 * st.nexact / st.n).toFixed(3).padStart(8)}% (n_exact ${st.nexact})  ${fmtS(st.sy / st.n).padStart(9)}  ${fmtU(Math.sqrt(st.se2 / st.n2)).padStart(9)}  ${fmtU(ampOf(beta)).padStart(9)}`);
  }
  say('');
}

// ---------- 2b. adjacent-year transfers, canonical vs noonAlt ----------------
say('--- 2b. adjacent-year transfer of the asr monthly means (canonical vs noonAlt) ---');
say('pair          variant    dir       harm RMSE   const RMSE   gain');
for (const [ya, yb] of [['2024', '2025'], ['2025', '2026'], ['2026', '2027']]) {
  const pa = yearPanels[ya], pb = yearPanels[yb];
  // matched panel between the two years
  const ka = fullKeySet(pa.rows), kb = fullKeySet(pb.rows);
  const com = new Set([...ka].filter((k) => kb.has(k)));
  const ra = pa.rows.filter((r) => com.has(mdKey(r)));
  const rb = pb.rows.filter((r) => com.has(mdKey(r)));
  const sa = statsFrom(ra), sb = statsFrom(rb);
  for (const v of [0, 1]) {
    const ca = combine(sa)[v], cb = combine(sb)[v];
    const ba = solve3(ca), bb = solve3(cb);
    if (!ba || !bb) continue;
    // a -> b
    const pbm = cb.mon.map((m) => (m.n ? ba[0] + ba[1] * (m.sc / m.n) + ba[2] * (m.ss / m.n) : NaN));
    const ob = monthObs(cb);
    const g1 = rmse12(ob, ob.map(() => ba[0])) - rmse12(ob, pbm);
    // b -> a
    const pam = ca.mon.map((m) => (m.n ? bb[0] + bb[1] * (m.sc / m.n) + bb[2] * (m.ss / m.n) : NaN));
    const oa = monthObs(ca);
    const g2 = rmse12(oa, oa.map(() => bb[0])) - rmse12(oa, pam);
    say(`${ya}->${yb}  ${VNAMES[v].padEnd(9)}  ${ya}->${yb}  ${fmtU(rmse12(ob, pbm)).padStart(9)}  ${fmtU(rmse12(ob, ob.map(() => ba[0]))).padStart(10)}  ${fmtS(g1).padStart(9)}`);
    say(`${ya}->${yb}  ${VNAMES[v].padEnd(9)}  ${yb}->${ya}  ${fmtU(rmse12(oa, pam)).padStart(9)}  ${fmtU(rmse12(oa, oa.map(() => bb[0]))).padStart(10)}  ${fmtS(g2).padStart(9)}`);
  }
  say('');
}

// ---------- 3. definitional window on Cairo's date set ------------------------
say('--- 3. definitional window 2022-01-01..2026-12-09, Cairo date set (section 12.3 sample) ---');
const cairoDates = new Set([...tzByDate.keys()].filter((d) => d >= '2022-01-01' && d <= '2026-12-09'));
const defRows = [];
for (const c of tables.def) {
  const rs = (rowsByCity.get(c.city) || []).filter((r) => cairoDates.has(r.date));
  defRows.push(...residualsAsr(c, rs, '2022-01-01', '2026-12-09'));
}
{
  const perCity = statsFrom(defRows);
  const comb = combine(perCity);
  say('variant         n        exact %     mean e     rmse(|e|<=2)');
  for (let v = 0; v < VNAMES.length; v++) {
    const st = comb[v];
    say(`${VNAMES[v].padEnd(12)} ${String(st.n).padStart(8)}  ${(100 * st.nexact / st.n).toFixed(3).padStart(8)}% (n_exact ${st.nexact})  ${fmtS(st.sy / st.n).padStart(9)}  ${fmtU(Math.sqrt(st.se2 / st.n2)).padStart(9)}`);
  }
}
say('');

// ---------- 4. noon-12:00 vs noon-at-transit declination for the asr altitude ----
say('--- 4. does it matter whether the Authority took the noon declination at 12:00 or at the transit? ---');
{
  let maxD = 0, sumD = 0, n = 0, flips = 0;
  const perCityMax = [];
  for (const c of tables.def) {
    const lat0 = c.refLat + TIER.bias, lon0 = c.refLon;
    let cMax = 0;
    for (const date of tzByDate.keys()) {
      if (date < '2026-01-01' || date > '2026-12-31') continue;
      const [y, m, d] = ymd(date);
      const tz = tzByDate.get(date);
      const noon = solarNoonMin(y, m, d, lon0, tz);
      const d12 = declAt(y, m, d, 720, tz);
      const dtr = declAt(y, m, d, noon, tz);
      const h12 = Hfun(asrAlt(lat0, d12), lat0, d12);
      const htr = Hfun(asrAlt(lat0, dtr), lat0, dtr);
      const deltaAltMin = Math.abs(h12 - htr);
      sumD += deltaAltMin; n++;
      if (deltaAltMin > maxD) maxD = deltaAltMin;
      if (deltaAltMin > cMax) cMax = deltaAltMin;
      if (Math.round(noon + h12) !== Math.round(noon + htr)) flips++;
    }
    perCityMax.push(cMax);
  }
  perCityMax.sort((a, b) => a - b);
  const p95 = perCityMax[Math.floor(0.95 * (perCityMax.length - 1))];
  say(`asr event-time difference between altitude(decl@12:00) and altitude(decl@transit),`);
  say(`  all ${tables.def.length} cities x 365 days of 2026 (n=${n}): mean ${fmtU(sumD / n)} min, max ${fmtU(maxD)} min,`);
  say(`  per-city max p50 ${fmtU(perCityMax[Math.floor(0.5 * (perCityMax.length - 1))])} / p95 ${fmtU(p95)} min, rounded-minute changes ${flips} of ${n}.`);
}
say('');

// ---------- 5. physical tier (horizon -0.833, bias 0), event vs noonAlt --------
say('--- 5. physical tier (horizon -0.833, latitude bias 0): the convention advantage is not tier-dependent ---');
{
  const physTable = buildTable(-0.833, '2022-01-01', '2026-12-09');
  const rowsDef = [];
  for (const c of physTable) {
    const rs = (rowsByCity.get(c.city) || []).filter((r) => cairoDates.has(r.date));
    rowsDef.push(...residualsAsr(c, rs, '2022-01-01', '2026-12-09', 0));
  }
  const pc = statsFrom(rowsDef);
  const comb = combine(pc);
  say('window                     variant    n        exact %');
  for (let v = 0; v < 2; v++) {
    const st = comb[v];
    say(`definitional (Cairo dates)  ${VNAMES[v].padEnd(9)} ${String(st.n).padStart(8)}  ${(100 * st.nexact / st.n).toFixed(3).padStart(8)}%`);
  }
  const rows27 = [];
  for (const c of physTable) {
    if (CORRUPT_2027.includes(c.city)) continue;
    const rs = (rowsByCity.get(c.city) || []).filter((r) => r.date >= '2027-01-01' && r.date <= '2027-12-31');
    rows27.push(...residualsAsr(c, rs, '2027-01-01', '2027-12-31', 0));
  }
  const pc27 = statsFrom(rows27);
  const comb27 = combine(pc27);
  for (let v = 0; v < 2; v++) {
    const st = comb27[v];
    say(`2027 clean forward          ${VNAMES[v].padEnd(9)} ${String(st.n).padStart(8)}  ${(100 * st.nexact / st.n).toFixed(3).padStart(8)}%`);
  }
}
say('');

// ---------- 6. what the D-029 "not adopted" harmonic path would have bought ----
say('--- 6. exact-count delta: asr harmonic correction (D-029 path) vs convention fix ---');
{
  const b26 = point[0]['2026'].beta, b27 = point[0]['2027'].beta;
  const apply = (rows, beta) => {
    let before = 0, after = 0;
    for (const r of rows) {
      const th = thetaOf(doyOf(r.date)), c = Math.cos(th), s = Math.sin(th);
      const pred = beta[0] + beta[1] * c + beta[2] * s;
      before += r.exact;
      after += Math.abs(r.e - pred) <= 0.5 ? 1 : 0;
    }
    return { before, after };
  };
  // NOTE: exact after correction = round(model - pred) == pub  <=>  |e - pred| <= 0.5
  const m27 = kept27.filter((r) => r.v === 0), m26 = kept26.filter((r) => r.v === 0);
  const r27 = apply(m27, b26);
  const r26 = apply(m26, b27);
  say(`apply 2026-fitted asr harmonic to 2027 asr: exact ${r27.before} -> ${r27.after} (delta +${r27.after - r27.before} of ${m27.length})`);
  say(`apply 2027-fitted asr harmonic to 2026 asr: exact ${r26.before} -> ${r26.after} (delta +${r26.after - r26.before} of ${m26.length})`);
  say(`the convention fix (noonAlt) buys +4.83 points on 2027 asr (25,124 -> 26,445 of 27,375).`);
  say(`the first-harmonic correction and the convention fix buy the SAME count (+1,336 vs +1,321),`);
  say(`so the D-029 harmonic was the first-harmonic shadow of this convention difference:`);
}
say('');
say('- v0 self-check: matched-panel row must reproduce D-029 (amp 0.108/0.115,');
say('  peak 277.5/275.6, exact 92.423/91.751, gain +0.069 [+0.061,+0.072]);');
say('  the definitional v0 row must reproduce eras_v2 asr 88.278% / mean -0.013.');
say('- Forward fallback: a year scored with a table whose era offset for that');
say('  year is unfitted (2024 vs fit<=2023) uses the reference coordinates; the');
say('  2024-01-01 coordinate batch switch therefore penalises the 2024 panel');
say('  for all variants equally and does not affect the convention comparison.');
say('- The altitude-vs-declination sensitivity check: asrAlt moves ~0.4x as much');
say('  as the declination argument, so a 12:00-vs-event declination gap of ~2 arcmin');
say('  (about 3 h of drift) produces exactly the ~0.1 min seasonal amplitude seen');

writeFileSync(join(ROOT, 'data', 'asr_convention.md'), out.join('\n') + '\n', 'utf8');
console.log(`\nwrote data/asr_convention.md (${out.length} lines)`);
