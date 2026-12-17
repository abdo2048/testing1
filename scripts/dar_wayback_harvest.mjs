// Harvest archived Dar al-Ifta /ar/prayer snapshots (Cairo only) and compare with ESA DB.
// Usage: node dar_wayback_harvest.mjs [--compare]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'data', 'dar_wayback.json');
mkdirSync(join(ROOT, 'data'), { recursive: true });

const MONTHS = {
  'يناير': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'ابريل': 4, 'مايو': 5, 'يونيو': 6,
  'يوليو': 7, 'أغسطس': 8, 'اغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10,
  'نوفمبر': 11, 'ديسمبر': 12,
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function listCaptures() {
  const u = new URL('https://web.archive.org/cdx/search/cdx');
  u.searchParams.set('url', 'dar-alifta.org/ar/prayer');
  u.searchParams.set('matchType', 'exact');
  u.searchParams.set('output', 'txt');
  u.searchParams.set('fl', 'timestamp,statuscode');
  u.searchParams.set('filter', 'statuscode:200');
  u.searchParams.set('collapse', 'timestamp:8');
  u.searchParams.set('limit', '1000');
  const r = await fetch(u, { headers: { 'User-Agent': 'esa-recon/1.0' } });
  if (!r.ok) throw new Error('CDX ' + r.status);
  return (await r.text()).trim().split('\n').filter(Boolean).map(l => l.split(' ')[0]);
}

function parse(html) {
  const header = html.match(/<span>\s*([^<·]+?)\s*·\s*(\d{1,2})\s+([^\s<]+)\s+(\d{4})\s*م/);
  if (!header) return null;
  const [, city, d, monName, y] = header;
  const mon = MONTHS[monName.trim()];
  if (!mon) return null;

  const times = {};
  for (const id of ['fajr', 'shroq', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const m = html.match(new RegExp(`id="${id}"[^>]*>([\\s\\S]*?)<\\/div>`));
    if (!m) return null;
    const txt = m[1].replace(/<br\s*\/?>/g, '|').replace(/<[^>]*>/g, '');
    const t = txt.match(/(\d{1,2})\s*:\s*(\d{1,2})/);
    if (!t) return null;
    times[id] = [Number(t[1]), Number(t[2])];
  }

  // No ص/م in the source (the site omits or mislabels them): pick the
  // interpretation that lands inside the prayer's plausible window.
  const WINDOWS = {
    fajr: [180, 360], sunrise: [240, 480], dhuhr: [630, 840],
    asr: [780, 1080], maghrib: [900, 1200], isha: [960, 1320],
  };
  const to24 = (h, m, key) => {
    const [lo, hi] = WINDOWS[key];
    const cands = [h % 12, (h % 12) + 12].filter(x => x * 60 + m >= lo && x * 60 + m <= hi);
    const pick = cands.length ? cands[0] : (h < 12 ? h + 12 : h);
    return String(pick).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  };

  return {
    date: `${y}-${String(mon).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    city,
    fajr: to24(...times.fajr, 'fajr'),
    sunrise: to24(...times.shroq, 'sunrise'),
    dhuhr: to24(...times.dhuhr, 'dhuhr'),
    asr: to24(...times.asr, 'asr'),
    maghrib: to24(...times.maghrib, 'maghrib'),
    isha: to24(...times.isha, 'isha'),
  };
}

const caps = await listCaptures();
console.log('captures:', caps.length);

let rows = [];
const REFETCH = process.argv.includes('--refetch');
if (existsSync(OUT) && !REFETCH) rows = JSON.parse(readFileSync(OUT, 'utf8'));
const have = new Set(rows.map(r => r.stamp));

for (const stamp of caps) {
  if (have.has(stamp)) continue;
  const url = `https://web.archive.org/web/${stamp}id_/https://www.dar-alifta.org/ar/prayer`;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const html = await r.text();
    const p = parse(html);
    if (!p) { console.log(stamp, 'PARSE FAIL', html.length); continue; }
    rows.push({ stamp, ...p });
    console.log(stamp, '→', p.date, p.fajr, p.sunrise, p.dhuhr, p.asr, p.maghrib, p.isha);
  } catch (e) {
    console.log(stamp, 'ERR', e.message);
  }
  await sleep(1200);
}

rows.sort((a, b) => a.stamp.localeCompare(b.stamp));
writeFileSync(OUT, JSON.stringify(rows, null, 2));
console.log('saved', rows.length, 'rows →', OUT);

if (process.argv.includes('--compare')) {
  const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
  const q = db.prepare(`select fajr,sunrise,dhuhr,asr,maghrib,isha from observations
                        where provider='esa_daily' and date=? and city_label='القاهرة'`);
  let n = 0, exactAll = 0;
  const per = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
  console.log('\n--- Dar (Wayback) vs ESA (Cairo)');
  for (const d of rows) {
    const e = q.get(d.date);
    if (!e) { console.log(d.date, 'no ESA row yet'); continue; }
    n++;
    const diffs = [];
    for (const k of Object.keys(per)) {
      const [h, m] = d[k].split(':').map(Number);
      const [eh, em] = e[k].split(':').map(Number);
      const diff = (h * 60 + m) - (eh * 60 + em);
      if (diff === 0) per[k]++; else diffs.push(`${k}${diff > 0 ? '+' : ''}${diff}`);
    }
    if (!diffs.length) exactAll++;
    console.log(d.date, diffs.length ? diffs.join(' ') : 'IDENTICAL');
  }
  console.log(`\n${exactAll}/${n} days identical on all 6 prayers`);
  console.log('per-prayer exact:', per, 'of', n);
}
