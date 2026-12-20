// scripts/lib/spa.mjs
//
// NREL Solar Position Algorithm (SPA), Reda & Andreas, NREL/TP-560-34302,
// revised January 2008. Ported from the report's procedure (sections 3.1-3.16),
// Appendix A.1 (equation of time), A.2 (sunrise, transit, sunset) and the
// periodic-term tables A4.2 and A4.3.
//
// This is an INDEPENDENT validation ephemeris. It is not imported by the shipped
// model (scripts/eras_v2.mjs keeps scripts/lib/sun.mjs); it exists so the Meeus
// ch. 25 short formulas behind every published number can be checked against a
// different implementation and methodology. Accuracy of SPA is ~0.0003 deg under
// the report's stated conditions (Table 4, section 4); the short Meeus formulas
// are good to roughly 0.01 deg.
//
// Conventions kept deliberately explicit:
//   - ut is hours since 0h UT (can be fractional or outside 0..24; JD is linear).
//   - deltaT is TT - UT in seconds. Pass 0 to mirror sun.mjs (which treats UT as TT).
//   - lon is degrees EAST (the report's convention, same as sun.mjs callers).
//   - lat is degrees north.
//   - pressure in mbar, temperature in C only affect the refraction term.
const T_L0 = [[175347046.0,0.0,0.0],[3341656.0,4.6692568,6283.07585],[34894.0,4.6261,12566.1517],[3497.0,2.7441,5753.3849],[3418.0,2.8289,3.5231],[3136.0,3.6277,77713.7715],[2676.0,4.4181,7860.4194],[2343.0,6.1352,3930.2097],[1324.0,0.7425,11506.7698],[1273.0,2.0371,529.691],[1199.0,1.1096,1577.3435],[990.0,5.233,5884.927],[902.0,2.045,26.298],[857.0,3.508,398.149],[780.0,1.179,5223.694],[753.0,2.533,5507.553],[505.0,4.583,18849.228],[492.0,4.205,775.523],[357.0,2.92,0.067],[317.0,5.849,11790.629],[284.0,1.899,796.298],[271.0,0.315,10977.079],[243.0,0.345,5486.778],[206.0,4.806,2544.314],[205.0,1.869,5573.143],[202.0,2.458,6069.777],[156.0,0.833,213.299],[132.0,3.411,2942.463],[126.0,1.083,20.775],[115.0,0.645,0.98],[103.0,0.636,4694.003],[102.0,0.976,15720.839],[102.0,4.267,7.114],[99.0,6.21,2146.17],[98.0,0.68,155.42],[86.0,5.98,161000.69],[85.0,1.3,6275.96],[85.0,3.67,71430.7],[80.0,1.81,17260.15],[79.0,3.04,12036.46],[75.0,1.76,5088.63],[74.0,3.5,3154.69],[74.0,4.68,801.82],[70.0,0.83,9437.76],[62.0,3.98,8827.39],[61.0,1.82,7084.9],[57.0,2.78,6286.6],[56.0,4.39,14143.5],[56.0,3.47,6279.55],[52.0,0.19,12139.55],[52.0,1.33,1748.02],[51.0,0.28,5856.48],[49.0,0.49,1194.45],[41.0,5.37,8429.24],[41.0,2.4,19651.05],[39.0,6.17,10447.39],[37.0,6.04,10213.29],[37.0,2.57,1059.38],[36.0,1.71,2352.87],[36.0,1.78,6812.77],[33.0,0.59,17789.85],[30.0,0.44,83996.85],[30.0,2.74,1349.87],[25.0,3.16,4690.48]];
const T_L1 = [[628331966747.0,0.0,0.0],[206059.0,2.678235,6283.07585],[4303.0,2.6351,12566.1517],[425.0,1.59,3.523],[119.0,5.796,26.298],[109.0,2.966,1577.344],[93.0,2.59,18849.23],[72.0,1.14,529.69],[68.0,1.87,398.15],[67.0,4.41,5507.55],[59.0,2.89,5223.69],[56.0,2.17,155.42],[45.0,0.4,796.3],[36.0,0.47,775.52],[29.0,2.65,7.11],[21.0,5.34,0.98],[19.0,1.85,5486.78],[19.0,4.97,213.3],[17.0,2.99,6275.96],[16.0,0.03,2544.31],[16.0,1.43,2146.17],[15.0,1.21,10977.08],[12.0,2.83,1748.02],[12.0,3.26,5088.63],[12.0,5.27,1194.45],[12.0,2.08,4694.0],[11.0,0.77,553.57],[10.0,1.3,6286.6],[10.0,4.24,1349.87],[9.0,2.7,242.73],[9.0,5.64,951.72],[8.0,5.3,2352.87],[6.0,2.65,9437.76],[6.0,4.67,4690.48]];
const T_L2 = [[52919.0,0.0,0.0],[8720.0,1.0721,6283.0758],[309.0,0.867,12566.152],[27.0,0.05,3.52],[16.0,5.19,26.3],[16.0,3.68,155.42],[10.0,0.76,18849.23],[9.0,2.06,77713.77],[7.0,0.83,775.52],[5.0,4.66,1577.34],[4.0,1.03,7.11],[4.0,3.44,5573.14],[3.0,5.14,796.3],[3.0,6.05,5507.55],[3.0,1.19,242.73],[3.0,6.12,529.69],[3.0,0.31,398.15],[3.0,2.28,553.57],[2.0,4.38,5223.69],[2.0,3.75,0.98]];
const T_L3 = [[289.0,5.844,6283.076],[35.0,0.0,0.0],[17.0,5.49,12566.15],[3.0,5.2,155.42],[1.0,4.72,3.52],[1.0,5.3,18849.23],[1.0,5.97,242.73]];
const T_L4 = [[114.0,3.142,0.0],[8.0,4.13,6283.08],[1.0,3.84,12566.15]];
const T_L5 = [[1.0,3.14,0.0]];
const T_B0 = [[280.0,3.199,84334.662],[102.0,5.422,5507.553],[80.0,3.88,5223.69],[44.0,3.7,2352.87],[32.0,4.0,1577.34]];
const T_B1 = [[9.0,3.9,5507.55],[6.0,1.73,5223.69]];
const T_R0 = [[100013989.0,0.0,0.0],[1670700.0,3.0984635,6283.07585],[13956.0,3.05525,12566.1517],[3084.0,5.1985,77713.7715],[1628.0,1.1739,5753.3849],[1576.0,2.8469,7860.4194],[925.0,5.453,11506.77],[542.0,4.564,3930.21],[472.0,3.661,5884.927],[346.0,0.964,5507.553],[329.0,5.9,5223.694],[307.0,0.299,5573.143],[243.0,4.273,11790.629],[212.0,5.847,1577.344],[186.0,5.022,10977.079],[175.0,3.012,18849.228],[110.0,5.055,5486.778],[98.0,0.89,6069.78],[86.0,5.69,15720.84],[86.0,1.27,161000.69],[65.0,0.27,17260.15],[63.0,0.92,529.69],[57.0,2.01,83996.85],[56.0,5.24,71430.7],[49.0,3.25,2544.31],[47.0,2.58,775.52],[45.0,5.54,9437.76],[43.0,6.01,6275.96],[39.0,5.36,4694.0],[38.0,2.39,8827.39],[37.0,0.83,19651.05],[37.0,4.9,12139.55],[36.0,1.67,12036.46],[35.0,1.84,2942.46],[33.0,0.24,7084.9],[32.0,0.18,5088.63],[32.0,1.78,398.15],[28.0,1.21,6286.6],[28.0,1.9,6279.55],[26.0,4.59,10447.39]];
const T_R1 = [[103019.0,1.10749,6283.07585],[1721.0,1.0644,12566.1517],[702.0,3.142,0.0],[32.0,1.02,18849.23],[31.0,2.84,5507.55],[25.0,1.32,5223.69],[18.0,1.42,1577.34],[10.0,5.91,10977.08],[9.0,1.42,6275.96],[9.0,0.27,5486.78]];
const T_R2 = [[4359.0,5.7846,6283.0758],[124.0,5.579,12566.152],[12.0,3.14,0.0],[9.0,3.63,77713.77],[6.0,1.87,5573.14],[3.0,5.47,18849.23]];
const T_R3 = [[145.0,4.273,6283.076],[7.0,3.92,12566.15]];
const T_R4 = [[4.0,2.56,6283.08]];
const NUT = [[0,0,0,0,1,-171996.0,-174.2,92025.0,8.9],[-2,0,0,2,2,-13187.0,-1.6,5736.0,-3.1],[0,0,0,2,2,-2274.0,-0.2,977.0,-0.5],[0,0,0,0,2,2062.0,0.2,-895.0,0.5],[0,1,0,0,0,1426.0,-3.4,54.0,-0.1],[0,0,1,0,0,712.0,0.1,-7.0,0.0],[-2,1,0,2,2,-517.0,1.2,224.0,-0.6],[0,0,0,2,1,-386.0,-0.4,200.0,0.0],[0,0,1,2,2,-301.0,0.0,129.0,-0.1],[-2,-1,0,2,2,217.0,-0.5,-95.0,0.3],[-2,0,1,0,0,-158.0,0.0,0.0,0.0],[-2,0,0,2,1,129.0,0.1,-70.0,0.0],[0,0,-1,2,2,123.0,0.0,-53.0,0.0],[2,0,0,0,0,63.0,0.0,0.0,0.0],[0,0,1,0,1,63.0,0.1,-33.0,0.0],[2,0,-1,2,2,-59.0,0.0,26.0,0.0],[0,0,-1,0,1,-58.0,-0.1,32.0,0.0],[0,0,1,2,1,-51.0,0.0,27.0,0.0],[-2,0,2,0,0,48.0,0.0,0.0,0.0],[0,0,-2,2,1,46.0,0.0,-24.0,0.0],[2,0,0,2,2,-38.0,0.0,16.0,0.0],[0,0,2,2,2,-31.0,0.0,13.0,0.0],[0,0,2,0,0,29.0,0.0,0.0,0.0],[-2,0,1,2,2,29.0,0.0,-12.0,0.0],[0,0,0,2,0,26.0,0.0,0.0,0.0],[-2,0,0,2,0,-22.0,0.0,0.0,0.0],[0,0,-1,2,1,21.0,0.0,-10.0,0.0],[0,2,0,0,0,17.0,-0.1,0.0,0.0],[2,0,-1,0,1,16.0,0.0,-8.0,0.0],[-2,2,0,2,2,-16.0,0.1,7.0,0.0],[0,1,0,0,1,-15.0,0.0,9.0,0.0],[-2,0,1,0,1,-13.0,0.0,7.0,0.0],[0,-1,0,0,1,-12.0,0.0,6.0,0.0],[0,0,2,-2,0,11.0,0.0,0.0,0.0],[2,0,-1,2,1,-10.0,0.0,5.0,0.0],[2,0,1,2,2,-8.0,0.0,3.0,0.0],[0,1,0,2,2,7.0,0.0,-3.0,0.0],[-2,1,1,0,0,-7.0,0.0,0.0,0.0],[0,-1,0,2,2,-7.0,0.0,3.0,0.0],[2,0,0,2,1,-7.0,0.0,3.0,0.0],[2,0,1,0,0,6.0,0.0,0.0,0.0],[-2,0,2,2,2,6.0,0.0,-3.0,0.0],[-2,0,1,2,1,6.0,0.0,-3.0,0.0],[2,0,-2,0,1,-6.0,0.0,3.0,0.0],[2,0,0,0,1,-6.0,0.0,3.0,0.0],[0,-1,1,0,0,5.0,0.0,0.0,0.0],[-2,-1,0,2,1,-5.0,0.0,3.0,0.0],[-2,0,0,0,1,-5.0,0.0,3.0,0.0],[0,0,2,2,1,-5.0,0.0,3.0,0.0],[-2,0,2,0,1,4.0,0.0,0.0,0.0],[-2,1,0,2,1,4.0,0.0,0.0,0.0],[0,0,1,-2,0,4.0,0.0,0.0,0.0],[-1,0,1,0,0,-4.0,0.0,0.0,0.0],[-2,1,0,0,0,-4.0,0.0,0.0,0.0],[1,0,0,0,0,-4.0,0.0,0.0,0.0],[0,0,1,2,0,3.0,0.0,0.0,0.0],[0,0,-2,2,2,-3.0,0.0,0.0,0.0],[-1,-1,1,0,0,-3.0,0.0,0.0,0.0],[0,1,1,0,0,-3.0,0.0,0.0,0.0],[0,-1,1,2,2,-3.0,0.0,0.0,0.0],[2,-1,-1,2,2,-3.0,0.0,0.0,0.0],[0,0,3,2,2,-3.0,0.0,0.0,0.0],[2,-1,0,2,2,-3.0,0.0,0.0,0.0]];

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const norm360 = (x) => ((x % 360) + 360) % 360;
const norm180 = (x) => { let y = norm360(x); if (y > 180) y -= 360; return y; };
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);

