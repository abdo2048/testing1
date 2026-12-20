// scripts/probe_refine_wide.mjs
//
// Follow-up to probe_refine_holdout.mjs, which found 66 of 78 cities refining to
// the +-0.012 deg edge of the search box. An optimum pinned to the boundary is
// not an optimum: it means the useful region was clipped. If the coordinates
// settled on the boundary because the true coordinates are further out, the
// held-out gain (93.898 -> 95.483) is an underestimate and the box must be
// widened. If instead the optimum is genuinely wide and flat, the gain is an
// artefact of a clipped search and must not be trusted.
//
// Two-stage search, both stages ranked on the FIT half only:
//   coarse  +-0.050 deg, step 0.010
//   fine    +-0.010 deg around the coarse winner, step 0.001
// Then scored on the held-out half, exactly as before.
//
// Also reports how many cities remain on the *coarse* stage boundary, which is
// the question the previous probe could not answer.
//
// Usage: node scripts/probe_refine_wide.mjs [--horizon -0.845] [--stride 2]
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const HORIZON = Number(opt('--horizon', '-0.845'));
const STRIDE = Number(opt('--stride', '2'));

const FIT_FROM = '2024-01-01', FIT_TO = '2025-06-30';
const HOLD_FROM = '2025-07-01', HOLD_TO = '2026-12-09';

const all = db.prepare(
  `select date,city_key,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations where provider='esa_daily' order by city_key,date`
).all();

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة') continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}

const DEG = Math.PI / 180;
const Hfun = (deg, lat, decl) => {
  const c = (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
            (Math.cos(lat * DEG) * Math.cos(decl * DEG));
  if (c < -1 || c > 1) return NaN;
  return Math.acos(c) / DEG / 15 * 60;
};
const sunAt = (y, m, d, tmin, tz) => solar(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz);
const lonFromDhuhr = (r, tz) => {
  const [y, m, d] = ymd(r.date);
  return (720 + 60 * tz - solar(y, m, d, 12, tz).eqtime - parseHM(r.dhuhr)) / 4;
};

function fitLat(rs, lon) {
  const lats = [];
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const rise = parseHM(r.sunrise), set = parseHM(r.maghrib);
    const noon = solarNoonMin(y, m, d, lon, tz);
    let dRise = sunAt(y, m, d, rise, tz).decl;
    let dSet = sunAt(y, m, d, set, tz).decl;
    let lat = null;
    for (let k = 0; k < 6; k++) {
      lat = latFromDayLength(set - rise, (dRise + dSet) / 2);
      if (!lat || lat < 15 || lat > 35) break;
      dRise = sunAt(y, m, d, noon - Hfun(HORIZON, lat, dRise), tz).decl;
      dSet = sunAt(y, m, d, noon + Hfun(HORIZON, lat, dSet), tz).decl;
    }
    if (lat && lat > 15 && lat < 35) lats.push(lat);
  }
  return median(lats);
}

const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

function predictMin(y, m, d, tz, lon, lat) {
  const noon = solarNoonMin(y, m, d, lon, tz);
  const dNoon = sunAt(y, m, d, 720, tz).decl;
  const transit = (t) => 720 + 60 * tz - 4 * lon - sunAt(y, m, d, t, tz).eqtime;
  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
    if (!Number.isFinite(t)) return NaN;
    for (let k = 0; k < 7; k++) {
      const s = sunAt(y, m, d, t, tz);
      const nxt = after ? transit(t) + Hfun(deg, lat, s.decl) : transit(t) - Hfun(deg, lat, s.decl);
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
    const nxt = transit(ta) + Hfun(asrAlt(s.decl), lat, s.decl);
    if (!Number.isFinite(nxt)) { ta = NaN; break; }
    if (Math.abs(nxt - ta) < 1e-8) { ta = nxt; break; }
    ta = nxt;
  }
  return [solve(-19.5, false), solve(HORIZON, false), transit(noon), ta,
          solve(HORIZON, true), solve(-17.5, true)];
}

function hits(rows, lon, lat) {
  let e = 0, n = 0;
  for (const r of rows) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const p = predictMin(y, m, d, tz, lon, lat);
    for (let i = 0; i < 6; i++) {
      const v = parseHM(r[KEYS[i]]);
      if (!Number.isFinite(v)) continue;
      n++;
      if (Number.isFinite(p[i]) && Math.round(p[i]) === v) e++;
    }
  }
  return { e, n };
}

