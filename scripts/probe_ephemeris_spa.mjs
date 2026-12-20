// scripts/probe_ephemeris_spa.mjs
//
// D-029, part C: independent ephemeris validation.
//
// The shipped model (scripts/eras_v2.mjs) uses the Meeus ch. 25 short solar
// position in scripts/lib/sun.mjs. This probe compares it with an independent
// port of the NREL Solar Position Algorithm (SPA, Reda & Andreas,
// NREL/TP-560-34302, revised Jan 2008) in scripts/lib/spa.mjs. The SPA module
// is validated separately against the report's own test tables (A4.1 JD, A5.1
// worked example, A2.1 sunrise/transit/sunset); this probe does the comparison.
//
// Conventions held identical between the two engines:
//   - same geographic coordinates, dates and local timezone handling;
//   - same solver: the iterative transit/hour-angle equations of eras_v2
//     (7 iterations, 1e-8 min tolerance), same angles: Fajr -19.5, Isha -17.5,
//     fitted horizon -0.845 for Sunrise and Maghrib, Shafi'i Asr, Dhuhr = noon;
//   - same time scale: sun.mjs has no Delta T (it evaluates the ephemeris at JD
//     built from the UT clock hour), so the primary SPA run uses Delta T = 0.
//     The physically correct Delta T for 2022-2027 is ~69.2 s (TT - UT = TAI -
//     UT + 32.184 s = 37 + 32.184); a sensitivity run reports SPA with 69.2 s
//     and its difference from both Delta T = 0 and sun.mjs;
//   - refraction: sun.mjs works with geometric declination/equation of time, so
//     the event-time comparison uses SPA's geocentric declination/EqT (spaSolar)
//     and checks closure using SPA's topocentric GEOMETRIC elevation e0 (not the
//     refracted elevation). The report's refraction correction only applies at
//     e0 >= -0.83337 deg; the fitted horizon -0.845 lies just below that, and
//     prayer/twilight altitudes are far below or above it.
//
// Quantities compared:
//   1. declination and equation of time at 8,764 instants (2,191 days x 4 UT hours);
//   2. event instants (minutes) for every prayer over 21,910 city-days
//      (10 locations x 2,191 days), reported in seconds;
//   3. rounded-minute output: how many of the 131,460 rounded prayer values flip
//      when Meeus is replaced by SPA;
//   4. SPA topocentric geometric altitude at the Meeus event instant vs the
//      prescribed altitude angle (closure check), and hour angle at Dhuhr;
//   5. Delta T sensitivity at one location over all 2,191 days.
//
// Writes data/ephemeris_spa.md. Usage: node scripts/probe_ephemeris_spa.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sunPos, solar, solarNoonMin } from './lib/sun.mjs';
import { jdFromDate, spaAtJD, spaSolar, spaSun } from './lib/spa.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DEG = Math.PI / 180;
const K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const HORIZON = -0.845; // fitted tier (D-025); physical -0.833 differs only by shared convention
const TZ = 2;           // fixed for the comparison: the timezone cancels in event-instant differences

const Hfun = (deg, lat, decl) => Math.acos(
  (Math.sin(deg * DEG) - Math.sin(lat * DEG) * Math.sin(decl * DEG)) /
  (Math.cos(lat * DEG) * Math.cos(decl * DEG))
) / DEG / 15 * 60;
const asrAlt = (lat, dl) => Math.atan(1 / (1 + Math.tan(Math.abs(lat - dl) * DEG))) / DEG;
const localHour = (t) => (((t / 60) % 24) + 24) % 24;

