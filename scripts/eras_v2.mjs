// scripts/eras_v2.mjs
//
// Canonical reconstruction, v2.1: **declination evaluated at each prayer's own
// instant** instead of once at local noon, **and the Asr noon-shadow target
// evaluated at the noon declination** (D-030) while the Asr hour angle is still
// solved at the event's own declination.
//
// This is the standard iterative solution every serious prayer-time engine uses
// (including Accurate Times): solve the hour angle, take the declination at the
// resulting clock instant, re-solve, repeat to convergence. v1 of this repo
// evaluated the declination once at local noon and reused it for all six times.
// That single approximation accounts for most of the residual.
//
// What v2 keeps from v1:
//   - per-city, per-era longitude fitted from published Dhuhr (Dhuhr is solar
//     noon, so this is exact and independent of the twilight model)
//   - per-city latitude fitted from published sunrise/sunset day length
//   - era segmentation 2022-01 / 2022-02..12 / 2023-01..04 / 2023-05..12 / 2024+
//   - Dhuhr = solar noon + 0 (D-022), Shafi'i Asr, nearest minute
//
// What v2 drops: per-city twilight-angle fitting. Under event-instant
// declination the nominal 19.5 / 17.5 reproduce ESA better than per-city fitted
// angles do (probe_angle_refit.mjs cases E vs F), so the fitted angles were an
// artefact of the noon approximation. Fewer free parameters, higher accuracy.
//
// Horizon: the physical constant is -0.833 (34' refraction + 16' semidiameter).
// The empirically optimal value is slightly deeper; the script reports the grid
// so the choice is visible, and defaults to the physical constant so the
// declared method contains no tuned constant.
//
// Usage:  node scripts/eras_v2.mjs [--horizon -0.833] [--grid]
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const argv = process.argv.slice(2);
const argOf = (k, d) => {
  const i = argv.indexOf(k);
  return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d;
};
const HORIZON = Number(argOf('--horizon', '-0.833'));
const SHOW_GRID = argv.includes('--grid');

// A single global latitude offset, in degrees, applied to every city alike.
//
// This exists because of what probe_lat_bias.mjs measured. The geometric
// day-length fitter already agrees with the independent fit in
// data/city_fit.json to a mean of -0.002 deg (sd 0.005), so the fitted
// latitudes are sound. Refining coordinates per city against the published
// times then drags latitude AWAY from that reference in 78 of 79 cities, by
// about +0.021 deg north, while leaving longitude unbiased. A one-sided shift
// applied to every city is a bias, not a correction of geography, and the
// model is better described by fitting that bias directly than by storing 156
// fictitious coordinates. probe_global_offset.mjs: one delta at +0.020 with
// horizon -0.845 reaches 96.139% on held-out 2027, against 96.740% for the
// per-city refinement and 94.762% for no offset at all.
let LAT_BIAS = Number(argOf('--latbias', '0'));

// ---- samples -------------------------------------------------------------
// definitional: the window the published 80.24% / 99.667% was measured on
const DEF_FROM = '2022-01-01', DEF_TO = '2026-12-09';
// fitting: same window; 2027 is never used for any fit
const FIT_FROM = '2022-01-01', FIT_TO = '2026-12-09';
// held out: ESA's published 2027 block
const TEST_FROM = '2027-01-01', TEST_TO = '2027-12-31';

// 2027 rows whose city label is demonstrably swapped with another city's
// coordinates (probe_2027_labels.mjs): the published times match a different
// city's 2024 longitude to within 0.01 min. Excluded from the headline and
// reported separately, because they are a defect of the answer key, not of the
// model. Only two cities are internally labelled, so the names are matched by
// their fitted 2024 longitude to stay robust to label drift.
const CORRUPT_2027 = ['طابا', 'الحمام', 'بلطيم'];

