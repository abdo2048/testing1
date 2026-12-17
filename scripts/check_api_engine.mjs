import { solar, solarNoonMin } from './lib/solar.mjs';

const D2R = Math.PI / 180;
const CITIES = [
  ['Cairo', 30.0444, 31.2357],
  ['Alex', 31.2001, 29.9187],
  ['Aswan', 24.0889, 32.8998],
  ['Luxor', 25.6872, 32.6396],
  ['Matruh', 31.3543, 27.2373],
  ['Hurghada', 27.2579, 33.8116],
];

const Y = 2026, M = 12, D = 7, TZ = 2;
const hm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const rnd = (m) => Math.round(m);

function times(lat, lng) {
  const { decl, eqtime } = solar(Y, M, D, 12);
  const noon = solarNoonMin(Y, M, D, lng, TZ, 12);
  const H = (altDeg) => {
    const cosH = (Math.sin(altDeg * D2R) - Math.sin(lat * D2R) * Math.sin(decl * D2R)) /
                 (Math.cos(lat * D2R) * Math.cos(decl * D2R));
    return Math.acos(Math.max(-1, Math.min(1, cosH))) / D2R * 4; // minutes
  };
  const fajr = noon - H(-19.5);
  const sunrise = noon - H(-0.833);
  const maghrib = noon + H(-0.833);
  const isha = noon + H(-17.5);
  // Asr, shadow factor 1, iterated twice on declination
  let t = noon;
  for (let k = 0; k < 2; k++) {
    const s = solar(Y, M, D, (t + eqtime) / 60 + 12 - TZ);
    const alt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - s.decl) * D2R))) / D2R;
    t = noon + H(alt);
  }
  return { fajr: rnd(fajr), sunrise: rnd(sunrise), dhuhr: rnd(noon), asr: rnd(t), maghrib: rnd(maghrib), isha: rnd(isha) };
}

const P = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
let eq = 0, tot = 0;
console.log('city'.padEnd(10), P.map(p => p.padStart(9)).join(''), '   (ours − api)');
for (const [name, lat, lng] of CITIES) {
  const j = await (await fetch(`https://api.misrquran.gov.eg/api/PrayerTimes/GetTodaysTimes?lat=${lat}&lng=${lng}&dayLightSaving=false&timezone=Africa%2FCairo`, { headers: { 'User-Agent': 'Mozilla/5.0' } })).json();
  const mine = times(lat, lng);
  const row = P.map(p => {
    const d = mine[p] - (hm(j[p]) + TZ * 60);
    tot++; if (d === 0) eq++;
    return `${d > 0 ? '+' : ''}${d}`.padStart(9);
  });
  console.log(name.padEnd(10), row.join(''));
  if (name === 'Cairo') console.log('  ours:', P.map(p => mine[p]).join(' '), '| api local:', P.map(p => hm(j[p]) + 120).join(' '));
}
console.log(`\nexact ${eq}/${tot} = ${((eq / tot) * 100).toFixed(1)}%`);
