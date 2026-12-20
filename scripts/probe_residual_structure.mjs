// scripts/probe_residual_structure.mjs
//
// Residual structure under the SHIPPED model (eras_v2, D-025), not under v1.
//
// History: the first version of this probe was written while the engine was
// still v1 — equation of time read once at local noon, transit fixed at
// solarNoonMin(), declination refreshed per event. That engine no longer
// exists, so the probe was rebuilt to mirror eras_v2's score() line for line:
// the transit T(t) = 720 + 60tz - 4lon - EoT(t) is refreshed at every iteration
// alongside the declination, and the solve runs to |Δ| < 1e-8 or 7 iterations,
// exactly as the model that produces the published 88.62 / 99.82.
//
// Question it answers: is there a constant per-prayer offset left (a clock
// correction we have not found), or are residuals centred at zero (the method
// is essentially exact and what remains is minute quantisation)?
//
// Reported per prayer: mean, median, |mean|, RMSE, and the share of residuals
// that are sub-minute. Then by month, by local clock hour, by DST status, and
// by city. Both tiers are computed — physical (horizon -0.833, bias 0) and
// fitted (horizon -0.845, bias +0.020) — because a residual diagnosis that only
// looks at the fitted tier cannot tell a method bias from a tuned constant.
//
// Residual convention: e = model (unrounded, minutes) - published (minutes).
// Positive means the model is LATE.
//
// Usage: node scripts/probe_residual_structure.mjs
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const DEF_FROM = '2022-01-01', DEF_TO = '2026-12-09';
const FIT_FROM = '2022-01-01', FIT_TO = '2026-12-09';
const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const all = db.prepare(
  `select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily' and date >= ? and date <= ?
    order by city_key,date`
).all(DEF_FROM, DEF_TO);

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const rmse = (a) => Math.sqrt(mean(a.map((x) => x * x)));

// ---- identical to eras_v2 -------------------------------------------------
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

function buildTable(horizon) {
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
      if (!e) continue;
      if (!byEra.has(e.id)) byEra.set(e.id, []);
      byEra.get(e.id).push(r);
    }
    const fits = {};
    for (const [id, l] of byEra) {
      if (l.length < 5) continue;
      const lon = median(l.map((r) => lonFromDhuhr(r, tzByDate.get(r.date))));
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
    table.push({ city, refLon: ref.lon, refLat: ref.lat, offs, rs: allRows });
  }
  return table;
}

// ---- residual collection: same solve as eras_v2.score() -------------------
function residuals(c, horizon, latBias) {
  const out = [];
  for (const r of c.rs) {
    if (r.date < DEF_FROM || r.date > DEF_TO) continue;
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const e = eraOf(r.date);
    const o = e ? c.offs[e.id] : null;
    if (!o) continue;
    const lon = c.refLon + o.dmin / 4;
    const lat = c.refLat + o.dlat + latBias;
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
      const v = model[k];
      if (!Number.isFinite(v)) continue;
      out.push({ k, date: r.date, city: c.city, tz, model: v, res: v - parseHM(r[k]) });
    }
  }
  return out;
}

const TIERS = [
  { name: 'physical', horizon: -0.833, bias: 0, note: 'horizon -0.833, lat bias 0' },
  { name: 'fitted', horizon: -0.845, bias: 0.020, note: 'horizon -0.845, lat bias +0.020' },
];

const pad = (x, w = 8) => x.toFixed(4).padStart(w);

