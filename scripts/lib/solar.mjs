// Minimal NOAA solar ephemeris — enough for 1-minute prayer-time forensics.
// All angles in degrees, times in minutes.

const RAD = Math.PI / 180;
const sin = (d) => Math.sin(d * RAD);
const cos = (d) => Math.cos(d * RAD);
const tan = (d) => Math.tan(d * RAD);
const asin = (x) => Math.asin(x) / RAD;
const acos = (x) => Math.acos(x) / RAD;
const atan = (x) => Math.atan(x) / RAD;

export function dayOfYear(y, m, d) {
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1;
}

// NOAA fractional-year functions. hour = local clock hour (only used for the
// slow seasonal term; error from using local vs UTC time is negligible <0.02deg).
export function solar(y, m, d, hour = 12) {
  const n = dayOfYear(y, m, d);
  const g = ((2 * Math.PI) / 365) * (n - 1 + (hour - 12) / 24);

  const eqtime = 229.18 * (
    0.000075 +
    0.001868 * Math.cos(g) -
    0.032077 * Math.sin(g) -
    0.014615 * Math.cos(2 * g) -
    0.040849 * Math.sin(2 * g)
  ); // minutes

  const decl = (
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g)
  ) / RAD; // degrees

  return { eqtime, decl };
}

// local solar noon in minutes after local midnight
export function solarNoonMin(y, m, d, lonEast, tzHours, hour = 12) {
  const { eqtime } = solar(y, m, d, hour);
  return 720 + 4 * (15 * tzHours - lonEast) - eqtime;
}

// local time (minutes) at hour-angle H (degrees, positive = afternoon) for decl
export function fromHourAngle(noonMin, H, before = false) {
  return noonMin + (before ? -1 : 1) * H * 4;
}

// hour angle between noon and a given local time
export function hourAngle(noonMin, tMin) {
  return ((tMin - noonMin) * 0.25);
}

// latitude implied by a day length (minutes between sunrise and sunset)
export function latFromDayLength(dayLenMin, decl) {
  const H = dayLenMin / 8; // hours*15/2 = minutes/8
  const h0 = -0.833;
  const A = cos(decl) * cos(H);
  const B = sin(decl);
  const R = Math.hypot(A, B);
  const s = sin(h0) / R;
  if (Math.abs(s) > 1) return null;
  const phi0 = Math.atan2(B, A) / RAD;
  const d = acos(s);
  // two mathematical solutions; the physical one is near Egypt (20..33 N)
  for (const phi of [phi0 + d, phi0 - d, phi0 + d - 360, phi0 - d + 360]) {
    const p = ((phi % 360) + 540) % 360 - 180;
    if (p > 20 && p < 33) return p;
  }
  return null;
}

// depression angle implied by a twilight time
export function depressionAngle(noonMin, tMin, lat, decl) {
  const H = Math.abs(hourAngle(noonMin, tMin));
  const sinh = sin(lat) * sin(decl) + cos(lat) * cos(decl) * cos(H);
  if (sinh > 1 || sinh < -1) return null;
  return -asin(sinh);
}

// Asr: altitude when shadow = t * object height, evaluated at declination dec
export function asrAltitude(lat, decl, t = 1) {
  const cotAlt = t + tan(Math.abs(lat - decl));
  const alt = Math.atan(1 / cotAlt) / RAD;
  return alt;
}

export function asrHourAngle(lat, decl, t = 1) {
  const alt = asrAltitude(lat, decl, t);
  const c = (sin(alt) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl));
  if (c < -1 || c > 1) return null;
  return acos(c);
}

export const fmt = (min) => {
  if (min == null || Number.isNaN(min)) return '--:--';
  let x = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(x / 60);
  const m = Math.round(x - h * 60);
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

export const parseHM = (s) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};