/** Julian Day at UT for a Gregorian/Julian calendar date. ut = hours since 0h UT. */
export function jdFromDate(y, m, d, ut = 0) {
  let Y = y, M = m;
  if (M <= 2) { Y -= 1; M += 12; }
  const gregorian = (y > 1582) || (y === 1582 && (m > 10 || (m === 10 && d >= 15)));
  const A = Math.floor(Y / 100);
  const B = gregorian ? 2 - A + Math.floor(A / 4) : 0;
  return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + ut / 24 + B - 1524.5;
}

function sumTerms(rows, jme, power = 1) {
  let s = 0;
  for (const [A, B, C] of rows) s += A * Math.cos(B + C * jme);
  return s;
}

function heliocentric(jme) {
  const L0 = sumTerms(T_L0, jme);
  const L1 = sumTerms(T_L1, jme);
  const L2 = sumTerms(T_L2, jme);
  const L3 = sumTerms(T_L3, jme);
  const L4 = sumTerms(T_L4, jme);
  const L5 = sumTerms(T_L5, jme);
  let L = (L0 + L1 * jme + L2 * jme ** 2 + L3 * jme ** 3 + L4 * jme ** 4 + L5 * jme ** 5) / 1e8;
  L = norm360(L * DEG);
  const B0 = sumTerms(T_B0, jme);
  const B1 = sumTerms(T_B1, jme);
  const B = ((B0 + B1 * jme) / 1e8) * DEG;
  const R0 = sumTerms(T_R0, jme);
  const R1 = sumTerms(T_R1, jme);
  const R2 = sumTerms(T_R2, jme);
  const R3 = sumTerms(T_R3, jme);
  const R4 = sumTerms(T_R4, jme);
  const R = (R0 + R1 * jme + R2 * jme ** 2 + R3 * jme ** 3 + R4 * jme ** 4) / 1e8;
  return { L, B, R };
}

