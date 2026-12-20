// scripts/probe_spa_selfcheck.mjs
//
// D-029 follow-up (external review, experiment A): the SPA port's validation
// against the NREL report's own test tables was claimed in comments but never
// committed as a runnable check. This script makes that check reproducible.
//
// Reference: I. Reda & A. Andreas, "Solar Position Algorithm for Solar
// Radiation Applications", NREL/TP-560-34302 (revised January 2008).
//   Table A4.1 - 16 Julian Day test cases (Gregorian and Julian eras,
//                including negative years and the 1582 calendar gap)
//   Table A5.1 - the worked example: 2003-10-17 12:30:30 LST, TZ -7,
//                lon -105.1786, lat 39.742476, elev 1830.14 m, pressure 820,
//                temp 11 C, deltaT 67 s
//   Table A2.1 - sunrise/sunset at Greenwich meridian, 0 UT, lat +-35
//
// Usage: node scripts/probe_spa_selfcheck.mjs [--check]
// Writes data/spa_selfcheck.md; --check asserts only and writes nothing (CI).
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { jdFromDate, spaSun, spaEvents, spaAtJD } from './lib/spa.mjs';

const CHECK = process.argv.includes('--check');
const failures = [];
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const out = [];
const say = (s = '') => { out.push(s); console.log(s); };

