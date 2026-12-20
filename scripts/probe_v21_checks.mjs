// scripts/probe_v21_checks.mjs
//
// Three objections raised in an external review of v2, measured instead of
// argued. None of them is a disagreement about the method; each is the
// question "does this line change a rounded minute?"
//
//   (a) Dhuhr is assigned solarNoonMin(..., hour = 12), i.e. the equation of
//       time is read at 12:00 local rather than solved at the true transit.
//       Variant: fixed-point the transit, t = 720 + 60tz - 4lon - EoT(t).
//   (b) sunPos() consumes its hour as UT with no TT correction. Delta T is
//       ~69 s across 2022..2027. Variant: add dT/3600 h to every ephemeris call.
//   (c) Hfun() calls Math.acos on an unclamped argument; |x| > 1 returns NaN.
//       Measured: count of out-of-domain evaluations, and of non-finite times.
//
// Reports, for the fitted tier and the physical tier: exact / within-1 on the
// definitional window and on held-out 2027, plus how many published values
// changed their rounded minute. A variant that changes nothing is not a defect
// to fix; a variant that changes something is a candidate for v2.1.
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

// ---- variant switches ----------------------------------------------------
let D_TT = 0;        // hours, added to every ephemeris instant
let D_TRANSIT = false; // solve Dhuhr as a true transit
let acosOut = 0;     // evaluations with |arg| > 1
let nonFinite = 0;   // prayer times that failed to converge to a finite value
let maxIterHit = 0;  // solvers that exhausted 7 iterations without 1e-8

const HfunRaw = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
  (Math.cos(lat * DEG) * Math.cos(decl * DEG))
) / DEG / 15 * 60;
const Hfun = (deg, lat, decl) => {
  const x = (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
            (Math.cos(lat * DEG) * Math.cos(decl * DEG));
  if (x < -1 || x > 1) acosOut++;
  if (!Number.isFinite(x)) { nonFinite++; return NaN; }
  return Math.acos(Math.max(-1, Math.min(1, x))) / DEG / 15 * 60;
};

// solar(), with the optional TT offset applied at the only place it can be:
// the instant handed to the ephemeris.
const sunAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24 + D_TT, tz);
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

// Returns, per prayer, the rounded model minute so variants can be compared
// value by value rather than only as aggregate percentages.
function modelFor(r, c, o, lat, horizon) {
  const [y, m, d] = ymd(r.date);
  const tz = tzByDate.get(r.date);
  const lon = c.refLon + o.dmin / 4;
  const noon = solarNoonMin(y, m, d, lon, tz);
  const dNoon = declAt(y, m, d, 720, tz);
  const T = (t) => 720 + 60 * tz - 4 * lon - sunAt(y, m, d, t, tz).eqtime;
  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
    if (!Number.isFinite(t)) { nonFinite++; return NaN; }
    for (let k = 0; k < 7; k++) {
      const s = sunAt(y, m, d, t, tz);
      const nxt = after ? T(t) + Hfun(deg, lat, s.decl) : T(t) - Hfun(deg, lat, s.decl);
      if (!Number.isFinite(nxt)) { nonFinite++; return NaN; }
      if (Math.abs(nxt - t) < 1e-8) { t = nxt; break; }
      if (k === 6) maxIterHit++;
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
  // Dhuhr: the shipped assignment, or a true transit fixed point.
  let dhuhr = noon;
  if (D_TRANSIT) {
    for (let k = 0; k < 4; k++) {
      const nxt = 720 + 60 * tz - 4 * lon - sunAt(y, m, d, dhuhr, tz).eqtime;
      if (Math.abs(nxt - dhuhr) < 1e-9) { dhuhr = nxt; break; }
      dhuhr = nxt;
    }
  }
  return {
    fajr: solve(-19.5, false), sunrise: solve(horizon, false), dhuhr,
    asr: ta, maghrib: solve(horizon, true), isha: solve(-17.5, true),
  };
}

const pct = (a, b) => ((a / b) * 100).toFixed(3);

function runTier(horizon, bias) {
  const table = buildTable(horizon);
  const acc = { def: { e: 0, n: 0, w: 0 }, test: { e: 0, n: 0, w: 0 }, clean: { e: 0, n: 0, w: 0 } };
  const per = { def: {}, test: {}, clean: {} };
  for (const c of table) {
    const o2024 = c.offs['2024+'] ?? c.offs['2023-05..12'];
    for (const r of c.rs) {
      const e = eraOf(r.date);
      const o = e ? c.offs[e.id] : null;
      if (!o) continue;
      const lat = c.refLat + o.dlat + bias;
      const t = modelFor(r, c, o, lat, horizon);
      const inDef = r.date >= DEF_FROM && r.date <= DEF_TO;
      const inTest = r.date >= TEST_FROM && r.date <= TEST_TO;
      if (!inDef && !inTest) continue;
      const clean = inTest && !CORRUPT_2027.includes(c.city);
      for (const k of Object.keys(t)) {
        const off = parseHM(r[k]) - Math.round(t[k]);
        const bucket = inDef ? 'def' : (clean ? 'clean' : 'test');
        acc[bucket].n++; if (off === 0) acc[bucket].e++; if (Math.abs(off) <= 1) acc[bucket].w++;
        per[bucket][k] ??= { e: 0, n: 0 };
        per[bucket][k].n++; if (off === 0) per[bucket][k].e++;
      }
    }
  }
  return { acc, per };
}

const TIERS = [
  { name: 'physical', horizon: -0.833, bias: 0 },
  { name: 'fitted', horizon: -0.845, bias: 0.020 },
];

const VARIANTS = [
  { name: 'shipped', tt: 0, transit: false },
  { name: 'dhuhr=transit', tt: 0, transit: true },
  { name: 'TT (+69 s)', tt: 69 / 3600, transit: false },
];

console.log('=== probe_v21_checks — do the three review points change a rounded minute? ===');
console.log('');
for (const tier of TIERS) {
  console.log(`--- ${tier.name} tier (horizon ${tier.horizon.toFixed(3)}, bias ${tier.bias.toFixed(3)}) ---`);
  let base = null;
  for (const v of VARIANTS) {
    D_TT = v.tt; D_TRANSIT = v.transit;
    const { acc, per } = runTier(tier.horizon, tier.bias);
    const cell = (b) => `${pct(acc[b].e, acc[b].n)} / ${pct(acc[b].w, acc[b].n)}`;
    if (!base) base = acc;
    const drift = (b) => {
      const d = acc[b].e - base[b].e;
      return `${d >= 0 ? '+' : ''}${d}`;
    };
    console.log(`  ${v.name.padEnd(16)} def ${cell('def').padStart(17)}` +
                `   2027clean ${cell('clean').padStart(17)}` +
                `   delta exact def ${drift('def').padStart(6)}  clean ${drift('clean').padStart(6)}`);
    if (v.name === 'shipped') {
      for (const k of ['dhuhr', 'fajr', 'asr', 'isha']) {
        console.log(`      ${k.padEnd(8)} def ${per.def[k].e}/${per.def[k].n}` +
                    `  2027clean ${per.clean[k].e}/${per.clean[k].n}`);
      }
    }
  }
  console.log('');
}
console.log(`acos out of domain: ${acosOut}   non-finite times: ${nonFinite}   solver hit 7-iter cap: ${maxIterHit}`);
