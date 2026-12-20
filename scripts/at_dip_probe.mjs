// Probe: fixes the sign and size of the 50 m elevation dip used by Accurate Times 5.7.
//
// Finding it proves (FINDINGS §20.6): a 50 m dip moves the horizon from -0.833 to about
// -1.040 deg, which ADVANCES sunrise by ~1.1 min and DELAYS sunset by ~1.1 min. Accurate
// Times' own 2026 Cairo export sits +2.45 min late on Maghrib but only +0.01 min on
// Sunrise, so its elevation field cannot produce the observed asymmetry -- the offset can.
// Elevation is therefore ruled out as an explanation of the AT-vs-ESA disagreement, and its
// presence in the program's settings is not evidence that ESA uses an elevation term
// (§12.7 rules that out independently: per-city inverted-horizon spread 0.0067 deg).
import { solarNoonMin, sunPos } from "./lib/sun.mjs";

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

// Cairo as ESA's own fitting recovers it (city_fit.json), plus AT's coordinate.
const LON = 31.283, LAT = 30.046, TZ = 2;

function event(hdur, alt) {
  // hour angle (deg) for altitude `alt`
  const d = alt * RAD, p = LAT * RAD, dec = hdur.decl * RAD;
  const c = (Math.sin(d) - Math.sin(p) * Math.sin(dec)) / (Math.cos(p) * Math.cos(dec));
  if (c > 1 || c < -1) return null;
  return Math.acos(c) * DEG;
}

function times(y, m, d, dipDeg, tzShift = 0) {
  const noon = solarNoonMin(y, m, d, LON, TZ + tzShift, 12);
  const sp = sunPos(y, m, d, 12 - TZ - tzShift);
  const H = event(sp, dipDeg);
  return { sunrise: noon - 4 * H, sunset: noon + 4 * H, dip: dipDeg };
}

// geometric dip of 50 m above the horizon
function dipOf(heightM) {
  return Math.acos(6371000 / (6371000 + heightM)) * DEG;
}

const dip50 = dipOf(50);
console.log("dip for 50 m =", dip50.toFixed(4), "deg");
console.log("so AT's horizon at Cairo is about", (0.833 + dip50).toFixed(4), "deg vs ESA 0.833");

let rows = [];
let accum = { sr: 0, ss: 0, n: 0 };
let diffs = { sr: [], ss: [] };
for (let m = 1; m <= 12; m++) {
  for (let d = 1; d <= 28; d++) {
    const a = times(2026, m, d, 0.833);
    const b = times(2026, m, d, 0.833 + dip50);
    if (!a.sunrise || !b.sunrise) continue;
    diffs.sr.push(a.sunrise - b.sunrise);
    diffs.ss.push(a.sunset - b.sunset);
    accum.n++;
  }
}
const mean = (x) => x.reduce((s, v) => s + v, 0) / x.length;
const rnd = (x) => Math.round(x * 100) / 100;
console.log("n =", accum.n);
console.log("sunrise: Ele=0 minus Ele=50  mean", rnd(mean(diffs.sr)), "min");
console.log("sunset : Ele=0 minus Ele=50  mean", rnd(mean(diffs.ss)), "min");
console.log("  -> turning elevation off makes Sunrise LATER and Maghrib EARLIER by that much");
console.log("  exact-minute agreement expected to move:", 
  "sunrise +", rnd(mean(diffs.sr)), "maghrib -", rnd(mean(diffs.ss)));
