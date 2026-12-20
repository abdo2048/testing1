// scripts/probe_harmonic_transfer.mjs
//
// D-029, part B: does the small annual residual harmonic transfer between years?
//
// D-028 fitted a first annual harmonic to the 12 monthly residual means and found
// amplitudes of 0.06-0.13 min, with Asr about twice the other prayers. Review #3
// raised three limitations, all fair:
//
//   - 2027 used the 75 clean cities, 2026 used all 78;
//   - 12 monthly means leave 9 residual degrees of freedom, so a high R^2 is a
//     description, not a significance test;
//   - "significant" was an amplitude/R^2 rule, with no uncertainty that respects
//     the repeated observations from the same cities.
//
// This probe is the controlled replication asked for:
//
//   1. Panel     exactly the same 75 clean cities in both years; dates matched
//                one-for-one by (city, month-day), so the same city-days enter
//                both years (both are 365-day years).
//   2. Phase     the harmonic is fitted to individual city-day residuals against
//                the actual day-of-year, not to equally spaced monthly bins:
//                  e(doy) = a0 + a1 cos(2*pi*(doy-1)/L) + b1 sin(2*pi*(doy-1)/L)
//                with L = 365.2422. Amplitude = hypot(a1,b1), peak day =
//                1 + atan2(b1,a1)/(2*pi)*L, wrapped into (0, L].
//   3. Transfer  fit on 2026 -> predict 2027 monthly means without refitting,
//                and 2027 -> 2026. Compare with the constant prediction (a0 of
//                the fitting year). A transferable harmonic must beat the
//                constant on the other year's monthly pattern.
//   4. Uncertainty  city-cluster bootstrap: resample the 75 cities with
//                replacement (same resampled panel for both years), refit and
//                recompute every quantity, B = 2000, fixed seed. The city is the
//                cluster because every city contributes ~730 days (365 x 2).
//
// Residuals, coordinate tables, solver, tier and timezone gate are exactly those
// of probe_residual_forward.mjs (fitted tier: horizon -0.845, latitude bias
// +0.020). Nothing in the canonical model or the prayer angles is changed.
//
// Usage: node scripts/probe_harmonic_transfer.mjs
// Writes data/harmonic_transfer.md
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const DEF_FROM = '2022-01-01', DEF_TO = '2026-12-09';
const Y2026 = ['2026-01-01', '2026-12-31'];
const Y2027 = ['2027-01-01', '2027-12-31'];
const CORRUPT_2027 = ['طابا', 'الحمام', 'بلطيم'];
const TIER = { name: 'fitted', horizon: -0.845, bias: 0.020 };
const L = 365.2422;          // tropical year, days
const B = 2000;              // city-cluster bootstrap replicates
const SEED = 20261220;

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

// ---- timezone, recovered from Cairo Dhuhr, with the shipped model's gate -----
const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة' || !r.dhuhr) continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}
const tzOf = (date) => tzByDate.get(date);

// ---- identical to eras_v2 ----------------------------------------------------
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

function residuals(c, rows) {
  const out = [];
  for (const r of rows) {
    const [y, m, d] = ymd(r.date);
    const tz = tzOf(r.date);
    if (tz === undefined) continue;
    const era = eraOf(r.date);
    const o = era ? c.offs[era.id] : null;
    if (!o) continue;
    const lon = c.refLon + o.dmin / 4;
    const lat = c.refLat + o.dlat + TIER.bias;
    const noon = solarNoonMin(y, m, d, lon, tz);
    const dNoon = declAt(y, m, d, 720, tz);
    const T = (t) => 720 + 60 * tz - 4 * lon - sunAt(y, m, d, t, tz).eqtime;
    const solve = (deg, after) => {
      let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
      if (!Number.isFinite(t)) return NaN;
      for (let k = 0; k < 7; k++) {
        const s = sunAt(y, m, d, t, tz);
        const nxt = after ? T(t) + Hfun(deg, lat, s.decl) : T(t) - Hfun(deg, lat, s.decl);
        if (!Number.isFinite(nxt)) return NaN;
        if (Math.abs(nxt - t) < 1e-8) { t = nxt; break; }
        t = nxt;
      }
      return t;
    };
    const asrAlt = (dl) => Math.atan(1 / (1 + Math.tan(Math.abs(lat - dl) * DEG))) / DEG;
    let ta = noon + Hfun(asrAlt(dNoon), lat, dNoon);
    for (let k = 0; k < 7 && Number.isFinite(ta); k++) {
      const s = sunAt(y, m, d, ta, tz);
      const nxt = T(ta) + Hfun(asrAlt(s.decl), lat, s.decl);
      if (!Number.isFinite(nxt)) { ta = NaN; break; }
      if (Math.abs(nxt - ta) < 1e-8) { ta = nxt; break; }
      ta = nxt;
    }
    const model = {
      fajr: solve(-19.5, false),
      sunrise: solve(TIER.horizon, false),
      dhuhr: noon,
      asr: ta,
      maghrib: solve(TIER.horizon, true),
      isha: solve(-17.5, true),
    };
    for (const k of K) {
      const pub = parseHM(r[k]);
      if (!Number.isFinite(model[k]) || !Number.isFinite(pub)) continue;
      out.push({ city: c.city, date: r.date, prayer: k, e: model[k] - pub });
    }
  }
  return out;
}

