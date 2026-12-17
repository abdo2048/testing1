import { Coordinates, CalculationMethod, Madhab, Rounding, PrayerTimes } from 'adhan';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const BASE = 'https://www.esa.gov.eg/monthlymwaket.aspx';
let cookie = '';

function hidden(html) {
  const get = (n) => {
    const m = html.match(new RegExp(`name="${n}"[^>]*value="([^"]*)"`)) || html.match(new RegExp(`id="${n}"[^>]*value="([^"]*)"`));
    return m ? m[1] : '';
  };
  return { __VIEWSTATE: get('__VIEWSTATE'), __VIEWSTATEGENERATOR: get('__VIEWSTATEGENERATOR'), __EVENTVALIDATION: get('__EVENTVALIDATION') };
}

async function postMonth(city, month) {
  const r0 = await fetch(BASE, { headers: { 'user-agent': UA } });
  const sc = r0.headers.getSetCookie ? r0.headers.getSetCookie() : [];
  if (sc.length) cookie = sc.map(c => c.split(';')[0]).join('; ');
  const h = hidden(await r0.text());
  const body = new URLSearchParams({
    __EVENTTARGET: '', __EVENTARGUMENT: '',
    __VIEWSTATE: h.__VIEWSTATE, __VIEWSTATEGENERATOR: h.__VIEWSTATEGENERATOR, __EVENTVALIDATION: h.__EVENTVALIDATION,
    'ctl00$placeholder1$DropDownList1': city, 'ctl00$placeholder1$DropDownList2': String(month),
  });
  const r = await fetch(BASE, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded', referer: BASE, ...(cookie ? { cookie } : {}) }, body });
  return await r.text();
}

function parseRows(html) {
  const rows = [];
  for (const tr of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim());
    if (tds.length === 9 && /^\d{4}-\d{2}-\d{2}$/.test(tds[1])) rows.push(tds);
  }
  return rows;
}

function toMin(s) {
  const m = s.match(/(\d{1,2}):(\d{1,2})\s*([صم])/);
  if (!m) return null;
  let h = +m[1]; const min = +m[2];
  if (m[3] === 'م' && h !== 12) h += 12;
  if (m[3] === 'ص' && h === 12) h = 0;
  return h * 60 + min;
}

const city = 'القـاهـرة';
const coords = new Coordinates(30.0444, 31.2357);
const params = CalculationMethod.Egyptian();
params.madhab = Madhab.Shafi;
params.rounding = Rounding.None;      // keep raw instant; we round ourselves
params.methodAdjustments.dhuhr = 0;
params.adjustments.dhuhr = 0;

const names = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false });

const samples = []; // {month, prayer, tMs, officialMin}
for (const month of [1, 3, 6, 9, 12]) {
  const rows = parseRows(await postMonth(city, month));
  for (const r of rows) {
    const [y, mm, dd] = r[1].split('-').map(Number);
    const date = new Date(Date.UTC(y, mm - 1, dd, 12));
    const pt = new PrayerTimes(coords, date, params);
    const official = { fajr: r[3], sunrise: r[4], dhuhr: r[5], asr: r[6], maghrib: r[7], isha: r[8] };
    for (const k of names) samples.push({ month, prayer: k, tMs: pt[k].getTime(), officialMin: toMin(official[k]) });
  }
}

const offsets = [-40, -35, -30, -25, -20, -15, -10, -5, 0, 5, 10];
const report = {};
for (const p of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
  report[p] = {};
  for (const off of offsets) {
    let exact = 0, total = 0, worst = 0, sum = 0;
    for (const s of samples) {
      if (s.prayer !== p) continue;
      const rounded = Math.round((s.tMs + off * 1000) / 60000) * 60000;
      const parts = fmt.format(new Date(rounded)).split(':').map(Number);
      const cm = parts[0] * 60 + parts[1];
      const d = cm - s.officialMin;
      if (d === 0) exact++;
      total++;
      sum += d;
      worst = Math.max(worst, Math.abs(d));
    }
    report[p][off] = { exact, total, pct: +(100 * exact / total).toFixed(1), worst, mean: +(sum / total).toFixed(2) };
  }
}

for (const p of Object.keys(report)) {
  const rows = Object.entries(report[p]).map(([off, v]) => `${off >= 0 ? '+' : ''}${off}s: ${v.pct}% (worst ${v.worst}, mean ${v.mean})`);
  console.log(p.padEnd(8), rows.join('  |  '));
}

// best per prayer
console.log('\nBEST:');
for (const p of Object.keys(report)) {
  const best = Object.entries(report[p]).sort((a, b) => b[1].pct - a[1].pct)[0];
  console.log(p, 'offset', best[0] + 's', best[1].pct + '%', 'worst', best[1].worst);
}

// per-month asr detail at offset 0
console.log('\nASR per month at offset 0:');
for (const m of [1, 3, 6, 9, 12]) {
  let exact = 0, total = 0, sum = 0;
  for (const s of samples) {
    if (s.prayer !== 'asr' || s.month !== m) continue;
    const rounded = Math.round(s.tMs / 60000) * 60000;
    const parts = fmt.format(new Date(rounded)).split(':').map(Number);
    const d = (parts[0] * 60 + parts[1]) - s.officialMin;
    if (d === 0) exact++; total++; sum += d;
  }
  console.log(m, `${exact}/${total}`, 'mean', (sum / total).toFixed(2));
}
