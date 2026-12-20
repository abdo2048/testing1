// scripts/probe_ephemeris_spa_score.mjs
//
// D-029, part C follow-up: if SPA were substituted for Meeus, would the
// published-value accuracy improve?
//
// probe_ephemeris_spa.mjs shows that SPA changes about 1.6% of rounded prayer
// times (event-instant differences ~1 s RMS, max ~3.3 s). That is small, but
// the decision rule (D-029) is explicit: do not replace Meeus unless the
// results demonstrate a meaningful improvement. This probe measures the effect
// on the Authority's own tables.
//
// The experiment is the forward design of probe_residual_forward.mjs, run twice
// with the same code and the same data, changing only the solar ephemeris:
//
//   Meeus  scripts/lib/sun.mjs   (ch. 25 short apparent-sun formulas)
//   SPA    scripts/lib/spa.mjs   (NREL SPA, validated against Tables A4.1/A5.1/A2.1)
//
// For each engine, per-city per-era coordinates are fitted with that engine's
// own ephemeris (same buildTable algorithm, same eras, same fitted tier:
// horizon -0.845, latitude bias +0.020), and then scored:
//
//   forward 2027  fit 2022-01-01..2026-12-09 -> score 2027-01-01..2027-12-31
//   forward 2026  fit 2022-01-01..2025-12-31 -> score 2026-01-01..2026-12-31
//
// Both years are restricted to the 75-city clean panel (the three label-swapped
// 2027 cities excluded, same as the clean headline). Rows whose timezone cannot
// be recovered from Cairo Dhuhr are skipped, exactly as the shipped model does.
// SPA is run with Delta T = 0 as the primary time-scale convention, matching
// sun.mjs, which feeds the UT clock hour to the ephemeris as JD. A sensitivity
// column repeats SPA with Delta T = 69.2 s (physical TT - UT for 2022-2027).
//
// Paired minute agreement is reported alongside exact percentages: for the same
// city-day-prayer value, whether each engine rounds to the published minute.
//
// Writes data/ephemeris_spa_score.md. Usage: node scripts/probe_ephemeris_spa_score.mjs
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM } from './lib/sun.mjs';
import { spaSolar } from './lib/spa.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const DEF_FROM = '2022-01-01', DEF_TO = '2026-12-09';
const FIT_A = ['2022-01-01', '2026-12-09'];
const FIT_B = ['2022-01-01', '2025-12-31'];
const Y2026 = ['2026-01-01', '2026-12-31'];
const Y2027 = ['2027-01-01', '2027-12-31'];
const CORRUPT_2027 = ['طابا', 'الحمام', 'بلطيم'];
const TIER = { name: 'fitted', horizon: -0.845, bias: 0.020 };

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
const rms = (a) => (a.length ? Math.sqrt(mean(a.map((x) => x * x))) : NaN);
const pct = (a, f) => (a.length ? (a.filter(f).length / a.length) * 100 : NaN);
const shared = (a, f) => (a.filter(f).length);

// timezone recovered from Cairo Dhuhr with the shipped (Meeus) model; the
// integer offset is common to both engines.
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

const ENGINES = [
  {
    name: 'Meeus',
    sun: (y, m, d, hour, tz) => solar(y, m, d, hour, tz),
  },
  {
    name: 'SPA (ΔT=0)',
    sun: (y, m, d, hour, tz) => spaSolar(y, m, d, hour, tz, { deltaT: 0 }),
  },
  {
    name: 'SPA (ΔT=69.2s)',
    sun: (y, m, d, hour, tz) => spaSolar(y, m, d, hour, tz, { deltaT: 69.2 }),
  },
];