// canonical solver, parametrised only by the ephemeris call
function modelAt(y, m, d, lat, lon, eph) {
  const at = (t) => eph(y, m, d, localHour(t), TZ); // {decl, eqtime}
  const noon = 720 + 60 * TZ - 4 * lon - eph(y, m, d, 12, TZ).eqtime;
  const dNoon = at(720).decl;
  const T = (t) => 720 + 60 * TZ - 4 * lon - at(t).eqtime;
  const solve = (deg, after) => {
    let t = after ? noon + Hfun(deg, lat, dNoon) : noon - Hfun(deg, lat, dNoon);
    if (!Number.isFinite(t)) return NaN;
    for (let k = 0; k < 7; k++) {
      const s = at(t);
      const nxt = after ? T(t) + Hfun(deg, lat, s.decl) : T(t) - Hfun(deg, lat, s.decl);
      if (!Number.isFinite(nxt)) return NaN;
      if (Math.abs(nxt - t) < 1e-8) { t = nxt; break; }
      t = nxt;
    }
    return t;
  };
  let ta = noon + Hfun(asrAlt(lat, dNoon), lat, dNoon);
  for (let k = 0; k < 7 && Number.isFinite(ta); k++) {
    const s = at(ta);
    const nxt = T(ta) + Hfun(asrAlt(lat, s.decl), lat, s.decl);
    if (!Number.isFinite(nxt)) { ta = NaN; break; }
    if (Math.abs(nxt - ta) < 1e-8) { ta = nxt; break; }
    ta = nxt;
  }
  return {
    fajr: solve(-19.5, false),
    sunrise: solve(HORIZON, false),
    dhuhr: noon,
    asr: ta,
    maghrib: solve(HORIZON, true),
    isha: solve(-17.5, true),
  };
}
const sunEph = (y, m, d, hour) => solar(y, m, d, hour, TZ);
const spaEph = (deltaT) => (y, m, d, hour) => spaSolar(y, m, d, hour, TZ, { deltaT });

const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const rms = (a) => (a.length ? Math.sqrt(mean(a.map((x) => x * x))) : NaN);
const pct = (a, p) => {
  const b = [...a].sort((x, y) => x - y);
  const h = (b.length - 1) * p;
  const lo = Math.floor(h), hi = Math.ceil(h);
  return b[lo] + (b[hi] - b[lo]) * (h - lo);
};
const f = (x, d = 3) => (Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(d) : 'n/a');
const fu = (x, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : 'n/a');
const maxAbs = (a) => {
  let m = 0;
  for (const x of a) if (Math.abs(x) > m) m = Math.abs(x);
  return m;
};

// ---- dates 2022-01-01..2027-12-31 ------------------------------------------
const dates = [];
for (let t = Date.UTC(2022, 0, 1); t <= Date.UTC(2027, 11, 31); t += 86400000) {
  const dt = new Date(t);
  dates.push([dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()]);
}

const out = [];
const say = (s = '') => { out.push(s); console.log(s); };

say('=== independent ephemeris validation: Meeus ch. 25 (sun.mjs) vs NREL SPA (spa.mjs) ===');
say('command: node scripts/probe_ephemeris_spa.mjs');
say(`dates: ${dates.length} days 2022-01-01..2027-12-31; fitted horizon ${HORIZON}; Timezone in solver ${TZ};`);
say('primary SPA time scale Delta T = 0 (matches sun.mjs treating UT clock as the ephemeris JD);');
say('SPA time scale sensitivity with Delta T = 69.2 s (physical TT - UT for 2022-2027) reported separately.');
say('');