for (const tier of TIERS) {
  const table = buildTable(tier.horizon);
  const rows = table.flatMap((c) => residuals(c, tier.horizon, tier.bias));

  console.log(`\n${'='.repeat(78)}`);
  console.log(`TIER ${tier.name} — ${tier.note}`);
  console.log(`${'='.repeat(78)}`);
  console.log(`cities ${table.length}   values ${rows.length}   window ${DEF_FROM}..${DEF_TO}`);
  console.log('\n=== residual by prayer (minutes, model - published) ===');
  console.log('prayer   n        mean     median   |mean|   rmse     sd');
  for (const k of K) {
    const a = rows.filter((r) => r.k === k).map((r) => r.res);
    const mu = mean(a);
    const sdv = Math.sqrt(mean(a.map((x) => (x - mu) ** 2)));
    console.log(
      `  ${k.padEnd(8)} ${String(a.length).padStart(6)}  ${pad(mu)}  ${pad(median(a))}  ` +
      `${pad(Math.abs(mu))}  ${pad(rmse(a))}  ${pad(sdv)}`
    );
  }

  const absAll = rows.map((r) => Math.abs(r.res));
  console.log('\n  share of residuals within a tolerance');
  for (const thr of [0.05, 0.1, 0.25, 0.5]) {
    console.log(`    |e| <= ${String(thr).padEnd(4)} min: ${((absAll.filter((x) => x <= thr).length / absAll.length) * 100).toFixed(2)}%`);
  }

  console.log('\n=== mean residual by month (minutes) ===');
  console.log('month      fajr   sunrise   dhuhr     asr  maghrib    isha       all');
  const byMonth = new Map();
  for (const r of rows) {
    const mk = r.date.slice(0, 7);
    if (!byMonth.has(mk)) byMonth.set(mk, new Map());
    const m2 = byMonth.get(mk);
    if (!m2.has(r.k)) m2.set(r.k, []);
    m2.get(r.k).push(r.res);
  }
  for (const mk of [...byMonth.keys()].sort()) {
    const m2 = byMonth.get(mk);
    const cells = K.map((k) => (m2.has(k) ? pad(mean(m2.get(k)), 8) : '       -'));
    const allM = mean([...m2.values()].flat());
    console.log(`${mk}  ${cells.join('')}  ${pad(allM, 8)}`);
  }

  // local clock hour, binned on the PUBLISHED minute so the binning is not
  // model-derived (a model-derived bin would correlate with the residual)
  console.log('\n=== mean residual by local clock hour of the event ===');
  console.log('hour   n      fajr   sunrise   dhuhr     asr  maghrib    isha');
  const published = new Map();
  for (const r of all) published.set(`${r.city_key}|${r.date}`, r);
  const bins = new Map();
  for (const r of rows) {
    const p = published.get(`${r.city}|${r.date}`);
    if (!p) continue;
    const hh = Math.floor(parseHM(p[r.k]) / 60);
    if (!bins.has(hh)) bins.set(hh, new Map());
    const b = bins.get(hh);
    if (!b.has(r.k)) b.set(r.k, []);
    b.get(r.k).push(r.res);
  }
  for (const hh of [...bins.keys()].sort((a, b) => a - b)) {
    const b = bins.get(hh);
    const cells = K.map((k) => (b.has(k) && b.get(k).length >= 20 ? pad(mean(b.get(k)), 8) : '       -'));
    const n = [...b.values()].reduce((s, x) => s + x.length, 0);
    console.log(`${String(hh).padStart(4)}  ${String(n).padStart(6)}  ${cells.join('')}`);
  }

  // DST split, from the recovered tz
  console.log('\n=== mean residual by DST status ===');
  for (const tz of [2, 3]) {
    const sub = rows.filter((r) => r.tz === tz);
    if (!sub.length) continue;
    const parts = K.map((k) => {
      const a = sub.filter((r) => r.k === k).map((r) => r.res);
      return a.length ? `${k} ${pad(mean(a), 8)}` : '';
    }).filter(Boolean);
    console.log(`  UTC+${tz}  n ${String(sub.length).padStart(6)}   ${parts.join('  ')}`);
  }

  // outliers first: the RMSE of isha above is dominated by a tail, and a tail
  // has to be identified before any mean is interpreted
  console.log('\n=== residual tail (|e| thresholds) ===');
  console.log('prayer   |e|>1     |e|>2     |e|>5    max|e|   share>5');
  for (const k of K) {
    const a = rows.filter((r) => r.k === k).map((r) => Math.abs(r.res));
    const mx = Math.max(...a);
    console.log(
      `  ${k.padEnd(8)} ${String(a.filter((x) => x > 1).length).padStart(7)} ` +
      `${String(a.filter((x) => x > 2).length).padStart(7)} ` +
      `${String(a.filter((x) => x > 5).length).padStart(7)} ` +
      `${pad(mx).padStart(9)}  ${(a.filter((x) => x > 5).length / a.length * 100).toFixed(3)}%`
    );
  }
  // RMSE with |e| > 2 min dropped, to separate method from tail
  console.log('\n  RMSE excluding |e| > 2 min');
  const FLOOR = 1 / Math.sqrt(12); // 0.2887 min: uniform residual on a whole-minute grid
  console.log(`    reference: a model with no error at all, rounded to the nearest`);
  console.log(`    published minute, has RMSE = 1/sqrt(12) = ${FLOOR.toFixed(4)} min`);
  for (const k of K) {
    const a = rows.filter((r) => r.k === k && Math.abs(r.res) <= 2).map((r) => r.res);
    const r2 = rmse(a);
    const excess = Math.sqrt(Math.max(0, r2 ** 2 - FLOOR ** 2));
    console.log(
      `    ${k.padEnd(8)} n ${String(a.length).padStart(6)}  mean ${pad(mean(a))}  ` +
      `rmse ${pad(r2)}  excess over floor ${pad(excess)}`
    );
  }
  const biggest = [...rows].sort((a, b) => Math.abs(b.res) - Math.abs(a.res)).slice(0, 12);
  console.log('\n  twelve largest residuals (city by fitted lat/lon — ASCII only)');
  for (const r of biggest) {
    const c = table.find((x) => x.city === r.city);
    console.log(
      `    ${r.date} ${r.k.padEnd(8)} e ${pad(r.res, 9)}  ` +
      `lat ${c.refLat.toFixed(3)} lon ${c.refLon.toFixed(3)}  tz ${r.tz}`
    );
  }

  // seasonal structure: the review's highest-value lead (§12.10) says a single
  // national day-of-year term on the two twilight angles buys ~4.5 points. If
  // that is true, the residual of the SHIPPED model must carry a first harmonic
  // in day of year. Fit it here and convert to an equivalent angle drift.
  console.log('\n=== day-of-year harmonics in the national mean residual ===');
  console.log('prayer   harm  amplitude(min)   amplitude(deg)   R2');
  const doy = (date) => {
    const [y, m, d] = ymd(date);
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  };
  // national mean residual per date, per prayer
  const dailyMean = new Map();
  for (const r of rows) {
    const key = `${r.k}|${r.date}`;
    if (!dailyMean.has(key)) dailyMean.set(key, []);
    dailyMean.get(key).push(r.res);
  }
  // sensitivity of each twilight time to its angle, minutes per degree,
  // measured on a subsample so the run stays short
  const sens = new Map();
  for (const k of ['fajr', 'isha']) {
    const vals = [];
    for (const c of table.slice(0, 20)) {
      for (const r of c.rs.filter((x) => x.date >= DEF_FROM && x.date <= DEF_TO).slice(0, 60)) {
        const [y, m, d] = ymd(r.date);
        const tz = tzByDate.get(r.date);
        const e = eraOf(r.date);
        const o = e ? c.offs[e.id] : null;
        if (!o) continue;
        const lon = c.refLon + o.dmin / 4;
        const lat = c.refLat + o.dlat + tier.bias;
        const noon = solarNoonMin(y, m, d, lon, tz);
        const dNoon = declAt(y, m, d, 720, tz);
        const T = (t) => 720 + 60 * tz - 4 * lon - sunAt(y, m, d, t, tz).eqtime;
        const deg0 = k === 'fajr' ? -19.5 : -17.5;
        const solveAt = (deg) => {
          const after = k === 'isha';
          let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
          if (!Number.isFinite(t)) return NaN;
          for (let i = 0; i < 7; i++) {
            const s = sunAt(y, m, d, t, tz);
            const nxt = after ? T(t) + Hfun(deg, lat, s.decl) : T(t) - Hfun(deg, lat, s.decl);
            if (!Number.isFinite(nxt)) return NaN;
            if (Math.abs(nxt - t) < 1e-8) { t = nxt; break; }
            t = nxt;
          }
          return t;
        };
        const a0 = solveAt(deg0), a1 = solveAt(deg0 + 0.1);
        if (Number.isFinite(a0) && Number.isFinite(a1)) vals.push((a1 - a0) / 0.1);
      }
    }
    sens.set(k, median(vals));
  }
  console.log(`  sensitivity (median, min per degree): fajr ${sens.get('fajr').toFixed(3)}  isha ${sens.get('isha').toFixed(3)}`);

  for (const k of K) {
      const xs = [];
      const ys = [];
      for (const [key, a] of dailyMean) {
        const [kk, date] = key.split('|');
        if (kk !== k) continue;
        xs.push(doy(date));
        ys.push(mean(a));
      }
      const n = xs.length;
      const mu = mean(ys);
      for (const h of [1, 2, 3]) {
        const c1 = xs.map((d) => Math.sin((2 * Math.PI * h * d) / 365.25));
        const c2 = xs.map((d) => Math.cos((2 * Math.PI * h * d) / 365.25));
        // least squares with intercept
        let s11 = n, s12 = c1.reduce((s, x) => s + x, 0), s13 = c2.reduce((s, x) => s + x, 0);
        let s22 = c1.reduce((s, x) => s + x * x, 0), s23 = c1.reduce((s, x, i) => s + x * c2[i], 0);
        let s33 = c2.reduce((s, x) => s + x * x, 0);
        let b1 = ys.reduce((s, y) => s + y, 0), b2 = ys.reduce((s, y, i) => s + y * c1[i], 0),
            b3 = ys.reduce((s, y, i) => s + y * c2[i], 0);
        // Gaussian elimination, 3x3
        const M = [[s11, s12, s13, b1], [s12, s22, s23, b2], [s13, s23, s33, b3]];
        for (let i = 0; i < 3; i++) {
          let p = i;
          for (let j = i + 1; j < 3; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
          [M[i], M[p]] = [M[p], M[i]];
          const piv = M[i][i];
          if (!piv) { M[i][i] = NaN; continue; }
          for (let j = i; j < 4; j++) M[i][j] /= piv;
          for (let r2 = 0; r2 < 3; r2++) {
            if (r2 === i) continue;
            const f = M[r2][i];
            if (!f) continue;
            for (let j = i; j < 4; j++) M[r2][j] -= f * M[i][j];
          }
        }
        const [a0, aS, aC] = [M[0][3], M[1][3], M[2][3]];
        const amp = Math.sqrt(aS * aS + aC * aC);
        let ss = 0, sst = 0;
        for (let i = 0; i < n; i++) {
          const fit = a0 + aS * c1[i] + aC * c2[i];
          ss += (ys[i] - fit) ** 2;
          sst += (ys[i] - mu) ** 2;
        }
        const r2v = sst ? 1 - ss / sst : 0;
        const sensK = sens.get(k);
        const ampDeg = sensK ? amp / Math.abs(sensK) : NaN;
        if (h === 1) {
          console.log(
            `  ${k.padEnd(8)} h${h}    ${pad(amp, 10)}       ` +
            `${Number.isFinite(ampDeg) ? pad(ampDeg, 10) : '     n/a '}   ${r2v.toFixed(4)}`
          );
        } else {
          console.log(`  ${''.padEnd(8)} h${h}    ${pad(amp, 10)}       ${'—'.padStart(10)}   ${r2v.toFixed(4)}`);
        }
      }
  }

  // The tail is discrete, not Gaussian: residual mass at ~60 and ~600 minutes
  // is a transcription fault in the published table, not model error.
  console.log('\n=== tail decomposition (|e| > 5 min) ===');
  const tail = rows.filter((r) => Math.abs(r.res) > 5);
  console.log(`  |e| > 5 min total: ${tail.length} (${(tail.length / rows.length * 100).toFixed(3)}% of values)`);
  const tailByDate = new Map();
  for (const r of tail) {
    const key = `${r.date}|${r.k}`;
    if (!tailByDate.has(key)) tailByDate.set(key, []);
    tailByDate.get(key).push(r);
  }
  const topDates = [...tailByDate.entries()]
    .map(([k, a]) => ({ k, n: a.length, res: median(a.map((r) => r.res)) }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 10);
  console.log('  date + prayer carrying the most tail rows (n, median e)');
  for (const d of topDates) console.log(`    ${d.k}  n ${String(d.n).padStart(4)}  median e ${pad(d.res)}`);
  // one bad row poisons its whole city-day only if the fit absorbed it; a
  // residual of exactly one hour means the published clock and the model's
  // clock disagree about DST, which is a calendar fault, not a solar one
  const hourShift = tail.filter((r) => Math.abs(Math.abs(r.res) - 60) < 2);
  console.log(`  of which |e| within 2 min of exactly 60: ${hourShift.length} ` +
    `(${new Set(hourShift.map((r) => r.date)).size} distinct dates)`);

  // per-city
  const byCity = new Map();
  for (const r of rows) {
    if (!byCity.has(r.city)) byCity.set(r.city, []);
    byCity.get(r.city).push(r.res);
  }
  const cityStats = [...byCity.entries()]
    .map(([city, a]) => ({ city, mean: mean(a), n: a.length, rmse: rmse(a) }))
    .sort((a, b) => Math.abs(b.mean) - Math.abs(a.mean));
  // city names are Arabic; PowerShell stdout mangles them, so identify by
  // fitted coordinates — which is also the only identifier that matters here
  const coords = new Map(table.map((c) => [c.city, c]));
  console.log('\n=== top 10 cities by |mean residual| (identified by fit) ===');
  for (const c of cityStats.slice(0, 10)) {
    const t = coords.get(c.city);
    console.log(
      `  mean ${pad(c.mean, 8)}  rmse ${pad(c.rmse, 8)}  n ${String(c.n).padStart(6)}  ` +
      `lat ${t.refLat.toFixed(3)} lon ${t.refLon.toFixed(3)}`
    );
  }
  console.log(`  cities with |mean| > 0.10 min: ${cityStats.filter((c) => Math.abs(c.mean) > 0.1).length} / ${cityStats.length}`);
}