function makeBuilder(eng) {
  const declAt = (y, m, d, tmin, tz) => eng.sun(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz).decl;
  const sunAt = (y, m, d, tmin, tz) => eng.sun(y, m, d, (((tmin / 60) % 24) + 24) % 24, tz);
  const solarNoonEng = (y, m, d, lon, tz) => 720 + 60 * tz - 4 * lon - eng.sun(y, m, d, 12, tz).eqtime;

  const lonFromDhuhr = (r, tz) => {
    const [y, m, d] = ymd(r.date);
    return (720 + 60 * tz - eng.sun(y, m, d, 12, tz).eqtime - parseHM(r.dhuhr)) / 4;
  };
  const fitLat = (rs, lon, horizon) => {
    const lats = [];
    for (const r of rs) {
      const [y, m, d] = ymd(r.date);
      const tz = tzOf(r.date);
      const rise = parseHM(r.sunrise), set = parseHM(r.maghrib);
      const noon = solarNoonEng(y, m, d, lon, tz);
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
  };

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
      if (CORRUPT_2027.includes(city)) continue; // clean panel only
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

  // returns one row per (city,date,prayer) with e = model - published (min)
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
      const noon = solarNoonEng(y, m, d, lon, tz);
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
        out.push({ city: c.city, date: r.date, prayer: k, e: model[k] - pub, exact: Math.round(model[k]) === pub });
      }
    }
    return out;
  }

  function scoreWindow(table, from, to) {
    const out = [];
    for (const c of table) {
      const rows = all.filter((r) => r.city_key === c.city && r.date >= from && r.date <= to);
      if (rows.length) out.push(...residuals(c, rows));
    }
    return out;
  }

  return { buildTable, scoreWindow };
}

const out = [];
const say = (s = '') => { out.push(s); console.log(s); };
say('=== would SPA improve agreement with the published tables? (forward, clean 75-city panel) ===');
say(`tier ${TIER.name} (horizon ${TIER.horizon}, latitude bias +${TIER.bias}); residual e = model - published (min)`);
say('coordinate tables are fitted with the same engine that is scored;');
say('2026 fit 2022-01-01..2025-12-31; 2027 fit 2022-01-01..2026-12-09.');
say('SPA primary Delta T = 0 matches sun.mjs time-scale convention; Delta T = 69.2 s shown as sensitivity.');
say('');

const results = {};
for (const eng of ENGINES) {
  const { buildTable, scoreWindow } = makeBuilder(eng);
  const tA = buildTable(TIER.horizon, FIT_A[0], FIT_A[1]);
  const tB = buildTable(TIER.horizon, FIT_B[0], FIT_B[1]);
  const r26 = scoreWindow(tB, Y2026[0], Y2026[1]);
  const r27 = scoreWindow(tA, Y2027[0], Y2027[1]);
  results[eng.name] = { r26, r27, nCitiesA: tA.length, nCitiesB: tB.length };
}

say('--- forward 2027, clean 75 cities ---');
say('engine            prayer    n        mean      median    RMSE(<2)   |e|<=0.5     exact');
for (const eng of ENGINES) {
  for (const [label, rows] of [
    ...K.map((k) => [k.padEnd(15), results[eng.name].r27.filter((r) => r.prayer === k)]),
    ['ALL'.padEnd(15), results[eng.name].r27],
  ]) {
    const es = rows.map((r) => r.e);
    const big = es.filter((x) => Math.abs(x) <= 2);
    const med = median(es);
    say(`${eng.name.padEnd(17)} ${label} ${String(rows.length).padStart(6)}  ${mean(es).toFixed(3).padStart(8)}  ${med.toFixed(3).padStart(7)}  ` +
      `${rms(big).toFixed(3).padStart(7)}  ${pct(es, (x) => Math.abs(x) <= 0.5).toFixed(2).padStart(8)}%  ` +
      `${pct(es, (x) => Math.round(x) === 0).toFixed(3).padStart(7)}%`);
    if (label.trim() !== 'ALL') continue;
  }
  say(`  cities fitA ${results[eng.name].nCitiesA}  fitB ${results[eng.name].nCitiesB}`);
  say('');
}