function nutation(jce) {
  const X0 = 297.85036 + 445267.111480 * jce - 0.0019142 * jce ** 2 + jce ** 3 / 189474;
  const X1 = 357.52772 + 35999.050340 * jce - 0.0001603 * jce ** 2 - jce ** 3 / 300000;
  const X2 = 134.96298 + 477198.867398 * jce + 0.0086972 * jce ** 2 + jce ** 3 / 56250;
  const X3 = 93.27191 + 483202.017538 * jce - 0.0036825 * jce ** 2 + jce ** 3 / 327270;
  const X4 = 125.04452 - 1934.136261 * jce + 0.0020708 * jce ** 2 + jce ** 3 / 450000;
  const X = [X0, X1, X2, X3, X4];
  let dpsi = 0, deps = 0;
  for (const r of NUT) {
    const arg = (r[0] * X[0] + r[1] * X[1] + r[2] * X[2] + r[3] * X[3] + r[4] * X[4]) * RAD;
    dpsi += (r[5] + r[6] * jce) * Math.sin(arg);
    deps += (r[7] + r[8] * jce) * Math.cos(arg);
  }
  return { dpsi: dpsi / 36000000, deps: deps / 36000000 };
}

function obliquity(jme, deps) {
  const U = jme / 10;
  const e0 = 84381.448 - 4680.93 * U - 1.55 * U ** 2 + 1999.25 * U ** 3 - 51.38 * U ** 4
    - 249.67 * U ** 5 - 39.05 * U ** 6 + 7.12 * U ** 7 + 27.87 * U ** 8 + 5.79 * U ** 9 + 2.45 * U ** 10;
  return e0 / 3600 + deps;
}

