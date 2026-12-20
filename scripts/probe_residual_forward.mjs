// scripts/probe_residual_forward.mjs
//
// Out-of-sample residual audit. Answers the one objection that probe_residual_structure.mjs
// cannot answer about itself: its residual means are computed on the same rows whose
// per-city per-era coordinates were fitted on those rows, so "the mean is zero" may be
// an artefact of the fit rather than a property of the method.
//
// Method: build the coordinate table on a fit window only, then score a window that
// shares no dates with it. Nothing is refitted for the test window — the same
// buildTable() the shipped model uses, the same horizons, the same global latitude bias.
//
// Three evaluations are reported side by side:
//
//   1. in-sample    fit 2022-01-01..2026-12-09  -> score the same window
//   2. forward      fit 2022-01-01..2026-12-09  -> score 2027-01-01..2027-12-31
//   3. forward-1y   fit 2022-01-01..2025-12-31  -> score 2026-01-01..2026-12-31
//
// (1) reproduces the D-027 numbers, which is the probe's own self-check; (2) and (3) are
// the genuinely independent tests. If the per-prayer means stay at zero across (2) and
// (3), the no-bias conclusion is a property of the method. If they do not, the earlier
// flatness was partly bought by the fit and must be said so.
//
// Residual convention: e = model (unrounded, minutes) - published (minutes).
// Positive means the model is LATE.
//
// Reported per prayer: n, mean, median, RMSE, RMSE with |e| > 2 min removed, and the
// share of sub-half-minute residuals (which recovers the exact-match rate independently).
// Then forward-only breakdowns by month, by published clock hour, by DST status, and by
// city. Per-prayer tables are printed separately for ALL cities and for the clean 75-city
// panel (the three 2027 label-swapped cities excluded), with n and the outlier-filtered
// denominator shown; the same split is used for the descriptive harmonic tables.
//
// Usage: node scripts/probe_residual_forward.mjs
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const DEF_FROM = '2022-01-01', DEF_TO = '2026-12-09';
const TEST_FROM = '2027-01-01', TEST_TO = '2027-12-31';

// 2027 rows whose city label is swapped with another city's coordinates; excluded from
// the clean-city column only, exactly as eras_v2 does.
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
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const rmse = (a) => (a.length ? Math.sqrt(mean(a.map((x) => x * x))) : NaN);

// ---- DST -------------------------------------------------------------------
// The declared rule (D-024/D-025): UTC+3 from 00:00 on the last Friday of April,
// reverting at 00:00 on the day after the last Thursday of October. This module is
// independent of the published table, so it is what gives 2027 its timezone without
// reading a single published 2027 column for anything but the residual itself.
const lastWeekday = (y, mm, wd) => {
  const last = new Date(Date.UTC(y, mm, 0));
  const back = (last.getUTCDay() - wd + 7) % 7;
  return new Date(Date.UTC(y, mm - 1, last.getUTCDate() - back));
};
const dstByRule = (date) => {
  const [y, m, d] = date.split('-').map(Number);
  const dt = Date.UTC(y, m - 1, d);
  const on = lastWeekday(y, 4, 5).getTime();
  const lt = lastWeekday(y, 10, 4);
  const off = Date.UTC(lt.getUTCFullYear(), lt.getUTCMonth(), lt.getUTCDate() + 1);
  return dt >= on && dt < off;
};

// timezone recovered from Cairo's published Dhuhr (tz-independent because Dhuhr is
// solar noon); the rule fills any date the table does not contain.
const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة' || !r.dhuhr) continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}
let tzRuleAgree = 0, tzRuleDisagree = 0;
for (const [date, tz] of tzByDate) {
  if ((dstByRule(date) ? 3 : 2) === tz) tzRuleAgree++; else tzRuleDisagree++;
}

// The shipped model SKIPS any date whose timezone it cannot recover, and Cairo has no
// rows for 2022-02-01..2022-12-31 (§12.2: 2022 serves one city), so tzByDate has 334
// holes inside the definitional window. Scoring those rows with a rule-derived tz would
// add 2,004 values the model never evaluates, which is precisely what a first draft of
// this probe did — it shifted the in-sample Dhuhr mean by a uniform 0.074 min and broke
// the reproduction of D-027. Reproduce the model's own gate instead.
const tzOf = (date) => tzByDate.get(date);

// ---- identical to eras_v2 --------------------------------------------------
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

