// Discover archived Dar al-Ifta prayer pages (CDX). Read-only, no writes.
const CDX = 'https://web.archive.org/cdx/search/cdx';

async function cdx(params) {
  const u = new URL(CDX);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { 'User-Agent': 'esa-recon/1.0' } });
  if (!r.ok) throw new Error(`CDX ${r.status} for ${u}`);
  const txt = await r.text();
  return txt.trim().split('\n').filter(Boolean).map(l => l.split(' '));
}

const targets = [
  ['page', 'dar-alifta.org/ar/prayer'],
  ['partial', 'dar-alifta.org/ar/Partial/_TimePrayer'],
];

for (const [label, url] of targets) {
  for (const matchType of ['prefix', 'exact']) {
    try {
      const rows = await cdx({
        url,
        output: 'txt',
        fl: 'timestamp,original,statuscode,mimetype',
        filter: 'statuscode:200',
        collapse: 'digest',
        limit: '5000',
        ...(matchType === 'prefix' ? { matchType: 'prefix' } : {}),
      });
      const byYear = {};
      for (const [ts] of rows) byYear[ts.slice(0, 4)] = (byYear[ts.slice(0, 4)] || 0) + 1;
      console.log(`${label} [${matchType}] -> ${rows.length} captures`, byYear);
      if (rows.length && label === 'page') {
        console.log('  first:', rows[0].join(' '), '| last:', rows.at(-1).join(' '));
      }
    } catch (e) {
      console.log(`${label} [${matchType}] ERROR ${e.message}`);
    }
  }
}