// ---- 1. geocentric declination and equation of time ------------------------
const DECL = [], EOT = [], DECL69 = [], EOT69 = [];
let maxDeclAt = null, maxEotAt = null;
const utHours = [0, 6, 12, 18];
for (const [y, m, d] of dates) {
  for (const ut of utHours) {
    const s = sunPos(y, m, d, ut);
    const jd = jdFromDate(y, m, d, ut);
    const p = spaAtJD(jd, 0);
    const dd = (p.decl - s.decl) * 3600;          // arcsec
    const de = (p.eqtime - s.eqtime) * 60;        // seconds of time
    DECL.push(dd); EOT.push(de);
    if (!maxDeclAt || Math.abs(dd) > Math.abs(maxDeclAt.v)) maxDeclAt = { v: dd, y, m, d, ut };
    if (!maxEotAt || Math.abs(de) > Math.abs(maxEotAt.v)) maxEotAt = { v: de, y, m, d, ut };
    const p69 = spaAtJD(jd, 69.2);
    DECL69.push((p69.decl - s.decl) * 3600);
    EOT69.push((p69.eqtime - s.eqtime) * 60);
  }
}
say('--- 1. solar position, geocentric apparent ---');
say(`instants compared: ${DECL.length} (${dates.length} days x ${utHours.length} UT hours)`);
say('quantity                 mean        RMS         mean|d|     p95|d|      max|d|      at');
say(`declination (arcsec)   ${f(mean(DECL)).padStart(10)}  ${fu(rms(DECL)).padStart(10)}  ${fu(mean(DECL.map(Math.abs))).padStart(10)}  ${fu(pct(DECL.map(Math.abs), 0.95)).padStart(10)}  ${fu(maxAbs(DECL)).padStart(10)}   ${maxDeclAt.y}-${String(maxDeclAt.m).padStart(2, '0')}-${String(maxDeclAt.d).padStart(2, '0')} ${String(maxDeclAt.ut).padStart(2, '0')}:00 UT`);
say(`equation of time (s)   ${f(mean(EOT)).padStart(10)}  ${fu(rms(EOT)).padStart(10)}  ${fu(mean(EOT.map(Math.abs))).padStart(10)}  ${fu(pct(EOT.map(Math.abs), 0.95)).padStart(10)}  ${fu(maxAbs(EOT)).padStart(10)}   ${maxEotAt.y}-${String(maxEotAt.m).padStart(2, '0')}-${String(maxEotAt.d).padStart(2, '0')} ${String(maxEotAt.ut).padStart(2, '0')}:00 UT`);
say(`  with SPA Delta T = 69.2 s: declination max |d| ${fu(maxAbs(DECL69))} arcsec (mean ${f(mean(DECL69))}), equation of time max |d| ${fu(maxAbs(EOT69))} s (mean ${f(mean(EOT69))})`);
say('  (sign convention: SPA minus Meeus; declination arcsec, equation of time seconds of time)');
say('');

// ---- 2. event instants and rounded minutes ---------------------------------
const LATS = [22.0, 27.0, 31.6];
const LONS = [25.0, 31.0, 36.9];
const LOCATIONS = [];
for (const lat of LATS) for (const lon of LONS) LOCATIONS.push({ lat, lon });
LOCATIONS.push({ lat: 30.0444, lon: 31.2357 }); // Cairo reference point

