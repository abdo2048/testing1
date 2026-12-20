// scripts/probe_refine_holdout.mjs
//
// Decision probe. The 2027 test showed that refreshing declination and equation
// of time at each event instant, plus a fine coordinate grid, lifts the held-out
// exact rate from ~80.7% to ~95.9%. But 2027 is a single block, and a single
// held-out block can be lucky.
//
// This probe asks the sharper question: does the refinement generalise *inside*
// the fit era, where there are far more cities and rows to be wrong about?
//
//   REFINE on 2024-01-01..2025-06-30   (18 months)
//   SCORE  on 2025-07-01..2026-12-09   (17 months, never used for any fit)
//
// Both halves are the 2024+ coordinate era, so no era segmentation confounds it.
// Compared: geometric coordinates alone vs the same coordinates refined by a
// +-0.012 deg exact-match grid ranked on the fit half only.
//
// Usage: node scripts/probe_refine_holdout.mjs [--horizon -0.845] [--stride 2]
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const argv = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : dflt;
};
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
const medianArr = (arrs) => {
  const out = [];
  for (let i = 0; i < arrs[0].length; i++) out.push(median(arrs.map((a) => a[i])));
  return out;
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

// event-instant declination + event-instant equation of time
function predictMin(y, m, d, tz, lon, lat) {
  const noon = solarNoonMin(y, m, d, lon, tz);
  const dNoon = sunAt(y, m, d, 720, tz).decl;
  const transit = (t) => 720 + 60 * tz - 4 * lon - sunAt(y, m, d, t, tz).eqtime;

  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
    if (!Number.isFinite(t)) return NaN;
    for (let k = 0; k < 7; k++) {
      const s = sunAt(y, m, d, t, tz);
      const nn = transit(t);
      const nxt = after ? nn + Hfun(deg, lat, s.decl) : nn - Hfun(deg, lat, s.decl);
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

  const geoHold = hits(hold, lon0, lat0);

  // refine on the fit half only, ranking on every STRIDE-th row
  const sub = fit.filter((_, i) => i % STRIDE === 0);
  const cand = [];
  for (let i = -12; i <= 12; i++) {
    for (let j = -12; j <= 12; j++) {
      const lon = lon0 + i * 0.001, lat = lat0 + j * 0.001;
      if (lat < 15 || lat > 35) continue;
      cand.push({ lon, lat, e: hits(sub, lon, lat).e });
    }
  }
  cand.sort((a, b) => b.e - a.e);
  const best = cand[0];
  const bestHold = hits(hold, best.lon, best.lat);

  let e5 = 0, n5 = 0;
  for (const r of hold) {
    const [y, m, d] = ymd(r.date);
    const tz = tzByDate.get(r.date);
    const med = medianArr(cand.slice(0, 5).map((c) => predictMin(y, m, d, tz, c.lon, c.lat)));
    for (let i = 0; i < 6; i++) {
      const v = parseHM(r[KEYS[i]]);
      if (!Number.isFinite(v)) continue;
      n5++;
      if (Number.isFinite(med[i]) && Math.round(med[i]) === v) e5++;
    }
  }

  res.push({
    city, geo: geoHold, best: bestHold, ens: { e: e5, n: n5 },
    edge: Math.abs(best.lon - lon0) > 0.0109 || Math.abs(best.lat - lat0) > 0.0109,
  });
}

const S = (k) => res.reduce((s, r) => s + r[k].e, 0);
const N = (k) => res.reduce((s, r) => s + r[k].n, 0);
const pct = (a, b) => ((a / b) * 100).toFixed(3);

console.log(`=== in-era held-out refinement, horizon ${HORIZON}, stride ${STRIDE} ===`);
console.log(`fit ${FIT_FROM}..${FIT_TO}   hold ${HOLD_FROM}..${HOLD_TO}`);
console.log(`cities ${res.length}   n ${N('geo')}`);
console.log('');
console.log(`geometric coordinates        ${pct(S('geo'), N('geo'))}%  (${S('geo')}/${N('geo')})`);
console.log(`refined best                 ${pct(S('best'), N('best'))}%  (${S('best')}/${N('best')})`);
console.log(`refined top-5 median         ${pct(S('ens'), N('ens'))}%  (${S('ens')}/${N('ens')})`);
console.log('');
console.log(`cities refined to grid edge: ${res.filter((r) => r.edge).length}/${res.length}`);

const gains = res.map((r) => ({
  city: r.city,
  d: r.best.e / r.best.n * 100 - r.geo.e / r.geo.n * 100,
}));
gains.sort((a, b) => b.d - a.d);
const worse = gains.filter((g) => g.d < -0.5);
const better = gains.filter((g) => g.d > 0.5);
console.log(`cities improved >0.5 pt: ${better.length}   worsened >0.5 pt: ${worse.length}`);
console.log('largest gains  :', gains.slice(0, 5).map((g) => `${g.city} ${g.d >= 0 ? '+' : ''}${g.d.toFixed(1)}`).join(', '));
console.log('largest losses :', gains.slice(-5).map((g) => `${g.city} ${g.d.toFixed(1)}`).join(', '));
