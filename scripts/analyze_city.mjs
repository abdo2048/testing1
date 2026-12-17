// Invert ESA's astronomy: recover, per city, the longitude (from Dhuhr), the
// latitude (from sunrise..sunset length) and the effective twilight angles
// (from Fajr / Isha). Then test Asr hypotheses and the rounding bias.
//
//   node analyze_city.mjs                -> Cairo + 3 cities + country summary
//   node analyze_city.mjs "القاهرة"      -> one city
//   node analyze_city.mjs --tz           -> show inferred UTC offset per date

import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  solar, solarNoonMin, latFromDayLength, depressionAngle,
  asrHourAngle, hourAngle, parseHM, fmt,
} from './lib/solar.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const showTz = process.argv.includes('--tz');

// ---------- helpers ----------
const dates = db.prepare(
  `select distinct date from observations where provider='esa_daily' order by date`
).all().map((r) => r.date);

const split = (iso) => iso.split('-').map(Number);

function rowsFor(cityKey) {
  return db.prepare(
    `select date, fajr, sunrise, dhuhr, asr, maghrib, isha
       from observations where provider='esa_daily' and city_key=?
      order by date`
  ).all(cityKey);
}

// ---------- 1. infer UTC offset per date from Dhuhr ----------
// Egypt is +2 or +3 only; use a reference longitude and round to the hour.
const REF_LON = 31.24;
const tzByDate = new Map();
{
  const dhuhrByDate = new Map();
  for (const r of db.prepare(
    `select date, dhuhr from observations
      where provider='esa_daily' and city_key='القاهرة'`).all()) {
    dhuhrByDate.set(r.date, parseHM(r.dhuhr));
  }
  for (const date of dates) {
    const [y, m, d] = split(date);
    const { eqtime } = solar(y, m, d, 12);
    const noonAtRef = 720 + 4 * (0 - REF_LON) - eqtime; // tz=0
    const dh = dhuhrByDate.get(date);
    if (dh == null) continue;
    tzByDate.set(date, Math.round((dh - noonAtRef) / 60));
  }
}
if (showTz) {
  let prev = null;
  for (const date of dates) {
    const tz = tzByDate.get(date);
    if (tz !== prev) { console.log(`${date}  UTC+${tz}`); prev = tz; }
  }
}

