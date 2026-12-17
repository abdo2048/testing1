// Resolve the PDF blocks whose labels are too mangled to pair by spelling.
//
// Approach: ignore the label entirely and ask a numeric question - which city in
// city_fit.json do this block's prayer times actually reproduce? Score every block
// against every fitted city and report the top candidates. A block that scores
// 100% within 1 min against exactly one city IS that city, whatever its label says.
//
// This also detects label collisions (two blocks landing on one city) and blocks
// that belong to no fitted city at all (wrong coordinates in the source).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sunPos, solarNoonMin, asrAltitude } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const pdf = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685.json'), 'utf8'));
const fit = JSON.parse(readFileSync(join(ROOT, 'data', 'city_fit.json'), 'utf8'));

const RAD = Math.PI / 180;
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const BIAS = { fajr: -4, sunrise: -4, dhuhr: 0, asr: 4, maghrib: 8, isha: 8 };
const hm = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const H = (alt, lat, decl) => {
  const c = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
    (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  return Math.abs(c) > 1 ? null : (Math.acos(c) * 180) / Math.PI;
};
function pdfMin(p, val) {
  const [h0, m] = val.split(':').map(Number);
  let h = h0;
  if (p === 'dhuhr') { if (h !== 12 && h <= 3) h += 12; }
  else if (p === 'asr' || p === 'maghrib' || p === 'isha') { if (h < 12) h += 12; }
  return h * 60 + m;
}
function model(prm, y, m, d, tz) {
  const { decl } = sunPos(y, m, d, 10);
  const noon = solarNoonMin(y, m, d, prm.lon, tz);
  const hF = H(-19.5, prm.lat, decl);
  const hS = H(-0.833, prm.lat, decl);
  const hI = H(-17.5, prm.lat, decl);
  const hA = H(asrAltitude(prm.lat, decl, 1), prm.lat, decl);
  const raw = {
    fajr: noon - hF * 4, sunrise: noon - hS * 4, dhuhr: noon,
    asr: noon + hA * 4, maghrib: noon + hS * 4, isha: noon + hI * 4,
  };
  const o = {};
  for (const k of PRAYERS) o[k] = Math.round(raw[k] + BIAS[k] / 60);
  return o;
}

// DST 2027
const tzFor = (d) => (d >= '2027-04-30' && d <= '2027-10-28' ? 3 : 2);

// Sub-sample dates: every 5th day. Enough to separate cities (a 1-min tolerance
// and ~0.5 deg lat differences give very different signatures) while running ~73x
// faster than the full year against all 79 cities.
function scoreBlock(rows, prm, step = 5) {
  let n = 0, ex = 0, w1 = 0, sum = 0;
  for (let i = 0; i < rows.length; i += step) {
    const r = rows[i];
    const [y, m, d] = r.date.split('-').map(Number);
    const mod = model(prm, y, m, d, tzFor(r.date));
    for (const k of PRAYERS) {
      if (!r[k]) continue;
      const diff = pdfMin(k, r[k]) - mod[k];
      n++; sum += diff;
      if (diff === 0) ex++;
      if (Math.abs(diff) <= 1) w1++;
    }
  }
  return { n, ex, w1, mean: sum / (n || 1) };
}

const blocks = Object.entries(pdf.cities)
  .filter(([, c]) => (c.n_dates || 0) >= 300)
  .map(([lab, c]) => ({ lab, rows: c.rows }));

// every block x every city, keep top 3
const results = [];
for (const b of blocks) {
  const scored = fit.cities.map((c) => ({ c, ...scoreBlock(b.rows, c, 5) }));
  scored.sort((a, x) => (x.w1 / x.n) - (a.w1 / a.n) || Math.abs(a.mean) - Math.abs(x.mean));
  results.push({ lab: b.lab, top: scored.slice(0, 3) });
}

const out = [];
out.push('NUMERIC IDENTITY OF EACH PDF BLOCK (label ignored; every 5th day sampled)');
out.push('w1% = share of values reproduced within 1 minute by that city\'s fitted geometry.');
out.push('');
out.push('PDF label                                  | #1 candidate               w1%    mean | #2 candidate')
  ;
for (const r of results) {
  const [a, b] = r.top;
  const p = (x) => `${(100 * x.w1 / x.n).toFixed(1).padStart(5)}% ${x.mean >= 0 ? '+' : ''}${x.mean.toFixed(2)}`;
  out.push(
    (r.lab || '').padEnd(42) + ' | ' +
    (a.c.label || a.c.city).padEnd(24).padStart(24) + p(a) + ' | ' +
    (b ? (b.c.label || b.c.city) + ' ' + p(b) : '')
  );
}

// Who is #1 for more than one block? That is either a clone or a label collision.
const byWinner = new Map();
for (const r of results) {
  const k = r.top[0].c.label || r.top[0].c.city;
  if (!byWinner.has(k)) byWinner.set(k, []);
  byWinner.get(k).push({ lab: r.lab, w1: r.top[0].w1 / r.top[0].n, mean: r.top[0].mean });
}
out.push('');
out.push('=== CITIES CLAIMED BY MORE THAN ONE BLOCK ===');
for (const [city, list] of byWinner) {
  if (list.length > 1) {
    out.push(city + ':');
    for (const x of list) out.push(`    ${(x.lab || '').padEnd(40)} w1=${(100 * x.w1).toFixed(1)}% mean=${x.mean.toFixed(2)}`);
  }
}

// Blocks whose best city does not reach 99% within a minute: genuinely bad geometry.
out.push('');
out.push('=== BLOCKS THAT NO FITTED CITY REPRODUCES (w1 < 99%) ===');
const bad = results.filter((r) => r.top[0].w1 / r.top[0].n < 0.99);
for (const r of bad) {
  const a = r.top[0], b = r.top[1];
  out.push(`${(r.lab || '').padEnd(30)} best=${(a.c.label || a.c.city)} w1=${(100 * a.w1 / a.n).toFixed(1)}% mean=${a.mean.toFixed(2)}` +
    `   next=${(b.c.label || b.c.city)} w1=${(100 * b.w1 / b.n).toFixed(1)}% mean=${b.mean.toFixed(2)}`);
}

// Which fitted cities are never the #1 for any block?
const claimed = new Set([...byWinner.keys()]);
const never = fit.cities.filter((c) => !claimed.has(c.label || c.city));
out.push('');
out.push('=== FITTED CITIES NO PDF BLOCK MATCHES ===');
for (const c of never) out.push('  ' + (c.label || c.city) + '  (' + c.city + ')  lon=' + c.lon + ' lat=' + c.lat);

writeFileSync(join(ROOT, 'data', 'pdf685_identity.txt'), out.join('\n'), 'utf8');
console.log('blocks:', blocks.length, '| clones/collisions:', [...byWinner.values()].filter((v) => v.length > 1).length,
  '| bad blocks:', bad.length, '| unmatched fit cities:', never.length);