say('--- forward 2026, clean 75 cities ---');
say('engine            n        mean      RMSE(<2)   |e|<=0.5     exact');
for (const eng of ENGINES) {
  const rows = results[eng.name].r26;
  const es = rows.map((r) => r.e);
  const big = es.filter((x) => Math.abs(x) <= 2);
  say(`${eng.name.padEnd(17)} ${String(rows.length).padStart(6)}  ${mean(es).toFixed(3).padStart(8)}  ${rms(big).toFixed(3).padStart(7)}  ` +
    `${pct(es, (x) => Math.abs(x) <= 0.5).toFixed(2).padStart(8)}%  ${pct(es, (x) => Math.round(x) === 0).toFixed(3).padStart(7)}%`);
}
say('');

// paired agreement: same city/date/prayer, does each engine round to the published minute?
const keyOf = (r) => `${r.city}|${r.date}|${r.prayer}`;
const mapOf = (rows) => new Map(rows.map((r) => [keyOf(r), r]));
function paired(nameA, nameB, which) {
  const a = mapOf(results[nameA][which]);
  const b = mapOf(results[nameB][which]);
  let both = 0, aOnly = 0, bOnly = 0, neither = 0;
  let sumAbsA = 0, sumAbsB = 0, n = 0;
  for (const [key, ra] of a) {
    const rb = b.get(key);
    if (!rb) continue;
    n++;
    sumAbsA += Math.abs(ra.e); sumAbsB += Math.abs(rb.e);
    if (ra.exact && rb.exact) both++;
    else if (ra.exact) aOnly++;
    else if (rb.exact) bOnly++;
    else neither++;
  }
  return { n, both, aOnly, bOnly, neither, netB: bOnly - aOnly, meanAbsA: sumAbsA / n, meanAbsB: sumAbsB / n };
}
say('--- paired minute agreement on identical values (switching engine A -> B) ---');
say('window   comparison                          n        both  A only  B only  neither   net(B-A)  mean|e| A  mean|e| B');
for (const [which, wlabel] of [['r27', '2027'], ['r26', '2026']]) {
  for (const [nameA, nameB] of [
    ['Meeus', 'SPA (ΔT=0)'],
    ['Meeus', 'SPA (ΔT=69.2s)'],
    ['SPA (ΔT=0)', 'SPA (ΔT=69.2s)'],
  ]) {
    const p = paired(nameA, nameB, which);
    say(`${wlabel}     ${(nameA + ' -> ' + nameB).padEnd(33)} ${String(p.n).padStart(6)}  ${String(p.both).padStart(6)}  ${String(p.aOnly).padStart(6)}  ${String(p.bOnly).padStart(6)}  ${String(p.neither).padStart(6)}  ${String(p.netB).padStart(8)}  ${p.meanAbsA.toFixed(5).padStart(9)}  ${p.meanAbsB.toFixed(5).padStart(9)}`);
  }
}
say('  net(B-A) = values newly correct with B minus values lost relative to A; positive favours B.');
say('');
say('--- conclusion ---');
const p27 = paired('Meeus', 'SPA (ΔT=0)', 'r27');
const p26 = paired('Meeus', 'SPA (ΔT=0)', 'r26');
say(`Meeus -> SPA (Delta T=0) changes the number of exact matches by ${p27.netB} on 2027 (n=${p27.n}) and ${p26.netB} on 2026 (n=${p26.n}).`);
say(`That is ${(100 * p27.netB / p27.n).toFixed(4)} pp of the 2027 clean panel and ${(100 * p26.netB / p26.n).toFixed(4)} pp of the 2026 panel.`);
say('No canonical code, parameter or threshold is changed by this experiment.');

writeFileSync(join(ROOT, 'data', 'ephemeris_spa_score.md'), out.join('\n') + '\n', 'utf8');
console.log('');
console.log('wrote data/ephemeris_spa_score.md');
