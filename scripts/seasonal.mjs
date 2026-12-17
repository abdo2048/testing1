import { Coordinates, CalculationMethod, Madhab, Rounding, PrayerTimes } from 'adhan';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const BASE = 'https://www.esa.gov.eg/monthlymwaket.aspx';

let cookie = '';

function hidden(html) {
  const get = (n) => {
    const m = html.match(new RegExp(`name="${n}"[^>]*value="([^"]*)"`)) || html.match(new RegExp(`id="${n}"[^>]*value="([^"]*)"`));
    return m ? m[1] : '';
  };
  return {
    __VIEWSTATE: get('__VIEWSTATE'),
    __VIEWSTATEGENERATOR: get('__VIEWSTATEGENERATOR'),
    __EVENTVALIDATION: get('__EVENTVALIDATION'),
  };
}

async function getForm() {
  const r = await fetch(BASE, { headers: { 'user-agent': UA } });
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  if (sc.length) cookie = sc.map(c => c.split(';')[0]).join('; ');
  return await r.text();
}

async function postMonth(city, month) {
  const html = await getForm();
  const h = hidden(html);
  const body = new URLSearchParams({
    __EVENTTARGET: '',
    __EVENTARGUMENT: '',
    __VIEWSTATE: h.__VIEWSTATE,
    __VIEWSTATEGENERATOR: h.__VIEWSTATEGENERATOR,
    __EVENTVALIDATION: h.__EVENTVALIDATION,
    'ctl00$placeholder1$DropDownList1': city,
    'ctl00$placeholder1$DropDownList2': String(month),
  });
  const r = await fetch(BASE, {
    method: 'POST',
    headers: {
      'user-agent': UA,
      'content-type': 'application/x-www-form-urlencoded',
      'referer': BASE,
      ...(cookie ? { cookie } : {}),
    },
    body,
  });
  return await r.text();
}

function parseRows(html) {
  const rows = [];
  for (const tr of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m =>
      m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()
    );
    if (tds.length === 9 && /^\d{4}-\d{2}-\d{2}$/.test(tds[1])) rows.push(tds);
  }
  return rows;
}

function toMin(s) {
  // "5:5 ص" or "2:36 م"
  const m = s.match(/(\d{1,2}):(\d{1,2})\s*([صم])/);
  if (!m) return null;
  let h = +m[1];
  const min = +m[2];
  if (m[3] === 'م' && h !== 12) h += 12;
  if (m[3] === 'ص' && h === 12) h = 0;
  return h * 60 + min;
}

const city = 'القـاهـرة';
const coords = new Coordinates(30.0444, 31.2357);
const params = CalculationMethod.Egyptian();
params.madhab = Madhab.Shafi;
params.rounding = Rounding.Nearest;
params.methodAdjustments.dhuhr = 0;
params.adjustments.dhuhr = 0;

const names = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const stats = {}; // month -> prayer -> {0,n,n}

for (const month of [3, 6, 9, 12]) {
  const html = await postMonth(city, month);
  const rows = parseRows(html);
  console.log(`\n== month ${month}: ${rows.length} rows ==`);
  if (!rows.length) { console.log(html.slice(0, 300)); continue; }
  for (const r of rows) {
    const [y, mm, dd] = r[1].split('-').map(Number);
    const date = new Date(Date.UTC(y, mm - 1, dd, 12, 0, 0));
    const pt = new PrayerTimes(coords, date, params);
    const calc = {
      fajr: pt.fajr, sunrise: pt.sunrise, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha,
    };
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false });
    const official = { fajr: r[3], sunrise: r[4], dhuhr: r[5], asr: r[6], maghrib: r[7], isha: r[8] };
    for (const k of names) {
      const o = toMin(official[k]);
      const c = fmt.format(calc[k]).split(':').map(Number);
      const cm = c[0] * 60 + c[1];
      const d = cm - o;
      stats[month] ??= {};
      stats[month][k] ??= {};
      stats[month][k][d] = (stats[month][k][d] || 0) + 1;
    }
  }
}

console.log('\nMONTH  PRAYER   DELTA_HISTOGRAM(computed-official, minutes)');
for (const month of Object.keys(stats)) {
  for (const k of names) {
    const h = stats[month][k];
    const total = Object.values(h).reduce((a, b) => a + b, 0);
    const exact = h[0] || 0;
    const parts = Object.keys(h).sort((a, b) => a - b).map(d => `${d > 0 ? '+' : ''}${d}:${h[d]}`);
    console.log(`${month}\t${k}\t${parts.join(' ')}\t exact ${exact}/${total} (${(100 * exact / total).toFixed(0)}%)`);
  }
}

