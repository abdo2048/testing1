// Inspect the archived Dar partial URLs (query strings) and sample one capture.
const CDX = 'https://web.archive.org/cdx/search/cdx';

async function cdx(q) {
  const u = new URL(CDX);
  u.searchParams.set('url', 'dar-alifta.org/ar/Partial/_TimePrayer');
  u.searchParams.set('matchType', 'prefix');
  u.searchParams.set('output', 'txt');
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { 'User-Agent': 'esa-recon/1.0' } });
  const t = await r.text();
  return t.trim().split('\n').filter(Boolean).map(l => l.split(' '));
}

const rows = await cdx({ fl: 'timestamp,original,statuscode', filter: 'statuscode:200', limit: '40', collapse: 'urlkey' });
console.log('distinct urlkeys sample:', rows.length);
for (const r of rows.slice(0, 20)) console.log(r.join(' '));

const years = await cdx({ fl: 'timestamp', filter: 'statuscode:200', limit: '20000', collapse: 'timestamp:8' });
const byDay = {};
for (const [ts] of years) { const d = ts.slice(0, 8); byDay[d] = (byDay[d] || 0) + 1; }
const days = Object.keys(byDay).sort();
console.log('\ndistinct capture DAYS:', days.length, '| first', days[0], '| last', days.at(-1));
console.log('days per year:', Object.entries(days.reduce((a, d) => (a[d.slice(0, 4)] = (a[d.slice(0, 4)] || 0) + 1, a), {})));
