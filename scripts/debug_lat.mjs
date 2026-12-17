import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solar, latFromDayLength, parseHM } from './lib/solar.mjs';
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const rows = db.prepare(`select date,sunrise,maghrib from observations
  where provider='esa_daily' and city_key='القاهرة' order by date`).all();

const byMonth = new Map();
const detail = [];
for (const r of rows) {
  const [y, m, d] = r.date.split('-').map(Number);
  const { decl } = solar(y, m, d, 12);
  const len = parseHM(r.maghrib) - parseHM(r.sunrise);
  const lat = latFromDayLength(len, decl);
  detail.push({ date: r.date, len, decl: +decl.toFixed(2), lat: lat == null ? null : +lat.toFixed(2) });
  if (lat == null) continue;
  const k = `${y}-${String(m).padStart(2, '0')}`;
  if (!byMonth.has(k)) byMonth.set(k, []);
  byMonth.get(k).push(lat);
}
for (const [k, a] of byMonth) {
  const mu = a.reduce((x, y2) => x + y2, 0) / a.length;
  console.log(`${k}  lat ${mu.toFixed(2)}  (${a.length} days, min ${Math.min(...a).toFixed(2)} max ${Math.max(...a).toFixed(2)})`);
}
console.log('\nfirst 5:', detail.slice(0, 5));
console.log('june sample:', detail.filter((x) => x.date.startsWith('2026-06')).slice(0, 5));