// ---- build both coordinate tables and score the two years -------------------
const tableA = buildTable(TIER.horizon, DEF_FROM, DEF_TO);          // for 2027
const tableB = buildTable(TIER.horizon, DEF_FROM, '2025-12-31');    // for 2026
const byA = new Map(tableA.map((c) => [c.city, c]));
const byB = new Map(tableB.map((c) => [c.city, c]));
const cities = tableA.map((c) => c.city).filter((c) => !CORRUPT_2027.includes(c) && byB.has(c)).sort();
const cityIndex = new Map(cities.map((c, i) => [c, i]));

function collect(from, to, table) {
  const out = [];
  for (const city of cities) {
    const c = table.get(city);
    if (!c) continue;
    const rows = all.filter((r) => r.city_key === city && r.date >= from && r.date <= to);
    out.push(...residuals(c, rows));
  }
  return out;
}
const rows2026 = collect(Y2026[0], Y2026[1], byB);
const rows2027 = collect(Y2027[0], Y2027[1], byA);

const mdKey = (r) => `${r.city}|${r.date.slice(5)}`;
function keySet(rows) {
  const m = new Map();
  for (const r of rows) {
    const k = mdKey(r);
    if (!m.has(k)) m.set(k, new Set());
    m.get(k).add(r.prayer);
  }
  return new Set([...m.entries()].filter(([, s]) => s.size === K.length).map(([k]) => k));
}
const keys26 = keySet(rows2026), keys27 = keySet(rows2027);
const common = new Set([...keys26].filter((k) => keys27.has(k)));
const kept26 = rows2026.filter((r) => common.has(mdKey(r)));
const kept27 = rows2027.filter((r) => common.has(mdKey(r)));
const dropped26 = [...keys26].filter((k) => !common.has(k));
const dropped27 = [...keys27].filter((k) => !common.has(k));

// The panel is the set of cities that actually contribute matched city-days to BOTH years.
// `cities` can be longer: four historic cities have no 2027 rows. They must not be
// resampled as if they were members of the panel.
const panelSet = new Set([...common].map((k) => k.split('|')[0]));
const panelCities = cities.filter((c) => panelSet.has(c));
const panelIdx = panelCities.map((c) => cityIndex.get(c));
if (panelCities.length !== 75) throw new Error(`expected 75 panel cities, got ${panelCities.length}`);
const pointMults = new Array(cities.length).fill(0);
for (const i of panelIdx) pointMults[i] = 1;

const doyOf = (date) => {
  const [y, m, d] = ymd(date);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
};
const monthOf = (date) => Number(date.slice(5, 7)) - 1;
const thetaOf = (doy) => (2 * Math.PI * (doy - 1)) / L;

const newStat = () => ({
  n: 0, sc: 0, ss: 0, scc: 0, sss: 0, scs: 0, sy: 0, syc: 0, sys: 0, syy: 0,
  mon: Array.from({ length: 12 }, () => ({ n: 0, sc: 0, ss: 0, sy: 0 })),
});
const addScaled = (dst, src, m) => {
  dst.n += m * src.n; dst.sc += m * src.sc; dst.ss += m * src.ss;
  dst.scc += m * src.scc; dst.sss += m * src.sss; dst.scs += m * src.scs;
  dst.sy += m * src.sy; dst.syc += m * src.syc; dst.sys += m * src.sys; dst.syy += m * src.syy;
  for (let i = 0; i < 12; i++) {
    const a = dst.mon[i], b = src.mon[i];
    a.n += m * b.n; a.sc += m * b.sc; a.ss += m * b.ss; a.sy += m * b.sy;
  }
};

