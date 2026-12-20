// scripts/probe_tail_classify.mjs
//
// Exhaustive classification of every residual in the tail, so that "the tail is the
// Authority's, not the model's" stops being a claim about the four extreme rows and
// becomes an accounting over all of them.
//
// D-027 counted 305 values with |e| > 5 min out of 696,894. It named the classes it had
// found (whole-hour displacement on single dates, noon typed into the isha cell) but did
// not attempt to place each value. A reader is entitled to ask which of the 305 are
// accounted for and which are not, so this probe writes one machine-readable row per
// value with a deterministic classification and an evidence string.
//
// Classification is an ordered decision list. The order matters: a row that is
// internally impossible is a source fault whatever else is true of it.
//
//   1. source_row_inconsistent   the published row violates prayer order
//   2. source_hour_displacement  |e| within 1.5 min of a whole number of hours
//   3. source_batch_fault        >= 5 cities share the same date+prayer displacement
//   4. source_wrong_cell         |e| > 30 min otherwise (a value filed in the wrong place)
//   5. coordinate_transition     city's era-2023-05 longitude is itself unstable
//   6. unexplained               nothing above applies
//
// Confidence vocabulary (D-029):
//   high-confidence source-data anomaly signature
//       the residual's shape (row order, adjacent days, shared date+prayer
//       displacement across cities) is a high-confidence anomaly signature in
//       the published source data; the exact generating mechanism is not
//       independently documented by the Authority.
//   likely
//       the class is the best available explanation for the value.
//   unresolved
//       unexplained; kept as an open residual budget item, not assigned to a
//       source-fault class.
//
// Outputs (UTF-8; Arabic city names appear only in the files, never on stdout):
//   data/tail_classification.csv   one row per value
//   data/tail_classification.md    the summary tables
//
// Usage: node scripts/probe_tail_classify.mjs
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, parseHM, fmt } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const DEF_FROM = '2022-01-01', DEF_TO = '2026-12-09';
const TAIL = 5; // minutes

const all = db.prepare(
  `select date,city_key,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha
     from observations
    where provider='esa_daily' and date between ? and ?
    order by city_key,date`
).all(DEF_FROM, DEF_TO);

const ymd = (s) => s.split('-').map(Number);
const median = (a) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
const shiftDate = (date, days) => {
  const [y, m, d] = ymd(date);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
};

// ---- DST, as the model declares it (D-024/D-025) ---------------------------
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

const tzByDate = new Map();
for (const r of all) {
  if (r.city_key !== 'القاهرة' || !r.dhuhr) continue;
  const [y, m, d] = ymd(r.date);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - solarNoonMin(y, m, d, 31.2357, 0)) / 60));
}
const tzOf = (date) => tzByDate.get(date);

// ---- the model, identical to eras_v2 ---------------------------------------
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

const HORIZON = -0.845, BIAS = 0.020; // the fitted tier (D-025)

const byCity = new Map();
for (const r of all) {
  if (!r.dhuhr || !r.sunrise || !r.maghrib) continue;
  if (tzOf(r.date) === undefined) continue;
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const table = new Map();      // city_key -> {refLon, refLat, offs}
const eraUnstable = new Map(); // city_key -> {eraId: spreadMin}

for (const [city, rs] of byCity) {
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
    fits[id] = { lon, lat: fitLat(l, lon, HORIZON), n: l.length };
    // within-era instability: month-to-month spread of the implied longitude
    const byMonth = new Map();
    for (const r of l) {
      const mk = r.date.slice(0, 7);
      if (!byMonth.has(mk)) byMonth.set(mk, []);
      byMonth.get(mk).push(lonFromDhuhr(r, tzOf(r.date)));
    }
    const months = [...byMonth.values()].filter((a) => a.length >= 10).map(median);
    const spread = months.length >= 2 ? (Math.max(...months) - Math.min(...months)) * 4 : 0;
    if (!eraUnstable.has(city)) eraUnstable.set(city, {});
    eraUnstable.get(city)[id] = spread;
  }
  const ref = fits['2024+'] ?? fits['2023-05..12'];
  if (!ref || ref.lat == null) continue;
  const offs = {};
  for (const e of ERAS) {
    const f = fits[e.id];
    if (!f || f.lat == null) continue;
    offs[e.id] = { dmin: (f.lon - ref.lon) * 4, dlat: f.lat - ref.lat };
  }
  table.set(city, { refLon: ref.lon, refLat: ref.lat, offs });
}

