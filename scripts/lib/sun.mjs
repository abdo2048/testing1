// Meeus solar position (accuracy ~1 s of time in the equation of time).
// Same shape as lib/solar.mjs so callers can swap the import.
import { latFromDayLength, asrAltitude, parseHM, fmt } from './solar.mjs';
export { latFromDayLength, asrAltitude, parseHM, fmt };

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const norm360 = (x) => ((x % 360) + 360) % 360;

/** Julian Day at 0h TT for a Gregorian date. */
export function jd0(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

/** Apparent solar coordinates. hourUT = UT hours since 0h. */
export function sunPos(y, m, d, hourUT = 0) {
  const JD = jd0(y, m, d) + hourUT / 24;
  const T = (JD - 2451545) / 36525;

  const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * RAD) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M * RAD) +
    0.000289 * Math.sin(3 * M * RAD);

  const trueLong = L0 + C;
  const Om = 125.04 - 1934.136 * T;
  const lambda = trueLong - 0.00569 - 0.00478 * Math.sin(Om * RAD);

  const eps0 = 23.4392911 - (46.815 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600;
  const eps = eps0 + 0.00256 * Math.cos(Om * RAD);
  const e = eps * RAD;
  const l = lambda * RAD;

  const ra = norm360(Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) * DEG);
  const decl = Math.asin(Math.sin(e) * Math.sin(l)) * DEG;

  // Equation of time (minutes): apparent − mean solar time.
  let eqtime = 4 * (L0 - 0.0057183 - ra);
  while (eqtime > 20) eqtime -= 1440;
  while (eqtime < -20) eqtime += 1440;

  return { eqtime, decl, ra, lambda };
}

/** Declination + equation of time at ~local noon. hour is local clock hour. */
export function solar(y, m, d, hour = 12, tz = 2) {
  return sunPos(y, m, d, hour - tz);
}

/** Local clock minutes of solar transit. */
export function solarNoonMin(y, m, d, lonEast, tzHours, hour = 12) {
  const { eqtime } = sunPos(y, m, d, hour - tzHours);
  return 720 + 4 * (15 * tzHours - lonEast) - eqtime;
}