/** Ephemeris quantities at a UT Julian Day. deltaT in seconds. */
export function spaAtJD(jd, deltaT = 0) {
  const jde = jd + deltaT / 86400;
  const jc = (jd - 2451545) / 36525;
  const jce = (jde - 2451545) / 36525;
  const jme = jce / 10;
  const { L, B, R } = heliocentric(jme);
  const Theta = norm360(L + 180);
  const beta = -B;
  const { dpsi, deps } = nutation(jce);
  const eps = obliquity(jme, deps);
  const dlam = -20.4898 / (3600 * R);
  const lambda = Theta + dpsi + dlam;
  const theta0 = norm360(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * jc ** 2 - jc ** 3 / 38710000);
  const theta = theta0 + dpsi * Math.cos(eps * RAD);
  const lambdaR = lambda * RAD, epsR = eps * RAD, betaR = beta * RAD;
  const ra = norm360(Math.atan2(Math.sin(lambdaR) * Math.cos(epsR) - Math.tan(betaR) * Math.sin(epsR), Math.cos(lambdaR)) * DEG);
  const decl = Math.asin(Math.sin(betaR) * Math.cos(epsR) + Math.cos(betaR) * Math.sin(epsR) * Math.sin(lambdaR)) * DEG;
  // Equation of time, Appendix A.1 (minutes; apparent minus mean solar time).
  let M = 280.4664567 + 360007.6982779 * jme + 0.03032028 * jme ** 2 + jme ** 3 / 49931 - jme ** 4 / 15300 - jme ** 5 / 2000000;
  M = norm360(M);
  let E = norm180(M - 0.0057183 - ra + dpsi * Math.cos(epsR));
  let eqtime = 4 * E;
  while (eqtime > 20) eqtime -= 1440;
  while (eqtime < -20) eqtime += 1440;
  return { jd, jde, jc, jce, jme, L, B, R, Theta, beta, dpsi, deps, eps, lambda, theta, ra, decl, eqtime };
}