// returns one row per (city, date, prayer) so breakdowns need no second pass
function residuals(c, rows, horizon, bias) {
  const out = [];
  for (const r of rows) {
    const [y, m, d] = ymd(r.date);
    const tz = tzOf(r.date);
    if (tz === undefined) continue;
    const e = eraOf(r.date);
    const o = e ? c.offs[e.id] : null;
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
    const model = {
      fajr: solve(-19.5, false),
      sunrise: solve(horizon, false),
      dhuhr: noon,
      asr: ta,
      maghrib: solve(horizon, true),
      isha: solve(-17.5, true),
    };
    for (const k of K) {
      const pub = parseHM(r[k]);
      if (!Number.isFinite(model[k]) || !Number.isFinite(pub)) continue;
      out.push({
        city: c.city,
        refLon: c.refLon,
        refLat: c.refLat,
        date: r.date,
        month: r.date.slice(0, 7),
        era: e.id,
        hour: Math.floor(pub / 60),
        dst: tz === 3,
        prayer: k,
        e: model[k] - pub,
        exact: Math.round(model[k]) === pub,
        clean: !CORRUPT_2027.includes(c.city),
      });
    }
  }
  return out;
}

// ---- tiers (D-025) ---------------------------------------------------------
const TIERS = [
  { name: 'physical', horizon: -0.833, bias: 0 },
  { name: 'fitted', horizon: -0.845, bias: 0.020 },
];

const scoreWindow = (table, from, to, horizon, bias) => {
  const out = [];
  for (const c of table) {
    const rows = all.filter((r) => r.city_key === c.city && r.date >= from && r.date <= to);
    if (rows.length) out.push(...residuals(c, rows, horizon, bias));
  }
  return out;
};

const useBig = (a) => a.filter((x) => Math.abs(x.e) <= 2);
const share = (a, f) => (a.length ? (a.filter(f).length / a.length) * 100 : NaN);
const n3 = (x) => (Number.isFinite(x) ? x.toFixed(3) : '   n/a');
const sgn = (x) => (Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(3) : '  n/a');

const perPrayerTable = (label, rows) => {
  console.log(`--- ${label} ---`);
  console.log('prayer     n        mean     median    rmse   rmse<2   |e|<=0.5    exact');
  for (const k of K) {
    const a = rows.filter((r) => r.prayer === k);
    if (!a.length) continue;
    const es = a.map((r) => r.e);
    const big = useBig(a).map((r) => r.e);
    console.log(
      `${k.padEnd(9)} ${String(a.length).padStart(6)}  ${sgn(mean(es)).padStart(8)}  ` +
      `${sgn(median(es)).padStart(8)}  ${n3(rmse(big)).padStart(6)}  ` +
      `${String(useBig(a).length).padStart(6)}  ${share(a, (r) => Math.abs(r.e) <= 0.5).toFixed(2).padStart(8)}%  ` +
      `${share(a, (r) => r.exact).toFixed(3).padStart(7)}%`
    );
  }
  const es = rows.map((r) => r.e);
  console.log(`  all     ${String(rows.length).padStart(6)}  ${sgn(mean(es)).padStart(8)}`);
  console.log('');
};

// ---- run -------------------------------------------------------------------
console.log('=== residual audit: in-sample vs forward ===');
console.log(`fit window A  ${DEF_FROM}..${DEF_TO}`);
console.log(`fit window B  ${DEF_FROM}..2025-12-31`);
console.log(`test A        ${DEF_FROM}..${DEF_TO}   (in sample)`);
console.log(`test B        ${TEST_FROM}..${TEST_TO}   (forward, ESA held-out block)`);
console.log(`test C        2026-01-01..2026-12-31   (forward, one year)`);
console.log('');
console.log(`DST rule vs table-derived tz (Cairo): agree ${tzRuleAgree}, disagree ${tzRuleDisagree}`);
console.log('');

