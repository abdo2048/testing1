// Reconstruct ESA's published times from first principles and fit the last unknown:
// the sub-minute time bias before rounding.
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, solarNoonMin, latFromDayLength, asrAltitude, parseHM, fmt } from './lib/sun.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const RAD = Math.PI / 180;
const sin = (d) => Math.sin(d * RAD);
const cos = (d) => Math.cos(d * RAD);
const acos = (x) => Math.acos(x) / RAD;
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const KEYS = ['القاهرة', 'القاهرة الجديدة'];

const rows = db.prepare(`
  select date, city_key, city_label, fajr, sunrise, dhuhr, asr, maghrib, isha
  from observations where provider='esa_daily' order by city_key, date
`).all();

const split = (s) => s.split('-').map(Number);

// --- tz per date, inferred from Cairo's Dhuhr -------------------------------
const cairo = rows.filter((r) => r.city_key === 'القاهرة');
const tzByDate = new Map();
for (const r of cairo) {
  const [y, m, d] = split(r.date);
  const noon0 = solarNoonMin(y, m, d, 31.2357, 0);
  tzByDate.set(r.date, Math.round((parseHM(r.dhuhr) - noon0) / 60));
}

// --- per-city parameters ----------------------------------------------------
const byCity = new Map();
for (const r of rows) {
  if (!byCity.has(r.city_key)) byCity.set(r.city_key, []);
  byCity.get(r.city_key).push(r);
}

const H = (targetAlt, lat, decl) => {
  const c = (sin(targetAlt) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl));
  if (c < -1 || c > 1) return null;
  return acos(c);
};

const params = new Map();
for (const [city, list] of byCity) {
  const lons = [];
  const lats = [];
  for (const r of list) {
    const [y, m, d] = split(r.date);
    const tz = tzByDate.get(r.date) ?? 2;
    const { eqtime, decl } = solar(y, m, d, 12, tz);
    lons.push((720 + 60 * tz - eqtime - parseHM(r.dhuhr)) / 4);
    if (Math.abs(decl) > 12) {
      const lat = latFromDayLength(parseHM(r.maghrib) - parseHM(r.sunrise), decl);
      if (lat != null && lat > 20 && lat < 33) lats.push(lat);
    }
  }
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  params.set(city, { lon: med(lons), lat: med(lats), n: list.length });
}

// --- model times (minutes, unrounded) ---------------------------------------
function model(r, p) {
  const [y, m, d] = split(r.date);
  const tz = tzByDate.get(r.date) ?? 2;
  const { decl } = solar(y, m, d, 12, tz);
  const noon = solarNoonMin(y, m, d, p.lon, tz);
  const out = { dhuhr: noon };
  const hF = H(-19.5, p.lat, decl);
  const hS = H(-0.833, p.lat, decl);
  const hI = H(-17.5, p.lat, decl);
  if (hF != null) out.fajr = noon - hF * 4;
  if (hS != null) { out.sunrise = noon - hS * 4; out.maghrib = noon + hS * 4; }
  const alt = asrAltitude(p.lat, decl, 1);
  const hA = H(alt, p.lat, decl);
  if (hA != null) out.asr = noon + hA * 4;
  if (hI != null) out.isha = noon + hI * 4;
  return out;
}

// precompute once
const cache = rows.map((r) => ({ r, t: model(r, params.get(r.city_key)) }));

// --- fit a single bias (seconds) per prayer ---------------------------------
// published minute = round(model_minutes + bias_seconds/60)
function exactAt(biasSec, key) {
  let ok = 0, n = 0;
  for (const { r, t } of cache) {
    if (t[key] == null) continue;
    n++;
    const v = Math.round(t[key] + biasSec / 60);
    if (v === parseHM(r[key])) ok++;
  }
  return { ok, n };
}

const biases = [];
for (let s = -90; s <= 90; s += 2) biases.push(s);

console.log(`rows=${cache.length}  cities=${byCity.size}  dates=${tzByDate.size}`);
console.log('\n=== global fit: best bias per prayer ===');
const best = {};
for (const key of PRAYERS) {
  let top = { ok: -1 };
  for (const b of biases) {
    const e = exactAt(b, key);
    if (e.ok > top.ok) top = { ...e, bias: b };
  }
  const zero = exactAt(0, key);
  best[key] = top;
  console.log(
    `${key.padEnd(8)} bias ${String(top.bias).padStart(3)}s  exact ${top.ok}/${top.n} (${((top.ok / top.n) * 100).toFixed(2)}%)` +
    `   [bias 0: ${((zero.ok / zero.n) * 100).toFixed(2)}%]`
  );
}

// residual histogram at best bias
console.log('\n=== residual histogram (minutes) at best bias ===');
for (const key of PRAYERS) {
  const h = new Map();
  for (const { r, t } of cache) {
    if (t[key] == null) continue;
    const v = Math.round(t[key] + best[key].bias / 60);
    const diff = v - parseHM(r[key]);
    h.set(diff, (h.get(diff) || 0) + 1);
  }
  const s = [...h.entries()].sort((a, b) => a[0] - b[0])
    .map(([k, v]) => `${k > 0 ? '+' : ''}${k}:${v}`).join('  ');
  console.log(`${key.padEnd(8)} ${s}`);
}

// worst cities (all prayers pooled, at global best bias)
console.log('\n=== per-city accuracy at global bias (all prayers pooled) ===');
const cityStats = [];
for (const city of byCity.keys()) {
  let ok = 0, n = 0;
  for (const { r, t } of cache) {
    if (r.city_key !== city) continue;
    for (const key of PRAYERS) {
      if (t[key] == null) continue;
      n++;
      if (Math.round(t[key] + best[key].bias / 60) === parseHM(r[key])) ok++;
    }
  }
  cityStats.push({ city, pct: (ok / n) * 100, n });
}
cityStats.sort((a, b) => a.pct - b.pct);
for (const c of cityStats.slice(0, 8)) console.log(`  ${c.pct.toFixed(2)}%  ${c.city}  (n=${c.n})`);
console.log('  ...');
for (const c of cityStats.slice(-3)) console.log(`  ${c.pct.toFixed(2)}%  ${c.city}  (n=${c.n})`);

// total
{
  let ok = 0, n = 0;
  for (const { r, t } of cache) for (const key of PRAYERS) {
    if (t[key] == null) continue;
    n++;
    if (Math.round(t[key] + best[key].bias / 60) === parseHM(r[key])) ok++;
  }
  console.log(`\nTOTAL ${ok}/${n} = ${((ok / n) * 100).toFixed(3)}%`);
}

// sanity sample
console.log('\n=== sample: Cairo 2026-12-06 (official 05:05 06:37 11:46 14:36 16:55 18:17) ===');
for (const { r, t } of cache) {
  if (r.city_key === 'القاهرة' && r.date === '2026-12-06') {
    console.log(PRAYERS.map((k) => `${k}=${fmt(t[k])}->${fmt(Math.round(t[k] + best[k].bias / 60))}`).join('  '));
  }
}