/** Topocentric quantities for an observer. All angles in degrees except eqtime (min). */
export function spaSun(y, m, d, utHours, { deltaT = 0, lon = 0, lat = 0, elev = 0, pressure = 1013.25, temp = 10 } = {}) {
  const jd = jdFromDate(y, m, d, utHours);
  const p = spaAtJD(jd, deltaT);
  const H = norm360(p.theta + lon - p.ra);
  const xi = 8.794 / (3600 * p.R);
  const u = Math.atan(0.99664719 * Math.tan(lat * RAD));
  const x = Math.cos(u) + (elev / 6378140) * Math.cos(lat * RAD);
  const y2 = 0.99664719 * Math.sin(u) + (elev / 6378140) * Math.sin(lat * RAD);
  const xiR = xi * RAD, HR = H * RAD, dR = p.decl * RAD;
  const dalpha = Math.atan2(-x * Math.sin(xiR) * Math.sin(HR), Math.cos(dR) - x * Math.sin(xiR) * Math.cos(HR));
  const alphaPrime = p.ra + dalpha * DEG;
  const deltaPrime = Math.atan2((Math.sin(dR) - y2 * Math.sin(xiR)) * Math.cos(dalpha), Math.cos(dR) - x * Math.sin(xiR) * Math.cos(HR)) * DEG;
  const Hprime = H - dalpha * DEG;
  const e0 = Math.asin(Math.sin(lat * RAD) * Math.sin(deltaPrime * RAD) + Math.cos(lat * RAD) * Math.cos(deltaPrime * RAD) * Math.cos(Hprime * RAD)) * DEG;
  let delE = 0;
  if (e0 >= -(0.26667 + 0.5667)) {
    delE = (pressure / 1010) * (283 / (273 + temp)) * 1.02
      / (60 * Math.tan((e0 + 10.3 / (e0 + 5.11)) * RAD));
  }
  const elevAngle = e0 + delE;
  const phi = norm360(Math.atan2(Math.sin(Hprime * RAD), Math.cos(Hprime * RAD) * Math.sin(lat * RAD) - Math.tan(deltaPrime * RAD) * Math.cos(lat * RAD)) * DEG);
  const azimuth = norm360(phi + 180);
  return { ...p, H, Hprime, xi, dalpha: dalpha * DEG, alphaPrime, deltaPrime, e0, delE, elev: elevAngle, zenith: 90 - elevAngle, azimuth, topoDecl: deltaPrime, topoRa: alphaPrime };
}