// ---- residuals for every row, kept per (city, date) ------------------------
const eMap = new Map(); // "city\0date" -> {e:{}, pub:{}, struct:[]}
const hm = (s) => {
  if (!s) return null;
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

for (const [city, rs] of byCity) {
  const c = table.get(city);
  if (!c) continue;
  for (const r of rs) {
    const [y, m, d] = ymd(r.date);
    const tz = tzOf(r.date);
    const e = eraOf(r.date);
    const o = e ? c.offs[e.id] : null;
    if (!o) continue;
    const lon = c.refLon + o.dmin / 4;
    const lat = c.refLat + o.dlat + BIAS;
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
      sunrise: solve(HORIZON, false),
      dhuhr: noon,
      asr: ta,
      maghrib: solve(HORIZON, true),
      isha: solve(-17.5, true),
    };

    // published-row consistency, as in probe_tail_rows.mjs
    const p = { fajr: hm(r.fajr), sunrise: hm(r.sunrise), dhuhr: hm(r.dhuhr), asr: hm(r.asr), maghrib: hm(r.maghrib), isha: hm(r.isha) };
    const struct = [];
    if (p.fajr != null && p.sunrise != null && p.fajr >= p.sunrise) struct.push('fajr>=sunrise');
    if (p.sunrise != null && p.dhuhr != null && p.sunrise >= p.dhuhr) struct.push('sunrise>=dhuhr');
    if (p.dhuhr != null && p.asr != null && p.dhuhr >= p.asr) struct.push('dhuhr>=asr');
    if (p.asr != null && p.maghrib != null && p.asr >= p.maghrib) struct.push('asr>=maghrib');
    if (p.maghrib != null && p.isha != null && p.maghrib >= p.isha) struct.push('maghrib>=isha');

    const es = {};
    for (const k of K) {
      if (!Number.isFinite(model[k]) || p[k] == null) continue;
      es[k] = model[k] - p[k];
    }
    eMap.set(`${city}\u0000${r.date}`, { e: es, pub: p, struct, era: e.id, label: r.city_label });
  }
}