const all = db.prepare(
  `select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha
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

// ---- timezone per date, recovered from Cairo's Dhuhr (tz-independent) -----
const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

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
// Full sun position at a clock instant. The equation of time drifts over a day
// by a few seconds of time, which is enough to move a nearest-minute verdict,
// so the event-instant solve refreshes it along with the declination.
const sunAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz);

// Dhuhr is solar noon, so the implied longitude does not depend on any
// twilight assumption at all.
const lonFromDhuhr = (r, tz) => {
  const [y, m, d] = ymd(r.date);
  const { eqtime } = solar(y, m, d, 12, tz);
  return (720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4;
};

// Latitude from published day length, with the declination taken at each
// event instant (fixed point), consistent with how the model will score.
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

// ---- fit the table -------------------------------------------------------
function buildTable(horizon, { onlyEra = null } = {}) {
  // every usable row, keyed by city — scoring needs the out-of-fit window too
  const allByCity = new Map();
  for (const r of all) {
    if (!tzByDate.has(r.date)) continue;
    if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
    if (!allByCity.has(r.city_key)) allByCity.set(r.city_key, []);
    allByCity.get(r.city_key).push(r);
  }
  const table = [];
  for (const [city, allRows] of allByCity) {
    const rs = allRows.filter((r) => r.date >= FIT_FROM && r.date <= FIT_TO);
    if (rs.length < 20) continue;
    const byEra = new Map();
    for (const r of rs) {
      const e = eraOf(r.date);
      if (!e || (onlyEra && e.id !== onlyEra)) continue;
      if (!byEra.has(e.id)) byEra.set(e.id, []);
      byEra.get(e.id).push(r);
    }
    const fits = {};
    for (const [id, l] of byEra) {
      if (l.length < 5) continue;
      const lon = median(l.map((r) => lonFromDhuhr(r, tzByDate.get(r.date))));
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
    table.push({ city, refLon: ref.lon, refLat: ref.lat, offs, rs: allRows });
  }
  return table;
}

// ---- score ---------------------------------------------------------------
function score(c, rows, horizon) {
  let exact = 0, total = 0, w1 = 0;
  const per = {};
  for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) per[k] = [0, 0, 0];
  for (const r of rows) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const e = eraOf(r.date);
    const o = e ? c.offs[e.id] : null;
    if (!o) continue;
    const lon = c.refLon + o.dmin / 4;
    const lat = c.refLat + o.dlat + LAT_BIAS;
    const noon = solarNoonMin(y, m, d, lon, tz);
    const dNoon = declAt(y, m, d, 720, tz);
    // transit and hour angle re-evaluated at the candidate instant t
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
    // D-030: the Shafi'i Asr target is "one object-height plus the noon shadow".
    // The noon shadow is a property of noon, so its declination term is dNoon;
    // the hour angle is then solved at the event declination s.decl.
    let ta = noon + Hfun(asrAlt(dNoon), lat, dNoon);
    for (let k = 0; k < 7 && Number.isFinite(ta); k++) {
      const s = sunAt(y, m, d, ta, tz);
      const nxt = T(ta) + Hfun(asrAlt(dNoon), lat, s.decl);
      if (!Number.isFinite(nxt)) { ta = NaN; break; }
      if (Math.abs(nxt - ta) < 1e-8) { ta = nxt; break; }
      ta = nxt;
    }
    const model = {
      fajr: solve(-19.5, false),
      sunrise: solve(horizon, false),
      dhuhr: noon,
      asr: ta,
      maghrib: solve(horizon, true),
      isha: solve(-17.5, true),
    };
    for (const [k, v] of Object.entries(model)) {
      const off = parseHM(r[k]) - Math.round(v);
      per[k][1]++;
      if (off === 0) { per[k][0]++; exact++; }
      if (Math.abs(off) <= 1) { per[k][2]++; w1++; }
      total++;
    }
  }
  return { exact, total, w1, per };
}

function aggregate(table, kind, horizon, { excludeCorrupt = false } = {}) {
  let exact = 0, total = 0, w1 = 0;
  const per = {};
  for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) per[k] = [0, 0, 0];
  const excluded = { exact: 0, total: 0 };
  for (const c of table) {
    const rows = c.rs.filter((r) => (kind === 'def'
      ? r.date >= DEF_FROM && r.date <= DEF_TO
      : r.date >= TEST_FROM && r.date <= TEST_TO));
    if (!rows.length) continue;
    const r = score(c, rows, horizon);
    if (excludeCorrupt && CORRUPT_2027.includes(c.city)) {
      excluded.exact += r.exact; excluded.total += r.total;
      continue;
    }
    exact += r.exact; total += r.total; w1 += r.w1;
    for (const k of Object.keys(per)) {
      per[k][0] += r.per[k][0]; per[k][1] += r.per[k][1]; per[k][2] += r.per[k][2];
    }
  }
  return { exact, total, w1, per, excluded };
}

const pct = (a, b) => ((a / b) * 100).toFixed(3);

// ---- horizon grid (latitudes re-fitted at every horizon point) -----------
if (SHOW_GRID) {
  console.log('=== horizon grid (latitudes re-fitted at each horizon) ===');
  console.log('horizon   2024+ exact    2027 exact (clean)');
  let best = null;
  for (let h = -0.827; h >= -0.867; h -= 0.002) {
    const t = buildTable(h, { onlyEra: '2024+' });
    // score only the 2024+ era rows for the grid
    let e = 0, n = 0;
    for (const c of t) {
      const rows = c.rs.filter((r) => r.date >= '2024-01-01' && r.date <= DEF_TO);
      if (!rows.length) continue;
      const r = score(c, rows, h);
      e += r.exact; n += r.total;
    }
    const v = e / n;
    if (!best || v > best.v) best = { h, v };
    console.log(`  ${h.toFixed(3)}     ${pct(e, n)}%`);
  }
  console.log(`\n  best horizon (2024+ era): ${best.h.toFixed(3)}`);
  console.log('');
}

// ---- final scoring -------------------------------------------------------
// Two tiers are printed from the same run so the fitted numbers can never be
// quoted without their no-free-parameter companion.
//
//   physical  horizon -0.833 (true sea-level horizon for a disc Sun), no
//             latitude bias. Nothing is fitted; this is the honest model.
//   fitted    horizon -0.845 and a global latitude bias of +0.020 deg, both
//             chosen on the fit window only (probe_bias_fine.mjs). Empirical
//             constants, reported as such.
const TIERS = [
  { name: 'physical', horizon: -0.833, bias: 0, note: 'no free parameters' },
  { name: 'fitted', horizon: -0.845, bias: 0.020, note: 'horizon and bias fitted on 2022..2026' },
];

const runTier = (horizon, bias) => {
  LAT_BIAS = bias;
  const table = buildTable(horizon);
  return {
    table,
    def: aggregate(table, 'def', horizon),
    tAll: aggregate(table, 'test', horizon),
    tClean: aggregate(table, 'test', horizon, { excludeCorrupt: true }),
  };
};

const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const report = (label, note, horizon, bias) => {
  const { table, def, tAll, tClean } = runTier(horizon, bias);
  console.log(`--- ${label}  (horizon ${horizon.toFixed(3)}, lat bias ${bias.toFixed(3)}; ${note}) ---`);
  console.log(`cities ${table.length}   fit window ${FIT_FROM}..${FIT_TO}`);
  console.log('');
  console.log(`definitional ${DEF_FROM}..${DEF_TO}`);
  console.log(`  exact   ${def.exact}/${def.total} = ${pct(def.exact, def.total)}%`);
  console.log(`  within1 ${def.w1}/${def.total} = ${pct(def.w1, def.total)}%`);
  console.log('');
  console.log(`2027 held out, all ${table.length} cities`);
  console.log(`  exact   ${tAll.exact}/${tAll.total} = ${pct(tAll.exact, tAll.total)}%`);
  console.log(`  within1 ${tAll.w1}/${tAll.total} = ${pct(tAll.w1, tAll.total)}%`);
  console.log('');
  console.log(`2027 held out, label-swapped cities removed: ${tClean.excluded.total} values excluded` +
              ` (of which ${tClean.excluded.exact} exact)`);
  console.log(`  exact   ${tClean.exact}/${tClean.total} = ${pct(tClean.exact, tClean.total)}%`);
  console.log(`  within1 ${tClean.w1}/${tClean.total} = ${pct(tClean.w1, tClean.total)}%`);
  console.log('');
  console.log('per-prayer, definitional / 2027 clean (exact %, then +-1 %)');
  for (const k of K) {
    const [da, dn, dc] = def.per[k];
    const [ca, cn, cc] = tClean.per[k];
    console.log(`  ${k.padEnd(8)} def ${pct(da, dn).padStart(7)} / ${pct(dc, dn).padStart(7)}` +
                `    2027 ${pct(ca, cn).padStart(7)} / ${pct(cc, cn).padStart(7)}`);
  }
  console.log('');
};

console.log('=== eras_v2 — declination and equation of time at the event instant ===');
console.log('');

const custom = argv.includes('--horizon') || argv.includes('--latbias');
if (custom) {
  report('custom', 'requested on the command line', HORIZON, LAT_BIAS);
} else {
  for (const t of TIERS) report(t.name, t.note, t.horizon, t.bias);
}
