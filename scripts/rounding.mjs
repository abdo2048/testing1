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
  const html = await r0.text();
  const h = hidden(html);
  const body = new URLSearchParams({
    __EVENTTARGET: '', __EVENTARGUMENT: '',
    __VIEWSTATE: h.__VIEWSTATE, __VIEWSTATEGENERATOR: h.__VIEWSTATEGENERATOR, __EVENTVALIDATION: h.__EVENTVALIDATION,
    'ctl00$placeholder1$DropDownList1': city,
    'ctl00$placeholder1$DropDownList2': String(month),
  });
  const r = await fetch(BASE, {
    method: 'POST',
    headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded', 'referer': BASE, ...(cookie ? { cookie } : {}) },
    body,
  });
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

function mkParams(rounding) {
  const p = CalculationMethod.Egyptian();
  p.madhab = Madhab.Shafi;
  p.rounding = rounding;
  p.methodAdjustments.dhuhr = 0;
  p.adjustments.dhuhr = 0;
  return p;
}
const pRound = mkParams(Rounding.Nearest);
const pNone = mkParams(Rounding.None);

const names = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false });
const out = {}; // month -> prayer -> {round:{}, floor:{}}

for (const month of [1, 3, 6, 9, 12]) {
  const rows = parseRows(await postMonth(city, month));
  if (!rows.length) { console.log('no rows for', month); continue; }
  for (const r of rows) {
    const [y, mm, dd] = r[1].split('-').map(Number);
    const date = new Date(Date.UTC(y, mm - 1, dd, 12));
    const a = new PrayerTimes(coords, date, pRound);
    const b = new PrayerTimes(coords, date, pNone);
    const official = { fajr: r[3], sunrise: r[4], dhuhr: r[5], asr: r[6], maghrib: r[7], isha: r[8] };
    for (const k of names) {
      const o = toMin(official[k]);
      const cr = fmt.format(a[k]).split(':').map(Number); const crm = cr[0] * 60 + cr[1];
      const cf = fmt.format(b[k]).split(':').map(Number); const cfm = cf[0] * 60 + cf[1];
      out[month] ??= {}; out[month][k] ??= { round: {}, floor: {} };
      out[month][k].round[crm - o] = (out[month][k].round[crm - o] || 0) + 1;
      out[month][k].floor[cfm - o] = (out[month][k].floor[cfm - o] || 0) + 1;
    }
  }
}

function summarize(h) {
  const total = Object.values(h).reduce((x, y) => x + y, 0);
  const exact = h[0] || 0;
  const keys = Object.keys(h).map(Number).sort((a, b) => a - b);
  const parts = keys.map(d => `${d > 0 ? '+' : ''}${d}:${h[d]}`).join(' ');
  return { total, exact, parts };
}

console.log('MONTH PRAYER | ROUND exact% (hist) | FLOOR exact% (hist)');
for (const month of Object.keys(out)) {
  for (const k of names) {
    const r = summarize(out[month][k].round);
    const f = summarize(out[month][k].floor);
    console.log(`${month}\t${k}\t round ${r.exact}/${r.total} ${(100*r.exact/r.total).toFixed(0)}% [${r.parts}]\t floor ${f.exact}/${f.total} ${(100*f.exact/f.total).toFixed(0)}% [${f.parts}]`);
  }
}