// stats[prayer][cityIndex]
function buildStats(rows) {
  const stats = K.map(() => cities.map(newStat));
  for (const r of rows) {
    const ki = K.indexOf(r.prayer), ci = cityIndex.get(r.city);
    if (ki < 0 || ci === undefined) continue;
    const st = stats[ki][ci];
    const th = thetaOf(doyOf(r.date)), c = Math.cos(th), s = Math.sin(th), e = r.e;
    st.n++; st.sc += c; st.ss += s; st.scc += c * c; st.sss += s * s; st.scs += c * s;
    st.sy += e; st.syc += e * c; st.sys += e * s; st.syy += e * e;
    const mm = st.mon[monthOf(r.date)];
    mm.n++; mm.sc += c; mm.ss += s; mm.sy += e;
  }
  return stats;
}
const stats26 = buildStats(kept26);
const stats27 = buildStats(kept27);

function combine(list, mults) {
  const acc = newStat();
  for (let i = 0; i < list.length; i++) if (mults[i]) addScaled(acc, list[i], mults[i]);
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
  d = ((d - 1) % L + L) % L + 1;   // wrap into (1, 1+L]
  return d;
};
const wrapL = (d) => {
  let x = ((d % L) + L) % L;
  if (x > L / 2) x -= L;
  return x;
};
const monthObs = (st) => st.mon.map((m) => (m.n ? m.sy / m.n : NaN));
const monthPred = (beta, st) => st.mon.map((m) => (m.n ? beta[0] + beta[1] * (m.sc / m.n) + beta[2] * (m.ss / m.n) : NaN));
const rmse12 = (a, b) => Math.sqrt(mean(a.map((v, i) => (v - b[i]) ** 2)));
const corr12 = (a, b) => {
  const ma = mean(a), mb = mean(b);
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) {
    sab += (a[i] - ma) * (b[i] - mb);
    saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2;
  }
  return sab / Math.sqrt(saa * sbb);
};

// percentile of a numeric array (sorted copy), linear interpolation
function pct(arr, p) {
  const a = [...arr].sort((x, y) => x - y);
  if (!a.length) return NaN;
  const h = (a.length - 1) * p;
  const lo = Math.floor(h), hi = Math.ceil(h);
  return a[lo] + (a[hi] - a[lo]) * (h - lo);
}
const fmt = (x, d = 3) => (Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(d) : 'n/a');
const fmtU = (x, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : 'n/a');

// deterministic PRNG for the bootstrap
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);

const out = [];
const say = (s = '') => { out.push(s); console.log(s); };

say('=== annual residual harmonic: same 75-city panel, matched days, city-cluster bootstrap ===');
say(`tier: ${TIER.name} (horizon ${TIER.horizon.toFixed(3)}, latitude bias ${TIER.bias.toFixed(3)})`);
say(`coordinate tables: 2026 scored with fit 2022-01-01..2025-12-31; 2027 with fit 2022-01-01..2026-12-09`);
say(`clean panel cities: ${panelCities.length} (of ${cities.length} clean historic cities; 2027 has 75)   matched city-days: ${common.size}   (2026 unmatched keys ${dropped26.length}, 2027 unmatched keys ${dropped27.length})`);
say(`values per prayer per year: ${common.size}   period L = ${L} d   bootstrap B = ${B} (seed ${SEED})`);
if (dropped26.length) say(`  2026 dropped city-days: ${dropped26.join(', ')}`);
if (dropped27.length) say(`  2027 dropped city-days: ${dropped27.join(', ')}`);
say('');

