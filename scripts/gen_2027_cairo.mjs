// Generate the 2027 Cairo prayer-time calendar from the reconstructed ESA method,
// then score it against the Cairo block extracted from the leaked 2027 table.
//
// Method (fixed by the reconstruction in FINDINGS §6-§8):
//   coords   Cairo from data/city_fit.json  (recovered from Dhuhr + day length)
//   Fajr     sun 19.5 deg below the horizon
//   Sunrise  sun 0.833 deg below the horizon
//   Dhuhr    solar transit
//   Asr      Shafi  shadow = 1x object + noon shadow
//   Maghrib  sunrise mirrored
//   Isha     sun 17.5 deg below the horizon
//   rounding nearest minute, after a per-prayer sub-minute bias
//
// Outputs: data/esa_2027_cairo.json  data/esa_2027_cairo.sql

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, asrAltitude } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const RAD = Math.PI / 180;
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

// Sub-minute bias per prayer, in seconds (fitted on 692k archived values).
const BIAS = { fajr: -4, sunrise: -4, dhuhr: 0, asr: 4, maghrib: 8, isha: 8 };

const AR_PRAYER = {
  fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر',
  asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
};
const AR_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const H = (alt, lat, decl) => {
  const c = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
    (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  return Math.abs(c) > 1 ? null : (Math.acos(c) * 180) / Math.PI;
};

const hhmm = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};

// ---- Cairo parameters ------------------------------------------------------
const fit = JSON.parse(readFileSync(join(ROOT, 'data', 'city_fit.json'), 'utf8'));
const cairo = fit.cities.find((c) => c.city === 'القاهرة');
if (!cairo) throw new Error('Cairo not present in city_fit.json');
const PRM = { lon: cairo.lon, lat: cairo.lat };

// ---- Egypt DST, 2027 -------------------------------------------------------
// Verified against the leaked table itself: clocks go forward on the last Friday
// of April and back on the last Friday of October.
function dstStart(y) { // last Friday of April
  const d = new Date(Date.UTC(y, 3, 30));
  while (d.getUTCDay() !== 5) d.setUTCDate(d.getUTCDate() - 1);
  return d.getUTCDate();
}
function dstEnd(y) { // last Thursday of October; clocks return at its 24:00
  const d = new Date(Date.UTC(y, 9, 31));
  while (d.getUTCDay() !== 4) d.setUTCDate(d.getUTCDate() - 1);
  return d.getUTCDate();
}
const Y = 2027;
const START_D = dstStart(Y), END_D = dstEnd(Y);
function tzFor(m, d) {
  if (m < 4 || m > 10) return 2;
  if (m === 4) return d >= START_D ? 3 : 2;
  if (m === 10) return d <= END_D ? 3 : 2;
  return 3;
}

// ---- one day ---------------------------------------------------------------
function day(y, m, d) {
  const tz = tzFor(m, d);
  const { decl } = solar(y, m, d, 12, tz);
  const noon = solarNoonMin(y, m, d, PRM.lon, tz);
  const hF = H(-19.5, PRM.lat, decl);
  const hS = H(-0.833, PRM.lat, decl);
  const hA = H(asrAltitude(PRM.lat, decl, 1), PRM.lat, decl);
  const hI = H(-17.5, PRM.lat, decl);
  const raw = {
    fajr: noon - hF * 4, sunrise: noon - hS * 4, dhuhr: noon,
    asr: noon + hA * 4, maghrib: noon + hS * 4, isha: noon + hI * 4,
  };
  const out = {};
  for (const p of PRAYERS) out[p] = hhmm(raw[p] + BIAS[p] / 60);
  return { tz, raw, out };
}

