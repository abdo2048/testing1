const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function lm(url) {
  try {
    const r = await fetch(url, { method: 'HEAD', headers: { 'user-agent': UA } });
    return { d: url.split('/monthly/')[1], s: r.status, lm: r.headers.get('last-modified'), len: r.headers.get('content-length') };
  } catch (e) { return { d: url, err: String(e) }; }
}

const urls = [];
for (let y = 2024; y <= 2026; y++) {
  for (let m = 1; m <= 12; m++) {
    if (y === 2024 && m < 9) continue;
    urls.push(`https://www.esa.gov.eg/monthly/${y}/${m}/1.jpg`);
  }
}
// plus a few mid-month to see if batches are contiguous
urls.push('https://www.esa.gov.eg/monthly/2026/1/2.jpg');
urls.push('https://www.esa.gov.eg/monthly/2026/1/15.jpg');
urls.push('https://www.esa.gov.eg/monthly/2026/2/15.jpg');
urls.push('https://www.esa.gov.eg/monthly/2025/3/15.jpg');

const res = [];
for (let i = 0; i < urls.length; i += 6) {
  const batch = await Promise.all(urls.slice(i, i + 6).map(lm));
  res.push(...batch);
}
for (const r of res) console.log(`${r.d}\t${r.s}\t${r.lm || ''}\t${r.len || ''}`);

// subdomain check
for (const h of ['flw.esa.gov.eg', 'cpanel.esa.gov.eg']) {
  try {
    const r = await fetch('https://' + h + '/', { headers: { 'user-agent': UA }, redirect: 'manual' });
    const t = await r.text();
    console.log('HOST', h, r.status, (t.match(/<title>([^<]*)<\/title>/i) || [])[1] || t.slice(0, 80).replace(/\s+/g, ' '));
  } catch (e) { console.log('HOST', h, 'ERR', String(e)); }
}