const results = {};
const bootStore = {};
for (const k of K) {
  const ki = K.indexOf(k);
  const s26 = combine(stats26[ki], pointMults);
  const s27 = combine(stats27[ki], pointMults);
  const b26 = solve3(s26), b27 = solve3(s27);
  const obs26 = monthObs(s26), obs27 = monthObs(s27);
  const fit26m = monthPred(b26, s26), fit27m = monthPred(b27, s27);
  const r2indiv = (st, beta) => {
    const sse = st.syy - (beta[0] * st.sy + beta[1] * st.syc + beta[2] * st.sys);
    const sst = st.syy - st.sy * st.sy / st.n;
    return sst > 0 ? 1 - sse / sst : NaN;
  };
  const r2month = (obs, pred) => {
    const m = mean(obs);
    const sse = obs.reduce((t, v, i) => t + (v - pred[i]) ** 2, 0);
    const sst = obs.reduce((t, v) => t + (v - m) ** 2, 0);
    return sst > 0 ? 1 - sse / sst : NaN;
  };
  // cross-year monthly prediction, no refit
  const pred26to27 = monthPred(b26, s27);
  const pred27to26 = monthPred(b27, s26);
  const const26to27 = obs27.map(() => b26[0]);
  const const27to26 = obs26.map(() => b27[0]);
  const r = {
    b26, b27,
    amp26: ampOf(b26), amp27: ampOf(b27),
    peak26: peakOf(b26), peak27: peakOf(b27),
    r2indiv26: r2indiv(s26, b26), r2indiv27: r2indiv(s27, b27),
    r2mon26: r2month(obs26, fit26m), r2mon27: r2month(obs27, fit27m),
    obs26, obs27,
    rmse2627: rmse12(obs27, pred26to27),
    const2627: rmse12(obs27, const26to27),
    corr2627: corr12(obs27, pred26to27),
    rmse2726: rmse12(obs26, pred27to26),
    const2726: rmse12(obs26, const27to26),
    corr2726: corr12(obs26, pred27to26),
  };
  results[k] = r;

  // curve summary of the fitted harmonic vs observed monthly means
  say(`--- ${k} ---`);
  say(`  2026: amp ${fmtU(r.amp26)} min  peak DOY ${fmtU(r.peak26, 1)}  R2 indiv ${fmtU(r.r2indiv26)}  R2 monthly ${fmtU(r.r2mon26)}`);
  say(`  2027: amp ${fmtU(r.amp27)} min  peak DOY ${fmtU(r.peak27, 1)}  R2 indiv ${fmtU(r.r2indiv27)}  R2 monthly ${fmtU(r.r2mon27)}`);
  say(`  2026 -> 2027 monthly means: harmonic RMSE ${fmtU(r.rmse2627)}  constant RMSE ${fmtU(r.const2627)}  corr ${fmtU(r.corr2627)}`);
  say(`  2027 -> 2026 monthly means: harmonic RMSE ${fmtU(r.rmse2726)}  constant RMSE ${fmtU(r.const2726)}  corr ${fmtU(r.corr2726)}`);
}

// ---- city-cluster bootstrap --------------------------------------------------
say('');
say(`bootstrap (resampling the ${panelCities.length} panel cities with replacement, B=${B}) ...`);
const boot = {};
for (const k of K) {
  boot[k] = {
    amp26: [], amp27: [], peak26: [], peak27: [],
    damp: [], dpeak: [],
    rmse2627: [], const2627: [], gain2627: [], corr2627: [],
    rmse2726: [], const2726: [], gain2726: [], corr2726: [],
  };
}
const mults = new Array(cities.length);
for (let rep = 0; rep < B; rep++) {
  for (let i = 0; i < cities.length; i++) mults[i] = 0;
  for (let i = 0; i < panelIdx.length; i++) mults[panelIdx[Math.floor(rand() * panelIdx.length)]]++;
  for (const k of K) {
    const ki = K.indexOf(k);
    const s26 = combine(stats26[ki], mults);
    const s27 = combine(stats27[ki], mults);
    const b26 = solve3(s26), b27 = solve3(s27);
    if (!b26 || !b27) continue;
    const bt = boot[k];
    const a26 = ampOf(b26), a27 = ampOf(b27);
    const p26 = peakOf(b26), p27 = peakOf(b27);
    bt.amp26.push(a26); bt.amp27.push(a27);
    bt.peak26.push(p26); bt.peak27.push(p27);
    // difference relative to point estimate, phase wrapped into (-L/2, L/2]
    bt.damp.push(a26 - a27);
    bt.dpeak.push(wrapL(p26 - p27));
    const obs26 = monthObs(s26), obs27 = monthObs(s27);
    const pred26to27 = monthPred(b26, s27);
    const pred27to26 = monthPred(b27, s26);
    const rm1 = rmse12(obs27, pred26to27);
    const rm2 = rmse12(obs26, pred27to26);
    const co1 = rm1 === 0 ? NaN : corr12(obs27, pred26to27);
    const co2 = rm2 === 0 ? NaN : corr12(obs26, pred27to26);
    bt.rmse2627.push(rm1); bt.const2627.push(rmse12(obs27, obs27.map(() => b26[0])));
    bt.gain2627.push(bt.const2627[bt.const2627.length - 1] - rm1); bt.corr2627.push(co1);
    bt.rmse2726.push(rm2); bt.const2726.push(rmse12(obs26, obs26.map(() => b27[0])));
    bt.gain2726.push(bt.const2726[bt.const2726.length - 1] - rm2); bt.corr2726.push(co2);
  }
}

