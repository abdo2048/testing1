const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function head(url) {
  try {
    const r = await fetch(url, { method: 'HEAD', headers: { 'user-agent': UA }, redirect: 'follow' });
    return { url, status: r.status, len: r.headers.get('content-length'), lm: r.headers.get('last-modified'), etag: r.headers.get('etag'), ct: r.headers.get('content-type'), cf: r.headers.get('cf-cache-status') };
  } catch (e) { return { url, err: String(e) }; }
}

const imgs = [
  'https://www.esa.gov.eg/monthly/2024/9/1.jpg',
  'https://www.esa.gov.eg/monthly/2025/1/1.jpg',
  'https://www.esa.gov.eg/monthly/2025/12/31.jpg',
  'https://www.esa.gov.eg/monthly/2026/1/1.jpg',
  'https://www.esa.gov.eg/monthly/2026/6/1.jpg',
  'https://www.esa.gov.eg/monthly/2026/12/6.jpg',
  'https://www.esa.gov.eg/monthly/2026/12/31.jpg',
  'https://www.esa.gov.eg/monthly/2027/1/1.jpg',
];

const paths = [
  '/', '/sitemap.xml', '/robots.txt',
  '/Service.asmx', '/PrayerTimes.asmx', '/WebService.asmx', '/api.asmx',
  '/Handler.ashx', '/api/prayertimes', '/api/prayertimes?year=2027',
  '/calendar.aspx', '/taqweem.aspx', '/Taqweem.aspx', '/yearly.aspx',
  '/downloads.aspx', '/app.aspx', '/mobile.aspx', '/pdf.aspx',
  '/prayertimes_en.aspx', '/en/praytimes.aspx', '/English/praytimes.aspx',
];

const out = { imgs: [], paths: [], links: [], crt: null, home: null };

for (const u of imgs) out.imgs.push(await head(u));

for (const p of paths) {
  const r = await head('https://www.esa.gov.eg' + p);
  out.paths.push(r);
}

// homepage + link extraction
try {
  const r = await fetch('https://www.esa.gov.eg/', { headers: { 'user-agent': UA } });
  const t = await r.text();
  out.home = { status: r.status, bytes: t.length, title: (t.match(/<title>([^<]*)<\/title>/i) || [])[1] };
  const links = [...t.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]);
  out.links = [...new Set(links)].slice(0, 120);
} catch (e) { out.home = { err: String(e) }; }

// crt.sh
try {
  const r = await fetch('https://crt.sh/?q=%25.esa.gov.eg&output=json', { headers: { 'user-agent': UA } });
  const j = await r.json();
  const names = new Set();
  for (const row of j) for (const n of String(row.name_value).split('\n')) names.add(n.trim().toLowerCase());
  out.crt = [...names].sort();
} catch (e) { out.crt = String(e); }

console.log(JSON.stringify(out, null, 2));
