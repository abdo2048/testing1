// Validate the hand-extracted Ramadan 1447 insakiyya (Cairo) against data/esa.sqlite.
// Columns in the printed table, in this order: asr dhuhr shuruq fajr imsak suhoor isha maghrib
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));

// hand-read from 1447/القاهرة2.jpg (grid cells, 29 rows: 19 Feb - 19 Mar 2026)
const ROWS = [
  ['3:21','12:09','6:31','5:04','4:44','2:44','7:04','5:47'],
  ['3:22','12:09','6:30','5:03','4:43','2:43','7:05','5:47'],
  ['3:22','12:08','6:29','5:02','4:42','2:42','7:06','5:48'],
  ['3:22','12:08','6:28','5:02','4:42','2:42','7:06','5:49'],
  ['3:23','12:08','6:27','5:01','4:41','2:41','7:07','5:50'],
  ['3:23','12:08','6:26','5:00','4:40','2:40','7:08','5:50'],
  ['3:24','12:08','6:25','4:59','4:39','2:39','7:08','5:51'],
  ['3:24','12:08','6:24','4:58','4:38','2:38','7:09','5:52'],
  ['3:25','12:08','6:23','4:57','4:37','2:37','7:10','5:52'],
  ['3:25','12:07','6:22','4:56','4:36','2:36','7:10','5:53'],
  ['3:25','12:07','6:21','4:55','4:35','2:35','7:11','5:54'],
  ['3:26','12:07','6:20','4:54','4:34','2:34','7:12','5:55'],
  ['3:26','12:07','6:19','4:52','4:32','2:32','7:12','5:55'],
  ['3:26','12:07','6:18','4:51','4:31','2:31','7:13','5:56'],
  ['3:27','12:06','6:17','4:50','4:30','2:30','7:14','5:57'],
  ['3:27','12:06','6:15','4:49','4:29','2:29','7:14','5:57'],
  ['3:27','12:06','6:14','4:48','4:28','2:28','7:15','5:58'],
  ['3:27','12:06','6:13','4:47','4:27','2:27','7:16','5:59'],
  ['3:28','12:05','6:12','4:46','4:26','2:26','7:16','5:59'],
  ['3:28','12:05','6:11','4:45','4:25','2:25','7:17','6:00'],
  ['3:28','12:05','6:10','4:43','4:23','2:23','7:18','6:01'],
  ['3:28','12:05','6:09','4:42','4:22','2:22','7:18','6:01'],
  ['3:29','12:04','6:07','4:41','4:21','2:21','7:19','6:02'],
  ['3:29','12:04','6:06','4:40','4:20','2:20','7:20','6:02'],
  ['3:29','12:04','6:05','4:38','4:18','2:18','7:20','6:03'],
  ['3:29','12:04','6:04','4:37','4:17','2:17','7:21','6:04'],
  ['3:29','12:03','6:03','4:36','4:16','2:16','7:22','6:04'],
  ['3:29','12:03','6:01','4:35','4:15','2:15','7:22','6:05'],
  ['3:30','12:03','6:00','4:33','4:13','2:13','7:23','6:06'],
];

const NAMES = ['asr', 'dhuhr', 'shuruq', 'fajr', 'imsak', 'suhoor', 'isha', 'maghrib'];
const SITE = { asr: 'asr', dhuhr: 'dhuhr', shuruq: 'sunrise', fajr: 'fajr', isha: 'isha', maghrib: 'maghrib' };
const PM = new Set(['dhuhr', 'asr', 'maghrib', 'isha']);

const to24 = (s) => {
  let [h, m] = s.split(':').map(Number);
  if (h < 12) h += 12;              // printed table is 12-hour, all these are PM/AM as labelled
  return `${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
const asPrintedPM = (s, pm) => { // printed table is a 12-hour clock
  const [h, m] = s.split(':').map(Number);
  const H = pm && h < 12 ? h + 12 : h;
  return `${String(H).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const start = new Date(Date.UTC(2026, 1, 19));
const q = db.prepare("select fajr,sunrise,dhuhr,asr,maghrib,isha from observations where provider='esa_daily' and date=? and city_key='القاهرة'");

let cells = 0, ok = 0;
const bad = [];
for (let i = 0; i < ROWS.length; i++) {
  const d = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
  const rec = q.get(d);
  if (!rec) { console.log(d, 'NO ARCHIVE ROW'); continue; }
  const printed = {};
  ROWS[i].forEach((v, k) => { printed[NAMES[k]] = v; });
  const line = [d];
  for (const n of Object.keys(SITE)) {
    const pv = asPrintedPM(printed[n], PM.has(n));
    cells++;
    const match = pv === rec[SITE[n]];
    if (match) ok++;
    else {
      bad.push(`${d} ${n}: print ${pv} vs site ${rec[SITE[n]]}`);
      line.push(`${n} ${pv}≠${rec[SITE[n]]}`);
    }
  }
  const imsakGap = (() => {
    const t = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
    return t(printed.fajr) - t(printed.imsak);
  })();
  const suhoorGap = (() => {
    const t = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
    return t(printed.imsak) - t(printed.suhoor);
  })();
  console.log(`${d}  fajr-imsak=${imsakGap}m  imsak-suhoor=${suhoorGap}m  ${line.length > 1 ? 'MISMATCH ' + line.slice(1).join(', ') : 'all 6 match'}`);
}

console.log(`\n===== ${ok}/${cells} printed prayer values equal the archived site values (${(100 * ok / cells).toFixed(2)}%) =====`);
if (bad.length) console.log(bad.join('\n'));

// --- persist the transcription so the numbers survive independently of this script ---
const out = {
  source: '1447/القاهرة2.jpg',
  artifact: 'إمساكية شهر رمضان المعظم لعام ١٤٤٧ — مدينة القاهرة',
  publisher: 'الهيئة المصرية العامة للمساحة — الإدارة العامة للجيوديسيا والحساب، قسم التقاويم',
  hijriYear: 1447,
  city: 'القاهرة',
  hijriDay1: '2026-02-19',
  eidAlFitr: '06:24',
  columns: NAMES,
  notes: [
    'Printed sheet uses a 12-hour clock; values below are converted to 24-hour.',
    'imsak = fajr - 20 min for all 29 rows.',
    'suhoor = imsak - 120 min for all 29 rows.',
  ],
  rows: ROWS.map((r, i) => {
    const d = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
    const o = { date: d, ramadanDay: i + 1 };
    NAMES.forEach((n, k) => { o[n + 'Printed'] = r[k]; o[n] = asPrintedPM(r[k], PM.has(n)); });
    return o;
  }),
};
const { writeFileSync, mkdirSync } = await import('node:fs');
const dataDir = join(ROOT, 'data');
mkdirSync(dataDir, { recursive: true });
const dest = join(dataDir, 'emskaya_1447_cairo.json');
writeFileSync(dest, JSON.stringify(out, null, 2), 'utf8');
console.log(`wrote ${dest}`);

// convention check
const t = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const imsakGaps = ROWS.map(r => t(r[3]) - t(r[4]));
const suhoorGaps = ROWS.map(r => t(r[4]) - t(r[5]));
console.log('imsak gap set:', [...new Set(imsakGaps)], ' suhoor gap set:', [...new Set(suhoorGaps)]);