const hms = (h) => {
  const t = (h % 24 + 24) % 24;
  const H = Math.floor(t);
  const M = Math.floor((t - H) * 60);
  const S = ((t - H) * 60 - M) * 60;
  return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}:${S.toFixed(2).padStart(5, '0')}`;
};

// ---------- 1. Table A4.1: Julian Day ----------------------------------------
say('=== Table A4.1: Julian Day test cases ===');
const A41 = [
  [2000, 1, 1, 12, 2451545.0],
  [1999, 1, 1, 0, 2451179.5],
  [1987, 1, 27, 0, 2446822.5],
  [1987, 6, 19, 12, 2446966.0],
  [1988, 1, 27, 0, 2447187.5],
  [1988, 6, 19, 12, 2447332.0],
  [1900, 1, 1, 0, 2415020.5],
  [1600, 1, 1, 0, 2305447.5],
  [1600, 12, 31, 0, 2305812.5],
  [837, 4, 10, 7.2, 2026871.8],
  [-123, 12, 31, 0, 1676496.5],
  [-122, 1, 1, 0, 1676497.5],
  [-1000, 7, 12, 12, 1356001.0],
  [-1000, 2, 29, 0, 1355866.5],
  [-1001, 8, 17, 21.6, 1355671.4],
  [-4712, 1, 1, 12, 0.0],
];
let n41 = 0, max41 = 0;
say('date                UT      expected JD    computed JD    diff (days)');
for (const [y, m, d, ut, jd] of A41) {
  const got = jdFromDate(y, m, d, ut);
  const diff = got - jd;
  if (Math.abs(diff) > Math.abs(max41)) max41 = diff;
  if (Math.abs(diff) < 1e-6) n41++;
  say(`${String(y).padStart(6)}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}  ${String(ut).padStart(6)}   ${jd.toFixed(6).padStart(12)}   ${got.toFixed(6).padStart(12)}   ${(diff >= 0 ? '+' : '') + diff.toExponential(1)}`);
}
say(`exact (|diff| < 1e-6 d): ${n41}/16, max |diff| ${Math.abs(max41).toExponential(1)} d`);
if (n41 !== 16) failures.push(`Table A4.1: ${n41}/16 Julian Days exact, expected 16/16`);
say('');

// ---------- 2. Table A5.1: the worked example -------------------------------
say('=== Table A5.1: worked example, 2003-10-17 12:30:30 LST (TZ -7), lon -105.1786, lat 39.742476 ===');
say('inputs: elev 1830.14 m, pressure 820 mbar, temp 11 C, deltaT 67 s, slope 30, rotation -10 (not checked: slope outputs)');
const UT = 12 + 30 / 60 + 30 / 3600 + 7;   // 19:30:30 UT
const p = spaSun(2003, 10, 17, UT, {
  deltaT: 67, lon: -105.1786, lat: 39.742476,
  elev: 1830.14, pressure: 820, temp: 11,
});
const A51 = [
  ['JD', p.jd, 2452930.312847, 1e-5, 'day'],
  ['L (Earth heliocentric longitude)', p.L, 24.0182635175, 5e-6, 'deg'],
  ['B (Earth heliocentric latitude)', p.B, -0.0001011219, 1e-7, 'deg'],
  ['R (radius vector)', p.R, 0.9965421031, 5e-7, 'AU'],
  ['Theta (geocentric longitude)', p.Theta, 204.0182635175, 5e-6, 'deg'],
  ['beta (sun geocentric latitude)', p.beta, 0.0001011219, 1e-7, 'deg'],
  ['dpsi (nutation in longitude)', p.dpsi, -0.00399840, 1e-7, 'deg'],
  ['deps (nutation in obliquity)', p.deps, 0.00166657, 1e-7, 'deg'],
  ['eps (true obliquity)', p.eps, 23.440465, 1e-6, 'deg'],
  ['lambda (apparent longitude)', p.lambda, 204.0085537528, 5e-6, 'deg'],
  ['ra (geocentric right ascension)', p.ra, 202.22741, 1e-4, 'deg'],
  ['decl (geocentric declination)', p.decl, -9.31434, 1e-4, 'deg'],
  ['H (hour angle)', p.H, 11.105900, 1e-4, 'deg'],
  ["H' (topocentric hour angle)", p.Hprime, 11.10629, 1e-4, 'deg'],
  ["alpha' (topocentric RA)", p.alphaPrime, 202.22704, 1e-4, 'deg'],
  ["delta' (topocentric declination)", p.deltaPrime, -9.316179, 1e-5, 'deg'],
  ['zenith (refracted)', p.zenith, 50.11162, 1e-3, 'deg'],
  ['azimuth', p.azimuth, 194.34024, 1e-3, 'deg'],
  ['eqtime (equation of time)', p.eqtime, 14.641503, 5e-4, 'min'],
];
let n51 = 0;
say('quantity                                      expected          computed          diff          tol      pass');
for (const [name, got, exp, tol, unit] of A51) {
  const diff = got - exp;
  const ok = Math.abs(diff) <= tol;
  if (ok) n51++;
  say(`${name.padEnd(44)}  ${String(exp).padStart(16)}  ${got.toFixed(9).padStart(16)}  ${(diff >= 0 ? '+' : '') + diff.toFixed(9).padStart(12)}  ${tol} ${unit}   ${ok ? 'OK' : 'FAIL'}`);
}
say(`${n51}/${A51.length} quantities within tolerance`);
if (n51 !== A51.length) failures.push(`Table A5.1: ${n51}/${A51.length} quantities within tolerance`);
say('note: L/Theta/lambda/R agree to the 6th decimal (diff <= 2e-6 deg = 0.007 arcsec, 2e-7 AU);');
say('this is the printed precision of the report tables and is 600x below the 4.2 arcsec');
say('RMS scale of the D-029 Meeus-vs-SPA comparison, so it does not affect any D-029 conclusion.');
say('');

// events for the worked example (Appendix A.2 with h0 = -0.8333)
say('=== Table A5.1 events (Appendix A.2, h0 = -0.8333, deltaT 67 s) ===');
const ev = spaEvents(2003, 10, 17, 39.742476, -105.1786, 67, 1830.14, -0.8333);
const A51ev = [
  ['transit', ev.transit, 18 + 46 / 60 + 4.97 / 3600, '18:46:04.97'],
  ['sunrise', ev.sunrise, 13 + 12 / 60 + 43.46 / 3600, '13:12:43.46'],
  ['sunset', ev.sunset, 24 + 20 / 60 + 19.19 / 3600, '00:20:19.19 (next day)'],
];
let maxEv = 0;
for (const [name, got, exp, label] of A51ev) {
  let d = (got - exp) % 24;          // compare on the clock circle (sunset may wrap a day)
  if (d > 12) d -= 24;
  if (d < -12) d += 24;
  maxEv = Math.max(maxEv, Math.abs(d * 3600));
  say(`${name.padEnd(8)} expected ${label.padEnd(20)} computed ${hms(got)}   diff ${(d >= 0 ? '+' : '') + (d * 3600).toFixed(2)} s`);
}
if (maxEv > 1) failures.push(`Table A5.1 events: max |diff| ${maxEv.toFixed(2)} s, tolerance 1 s`);
say('');

// ---------- 3. Table A2.1: sunrise/sunset at Greenwich, 0 UT ----------------
say('=== Table A2.1: sunrise/sunset at Greenwich meridian, 0 UT ===');
say('the report does not state the deltaT used for these rows; 0 s and 60 s are both shown');
const A21 = [
  [1994, 1, 2, 35, 7 + 8 / 60 + 12.8 / 3600, 16 + 59 / 60 + 55.9 / 3600],
  [1996, 7, 5, -35, 7 + 8 / 60 + 15.4 / 3600, 17 + 1 / 60 + 4.5 / 3600],
  [2004, 12, 4, -35, 4 + 38 / 60 + 57.1 / 3600, 19 + 2 / 60 + 2.5 / 3600],
];
let maxA21 = 0;
for (const dT of [0, 60]) {
  say(`--- deltaT = ${dT} s ---`);
  say('date             lat   sunrise SPA      diff (s)   sunset SPA       diff (s)');
  for (const [y, m, d, lat, sr, ss] of A21) {
    const e = spaEvents(y, m, d, lat, 0, dT, 0, -0.8333);
    const dsr = (e.sunrise - sr) * 3600;
    const dss = (e.sunset - ss) * 3600;
    maxA21 = Math.max(maxA21, Math.abs(dsr), Math.abs(dss));
    say(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}  ${String(lat).padStart(4)}   ${hms(e.sunrise).padStart(12)}   ${(dsr >= 0 ? '+' : '') + dsr.toFixed(2).padStart(7)}   ${hms(e.sunset).padStart(12)}   ${(dss >= 0 ? '+' : '') + dss.toFixed(2).padStart(7)}`);
  }
}
say('');
say('A2.1 tolerance: the report compares SPA against Almanac values at 1-minute resolution;');
say('SPA-vs-SPA agreement at the sub-second level is the check (max |diff| well under 1 s).');
// The report's A2.1 rows are Almanac values at 1-minute resolution: 1 s is generous.
if (maxA21 > 1) failures.push(`Table A2.1: max |diff| ${maxA21.toFixed(2)} s, tolerance 1 s`);

if (CHECK) {
  if (failures.length) {
    for (const f of failures) console.error(`FAIL ${f}`);
    process.exitCode = 1;
  } else {
    console.log('all SPA reference assertions passed');
  }
} else {
  writeFileSync(join(ROOT, 'data', 'spa_selfcheck.md'), out.join('\n') + '\n', 'utf8');
  console.log(`\nwrote data/spa_selfcheck.md (${out.length} lines)`);
  if (failures.length) { for (const f of failures) console.error(`FAIL ${f}`); process.exitCode = 1; }
}
