// Probe dar-alifta for any endpoint that accepts a date
const BASE = 'https://www.dar-alifta.org';
const H = { 'User-Agent': 'Mozilla/5.0 (research; prayer-time comparison)' };

const header = (html) => {
  const m = html.match(/<div class="prayer-now">[\s\S]{0,400}?<span>([\s\S]*?)<\/span>/);
  return m ? m[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : null;
};
const times = (html) => {
  const out = {};
  for (const id of ['fajr', 'shuroq', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const m = html.match(new RegExp(`id="${id}"[^>]*>([\\s\\S]*?)<\\/div>`));
    if (m) out[id] = m[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  return out;
};

const cands = [
  ['baseline partial', '/ar/Partial/_TimePrayer?town=' + encodeURIComponent('القاهرة')],
  ['date=', '/ar/Partial/_TimePrayer?town=' + encodeURIComponent('القاهرة') + '&date=2026-01-15'],
  ['d/m/y', '/ar/Partial/_TimePrayer?town=' + encodeURIComponent('القاهرة') + '&d=15&m=1&y=2026'],
  ['day/month/year', '/ar/Partial/_TimePrayer?town=' + encodeURIComponent('القاهرة') + '&day=15&month=1&year=2026'],
  ['prayer+date', '/ar/prayer?date=2026-01-15'],
  ['prayer month', '/ar/prayer/monthly'],
  ['partial monthly', '/ar/Partial/_TimePrayerMonthly?town=' + encodeURIComponent('القاهرة')],
  ['partial month', '/ar/Partial/_MonthPrayer?town=' + encodeURIComponent('القاهرة')],
  ['partial all', '/ar/Partial/_AllTimePrayer?town=' + encodeURIComponent('القاهرة')],
  ['umbraco api', '/umbraco/api/prayer/GetTimes?town=' + encodeURIComponent('القاهرة')],
  ['api prayer', '/api/prayer?town=' + encodeURIComponent('القاهرة') + '&date=2026-01-15'],
  ['sitemap', '/ar/sitemap'],
  ['robots', '/robots.txt'],
];

for (const [name, path] of cands) {
  try {
    const r = await fetch(BASE + path, { headers: H, redirect: 'follow' });
    const t = await r.text();
    const ct = r.headers.get('content-type') || '';
    console.log(
      name.padEnd(16),
      String(r.status).padEnd(4),
      String(t.length).padStart(7),
      ct.split(';')[0].padEnd(24),
      JSON.stringify(header(t)),
      JSON.stringify(times(t)).slice(0, 90)
    );
  } catch (e) {
    console.log(name.padEnd(16), 'ERR', e.message);
  }
}
