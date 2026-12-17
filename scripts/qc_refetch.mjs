// QC refetch: re-download 2023 dates live and compare to what the harvester stored.
// Goal: prove the "wrong times" rows are ON THE SITE, not an artifact of harvest/parse.
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EsaSession, parseRows, to24, cityKey } from './lib/esa.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

const FLAGGED = ['شرق العوينات','رشيد الجديدة','رفح الجديدة','غرب النوبارية','بدر','النوبارية الجديدة',
  'بني مزار الجديدة','الحمام','بئر العبد الجديدة','سفنكس الجديدة','المنصورة الجديدة','حدائق العاصمة',
  'طابا','منوف','توشكي الجديدة','بورسعيد الجديدة سلام','العاصمة الادارية الجديدة','راس غارب']
  .map(cityKey);

const MONTHS = [[2023, 12], [2023, 11], [2023, 10], [2023, 9], [2023, 8], [2023, 7], [2023, 6], [2023, 5]];
const DAYS = [3, 15, 27];

const stored = db.prepare(
  "select city_key,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha from observations where provider='esa_daily' and date=?"
);
const NAMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const s = new EsaSession('QC');
await s.load();
console.log(`[QC] loaded, current month ${s.month.y}-${s.month.m}`);

const t0 = Date.now();
await s.goToMonth(2023, 12);
console.log(`[QC] at ${s.month.y}-${s.month.m} after ${s.requests} requests`);

let dates = 0, liveRows = 0, same = 0, diff = 0, missingInDb = 0, totalDiffCells = 0;
const perDate = [];

for (const [y, m] of MONTHS) {
  await s.goToMonth(y, m);
  for (const d of DAYS) {
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const { status, text } = await s.day(y, m, d);
    if (status !== 200) { console.log(`${iso} HTTP ${status}`); continue; }
    const rows = parseRows(text);
    const dbMap = new Map(stored.all(iso).map(r => [r.city_key, r]));
    dates++; liveRows += rows.length;

    let dSame = 0, dDiff = 0, dMissing = 0, cells = 0;
    const examples = [];
    for (const r of rows) {
      const key = cityKey(r.city);
      const rec = dbMap.get(key);
      const live = r.raw.map(to24);
      if (!rec) { dMissing++; continue; }
      const dbrec = NAMES.map(n => rec[n]);
      const bad = [];
      for (let i = 0; i < 6; i++) if (live[i] !== dbrec[i]) bad.push(`${NAMES[i]} live=${live[i]} db=${dbrec[i]}`);
      if (bad.length) {
        dDiff++; cells += bad.length;
        if (examples.length < 2) examples.push(`${r.city}: ${bad.join(', ')}`);
      } else dSame++;
    }
    same += dSame; diff += dDiff; missingInDb += dMissing; totalDiffCells += cells;
    perDate.push({ iso, n: rows.length, same: dSame, diff: dDiff, diffExamples: examples });
    console.log(`${iso} rows=${rows.length} same=${dSame} diff=${dDiff} notInDb=${dMissing}`);
    for (const e of examples) console.log(`    ${e}`);
    if (dDiff > 3) console.log('    ...');
  }
}

console.log('\n===== SUMMARY =====');
console.log({ dates, liveRows, identical: same, differing: diff, notInDb: missingInDb, diffCells: totalDiffCells, seconds: Math.round((Date.now() - t0) / 1000) });
const bad = perDate.filter(p => p.diff > 0);
console.log('dates with any diff:', bad.length ? bad.map(p => `${p.iso}(${p.diff})`).join(' ') : 'none');

// flagged cities: print live dhuhr for the chosen dates to show the anomaly in situ
console.log('\n===== FLAGGED CITIES (dhuhr) =====');
for (const p of perDate.slice(0, 3)) {
  const [y, m, d] = p.iso.split('-').map(Number);
  const { text } = await s.day(y, m, d);
  const rows = parseRows(text).filter(r => FLAGGED.includes(cityKey(r.city)));
  console.log(p.iso, rows.map(r => `${r.city} ${to24(r.raw[2])}`).join(' | '));
}