// ---------- 2. per-city inversion ----------
function analyze(cityKey, label) {
  const rows = rowsFor(cityKey).filter((r) => tzByDate.has(r.date));
  if (rows.length < 10) return null;

  // longitude from the mean Dhuhr
  let lonSum = 0, lonN = 0;
  for (const r of rows) {
    const [y, m, d] = split(r.date);
    const { eqtime } = solar(y, m, d, 12);
    const tz = tzByDate.get(r.date);
    const dhuhr = parseHM(r.dhuhr);
    // dhuhr = 720 - 4*lon - eqtime + 60*tz
    lonSum += (720 - eqtime + 60 * tz - dhuhr) / 4;
    lonN++;
  }
  const lon = lonSum / lonN;

  // latitude from day length (sunrise..sunset). Near the equinoxes a change in
  // latitude barely changes day length, so those days are pure noise: keep only
  // |decl| > 12 deg.
  const lats = [];
  for (const r of rows) {
    const [y, m, d] = split(r.date);
    const { decl } = solar(y, m, d, 12);
    if (Math.abs(decl) < 12) continue;
    const len = parseHM(r.maghrib) - parseHM(r.sunrise);
    const lat = latFromDayLength(len, decl);
    if (lat != null && lat > 20 && lat < 33) lats.push(lat);
  }
  const lat = lats.reduce((a, b) => a + b, 0) / lats.length;
  const latSd = Math.sqrt(lats.reduce((a, b) => a + (b - lat) ** 2, 0) / lats.length);

  // twilight angles
  const fajrAngles = [], ishaAngles = [];
  const perMonth = new Map();
  for (const r of rows) {
    const [y, m, d] = split(r.date);
    const { decl } = solar(y, m, d, 12);
    const noon = solarNoonMin(y, m, d, lon, tzByDate.get(r.date), 12);
    const af = depressionAngle(noon, parseHM(r.fajr), lat, decl);
    const ai = depressionAngle(noon, parseHM(r.isha), lat, decl);
    if (af != null) fajrAngles.push(af);
    if (ai != null) ishaAngles.push(ai);
    const key = `${y}-${String(m).padStart(2, '0')}`;
    if (!perMonth.has(key)) perMonth.set(key, { f: [], i: [] });
    if (af != null) perMonth.get(key).f.push(af);
    if (ai != null) perMonth.get(key).i.push(ai);
  }
  const mean = (a) => a.reduce((x, y2) => x + y2, 0) / a.length;
  const sd = (a) => { const mu = mean(a); return Math.sqrt(mean(a.map((x) => (x - mu) ** 2))); };

  // ---------- Asr hypotheses ----------
  const HOURS = 1; // Shafi
  const asr = { iter: [], noon: [], off: [] };
  for (const r of rows) {
    const [y, m, d] = split(r.date);
    const tz = tzByDate.get(r.date);
    const { decl } = solar(y, m, d, 12);
    const noon = solarNoonMin(y, m, d, lon, tz, 12);

    // (a) iterate: declination at the Asr instant
    let Ha = asrHourAngle(lat, decl, HOURS);
    if (Ha == null) continue;
    let t = noon + Ha * 4;
    const hLocal = Math.max(6, Math.min(18, (t - 60 * tz) / 60 + tz)); // local clock hour
    const { decl: decl2 } = solar(y, m, d, hLocal);
    const Ha2 = asrHourAngle(lat, decl2, HOURS);
    const tIter = noon + (Ha2 ?? Ha) * 4;

    // (b) no iteration: declination at noon
    const tNoon = noon + Ha * 4;

    asr.iter.push(parseHM(r.asr) - tIter);
    asr.noon.push(parseHM(r.asr) - tNoon);
  }

  const out = {
    label, cityKey, n: rows.length,
    lon: round(lon, 3), lat: round(lat, 3), latSd: round(latSd, 3),
    fajrAngle: round(mean(fajrAngles), 2), fajrSd: round(sd(fajrAngles), 2),
    ishaAngle: round(mean(ishaAngles), 2), ishaSd: round(sd(ishaAngles), 2),
    asrIterMean: round(mean(asr.iter), 2), asrIterSd: round(sd(asr.iter), 2),
    asrNoonMean: round(mean(asr.noon), 2), asrNoonSd: round(sd(asr.noon), 2),
    dhuhrBias: round(mean(rows.map((r) => {
      const [y, m, d] = split(r.date);
      const { eqtime } = solar(y, m, d, 12);
      return parseHM(r.dhuhr) - solarNoonMin(y, m, d, lon, tzByDate.get(r.date), 12);
    })), 2),
    monthlyAngles: [...perMonth.entries()].map(([k, v]) => ({
      month: k, fajr: round(mean(v.f), 2), isha: round(mean(v.i), 2), n: v.f.length,
    })),
  };
  return out;
}

function round(x, n) { const p = 10 ** n; return Math.round(x * p) / p; }

// ---------- run ----------
const wanted = args.length ? args : ['القاهرة', 'الأسكندرية', 'أسوان', 'مرسى مطروح'];
const results = [];
for (const w of wanted) {
  const res = analyze(w, w);
  if (res) results.push(res); else console.log(`(no data for ${w})`);
}

for (const r of results) {
  console.log(`\n=== ${r.label}  (n=${r.n} days)`);
  console.log(`  lat ${r.lat} (sd ${r.latSd})   lon ${r.lon}`);
  console.log(`  Fajr angle  ${r.fajrAngle} (sd ${r.fajrSd})`);
  console.log(`  Isha angle  ${r.ishaAngle} (sd ${r.ishaSd})`);
  console.log(`  Dhuhr bias  ${r.dhuhrBias} min`);
  console.log(`  Asr vs iterated : mean ${r.asrIterMean} sd ${r.asrIterSd}`);
  console.log(`  Asr vs noon-dec : mean ${r.asrNoonMean} sd ${r.asrNoonSd}`);
  console.log('  angles by month:');
  for (const m of r.monthlyAngles) console.log(`    ${m.month}  fajr ${m.fajr}  isha ${m.isha}  (n=${m.n})`);
}

import { writeFileSync } from 'node:fs';
writeFileSync(join(ROOT, 'data', 'solar_inversion.json'), JSON.stringify(results, null, 2));
console.log('\nwrote data/solar_inversion.json');
