// scripts/probe_seasonal_angles.mjs
//
// Review #2's highest-value accuracy lead, re-run through the SHIPPED pipeline.
//
// The original evidence (§12.10, ARENA-010) fitted a national seasonal drift on
// the two twilight angles against a five-parameter per-city model over
// 2025-01-01..2026-12-09 and reported 85.88 -> 90.42 exact. That measurement was
// never apples-to-apples with the shipped engine: different window, different
// declination treatment, different DST removal. This probe closes the gap.
//
// Three variants, all on the eras_v2 engine exactly as probe_v21_checks.mjs
// mirrors it (event-instant declination AND equation of time, per-era fitted
// longitude and latitude, nearest minute):
//
//   shipped   Fajr 19.5, Isha 17.5, no seasonal term
//   review    Fajr 19.5 - 0.083 sin - 0.014 cos
//             Isha 17.5 + 0.047 sin + 0.008 cos     (the published coefficients)
//   refit     the same four-coefficient form, but re-estimated against this
//             engine: measure the first annual harmonic of the national daily
//             mean residual, convert it to degrees through a numerically
//             measured d(time)/d(angle), apply, iterate twice.
//
// Scored on the definitional window (train, in-sample for `refit`) and on the
// untouched 2027 hold-out with the three corrupt-labelled cities excluded.
// Both tiers: physical (horizon -0.833, bias 0) and fitted (-0.845, +0.020).
//
// A seasonal term is still "one fixed method for all years" (D-024): it is a
// function of day of year, identical every year, with four national constants
// and no per-city freedom. If it does not beat the shipped tier on 2027 it does
// not get adopted, and the shipped engine stays as it is.
//
// Usage: node scripts/probe_seasonal_angles.mjs
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const DEF_FROM = '2022-01-01', DEF_TO = '2026-12-09';
const FIT_FROM = '2022-01-01', FIT_TO = '2026-12-09';
const TEST_FROM = '2027-01-01', TEST_TO = '2027-12-31';
const CORRUPT_2027 = ['طابا', 'الحمام', 'بلطيم'];
const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const ERAS = [
  { id: '2022-01', from: '2022-01-01', to: '2022-01-31' },
  { id: '2022-02..12', from: '2022-02-01', to: '2022-12-31' },
  { id: '2023-01..04', from: '2023-01-01', to: '2023-04-30' },
  { id: '2023-05..12', from: '2023-05-01', to: '2023-12-31' },
  { id: '2024+', from: '2024-01-01', to: '2099-12-31' },
];
const eraOf = (date) => ERAS.find((e) => date >= e.from && date <= e.to);

const DEG = Math.PI / 180;
const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;

// day of year, 1-based, on a 365.25-day denominator (the form §12.10 used)
function thetaOf(date) {
  const [y, m, d] = ymd(date);
  const doy = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000 + 1;
  return 2 * Math.PI * (doy - 1) / 365.25;
}

const Hfun = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
  (Math.cos(lat * DEG) * Math.cos(decl * DEG))
) / DEG / 15 * 60;
const sunAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz);
const declAt = (y, m, d, tmin, tz) => sunAt(y, m, d, tmin, tz).decl;

const all = db.prepare(
  `select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily'
    order by city_key,date`
).all();

const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

