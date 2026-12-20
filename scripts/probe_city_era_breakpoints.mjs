// scripts/probe_city_era_breakpoints.mjs
//
// Review #3, priority 2: the Authority did not move every city to a new
// coordinate set on the same day (D-027, §12.16; data/era_boundaries.md). The
// shipped model still uses four fixed GLOBAL era boundaries, so a city that
// changed late carries a fixed coordinate error for the days between the global
// boundary and its own.
//
// Question: does giving each city its own boundary date recover published values?
//
// This is a controlled experiment, not a change to the model. Both tables carry
// the same number of parameters — five eras x (one longitude, one latitude) per
// city — so nothing is bought by adding freedom. Only the assignment of rows to
// eras changes.
//
//   1. detect    For each city and each global boundary, scan candidate dates in
//                a +/- 40 day window and pick the one that minimises the total
//                absolute deviation of the implied-longitude series from its two
//                segment medians. Require >= 8 observations on each side.
//   2. accept    Only if the step across the chosen date is >= 0.5 min of time
//                (0.125 deg) and the chosen date differs from the global one by
//                >= 1 day. A rounding artefact cannot survive a median over 8+
//                days, and 0.5 min is four times the 0.125 min that one minute of
//                published rounding can produce.
//   3. score     Two fits, each scored only on dates after its fit window:
//                  early fit  through 2025-12-31, boundary detection also
//                             through 2025-12-31:
//                    detect   2022-01-01..2025-12-31   (in sample for this fit)
//                    holdout  2026-01-01..2026-12-31   (true out-of-sample year)
//                  full fit   through 2026-12-09:
//                    holdout  2027-01-01..2027-12-31   (ESA's own block, all cities)
//                    holdout  2027-01-01..2027-12-31   (clean 75-city panel)
//                    def      2022-01-01..2026-12-09   (the definitional window)
//                in both tiers. The registry is only worth adopting if the
//                improvement survives the genuinely held-out windows.
//
// The implied longitude comes from published Dhuhr, which is solar noon: it needs
// no twilight angle and no horizon, so a step in it is a coordinate step and
// nothing else.
//
// Usage: node scripts/probe_city_era_breakpoints.mjs
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM, fmt } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const CORRUPT_2027 = ['طابا', 'الحمام', 'بلطيم'];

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

// ---- timezone, recovered from Cairo's dhuhr, with the shipped model's gate ----
const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة' || !r.dhuhr) continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

// ---- eras, exactly as eras_v2.mjs ------------------------------------------
const ERAS = [
  { id: '2022-01', from: '2022-01-01', to: '2022-01-31' },
  { id: '2022-02..12', from: '2022-02-01', to: '2022-12-31' },
  { id: '2023-01..04', from: '2023-01-01', to: '2023-04-30' },
  { id: '2023-05..12', from: '2023-05-01', to: '2023-12-31' },
  { id: '2024+', from: '2024-01-01', to: '2099-12-31' },
];
// the four global boundary dates, each starting the era at the same index
const BOUNDARIES = [
  { at: '2022-02-01', into: 1 },
  { at: '2023-01-01', into: 2 },
  { at: '2023-05-01', into: 3 },
  { at: '2024-01-01', into: 4 },
];
const eraOfGlobal = (date) => ERAS.find((e) => date >= e.from && date <= e.to);

const DEG = Math.PI / 180;
const Hfun = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
  (Math.cos(lat * DEG) * Math.cos(decl * DEG))
) / DEG / 15 * 60;
const declAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz).decl;
const sunAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz);