const byCity = new Map();
for (const r of all) {
  if (!tzByDate.has(r.date)) continue;
  if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const res = [];
for (const [city, cityRows] of byCity) {
  const fit = cityRows.filter((r) => r.date >= FIT_FROM && r.date <= FIT_TO);
  const hold = cityRows.filter((r) => r.date >= HOLD_FROM && r.date <= HOLD_TO);
  if (fit.length < 200 || hold.length < 200) continue;

  const lon0 = median(fit.map((r) => lonFromDhuhr(r, tzByDate.get(r.date))));
  const lat0 = fitLat(fit, lon0);
  if (lat0 == null) continue;

  const sub = fit.filter((_, i) => i % STRIDE === 0);

  // coarse
  let bestC = { lon: lon0, lat: lat0, e: -1 };
  for (let i = -5; i <= 5; i++) {
    for (let j = -5; j <= 5; j++) {
      const lon = lon0 + i * 0.010, lat = lat0 + j * 0.010;
      if (lat < 15 || lat > 35) continue;
      const e = hits(sub, lon, lat).e;
      if (e > bestC.e) bestC = { lon, lat, e };
    }
  }
  const onCoarseEdge = Math.abs(bestC.lon - lon0) > 0.0499 || Math.abs(bestC.lat - lat0) > 0.0499;

  // fine around the coarse winner
  let best = { lon: bestC.lon, lat: bestC.lat, e: bestC.e };
  for (let i = -10; i <= 10; i++) {
    for (let j = -10; j <= 10; j++) {
      const lon = bestC.lon + i * 0.001, lat = bestC.lat + j * 0.001;
      if (lat < 15 || lat > 35) continue;
      const e = hits(sub, lon, lat).e;
      if (e > best.e) best = { lon, lat, e };
    }
  }

  res.push({
    city,
    dLon: best.lon - lon0,
    dLat: best.lat - lat0,
    geo: hits(hold, lon0, lat0),
    ref: hits(hold, best.lon, best.lat),
    onCoarseEdge,
  });
}

const S = (k) => res.reduce((s, r) => s + r[k].e, 0);
const N = (k) => res.reduce((s, r) => s + r[k].n, 0);
const pct = (a, b) => ((a / b) * 100).toFixed(3);

console.log(`=== wide-search refinement, horizon ${HORIZON}, stride ${STRIDE} ===`);
console.log(`fit ${FIT_FROM}..${FIT_TO}   hold ${HOLD_FROM}..${HOLD_TO}`);
console.log(`cities ${res.length}   n ${N('geo')}`);
console.log('');
console.log(`geometric coordinates   ${pct(S('geo'), N('geo'))}%  (${S('geo')}/${N('geo')})`);
console.log(`wide-refined            ${pct(S('ref'), N('ref'))}%  (${S('ref')}/${N('ref')})`);
console.log(`net gain                ${(S('ref') / N('ref') * 100 - S('geo') / N('geo') * 100).toFixed(3)} pts`);
console.log('');
console.log(`cities pinned to COARSE edge (+-0.050): ${res.filter((r) => r.onCoarseEdge).length}/${res.length}`);

const dl = res.map((r) => r.dLon).sort((a, b) => a - b);
const db_ = res.map((r) => r.dLat).sort((a, b) => a - b);
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
console.log('');
console.log(`dLon deg  median ${q(dl, 0.5).toFixed(4)}  p10 ${q(dl, 0.1).toFixed(4)}  p90 ${q(dl, 0.9).toFixed(4)}`);
console.log(`dLat deg  median ${q(db_, 0.5).toFixed(4)}  p10 ${q(db_, 0.1).toFixed(4)}  p90 ${q(db_, 0.9).toFixed(4)}`);

const gains = res.map((r) => ({
  city: r.city, d: r.ref.e / r.ref.n * 100 - r.geo.e / r.geo.n * 100,
}));
gains.sort((a, b) => b.d - a.d);
console.log('');
console.log(`improved >0.5 pt: ${gains.filter((g) => g.d > 0.5).length}   worsened >0.5 pt: ${gains.filter((g) => g.d < -0.5).length}`);
console.log('largest gains :', gains.slice(0, 5).map((g) => `${g.city} +${g.d.toFixed(1)}`).join(', '));
console.log('largest losses:', gains.slice(-5).map((g) => `${g.city} ${g.d.toFixed(1)}`).join(', '));