// ---- the year --------------------------------------------------------------
const cal = [];
for (let m = 1; m <= 12; m++) {
  const dim = new Date(Date.UTC(Y, m, 0)).getUTCDate();
  for (let d = 1; d <= dim; d++) {
    const r = day(Y, m, d);
    const dow = new Date(Date.UTC(Y, m - 1, d)).getUTCDay();
    cal.push({
      date: `${Y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      date_ar: `${d} ${AR_MONTHS[m - 1]} ${Y}`,
      dow, dow_en: EN_DAYS[dow], dow_ar: AR_DAYS[dow],
      tz: r.tz,
      ...r.out,
      fajr_min: r.raw.fajr, sunrise_min: r.raw.sunrise, dhuhr_min: r.raw.dhuhr,
      asr_min: r.raw.asr, maghrib_min: r.raw.maghrib, isha_min: r.raw.isha,
    });
  }
}
if (cal.length !== 365) throw new Error('expected 365 days, got ' + cal.length);

// ---- score against the leaked table ---------------------------------------
const pdf = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685_cairo_2027.json'), 'utf8'));
const pdfByDate = new Map(pdf.map((r) => [r.date, r]));
const per = {};
for (const p of PRAYERS) per[p] = { n: 0, ex: 0, w1: 0, sum: 0 };
let n = 0, ex = 0, w1 = 0;
const diffs = [];
for (const row of cal) {
  const t = pdfByDate.get(row.date);
  if (!t) continue;
  for (const p of PRAYERS) {
    const [ah, am] = t[p].split(':').map(Number);
    const [mh, mm] = row[p].split(':').map(Number);
    const diff = (ah * 60 + am) - (mh * 60 + mm);
    n++; per[p].n++; per[p].sum += diff;
    if (diff === 0) { ex++; per[p].ex++; }
    if (Math.abs(diff) <= 1) { w1++; per[p].w1++; }
    diffs.push(diff);
  }
}

// ---- write JSON ------------------------------------------------------------
const summary = {
  method: {
    city: 'القاهرة', lon: PRM.lon, lat: PRM.lat,
    fajr_angle: 19.5, isha_angle: 17.5, sunrise_altitude: -0.833,
    asr_shadow_factor: 1, asr_style: 'Shafi',
    bias_seconds: BIAS,
    dst_rule_2027: { forward: `${Y}-04-${START_D}`, back: `${Y}-10-${END_D + 1}` },
  },
  score: {
    values: n,
    exact: ex, exact_pct: +(100 * ex / n).toFixed(3),
    within1: w1, within1_pct: +(100 * w1 / n).toFixed(3),
    per_prayer: Object.fromEntries(PRAYERS.map((p) => [p, {
      n: per[p].n, exact: per[p].ex,
      exact_pct: +(100 * per[p].ex / per[p].n).toFixed(2),
      within1_pct: +(100 * per[p].w1 / per[p].n).toFixed(2),
      mean_diff_min: +(per[p].sum / per[p].n).toFixed(3),
    }])),
  },
};
writeFileSync(join(ROOT, 'data', 'esa_2027_cairo.json'),
  JSON.stringify({ summary, days: cal }, null, 1), 'utf8');

// ---- write SQL -------------------------------------------------------------
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const L = [];
L.push('-- 2027 Cairo prayer times, reconstructed from the ESA method.');
L.push('-- Fajr 19.5 deg / Isha 17.5 deg / Shafi Asr / Cairo 31.283E 30.046N.');
L.push('-- Egypt DST 2027: forward 2027-04-' + START_D + ', back 2027-10-' + (END_D + 1) + '.');
L.push('-- Generated by scripts/gen_2027_cairo.mjs');
L.push('');
L.push('PRAGMA foreign_keys = ON;');
L.push('');
L.push('DROP VIEW  IF EXISTS v_cairo_2027_vs_pdf;');
L.push('DROP TABLE IF EXISTS cairo_2027_vs_pdf;');
L.push('DROP TABLE IF EXISTS esa_prayer_times_2027_cairo;');
L.push('');
L.push('CREATE TABLE esa_prayer_times_2027_cairo (');
const COLS1 = [
  ['date', 'TEXT PRIMARY KEY', 'ISO date, 2027-01-01 .. 2027-12-31'],
  ['date_ar', 'TEXT NOT NULL', 'same date written in Arabic'],
  ['weekday', 'TEXT NOT NULL', 'English weekday name'],
  ['weekday_ar', 'TEXT NOT NULL', 'Arabic weekday name'],
  ['tz_offset', 'INTEGER NOT NULL', '2 = EET (UTC+2), 3 = EEST (UTC+3)'],
  ...PRAYERS.map((p) => [p, 'TEXT NOT NULL', AR_PRAYER[p] + ', HH:MM local clock']),
  ...PRAYERS.map((p) => [p + '_min', 'REAL', 'unrounded minutes from local midnight']),
];
COLS1.forEach(([name, type, note], i) => {
  const tail = i === COLS1.length - 1 ? '' : ',';
  L.push('  ' + (name + ' ' + type).padEnd(28) + tail.padEnd(3) + '-- ' + note);
});
L.push(');');
L.push('');
L.push('CREATE TABLE cairo_2027_vs_pdf (');
const COLS2 = [
  ['date', 'TEXT PRIMARY KEY', 'joins to esa_prayer_times_2027_cairo.date'],
  ...PRAYERS.map((p) => ['pdf_' + p, 'TEXT', AR_PRAYER[p] + ' as printed in 685.pdf']),
  ...PRAYERS.map((p) => ['d_' + p, 'INTEGER', 'pdf minus model, minutes']),
  ['exact_count', 'INTEGER', '0..6 prayers landing on the printed minute'],
  ['max_abs_diff', 'INTEGER', 'largest absolute difference that day'],
];
COLS2.forEach(([name, type, note], i) => {
  const tail = i === COLS2.length - 1 ? '' : ',';
  L.push('  ' + (name + ' ' + type).padEnd(28) + tail.padEnd(3) + '-- ' + note);
});
L.push(');');
L.push('');
L.push('INSERT INTO esa_prayer_times_2027_cairo VALUES');
const rowsSql = cal.map((r) => {
  const vals = [
    q(r.date), q(r.date_ar), q(r.dow_en), q(r.dow_ar), r.tz,
    ...PRAYERS.map((p) => q(r[p])),
    ...PRAYERS.map((p) => r[p + '_min'].toFixed(3)),
  ];
  return '(' + vals.join(', ') + ')';
});
L.push(rowsSql.join(',\n') + ';');
L.push('');
L.push('INSERT INTO cairo_2027_vs_pdf VALUES');
const cmpSql = cal.map((r) => {
  const t = pdfByDate.get(r.date);
  if (!t) return null;
  const diffsRow = [];
  let ex = 0, mx = 0;
  for (const p of PRAYERS) {
    const [ah, am] = t[p].split(':').map(Number);
    const [mh, mm] = r[p].split(':').map(Number);
    const d = (ah * 60 + am) - (mh * 60 + mm);
    diffsRow.push(d);
    if (d === 0) ex++;
    mx = Math.max(mx, Math.abs(d));
  }
  return '(' + [q(r.date), ...PRAYERS.map((p) => q(t[p])), ...diffsRow, ex, mx].join(', ') + ')';
}).filter(Boolean);
L.push(cmpSql.join(',\n') + ';');
L.push('');
L.push('CREATE VIEW v_cairo_2027_vs_pdf AS');
L.push('SELECT c.date, c.fajr, c.sunrise, c.dhuhr, c.asr, c.maghrib, c.isha,');
L.push('       p.pdf_fajr, p.pdf_sunrise, p.pdf_dhuhr, p.pdf_asr, p.pdf_maghrib, p.pdf_isha,');
L.push('       p.d_fajr, p.d_sunrise, p.d_dhuhr, p.d_asr, p.d_maghrib, p.d_isha,');
L.push('       p.exact_count, p.max_abs_diff');
L.push('FROM esa_prayer_times_2027_cairo c JOIN cairo_2027_vs_pdf p USING (date);');
L.push('');
writeFileSync(join(ROOT, 'data', 'esa_2027_cairo.sql'), L.join('\n'), 'utf8');

const lines = [];
lines.push(`days=${cal.length}  compared values=${n}`);
lines.push(`exact ${ex}/${n} = ${(100 * ex / n).toFixed(2)}%   within 1 min ${w1}/${n} = ${(100 * w1 / n).toFixed(2)}%`);
lines.push('');
lines.push('prayer    n   exact   exact%   +/-1%   mean d');
for (const p of PRAYERS) {
  const s = per[p];
  lines.push(
    p.padEnd(9) + String(s.n).padStart(5) + String(s.ex).padStart(8) +
    (100 * s.ex / s.n).toFixed(2).padStart(9) +
    (100 * s.w1 / s.n).toFixed(2).padStart(8) +
    (s.sum / s.n).toFixed(2).padStart(9));
}
writeFileSync(join(ROOT, 'data', 'esa_2027_cairo_score.txt'), lines.join('\n'), 'utf8');
console.log(lines.join('\n'));