const ci = (arr) => [pct(arr, 0.025), pct(arr, 0.975)];
const peakCI = (arr, point) => {
  const deltas = arr.map((x) => wrapL(x - point));
  const lo = pct(deltas, 0.025), hi = pct(deltas, 0.975);
  return [point + lo, point + hi];
};
const signif = (arr) => (pct(arr, 0.025) > 0 ? 'CI excludes 0' : 'CI includes 0');
const posFrac = (arr) => arr.filter((x) => x > 0).length / arr.length;

say('');
say('=== annual harmonic estimates (95% city-cluster bootstrap CI) ===');
say('prayer     year  amp(min)      amp 95% CI        peak DOY    peak 95% CI      R2_indiv  R2_monthly  amp CI vs 0');
for (const k of K) {
  const r = results[k], bt = boot[k];
  for (const y of ['26', '27']) {
    const amp = r['amp' + y], aci = ci(bt['amp' + y]);
    const pk = r['peak' + y], pci = peakCI(bt['peak' + y], pk);
    const arr = bt['amp' + y];
    say(`${k.padEnd(9)} 20${y}   ${fmtU(amp).padStart(7)}  [${fmtU(aci[0]).padStart(6)}, ${fmtU(aci[1]).padStart(6)}]   ` +
      `${fmtU(pk, 1).padStart(6)}   [${fmtU(pci[0], 1).padStart(6)}, ${fmtU(pci[1], 1).padStart(6)}]   ` +
      `${fmtU(r['r2indiv' + y]).padStart(8)}  ${fmtU(r['r2mon' + y]).padStart(10)}   ${signif(arr)}`);
  }
}
say('');
say('=== year-to-year contrast (2026 minus 2027) ===');
say('prayer     amp diff (min)  95% CI              phase diff (days)  95% CI');
for (const k of K) {
  const r = results[k], bt = boot[k];
  const d = r.amp26 - r.amp27;
  const dci = ci(bt.damp);
  const dp = wrapL(r.peak26 - r.peak27);
  const dpci = ci(bt.dpeak);
  say(`${k.padEnd(9)}  ${fmt(d).padStart(9)}        [${fmt(dci[0]).padStart(7)}, ${fmt(dci[1]).padStart(7)}]   ` +
    `${fmt(dp, 1).padStart(8)}              [${fmt(dpci[0], 1).padStart(7)}, ${fmt(dpci[1], 1).padStart(7)}]`);
}
say('');
say('=== cross-year transfer of the 12 monthly means (no refit) ===');
say('prayer     dir       harmonic RMSE [95% CI]          constant RMSE [95% CI]          gain (const - harm) [95% CI]          corr [95% CI]   boot frac gain>0');
for (const k of K) {
  const r = results[k], bt = boot[k];
  for (const [dir, rk, ck, gk, cok] of [['26->27', 'rmse2627', 'const2627', 'gain2627', 'corr2627'], ['27->26', 'rmse2726', 'const2726', 'gain2726', 'corr2726']]) {
    const ri = ci(bt[rk]), cci = ci(bt[ck]), gci = ci(bt[gk]), cci2 = ci(bt[cok]);
    say(`${k.padEnd(9)} ${dir}   ${fmtU(r[rk])} [${fmtU(ri[0])}, ${fmtU(ri[1])}]   ` +
      `${fmtU(r[ck])} [${fmtU(cci[0])}, ${fmtU(cci[1])}]   ` +
      `${fmt(r[ck] - r[rk])} [${fmt(gci[0])}, ${fmt(gci[1])}]   ` +
      `${fmtU(r[cok])} [${fmtU(cci2[0])}, ${fmtU(cci2[1])}]   ${fmtU(posFrac(bt[gk]), 2)}`);
  }
}

say('');
say('Notes:');
say('- Residual e = model minus published (min); positive = model late. Fitted tier.');
say('- Harmonic fitted to individual matched city-days with day-of-year phase;');
say('- constant RMSE predicts all 12 target-year monthly means with the fitting year intercept a0.');
say('- Monthly means average over the same matched 75-city panel in both years.');
say('- A small RMSE relative to the minute-rounding noise on individual days is');
say('  expected; the monthly-mean transfer is the relevant test.');

writeFileSync(join(ROOT, 'data', 'harmonic_transfer.md'), out.join('\n') + '\n', 'utf8');
console.log('');
console.log(`wrote data/harmonic_transfer.md (${out.length} lines)`);
console.log(JSON.stringify(results, (kk, v) => (typeof v === 'number' ? Number(v.toFixed(6)) : v)));
