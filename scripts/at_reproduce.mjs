// Reproduce Accurate Times 5.7 (IAC) for Cairo 2026-12-18, then attribute each
// difference from ESA to a named term.
//
// AT settings as printed by the program:
//   Lat 30:03:25.0  Lon 31:13:22.0  Ele 50.0 m  Zone 2.00
//   Fajr 19.5  Isha 17.5  Mazhab Standard  all adjustments 0 min
//   Refraction: 10 C, 1010 mb, Humidity 60 %, lapse 0.0065 K/m
//   Delta T 75.7 s
import { sunPos } from "./lib/sun.mjs";

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);
const asin = (x) => Math.asin(x) / RAD, acos = (x) => Math.acos(x) / RAD;

const AT = { lat: 30 + 3 / 60 + 25 / 3600, lon: 31 + 13 / 60 + 22 / 3600, ele: 50, tz: 2, dT: 75.7 };
const Y = 2026, M = 12, D = 18;

const printed = { fajr: "05:12", sunrise: "06:44", dhuhr: "11:52", asr: "14:40", maghrib: "16:59", isha: "18:21" };
const esa = { fajr: "05:12", sunrise: "06:45", dhuhr: "11:51", asr: "14:39", maghrib: "16:58", isha: "18:21" };

const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const fmt = (x) => {
  const y = ((x % 1440) + 1440) % 1440;
  let h = Math.floor(y / 60), m = Math.round(y - h * 60);
  if (m === 60) { h = (h + 1) % 24; m = 0; }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/** Ephemeris at local clock minutes. Delta T applied. */
function pos(minLocal) {
  const utHours = minLocal / 60 - AT.tz + AT.dT / 3600;
  return sunPos(Y, M, D, utHours);
}

/** Solar transit (local clock minutes). */
function transit() {
  const p = pos(720);
  return 720 + 4 * (15 * AT.tz - AT.lon) - p.eqtime;
}

/** Times at an altitude, iterating the declination at the event instant. */
function atAltitude(altDeg, before) {
  let t = before ? 6 * 60 : 18 * 60;
  for (let i = 0; i < 6; i++) {
    const p = pos(t);
    const noon = 720 + 4 * (15 * AT.tz - AT.lon) - p.eqtime;
    const c = (sin(altDeg) - sin(AT.lat) * sin(p.decl)) / (cos(AT.lat) * cos(p.decl));
    if (c > 1 || c < -1) return NaN;
    const H = acos(c); // degrees
    t = noon + (before ? -1 : 1) * 4 * H;
  }
  return t;
}

/** Dip of the horizon for a site h metres above sea level. */
const dip = (ele) => 0.0293 * Math.sqrt(ele);

/** Asr at shadow factor 1, standard (Shafi'i) madhhab. */
function asr() {
  let t = 14 * 60;
  for (let i = 0; i < 6; i++) {
    const p = pos(t);
    const noon = 720 + 4 * (15 * AT.tz - AT.lon) - p.eqtime;
    const cot = 1 + Math.tan(Math.abs(AT.lat - p.decl) * RAD);
    const alt = Math.atan(1 / cot) * DEG;
    const c = (sin(alt) - sin(AT.lat) * sin(p.decl)) / (cos(AT.lat) * cos(p.decl));
    if (c > 1 || c < -1) return NaN;
    t = noon + 4 * acos(c);
  }
  return t;
}

function run(label, horizonDeg, coord = AT) {
  const site = { lat: coord.lat, lon: coord.lon, tz: AT.tz, dT: AT.dT };
  const pos2 = (minLocal) => sunPos(Y, M, D, minLocal / 60 - site.tz + site.dT / 3600);
  const transit2 = () => { const p = pos2(720); return 720 + 4 * (15 * site.tz - site.lon) - p.eqtime; };
  const atAlt = (altDeg, before) => {
    let t = before ? 6 * 60 : 18 * 60;
    for (let i = 0; i < 6; i++) {
      const p = pos2(t);
      const noon = 720 + 4 * (15 * site.tz - site.lon) - p.eqtime;
      const c = (sin(altDeg) - sin(site.lat) * sin(p.decl)) / (cos(site.lat) * cos(p.decl));
      if (c > 1 || c < -1) return NaN;
      t = noon + (before ? -1 : 1) * 4 * acos(c);
    }
    return t;
  };
  const asr2 = () => {
    let t = 14 * 60;
    for (let i = 0; i < 6; i++) {
      const p = pos2(t);
      const noon = 720 + 4 * (15 * site.tz - site.lon) - p.eqtime;
      const cot = 1 + Math.tan(Math.abs(site.lat - p.decl) * RAD);
      const alt = Math.atan(1 / cot) * DEG;
      const c = (sin(alt) - sin(site.lat) * sin(p.decl)) / (cos(site.lat) * cos(p.decl));
      if (c > 1 || c < -1) return NaN;
      t = noon + 4 * acos(c);
    }
    return t;
  };
  return {
    label, horizonDeg,
    r: { fajr: atAlt(-19.5, true), sunrise: atAlt(horizonDeg, true), dhuhr: transit2(), asr: asr2(), maghrib: atAlt(horizonDeg, false), isha: atAlt(-17.5, false) },
  };
}

const hzFlat = -0.8333;
const hzDip = -0.8333 - dip(AT.ele);

const variants = [
  run("flat -0.8333 (no elevation)", hzFlat),
  run(`-0.8333 with 50 m dip (${hzDip.toFixed(4)})`, hzDip),
];

for (const v of variants) {
  console.log(`\n${v.label}`);
  console.log("prayer      model    printed  esa   model-AT  AT-ESA");
  let hit = 0;
  for (const k of Object.keys(v.r)) {
    const m = v.r[k];
    const dAT = m - toMin(printed[k]);
    const dESA = toMin(printed[k]) - toMin(esa[k]);
    if (Math.abs(dAT) < 0.5) hit++;
    console.log(
      `${k.padEnd(10)} ${fmt(m)}    ${printed[k]}    ${esa[k]}   ${(dAT >= 0 ? "+" : "")}${dAT.toFixed(2).padStart(7)}   ${(dESA >= 0 ? "+" : "")}${dESA}`
    );
  }
  console.log(`  minutes reproduced: ${hit} of 6`);
}

// Per-prayer cost of the elevation term alone.
const flat = variants[0].r, dipR = variants[1].r;
console.log("\nCost of the 50 m elevation term (minutes):");
for (const k of Object.keys(flat)) {
  console.log(`  ${k.padEnd(10)} ${(dipR[k] - flat[k]).toFixed(2).padStart(6)}`);
}

// ---- does the +1 on Dhuhr/Asr come from the longitude difference? -----------
// ESA's own Cairo point vs the AT default, same program settings otherwise.
const ESA_COORD = { lat: 30.0444196, lon: 31.2357116 };
const FIT_COORD = { lat: 30.046, lon: 31.283 };
console.log("\nLongitude of the Cairo point, three sources:");
console.log(`  AT default      ${AT.lon.toFixed(6)}  (31:13:22.0)`);
console.log(`  ESA served      ${ESA_COORD.lon.toFixed(6)}  (31.2357116)`);
console.log(`  this project    ${FIT_COORD.lon.toFixed(6)}  (fitted)`);
console.log(`\n  AT -> ESA served : +${((ESA_COORD.lon - AT.lon) * 4).toFixed(2)} min of transit (later)`);
console.log(`  AT -> fitted     : +${((FIT_COORD.lon - AT.lon) * 4).toFixed(2)} min of transit (later)`);
console.log(`  observed Dhuhr   : ${toMin(printed.dhuhr)} (AT) vs ${toMin(esa.dhuhr)} (ESA), difference ${toMin(esa.dhuhr) - toMin(printed.dhuhr)} min`);

// Which longitude, and only which, puts Dhuhr and Asr on ESA's printed minutes?
const better = run("ESA fitted coordinate", hzDip, FIT_COORD);
console.log("\nSame AT settings, but computed at this project's fitted Cairo point:");
for (const k of Object.keys(better.r)) {
  const m = better.r[k];
  const d = m - toMin(esa[k]);
  console.log(`  ${k.padEnd(10)} model ${fmt(m)}   ESA ${esa[k]}   ${(d >= 0 ? "+" : "")}${d.toFixed(2).padStart(6)}`);
}
