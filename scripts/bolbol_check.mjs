// Check Bolbol 2015's "ESA Asr is not reproducible" claim for Cairo 2015-04-20.
import { sunPos, solarNoonMin } from './lib/sun.mjs';

const lat = 30.05, lon = 31.2333;   // paper's Cairo: 30°03'N 31°14'E
const y = 2015, m = 4, d = 20, tz = 2;

const { decl, eqtime } = sunPos(y, m, d, 12 - tz);
const noon = solarNoonMin(y, m, d, lon, tz);

const hm = (min) => {
  min = ((min % 1440) + 1440) % 1440;
  const mm = Math.floor(min), s = Math.round((min - mm) * 60);
  return `${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

// hour angle (minutes) for a given solar altitude (deg, negative = below horizon)
const hourAngleMin = (alt) => {
  const c = (Math.sin(alt * Math.PI / 180) - Math.sin(lat * Math.PI / 180) * Math.sin(decl * Math.PI / 180))
    / (Math.cos(lat * Math.PI / 180) * Math.cos(decl * Math.PI / 180));
  return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI * 4;
};

console.log(`date ${y}-04-20  decl ${decl.toFixed(5)}  eqtime ${eqtime.toFixed(3)} min  noon ${hm(noon)}`);
console.log(`noon shadow ratio tan|lat-decl| = ${Math.tan(Math.abs(lat - decl) * Math.PI / 180).toFixed(4)}`);

// ---- Asr, done correctly (Shafi: shadow = 1 stick + noon shadow)
const noonShadow = Math.tan(Math.abs(lat - decl) * Math.PI / 180);
const shafiRatio = 1 + noonShadow;
const shafiAlt = Math.atan(1 / shafiRatio) * 180 / Math.PI;
const tShafi = hourAngleMin(shafiAlt);
console.log(`\n--- ASR ---`);
console.log(`Shafi shadow ratio = ${shafiRatio.toFixed(4)} (paper: 1.374 reverse-engineered)`);
console.log(`Shafi altitude     = ${shafiAlt.toFixed(3)} deg  -> z = ${(90 - shafiAlt).toFixed(3)}`);
console.log(`Shafi hour angle   = ${tShafi.toFixed(2)} min   paper's ASA-matching t = ${(3 * 60 + 35 + 55.51 / 60).toFixed(2)} min`);
console.log(`Asr (Shafi)        = ${hm(noon + tShafi)}   <-- ESA published 15:30`);
const paperAlt = Math.atan(1 / 1.5) * 180 / Math.PI;
console.log(`Asr (paper's 1.5x) = ${hm(noon + hourAngleMin(paperAlt))}   <-- paper computed 15:46:46 (z=${(90 - paperAlt).toFixed(2)})`);

// ---- Sunrise / sunset
console.log(`\n--- SUNRISE / SUNSET ---`);
console.log(`sunrise geom 0     ${hm(noon - hourAngleMin(0))}   ESA 05:23`);
console.log(`sunrise -0.833     ${hm(noon - hourAngleMin(-0.833))}`);
console.log(`sunset  geom 0     ${hm(noon + hourAngleMin(0))}   ESA 18:25`);
console.log(`sunset  -0.833     ${hm(noon + hourAngleMin(-0.833))}`);
console.log(`paper geom sunset  18:20:42, sunrise 05:27:26`);

// ---- Fajr / Isha
console.log(`\n--- FAJR / ISHA ---`);
console.log(`Fajr 18.0   ${hm(noon - hourAngleMin(-18))}  (paper computed 03:59:19)`);
console.log(`Fajr 19.5   ${hm(noon - hourAngleMin(-19.5))}  <-- ESA 03:51`);
console.log(`Isha 18.0   ${hm(noon + hourAngleMin(-18))}  (paper computed 19:48:49)`);
console.log(`Isha 17.5   ${hm(noon + hourAngleMin(-17.5))}  <-- ESA 19:47`);