const lonFromDhuhr = (r) => {
  const [y, m, d] = ymd(r.date);
  const tz = tzByDate.get(r.date);
  const { eqtime } = solar(y, m, d, 12, tz);
  return (720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4;
};

const addDays = (date, n) => {
  const [y, m, d] = ymd(date);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
};

// ---- 1. detect per-city boundary dates ------------------------------------
const byCity = new Map();
for (const r of all) {
  if (!r.dhuhr || tzByDate.get(r.date) === undefined) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

// Detection is run separately for the two fit cut-offs so the 2026 test year is
// absent from both the boundary search and the coordinate fit, not only from one.
function detectLocalBounds(cutoff) {
  const reg = [];
  const boundsMap = new Map();
  for (const [city, rows] of byCity) {
    const series = rows
      .filter((r) => r.date <= cutoff)
      .map((r) => ({ date: r.date, lon: lonFromDhuhr(r) }))
      .filter((x) => Number.isFinite(x.lon))
      .sort((a, b) => (a.date < b.date ? -1 : 1));
    const bounds = BOUNDARIES.map((b) => b.at);
    if (series.length < 60) { boundsMap.set(city, bounds); continue; }

    for (const b of BOUNDARIES) {
      const lo = addDays(b.at, -40), hi = addDays(b.at, 40);
      // window used for the two segment medians
      const wlo = addDays(b.at, -60), whi = addDays(b.at, 60);
      const win = series.filter((s) => s.date >= wlo && s.date <= whi);
      if (win.length < 30) continue;

      let best = null;
      for (const cand of win) {
        const before = win.filter((s) => s.date < cand.date);
        const after = win.filter((s) => s.date >= cand.date);
        if (before.length < 8 || after.length < 8) continue;
        const mb = median(before.map((s) => s.lon));
        const ma = median(after.map((s) => s.lon));
        const cost = before.reduce((t, s) => t + Math.abs(s.lon - mb), 0)
          + after.reduce((t, s) => t + Math.abs(s.lon - ma), 0);
        if (!best || cost < best.cost) best = { date: cand.date, cost, mb, ma };
      }
      if (!best) continue;

      const stepMin = (best.ma - best.mb) * 4;
      const offBy = Math.abs(
        (Date.parse(best.date) - Date.parse(b.at)) / 86400000
      );
      if (Math.abs(stepMin) >= 0.5 && offBy >= 1 && best.date >= lo && best.date <= hi) {
        bounds[b.into - 1] = best.date;
        reg.push({
          city, era: ERAS[b.into].id, global: b.at, local: best.date,
          offDays: Math.round((Date.parse(best.date) - Date.parse(b.at)) / 86400000),
          stepMin, n: win.length,
        });
      }
    }
    boundsMap.set(city, bounds);
  }
  return { reg, boundsMap };
}

const EARLY_CUTOFF = '2025-12-31';
const FULL_CUTOFF = '2026-12-09';
const earlyDetect = detectLocalBounds(EARLY_CUTOFF);
const fullDetect = detectLocalBounds(FULL_CUTOFF);
const registry = fullDetect.reg;
const earlyRegistry = earlyDetect.reg;

// ---- table builders --------------------------------------------------------
const FIT_FROM = '2022-01-01';
const TEST_FROM = '2027-01-01', TEST_TO = '2027-12-31';

function fitLat(rs, lon, horizon) {
  const lats = [];
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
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

// local: use the city's own boundaries from the same cutoff; global: use ERAS as shipped
function buildTable(horizon, useLocal, cutoff, localBounds) {
  const table = [];
  for (const [city, allRows] of byCity) {
    const rs = allRows.filter((r) => r.date >= FIT_FROM && r.date <= cutoff);
    if (rs.length < 20) continue;
    const bounds = (useLocal ? localBounds.get(city) : null) ?? BOUNDARIES.map((b) => b.at);
    const eraOf = useLocal
      ? (date) => {
        let idx = 0;
        for (let i = 0; i < bounds.length; i++) if (date >= bounds[i]) idx = i + 1;
        return ERAS[idx];
      }
      : eraOfGlobal;

    const byEra = new Map();
    for (const r of rs) {
      const e = eraOf(r.date);
      if (!byEra.has(e.id)) byEra.set(e.id, []);
      byEra.get(e.id).push(r);
    }
    const fits = {};
    for (const [id, l] of byEra) {
      if (l.length < 5) continue;
      const lon = median(l.map(lonFromDhuhr));
      fits[id] = { lon, lat: fitLat(l, lon, horizon) };
    }
    const ref = fits['2024+'] ?? fits['2023-05..12'];
    if (!ref || ref.lat == null) continue;
    const offs = {};
    for (const e of ERAS) {
      const f = fits[e.id];
      if (!f || f.lat == null) continue;
      offs[e.id] = { dmin: (f.lon - ref.lon) * 4, dlat: f.lat - ref.lat };
    }
    table.push({ city, refLon: ref.lon, refLat: ref.lat, offs, bounds, eraOf, rs: allRows });
  }
  return table;
}

function score(c, rows, horizon, bias) {
  let exact = 0, total = 0, w1 = 0;
  const per = {};
  for (const k of K) per[k] = [0, 0];
  for (const r of rows) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    if (tz === undefined) continue;
    const o = c.offs[c.eraOf(r.date).id];
    if (!o) continue;
    const lon = c.refLon + o.dmin / 4;
    const lat = c.refLat + o.dlat + bias;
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
    const model = { fajr: solve(-19.5, false), sunrise: solve(horizon, false), dhuhr: noon, asr: ta, maghrib: solve(horizon, true), isha: solve(-17.5, true) };
    for (const k of K) {
      const v = model[k];
      if (!Number.isFinite(v)) continue;
      const off = parseHM(r[k]) - Math.round(v);
      per[k][1]++;
      if (off === 0) { per[k][0]++; exact++; }
      if (Math.abs(off) <= 1) w1++;
      total++;
    }
  }
  return { exact, total, w1, per };
}

const agg = (table, from, to, horizon, bias, clean) => {
  let exact = 0, total = 0, w1 = 0;
  for (const c of table) {
    if (clean && CORRUPT_2027.includes(c.city)) continue;
    const rows = c.rs.filter((r) => r.date >= from && r.date <= to);
    if (!rows.length) continue;
    const r = score(c, rows, horizon, bias);
    exact += r.exact; total += r.total; w1 += r.w1;
  }
  return { exact, total, w1 };
};

const pct = (a, b) => (b ? ((a / b) * 100).toFixed(3) : 'n/a');

// ---- 3. score --------------------------------------------------------------
const TIERS = [
  { name: 'physical', horizon: -0.833, bias: 0 },
  { name: 'fitted', horizon: -0.845, bias: 0.020 },
];
const WINDOWS_EARLY = [
  { name: 'detect  2022..2025 ', from: '2022-01-01', to: '2025-12-31', clean: false },
  { name: 'holdout 2026 (fit<=2025)', from: '2026-01-01', to: '2026-12-31', clean: false },
];
const WINDOWS_FULL = [
  { name: 'holdout 2027 all   ', from: TEST_FROM, to: TEST_TO, clean: false },
  { name: 'holdout 2027 clean ', from: TEST_FROM, to: TEST_TO, clean: true },
  { name: 'def     2022..2026 ', from: FIT_FROM, to: FULL_CUTOFF, clean: false },
];

const out = [];
const say = (s = '') => { out.push(s); console.log(s); };

say('=== city-specific era breakpoints: does per-city segmentation beat the global one? ===');
say(`cities ${byCity.size}   global boundaries ${BOUNDARIES.map((b) => b.at).join(', ')}`);
say(`accepted local boundaries: full fit (through ${FULL_CUTOFF}) ${registry.length} across ${new Set(registry.map((r) => r.city)).size} cities; ` +
  `early fit (through ${EARLY_CUTOFF}) ${earlyRegistry.length} across ${new Set(earlyRegistry.map((r) => r.city)).size} cities`);
say('');

for (const t of TIERS) {
  const fullGlobal = buildTable(t.horizon, false, FULL_CUTOFF, fullDetect.boundsMap);
  const fullLocal = buildTable(t.horizon, true, FULL_CUTOFF, fullDetect.boundsMap);
  const earlyGlobal = buildTable(t.horizon, false, EARLY_CUTOFF, earlyDetect.boundsMap);
  const earlyLocal = buildTable(t.horizon, true, EARLY_CUTOFF, earlyDetect.boundsMap);
  say(`--- tier ${t.name} (horizon ${t.horizon.toFixed(3)}, bias ${t.bias.toFixed(3)}) ---`);
  say('window                     global exact   local exact      delta     global w1   local w1');
  const rows = [
    ...WINDOWS_EARLY.map((w) => [w, earlyGlobal, earlyLocal]),
    ...WINDOWS_FULL.map((w) => [w, fullGlobal, fullLocal]),
  ];
  for (const [w, A, B] of rows) {
    const a = agg(A, w.from, w.to, t.horizon, t.bias, w.clean);
    const b = agg(B, w.from, w.to, t.horizon, t.bias, w.clean);
    const d = b.exact - a.exact;
    say(`${w.name.padEnd(25)}   ${pct(a.exact, a.total).padStart(9)}%   ${pct(b.exact, b.total).padStart(9)}%   ` +
      `${(d >= 0 ? '+' : '') + d} (${d >= 0 ? '+' : ''}${((d / a.total) * 100).toFixed(3)} pt)   ` +
      `${pct(a.w1, a.total).padStart(8)}%   ${pct(b.w1, b.total).padStart(8)}%`);
  }
  say('');
}

// ---- registry ---------------------------------------------------------------
say('--- registry: accepted local boundaries, by how far they move ---');
const byShift = [...registry].sort((a, b) => Math.abs(b.offDays) - Math.abs(a.offDays));
const shiftHist = new Map();
for (const r of registry) {
  const bucket = r.offDays <= -14 ? 'late by 14+ d' : r.offDays <= -1 ? 'late by 1-13 d'
    : r.offDays >= 14 ? 'early by 14+ d' : r.offDays >= 1 ? 'early by 1-13 d' : 'same day';
  shiftHist.set(bucket, (shiftHist.get(bucket) || 0) + 1);
}
for (const [b, n] of [...shiftHist.entries()].sort((x, y) => y[1] - x[1])) say(`  ${b.padEnd(16)} ${n}`);
say('');
say(`  largest 10 by |days| (city identified by fitted 2024 longitude):`);
const lonByCity = new Map();
for (const c of buildTable(-0.845, false, FULL_CUTOFF, fullDetect.boundsMap)) lonByCity.set(c.city, c.refLon);
for (const r of byShift.slice(0, 10)) {
  say(`    lon ${(lonByCity.get(r.city) ?? 0).toFixed(4)}  ${r.global} -> ${r.local}  ` +
    `${(r.offDays >= 0 ? '+' : '') + r.offDays} d  step ${r.stepMin >= 0 ? '+' : ''}${r.stepMin.toFixed(2)} min`);
}
say('');

// ---- file ------------------------------------------------------------------
out.push('');
out.push('## Full registry');
out.push('');
out.push('| city | era entered | global boundary | local boundary | days off | step (min of time) | n |');
out.push('|---|---|---|---|---:|---:|---:|');
for (const r of byShift) {
  out.push(`| ${r.city} | ${r.era} | ${r.global} | ${r.local} | ${r.offDays >= 0 ? '+' : ''}${r.offDays} | ${r.stepMin >= 0 ? '+' : ''}${r.stepMin.toFixed(2)} | ${r.n} |`);
}
writeFileSync(join(ROOT, 'data', 'city_era_breakpoints.md'), out.join('\n') + '\n', 'utf8');
console.log('');
console.log(`wrote data/city_era_breakpoints.md (${registry.length} entries)`);
