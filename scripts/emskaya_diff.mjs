import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const j = JSON.parse(readFileSync(join(ROOT, 'data', 'emskaya_1447_cairo.json'), 'utf8'));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const q = db.prepare("select fajr,sunrise,dhuhr,asr,maghrib,isha from observations where provider='esa_daily' and date=? and city_key='القاهرة'");
const t = (s) => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };

console.log('date        siteFajr prtFajr  siteShrq prtShrq  prtImsak  imsak-siteFajr  shuruqDelta  fajrDelta');
for (const r of j.rows) {
  const s = q.get(r.date);
  console.log(
    r.date,
    s.fajr.padStart(8), r.fajr.padStart(8),
    s.sunrise.padStart(9), r.shuruq.padStart(8),
    r.imsak.padStart(9), String(t(r.imsak) - t(s.fajr)).padStart(15),
    String(t(r.shuruq) - t(s.sunrise)).padStart(12),
    String(t(r.fajr) - t(s.fajr)).padStart(10),
  );
}