const diffS = {};
for (const k of K) diffS[k] = [];
const flips = {};
for (const k of K) flips[k] = { n: 0, total: 0 };
const flipExamples = [];
const altErr = {};
for (const k of ['fajr', 'sunrise', 'asr', 'maghrib', 'isha']) altErr[k] = [];
const altMax = {};
const noonH = [];
let cityDays = 0;
for (const loc of LOCATIONS) {
  for (const [y, m, d] of dates) {
    const ms = modelAt(y, m, d, loc.lat, loc.lon, sunEph);
    const mp = modelAt(y, m, d, loc.lat, loc.lon, spaEph(0));
    cityDays++;
    for (const k of K) {
      const ds = (mp[k] - ms[k]) * 60;
      diffS[k].push(ds);
      flips[k].total++;
      const rs = Math.round(ms[k]), rp = Math.round(mp[k]);
      if (rs !== rp) {
        flips[k].n++;
        if (flipExamples.length < 12) {
          flipExamples.push({ lat: loc.lat, lon: loc.lon, date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, prayer: k, sun: rs, spa: rp, ds });
        }
      }
      if (k !== 'dhuhr') {
        const ut = localHour(ms[k]) - TZ;
        const topo = spaSun(y, m, d, ut, { deltaT: 0, lon: loc.lon, lat: loc.lat });
        const target = k === 'asr' ? asrAlt(loc.lat, topo.decl) : (k === 'fajr' ? -19.5 : k === 'isha' ? -17.5 : HORIZON);
        const err = (topo.e0 - target) * 3600; // arcsec
        altErr[k].push(err);
        if (!altMax[k] || Math.abs(err) > Math.abs(altMax[k].v)) altMax[k] = { v: err, y, m, d, lat: loc.lat, lon: loc.lon };
      } else {
        const ut = localHour(ms[k]) - TZ;
        const topo = spaSun(y, m, d, ut, { deltaT: 0, lon: loc.lon, lat: loc.lat });
        let H = ((topo.Hprime % 360) + 360) % 360;
        if (H > 180) H -= 360;
        noonH.push(H * 3600); // arcsec of hour angle
      }
    }
  }
}
const allDiff = K.flatMap((k) => diffS[k]);
const totalFlips = K.reduce((s, k) => s + flips[k].n, 0);
const totalVals = K.reduce((s, k) => s + flips[k].total, 0);
say('--- 2. prayer-time event instants and rounded-minute output ---');
say(`city-days: ${cityDays} (${LOCATIONS.length} locations x ${dates.length} days); values per prayer: ${cityDays}; total values: ${totalVals}`);
say('prayer     n         mean(s)     RMS(s)      mean|d|(s)  p95|d|(s)   max|d|(s)   rounded flips');
for (const k of K) {
  const a = diffS[k];
  const abs = a.map(Math.abs);
  const fp = flips[k].total ? (100 * flips[k].n / flips[k].total) : NaN;
  say(`${k.padEnd(9)} ${String(a.length).padStart(6)}  ${f(mean(a)).padStart(10)}  ${fu(rms(a)).padStart(9)}  ${fu(mean(abs)).padStart(10)}  ${fu(pct(abs, 0.95)).padStart(10)}  ${fu(maxAbs(a)).padStart(10)}   ${String(flips[k].n).padStart(6)} (${fu(fp)}%)`);
}
say(`${'ALL'.padEnd(9)} ${String(allDiff.length).padStart(6)}  ${f(mean(allDiff)).padStart(10)}  ${fu(rms(allDiff)).padStart(9)}  ${fu(mean(allDiff.map(Math.abs))).padStart(10)}  ${fu(pct(allDiff.map(Math.abs), 0.95)).padStart(10)}  ${fu(maxAbs(allDiff)).padStart(10)}   ${String(totalFlips).padStart(6)} (${fu(totalFlips / totalVals * 100)}%)`);
say('  event difference = SPA minus Meeus in seconds of clock time; positive = SPA event later.');
say('  rounded flips = the rounded minute differs between the two engines for at least one city-day.');
say('');
say('--- 3. SPA topocentric geometric altitude closure at the Meeus event instant ---');
say('prayer     n         mean err(arcsec)  RMS(arcsec)  max|err|(arcsec)');
for (const k of ['fajr', 'sunrise', 'asr', 'maghrib', 'isha']) {
  const a = altErr[k], abs = a.map(Math.abs);
  say(`${k.padEnd(9)} ${String(a.length).padStart(6)}  ${f(mean(a), 2).padStart(15)}  ${fu(rms(a), 2).padStart(11)}  ${fu(maxAbs(a), 2).padStart(16)}`);
}
say(`dhuhr: hour angle at the Meeus noon: mean ${f(mean(noonH), 2)} arcsec, RMS ${fu(rms(noonH), 2)}, max|H| ${fu(maxAbs(noonH), 2)} arcsec (1 arcsec = ${fu(240 / 3600, 3)} s of time)`);
say('  (error = SPA geometric topocentric elevation minus the prescribed altitude for that prayer;');
say('   for Asr the target altitude uses SPA declination at the same instant; 0.1 deg = 360 arcsec)');
say('');
say('--- 4. rounded-minute flip examples (first 12 encountered, scanning location/date/prayer) ---');
if (!flipExamples.length) say('  none');
for (const e of flipExamples) {
  say(`  ${e.date}  lat ${e.lat.toFixed(2)} lon ${e.lon.toFixed(2)}  ${e.prayer.padEnd(8)} Meeus ${String(e.sun).padStart(4)}  SPA ${String(e.spa).padStart(4)}  diff ${f(e.ds)} s`);
}
say('');