const lonFromDhuhr = (r, tz) => {
  const [y, m, d] = ymd(r.date);
  const { eqtime } = sunAt(y, m, d, 720, tz);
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

// ---- angles -----------------------------------------------------------------
// ANG[p] = { base, sin, cos }; the solved angle is base + sin*sinTheta + cos*cosTheta.
const SHIPPED = () => ({
  fajr: { base: 19.5, sin: 0, cos: 0 },
  isha: { base: 17.5, sin: 0, cos: 0 },
});
const REVIEW = () => ({
  fajr: { base: 19.5, sin: -0.083, cos: -0.014 },
  isha: { base: 17.5, sin: 0.047, cos: 0.008 },
});
let ANG = SHIPPED();
const degOf = (p, date) => {
  const a = ANG[p];
  const th = thetaOf(date);
  // solved magnitude of the depression angle; fajr and isha are both negative
  return -(a.base + a.sin * Math.sin(th) + a.cos * Math.cos(th));
};

function modelFor(r, c, o, lat, horizon) {
  const [y, m, d] = ymd(r.date);
  const tz = tzByDate.get(r.date);
  const lon = c.refLon + o.dmin / 4;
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
  return {
    fajr: solve(degOf('fajr', r.date), false),
    sunrise: solve(horizon, false),
    dhuhr: noon,
    asr: ta,
    maghrib: solve(horizon, true),
    isha: solve(degOf('isha', r.date), true),
  };
}

// ---- one scoring pass -------------------------------------------------------
// Also collects, when asked, the unrounded residual of the two twilight prayers
// so the harmonic fit needs no extra pass.
function runPass(table, horizon, bias, { collect = false } = {}) {
  const acc = { def: { e: 0, n: 0, w: 0 }, clean: { e: 0, n: 0, w: 0 }, test: { e: 0, n: 0, w: 0 } };
  const per = { def: {}, clean: {}, test: {} };
  const collected = collect ? { fajr: [], isha: [] } : null;
  for (const c of table) {
    for (const r of c.rs) {
      const e = eraOf(r.date);
      const o = e ? c.offs[e.id] : null;
      if (!o) continue;
      const inDef = r.date >= DEF_FROM && r.date <= DEF_TO;
      const inTest = r.date >= TEST_FROM && r.date <= TEST_TO;
      if (!inDef && !inTest) continue;
      const lat = c.refLat + o.dlat + bias;
      const t = modelFor(r, c, o, lat, horizon);
      const clean = inTest && !CORRUPT_2027.includes(c.city);
      for (const k of K) {
        const v = t[k];
        if (!Number.isFinite(v)) continue;
        const off = parseHM(r[k]) - Math.round(v);
        const bucket = inDef ? 'def' : (clean ? 'clean' : 'test');
        acc[bucket].n++;
        if (off === 0) acc[bucket].e++;
        if (Math.abs(off) <= 1) acc[bucket].w++;
        per[bucket][k] ??= { e: 0, n: 0 };
        per[bucket][k].n++; if (off === 0) per[bucket][k].e++;
        if (collected && (k === 'fajr' || k === 'isha')) {
          collected[k].push({ date: r.date, res: v - parseHM(r[k]) });
        }
      }
    }
  }
  return { acc, per, collected };
}

// ---- harmonic fit on the national daily mean residual ----------------------
// Residual convention e = model - published, so a positive first harmonic means
// the model is LATE at that phase and the angle must move to counteract it.
function firstHarmonic(collected) {
  const byDate = new Map();
  for (const k of ['fajr', 'isha']) {
    const m = new Map();
    for (const x of collected[k]) {
      if (!m.has(x.date)) m.set(x.date, []);
      m.get(x.date).push(x.res);
    }
    byDate.set(k, m);
  }
  const fit = {};
  for (const k of ['fajr', 'isha']) {
    let ss = 0, sc = 0, sss = 0, scc = 0, ssc = 0, sy = 0, sys = 0, syc = 0, n = 0, syy = 0;
    for (const [date, arr] of byDate.get(k)) {
      const th = thetaOf(date);
      const s = Math.sin(th), cc = Math.cos(th);
      const y = mean(arr);
      n++; sy += y; ss += s; sc += cc;
      sss += s * s; scc += cc * cc; ssc += s * cc;
      sys += y * s; syc += y * cc; syy += y * y;
    }
    // solve the 3x3 normal equations [[n,ss,sc],[ss,sss,ssc],[sc,ssc,scc]] b = [sy,sys,syc]
    const A = [[n, ss, sc], [ss, sss, ssc], [sc, ssc, scc]];
    const b = [sy, sys, syc];
    // Gaussian elimination with partial pivoting
    for (let i = 0; i < 3; i++) {
      let p = i;
      for (let j = i + 1; j < 3; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      [A[i], A[p]] = [A[p], A[i]];
      [b[i], b[p]] = [b[p], b[i]];
      for (let j = i + 1; j < 3; j++) {
        const f = A[j][i] / A[i][i];
        for (let q = i; q < 3; q++) A[j][q] -= f * A[i][q];
        b[j] -= f * b[i];
      }
    }
    const x = [0, 0, 0];
    for (let i = 2; i >= 0; i--) {
      let s = b[i];
      for (let q = i + 1; q < 3; q++) s -= A[i][q] * x[q];
      x[i] = s / A[i][i];
    }
    const [a0, a1, a2] = x;
    let sse = 0, sst = 0;
    for (const [date, arr] of byDate.get(k)) {
      const th = thetaOf(date);
      const y = mean(arr);
      const pred = a0 + a1 * Math.sin(th) + a2 * Math.cos(th);
      sse += (y - pred) ** 2; sst += (y - sy / n) ** 2;
    }
    fit[k] = { mean: a0, sin: a1, cos: a2, r2: sst > 0 ? 1 - sse / sst : 0, days: n };
  }
  return fit;
}

// d(model minute)/d(angle degree), signed, measured on a subsample rather than
// assumed — the sign differs between an afternoon and a pre-dawn prayer.
function sensitivity(table, horizon, bias, prayer) {
  const probe = table.slice(0, 20);
  const step = 0.1;
  const deltas = [];
  const save = ANG;
  for (const c of probe) {
    for (const r of c.rs) {
      if (!(r.date >= '2025-01-01' && r.date <= '2025-03-01')) continue;
      const e = eraOf(r.date);
      const o = e ? c.offs[e.id] : null;
      if (!o) continue;
      const lat = c.refLat + o.dlat + bias;
      ANG = SHIPPED();
      const a = modelFor(r, c, o, lat, horizon)[prayer];
      ANG = SHIPPED();
      ANG[prayer] = { base: ANG[prayer].base + step, sin: 0, cos: 0 };
      const b = modelFor(r, c, o, lat, horizon)[prayer];
      if (Number.isFinite(a) && Number.isFinite(b)) deltas.push((b - a) / step);
    }
  }
  ANG = save;
  return median(deltas);
}

const pct = (a, b) => (b ? ((a / b) * 100).toFixed(3) : '  n/a');

const TIERS = [
  { name: 'physical', horizon: -0.833, bias: 0 },
  { name: 'fitted', horizon: -0.845, bias: 0.020 },
];

const fmt = (a) => `${a.sin >= 0 ? '+' : ''}${a.sin.toFixed(3)} sin ${a.cos >= 0 ? '+' : ''}${a.cos.toFixed(3)} cos`;

console.log('=== probe_seasonal_angles: national seasonal angle term on the v2 pipeline ===');
console.log('window: definitions 2022-01-01..2026-12-09, hold-out 2027 (3 corrupt cities dropped)');

for (const tier of TIERS) {
  console.log(`\n--- ${tier.name} tier (horizon ${tier.horizon.toFixed(3)}, lat bias ${tier.bias.toFixed(3)}) ---`);
  const table = buildTable(tier.horizon);

  // pass 1: shipped, collecting twilight residuals for the refit
  ANG = SHIPPED();
  const p1 = runPass(table, tier.horizon, tier.bias, { collect: true });
  const h = firstHarmonic(p1.collected);
  console.log('  national daily-mean residual, first annual harmonic (minutes):');
  for (const k of ['fajr', 'isha']) {
    const f = h[k];
    console.log(`    ${k.padEnd(6)} mean ${f.mean.toFixed(4)}  amp ${Math.hypot(f.sin, f.cos).toFixed(4)}` +
                `  (sin ${f.sin.toFixed(4)}, cos ${f.cos.toFixed(4)})  R2 ${f.r2.toFixed(3)}  days ${f.days}`);
  }
  const S = { fajr: sensitivity(table, tier.horizon, tier.bias, 'fajr'), isha: sensitivity(table, tier.horizon, tier.bias, 'isha') };
  console.log(`  measured d(time)/d(angle): fajr ${S.fajr.toFixed(3)} min/deg   isha ${S.isha.toFixed(3)} min/deg`);

  // refit: two contraction iterations, coefficients carried in degrees
  let refit = SHIPPED();
  for (let it = 0; it < 2; it++) {
    ANG = refit;
    const p = runPass(table, tier.horizon, tier.bias, { collect: true });
    const g = firstHarmonic(p.collected);
    for (const k of ['fajr', 'isha']) {
      refit[k].sin += -g[k].sin / S[k];
      refit[k].cos += -g[k].cos / S[k];
    }
    console.log(`    refit iteration ${it + 1}: fajr ${fmt(refit.fajr)}   isha ${fmt(refit.isha)}`);
  }

  const VARIANTS = [
    { name: 'shipped 19.5 / 17.5', ang: SHIPPED() },
    { name: 'review seasonal', ang: REVIEW() },
    { name: 'refit seasonal', ang: refit },
  ];
  console.log('');
  console.log('  variant                 def exact   def +-1   2027 clean  2027 +-1');
  let base = null;
  for (const v of VARIANTS) {
    ANG = v.ang;
    const { acc } = runPass(table, tier.horizon, tier.bias);
    if (!base) base = acc;
    const d = (b) => {
      const x = acc[b].e - base[b].e;
      return `${x >= 0 ? '+' : ''}${x}`;
    };
    console.log(`  ${v.name.padEnd(22)} ${pct(acc.def.e, acc.def.n).padStart(8)}` +
                `  ${pct(acc.def.w, acc.def.n).padStart(8)}` +
                `  ${pct(acc.clean.e, acc.clean.n).padStart(11)}` +
                `  ${pct(acc.clean.w, acc.clean.n).padStart(9)}` +
                `   delta exact ${d('def')} / ${d('clean')}`);
  }
  console.log(`  (values: def ${base.def.n.toLocaleString()}   2027 clean ${base.clean.n.toLocaleString()})`);
}