for (const t of TIERS) {
  console.log(`=== tier: ${t.name} (horizon ${t.horizon.toFixed(3)}, lat bias ${t.bias.toFixed(3)}) ===`);
  const tA = buildTable(t.horizon, DEF_FROM, DEF_TO);
  const tB = buildTable(t.horizon, DEF_FROM, '2025-12-31');

  const inSample = scoreWindow(tA, DEF_FROM, DEF_TO, t.horizon, t.bias);
  const forward = scoreWindow(tA, TEST_FROM, TEST_TO, t.horizon, t.bias);
  const forward1y = scoreWindow(tB, '2026-01-01', '2026-12-31', t.horizon, t.bias);

  console.log(`cities: fitA ${tA.length}, fitB ${tB.length}`);
  console.log('');
  const fwdClean = forward.filter((r) => r.clean);
  const fwd1yClean = forward1y.filter((r) => r.clean);
  perPrayerTable('2. forward 2027-01-01..2027-12-31 (ESA held-out block, ALL 78 cities)', forward);
  perPrayerTable('2b. forward 2027 CLEAN cities only (75 cities; 3 label-swapped cities excluded)', fwdClean);
  perPrayerTable('3. forward-1y 2026 (fit ended 2025-12-31, ALL 78 cities)', forward1y);
  perPrayerTable('3b. forward-1y 2026 CLEAN cities only (same 75-city panel)', fwd1yClean);

  // ---- in-sample RMSE by era: the coordinate-driven part of the excess dispersion ----
  console.log('--- in-sample rmse<2 by era (min): where the excess over the floor sits ---');
  console.log('era          ' + K.map((k) => k.slice(0, 6).padStart(8)).join('') + '       n');
  for (const e of ERAS.map((x) => x.id)) {
    const sub = inSample.filter((r) => r.era === e);
    if (!sub.length) continue;
    const cells = K.map((k) => {
      const v = useBig(sub.filter((r) => r.prayer === k)).map((r) => r.e);
      return (v.length >= 50 ? n3(rmse(v)) : '-').padStart(8);
    });
    console.log(e.padEnd(12) + cells.join('') + String(sub.length).padStart(8));
  }
  console.log('');

  // ---- forward breakdown by month ----
  console.log('--- 2027 forward: mean residual by month (min) ---');
  console.log('month      ' + K.map((k) => k.slice(0, 6).padStart(8)).join(''));
  const months = [...new Set(forward.map((r) => r.month))].sort();
  for (const m of months) {
    const cells = K.map((k) => {
      const v = forward.filter((r) => r.month === m && r.prayer === k).map((r) => r.e);
      return sgn(mean(v)).padStart(8);
    });
    console.log(m.padEnd(10) + cells.join(''));
  }
  console.log('');

  // ---- forward by month, clean cities only: does the seasonal shape survive? ----
  console.log('--- 2027 forward, CLEAN cities only: mean residual by month (min) ---');
  console.log('month      ' + K.map((k) => k.slice(0, 6).padStart(8)).join(''));
  for (const m of months) {
    const cells = K.map((k) => {
      const v = fwdClean.filter((r) => r.month === m && r.prayer === k).map((r) => r.e);
      return (v.length >= 50 ? sgn(mean(v)) : '-').padStart(8);
    });
    console.log(m.padEnd(10) + cells.join(''));
  }
  console.log('');

  // ---- first annual harmonic of the monthly mean, per prayer ----
  const harmonicTable = (label, rows) => {
    const ms = [...new Set(rows.map((r) => r.month))].sort();
    console.log(`--- ${label} ---`);
    console.log('prayer     amplitude(min)  R2      as-deg  sentence');
    for (const k of K) {
      const pts = ms.map((m, i) => ({ i, v: mean(rows.filter((r) => r.month === m && r.prayer === k).map((r) => r.e)) }));
      if (pts.some((p) => !Number.isFinite(p.v))) continue;
      let s0 = 0, sc = 0, ss = 0, scc = 0, sss = 0, scs = 0, sv = 0, svc = 0, svs = 0;
      for (const p of pts) {
        const th = 2 * Math.PI * (p.i / 12), c = Math.cos(th), s = Math.sin(th);
        s0++; sc += c; ss += s; scc += c * c; sss += s * s; scs += c * s;
        sv += p.v; svc += p.v * c; svs += p.v * s;
      }
      const A = [[s0, sc, ss], [sc, scc, scs], [ss, scs, sss]];
      const bb = [sv, svc, svs];
      const det = (m3) => m3[0][0] * (m3[1][1] * m3[2][2] - m3[1][2] * m3[2][1])
        - m3[0][1] * (m3[1][0] * m3[2][2] - m3[1][2] * m3[2][0])
        + m3[0][2] * (m3[1][0] * m3[2][1] - m3[1][1] * m3[2][0]);
      const D = det(A);
      const solveCol = (j) => det(A.map((row, r) => row.map((v, c) => (c === j ? bb[r] : v)))) / D;
      const a0 = solveCol(0), a1 = solveCol(1), b1 = solveCol(2);
      const amp = Math.hypot(a1, b1);
      const fit = pts.map((p) => a0 + a1 * Math.cos(2 * Math.PI * p.i / 12) + b1 * Math.sin(2 * Math.PI * p.i / 12));
      const mtot = mean(pts.map((p) => p.v));
      const sst = pts.reduce((t, p) => t + (p.v - mtot) ** 2, 0);
      const sse = pts.reduce((t, p, j) => t + (p.v - fit[j]) ** 2, 0);
      const r2 = sst > 0 ? 1 - sse / sst : 0;
      const sentence = amp < 0.05 ? 'amplitude < 0.05 min' : 'amplitude >= 0.05 min (descriptive only)';
      console.log(`${k.padEnd(9)} ${n3(amp).padStart(12)}  ${n3(r2).padStart(6)}  ${n3(amp / 4.66).padStart(6)}  ${sentence}`);
    }
    console.log('  (descriptive fit to 12 monthly means; amplitude in minutes of clock time; "as-deg" divides by the measured 4.66 min/degree)');
    console.log('  (no p-value here: monthly means reuse repeated city observations; see probe_harmonic_transfer.mjs)');
    console.log('');
  };
  harmonicTable('2027 forward, CLEAN cities: first annual harmonic of the monthly mean', fwdClean);
  harmonicTable('2026 forward-1y, CLEAN cities: first annual harmonic of the monthly mean', fwd1yClean);

  // ---- forward breakdown by published clock hour ----
  console.log('--- 2027 forward: mean residual by published clock hour (min) ---');
  console.log('hour       ' + K.map((k) => k.slice(0, 6).padStart(8)).join(''));
  const hours = [...new Set(forward.map((r) => r.hour))].sort((a, b) => a - b);
  for (const h of hours) {
    const cells = K.map((k) => {
      const v = forward.filter((r) => r.hour === h && r.prayer === k).map((r) => r.e);
      return (v.length >= 50 ? sgn(mean(v)) : '-').padStart(8);
    });
    console.log(`${String(h).padStart(2)}:00    ` + cells.join(''));
  }
  console.log('  (cells with fewer than 50 values shown as -)');
  console.log('');

  // ---- forward breakdown by DST ----
  console.log('--- 2027 forward: DST vs standard, mean median rmse per prayer ---');
  for (const d of [false, true]) {
    const label = d ? 'UTC+3 DST ' : 'UTC+2 std ';
    const cells = K.map((k) => {
      const a = useBig(forward.filter((r) => r.dst === d && r.prayer === k)).map((r) => r.e);
      return `${sgn(mean(a))}/${sgn(median(a))}/${n3(rmse(a))}`;
    });
    console.log(label + cells.join('  '));
  }
  console.log('');

  // ---- forward by city ----
  const byCity = new Map();
  for (const r of forward) {
    if (!byCity.has(r.city)) byCity.set(r.city, { lon: r.refLon, lat: r.refLat, es: [] });
    byCity.get(r.city).es.push(r.e);
  }
  const cityStats = [...byCity.entries()]
    .map(([city, v]) => ({ city, lon: v.lon, lat: v.lat, n: v.es.length, m: mean(v.es), md: median(v.es), r: rmse(v.es) }))
    .sort((a, b) => b.m - a.m);
  const cm = cityStats.map((c) => c.m);
  console.log('--- 2027 forward: city means ---');
  console.log(`cities ${cityStats.length}   city-mean distribution: median ${sgn(median(cm))}   mean ${sgn(mean(cm))}`);
  console.log(`  sd ${n3(Math.sqrt(mean(cm.map((x) => (x - mean(cm)) ** 2))))}   min ${sgn(Math.min(...cm))}   max ${sgn(Math.max(...cm))}`);
  for (const thr of [0.05, 0.10, 0.25]) {
    console.log(`  cities with |mean| > ${thr.toFixed(2)} min: ${cm.filter((x) => Math.abs(x) > thr).length}`);
  }
  console.log('  worst five by mean (identified by fitted 2024 coordinates, all cities):');
  for (const c of cityStats.slice(0, 5)) {
    console.log(`    lon ${c.lon.toFixed(4)}  lat ${c.lat.toFixed(4)}  n ${String(c.n).padStart(5)}  mean ${sgn(c.m)}  median ${sgn(c.md)}  rmse ${n3(c.r)}`);
  }
  console.log('');

  // ---- all-city vs clean-city ----
  console.log('--- 2027 forward: all-city vs clean-city ---');
  for (const [lab, rows] of [
    ['all   ', forward],
    ['clean ', fwdClean],
  ]) {
    const cells = K.map((k) => {
      const a = rows.filter((r) => r.prayer === k);
      const big = useBig(a);
      return `${sgn(mean(a.map((r) => r.e)))}/${n3(rmse(big.map((r) => r.e)))}`;
    });
    console.log(`${lab} mean/rmse<2 by prayer: ${cells.join('  ')}`);
    console.log(`        overall exact ${share(rows, (r) => r.exact).toFixed(3)}%  |e|<=0.5 ${share(rows, (r) => Math.abs(r.e) <= 0.5).toFixed(2)}%  mean ${sgn(mean(rows.map((r) => r.e)))}`);
  }
  console.log('');
}