// ---- 5. Delta T sensitivity ------------------------------------------------
const CAIRO = { lat: 30.0444, lon: 31.2357 };
const dtDiff = { sun0: {}, sun69: {}, spa69vs0: {} };
for (const k of K) { dtDiff.sun0[k] = []; dtDiff.sun69[k] = []; dtDiff.spa69vs0[k] = []; }
const dtFlips = { k: 0, total: 0 };
const dtFlip69 = { k: 0 };
for (const [y, m, d] of dates) {
  const ms = modelAt(y, m, d, CAIRO.lat, CAIRO.lon, sunEph);
  const m0 = modelAt(y, m, d, CAIRO.lat, CAIRO.lon, spaEph(0));
  const m69 = modelAt(y, m, d, CAIRO.lat, CAIRO.lon, spaEph(69.2));
  for (const k of K) {
    dtDiff.sun0[k].push((m0[k] - ms[k]) * 60);
    dtDiff.sun69[k].push((m69[k] - ms[k]) * 60);
    dtDiff.spa69vs0[k].push((m69[k] - m0[k]) * 60);
    dtFlips.total++;
    if (Math.round(m0[k]) !== Math.round(ms[k])) dtFlips.k++;
    if (Math.round(m69[k]) !== Math.round(ms[k])) dtFlip69.k++;
  }
}
say('--- 5. Delta T sensitivity, Cairo reference point, all 2,191 days ---');
say('comparison                         prayer   mean|d|(s)  max|d|(s)   rounded flips');
for (const [label, key] of [
  ['sun.mjs vs SPA (Delta T 0)', 'sun0'],
  ['sun.mjs vs SPA (Delta T 69.2 s)', 'sun69'],
  ['SPA (Delta T 69.2 s) vs SPA (0)', 'spa69vs0'],
]) {
  for (const k of K) {
    const a = dtDiff[key][k], abs = a.map(Math.abs);
    say(`${label.padEnd(34)} ${k.padEnd(8)} ${fu(mean(abs)).padStart(10)}  ${fu(maxAbs(a)).padStart(10)}`);
  }
  if (key === 'sun0') say(`  rounded flips, sun.mjs vs SPA Delta T 0: ${dtFlips.k} of ${dtFlips.total} values`);
  if (key === 'sun69') say(`  rounded flips, sun.mjs vs SPA Delta T 69.2: ${dtFlip69.k} of ${dtFlips.total} values`);
}
say('');
say('--- 6. interpretation ---');
say('- The two engines are not identical implementations: Meeus ch. 25 is a low-precision');
say('  apparent-sun short form (few periodic terms, no nutation series beyond one term, no');
say('  parallax); SPA uses the full VSOP87 truncation plus 63 nutation terms, aberration,');
say('  nutation and topocentric parallax. Differences of order tenths of an arcsecond /');
say('  fractions of a second are expected and are not a bug in either.');
say('- A solar-position difference only matters if it crosses a minute-rounding boundary.');
say('  The flip count above measures that directly; compare it with the residual RMSE of');
say('  ~0.29-0.30 min (near the 1/sqrt(12) = 0.2887 min quantisation floor).');
say('- No change is made to scripts/lib/sun.mjs or the canonical model.');
say('');

writeFileSync(join(ROOT, 'data', 'ephemeris_spa.md'), out.join('\n') + '\n', 'utf8');
console.log('');
console.log('wrote data/ephemeris_spa.md');