// ---- collect the tail ------------------------------------------------------
const tail = [];
for (const [key, v] of eMap) {
  const [city, date] = key.split('\u0000');
  for (const k of K) {
    const e = v.e[k];
    if (e === undefined || Math.abs(e) <= TAIL) continue;
    tail.push({ city, date, prayer: k, e, pub: v.pub[k], era: v.era, struct: v.struct, key });
  }
}
tail.sort((a, b) => Math.abs(b.e) - Math.abs(a.e) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

// date+prayer buckets, for batch detection
const bucket = new Map();
for (const t of tail) {
  const b = `${t.date}|${t.prayer}`;
  bucket.set(b, (bucket.get(b) ?? 0) + 1);
}

// ---- classify --------------------------------------------------------------
const nonTail = (city, date, prayer) => {
  const v = eMap.get(`${city}\u0000${date}`);
  if (!v) return null;
  const e = v.e[prayer];
  return e === undefined ? null : e;
};

for (const t of tail) {
  const ae = Math.abs(t.e);
  const hourK = Math.round(t.e / 60);
  const hourOff = hourK !== 0 ? Math.abs(t.e - hourK * 60) : Infinity;
  const prev = nonTail(t.city, shiftDate(t.date, -1), t.prayer);
  const next = nonTail(t.city, shiftDate(t.date, 1), t.prayer);
  const neighboursSane = [prev, next].filter((x) => x !== null && Math.abs(x) <= 2).length;
  const bucketN = bucket.get(`${t.date}|${t.prayer}`) ?? 0;
  const spread = eraUnstable.get(t.city)?.[t.era] ?? 0;

  const HI = 'high-confidence source-data anomaly signature';
  if (t.struct.length) {
    t.cls = 'source_row_inconsistent';
    t.conf = HI;
    t.ev = `published row violates ${t.struct.join(', ')}`;
  } else if (hourOff <= 1.5) {
    t.cls = 'source_hour_displacement';
    t.conf = neighboursSane === 2 ? HI : 'likely';
    t.ev = `${hourK > 0 ? '+' : ''}${hourK} h displacement, ${hourOff.toFixed(2)} min off the hour`
      + (neighboursSane === 2 ? `; adjacent days within 2 min` : `; ${neighboursSane} adjacent day(s) sane`);
  } else if (bucketN >= 5) {
    t.cls = 'source_batch_fault';
    t.conf = HI;
    t.ev = `${bucketN} cities share this date+prayer displacement`;
  } else if (ae > 30) {
    t.cls = 'source_wrong_cell';
    t.conf = 'likely';
    t.ev = `|e| ${ae.toFixed(1)} min is not a multiple of an hour; value appears filed in the wrong column`;
  } else if (spread > 1) {
    t.cls = 'coordinate_transition';
    t.conf = 'likely';
    t.ev = `city's ${t.era} implied longitude varies by ${spread.toFixed(2)} min inside the era`;
  } else {
    t.cls = 'unexplained';
    t.conf = 'unresolved';
    t.ev = `no hour multiple, no batch, single city; neighbours ${neighboursSane}/2 sane`;
  }
}

// ---- summary ---------------------------------------------------------------
const classes = [...new Set(tail.map((t) => t.cls))].sort();
const summary = classes.map((cls) => {
  const rows = tail.filter((t) => t.cls === cls);
  return {
    cls,
    n: rows.length,
    share: (rows.length / tail.length) * 100,
    sumAbs: rows.reduce((s, t) => s + Math.abs(t.e), 0),
    conf: [...new Set(rows.map((t) => t.conf))].sort().join('/'),
    cities: new Set(rows.map((t) => t.city)).size,
    dates: new Set(rows.map((t) => t.date)).size,
    prayers: [...new Set(rows.map((t) => t.prayer))].sort().join(','),
  };
});

const out = [];
const say = (s = '') => out.push(s);
say('# Classification of every residual in the tail');
say();
say('Window 2022-01-01..2026-12-09, fitted tier (horizon -0.845, latitude bias +0.020),');
say(`residual e = model - published in minutes. Tail defined as |e| > ${TAIL} min.`);
say();
const nTail = tail.length;
const nEval = [...eMap.values()].reduce((s, v) => s + Object.keys(v.e).length, 0);
say(`values in the tail: **${nTail}** of ${nEval}`);
say();
say('## By class');
say();
say('| class | values | share | sum \\|e\\| (min) | confidence | cities | dates | prayers |');
say('|---|---:|---:|---:|---|---:|---:|---|');
for (const s of summary) {
  say(`| ${s.cls} | ${s.n} | ${s.share.toFixed(2)}% | ${s.sumAbs.toFixed(1)} | ${s.conf} | ${s.cities} | ${s.dates} | ${s.prayers} |`);
}
say();
say('## Accounting of the tail');
say();
const nBatch = tail.filter((t) => t.cls === 'source_batch_fault').length;
const nHour = tail.filter((t) => t.cls === 'source_hour_displacement').length;
const nRow = tail.filter((t) => t.cls === 'source_row_inconsistent').length;
const nWrong = tail.filter((t) => t.cls === 'source_wrong_cell').length;
const nUnres = tail.filter((t) => t.cls === 'unexplained').length;
const nHourHi = tail.filter((t) => t.cls === 'source_hour_displacement' && t.conf === 'high-confidence source-data anomaly signature').length;
const nHourLik = tail.filter((t) => t.cls === 'source_hour_displacement' && t.conf === 'likely').length;
const pc = (n) => `${n}/${nTail} = ${(100 * n / nTail).toFixed(2)}%`;
const nFirst3 = nBatch + nHour + nRow;
say(`- first three classes (batch fault + hour displacement + row inconsistent): ${pc(nFirst3)}`);
say(`- plus likely wrong cell (residual over 30 min, not a whole-hour multiple): ${pc(nFirst3 + nWrong)}`);
say(`- unresolved (unexplained): ${pc(nUnres)}`);
say(`- total: ${nFirst3 + nWrong + nUnres}/${nTail} = ${(100 * (nFirst3 + nWrong + nUnres) / nTail).toFixed(2)}%`);
say(`- by confidence label: high-confidence source-data anomaly signature ${tail.filter((t) => t.conf === 'high-confidence source-data anomaly signature').length}, likely ${tail.filter((t) => t.conf === 'likely').length}, unresolved ${tail.filter((t) => t.conf === 'unresolved').length}`);
say(`  (within source_hour_displacement: ${nHourHi} high-confidence signature, ${nHourLik} likely because fewer than two adjacent days are sane)`);
say();
say('"High-confidence source-data anomaly signature" names the shape of the anomaly in the');
say('published values (row order violated, adjacent days sane, or many cities sharing one');
say('date+prayer displacement). It does not claim an independently documented Authority');
say('mechanism. The 17 unexplained values remain unresolved and are not assigned to a');
say('source-fault class; the الحمام 2022-01-01/13 pair is only a hypothesis.');
say();
say('## Largest 25 values');
say();
say('| city | date | prayer | published | model | e (min) | class | confidence |');
say('|---|---|---|---:|---:|---:|---|---|');
for (const t of tail.slice(0, 25)) {
  say(`| ${t.city} | ${t.date} | ${t.prayer} | ${fmt(t.pub)} | ${fmt(t.e + t.pub)} | ${t.e.toFixed(2)} | ${t.cls} | ${t.conf} |`);
}
say();
const unexp = tail.filter((t) => t.cls === 'unexplained');
say(`## The unexplained residual budget: ${unexp.length} values`);
say();
if (unexp.length) {
  say('| city | date | prayer | published | e (min) |');
  say('|---|---|---|---:|---:|');
  for (const t of unexp) say(`| ${t.city} | ${t.date} | ${t.prayer} | ${fmt(t.pub)} | ${t.e.toFixed(2)} |`);
} else {
  say('None.');
}

// CSV: one row per value, machine-readable, columns as requested
const csv = ['city,date,prayer,published,model,residual_min,classification,confidence,evidence'];
for (const t of tail) {
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  csv.push([
    q(t.city), t.date, t.prayer, fmt(t.pub), fmt(t.e + t.pub),
    t.e.toFixed(2), t.cls, t.conf, q(t.ev),
  ].join(','));
}

writeFileSync(join(ROOT, 'data', 'tail_classification.csv'), csv.join('\n') + '\n', 'utf8');
writeFileSync(join(ROOT, 'data', 'tail_classification.md'), out.join('\n') + '\n', 'utf8');

console.log(`tail values |e|>${TAIL}: ${tail.length}`);
for (const s of summary) console.log(`  ${s.cls.padEnd(26)} ${String(s.n).padStart(4)}  ${s.share.toFixed(2).padStart(6)}%  sum|e| ${s.sumAbs.toFixed(1).padStart(8)}  ${s.conf}`);
console.log(`wrote data/tail_classification.csv and .md`);