/** Sunrise, transit, sunset in UT hours (Appendix A.2). h0 = -0.8333 deg. */
export function spaEvents(y, m, d, lat, lon, deltaT = 0, elev = 0, h0 = -0.8333) {
  const jd0 = jdFromDate(y, m, d, 0);
  const at0 = (offDays) => {
    const jd = jd0 + offDays;
    const jde = jd + deltaT / 86400;
    const jce = (jde - 2451545) / 36525;
    const jme = jce / 10;
    const { L, B, R } = heliocentric(jme);
    const { dpsi, deps } = nutation(jce);
    const eps = obliquity(jme, deps);
    const lambda = (norm360(L + 180) + dpsi - 20.4898 / (3600 * R)) * RAD;
    const beta = -B * RAD, epsR = eps * RAD;
    const ra = norm360(Math.atan2(Math.sin(lambda) * Math.cos(epsR) - Math.tan(beta) * Math.sin(epsR), Math.cos(lambda)) * DEG);
    const decl = Math.asin(Math.sin(beta) * Math.cos(epsR) + Math.cos(beta) * Math.sin(epsR) * Math.sin(lambda)) * DEG;
    return { ra, decl };
  };
  const p0 = spaAtJD(jd0, deltaT);
  const theta = p0.theta;
  const md = [-1, 0, 1].map(at0);
  const alpha = md.map((v) => v.ra), decl = md.map((v) => v.decl);
  const a0 = alpha[1], d0 = decl[1];
  const phi = lon;
  const m0raw = (a0 - phi - theta) / 360;
  const cosH0 = (Math.sin(h0 * RAD) - Math.sin(lat * RAD) * Math.sin(d0 * RAD)) / (Math.cos(lat * RAD) * Math.cos(d0 * RAD));
  if (!(cosH0 >= -1 && cosH0 <= 1)) return { transit: m0raw * 24, sunrise: NaN, sunset: NaN, alwaysUp: cosH0 > 1, alwaysDown: cosH0 < -1 };
  let H0 = Math.acos(cosH0) * DEG;
  // limit H0 to 0..180 (report step A.2.4)
  H0 = ((H0 % 360) + 360) % 360;
  if (H0 > 180) H0 = 360 - H0;
  const wrap01 = (x) => ((x % 1) + 1) % 1;
  const frac = [wrap01(m0raw), wrap01(m0raw - H0 / 360), wrap01(m0raw + H0 / 360)];
  const th = frac.map((mi) => theta + 360.985647 * mi);
  const n = frac.map((mi) => mi + deltaT / 86400);
  const ap = [], dp = [];
  for (let i = 0; i < 3; i++) {
    const a = alpha[1] - alpha[0], b = alpha[2] - alpha[1], c = b - a;
    const da = decl[1] - decl[0], db = decl[2] - decl[1], dc = db - da;
    const wrapDelta = (v) => (Math.abs(v) > 2 ? wrap01(v) : v);
    const A = wrapDelta(a), Bv = wrapDelta(b), Cv = wrapDelta(c);
    const Ad = wrapDelta(da), Bd = wrapDelta(db), Cd = wrapDelta(dc);
    ap.push(alpha[1] + (n[i] * (A + Bv + Cv * n[i])) / 2);
    dp.push(decl[1] + (n[i] * (Ad + Bd + Cd * n[i])) / 2);
  }
  const Hp = th.map((ti, i) => {
    let H = ti + phi - ap[i];
    H = ((H % 360) + 360) % 360;
    if (H >= 180) H -= 360;
    return H;
  });
  const h = Hp.map((H, i) => Math.asin(Math.sin(lat * RAD) * Math.sin(dp[i] * RAD) + Math.cos(lat * RAD) * Math.cos(dp[i] * RAD) * Math.cos(H * RAD)) * DEG);
  const T = (frac[0] - Hp[0] / 360) * 24;
  const R = (frac[1] + (h[1] - h0) / (360 * Math.cos(dp[1] * RAD) * Math.cos(lat * RAD) * Math.sin(Hp[1] * RAD))) * 24;
  const S = (frac[2] + (h[2] - h0) / (360 * Math.cos(dp[2] * RAD) * Math.cos(lat * RAD) * Math.sin(Hp[2] * RAD))) * 24;
  return { transit: T, sunrise: R, sunset: S, theta0: theta };
}

/** Same shape as sun.mjs solar(): decl + equation of time at local clock hour. */
export function spaSolar(y, m, d, hour = 12, tz = 2, opts = {}) {
  const p = spaSun(y, m, d, hour - tz, opts);
  return { eqtime: p.eqtime, decl: p.decl, ra: p.ra, lambda: p.lambda, theta: p.theta };
}
