const BASE = 'https://api.misrquran.gov.eg';
const C = 'lat=30.0444&lng=31.2357&dayLightSaving=false&timezone=Africa%2FCairo';
const today = async (u) => {
  const r = await fetch(BASE + u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const t = await r.text();
  return { s: r.status, t };
};

console.log('--- param fuzz (does anything shift the date?)');
const variants = [
  `?${C}&date=2026-01-15`,
  `?${C}&d=2026-01-15`,
  `?${C}&day=15&month=1&year=2026`,
  `?${C}&dateTime=2026-01-15T00:00:00`,
  `?${C}&timestamp=1768435200`,
  `?lat=30.0444&lng=31.2357&dayLightSaving=false`,           // no timezone
  `?lat=30.0444&lng=31.2357&timezone=Europe%2FLondon`,       // other tz
  `?lat=0&lng=0&dayLightSaving=false&timezone=UTC`,          // null island
  `?lat=51.5&lng=-0.12&dayLightSaving=false&timezone=Europe%2FLondon`, // London
];
for (const v of variants) {
  const { s, t } = await today('/api/PrayerTimes/GetTodaysTimes' + v);
  const j = (() => { try { return JSON.parse(t); } catch { return null; } })();
  console.log(`${s} fajr=${j?.fajr} dhuhr=${j?.dhuhr} maghrib=${j?.maghrib} | ${v}`);
}

console.log('\n--- find API calls in the radio site JS');
const pages = ['https://misrquran.gov.eg/', 'https://www.misrquran.gov.eg/'];
for (const p of pages) {
  try {
    const r = await fetch(p, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const h = await r.text();
    console.log(`\n${r.status} ${p} len=${h.length}`);
    const hits = [...new Set((h.match(/api\/[A-Za-z0-9_\/\-.]+/g) || []))];
    console.log('api paths in HTML:', hits.join(', ') || '(none)');
    const scripts = [...new Set((h.match(/src="([^"]+\.js[^"]*)"/g) || []).map(s => s.slice(5, -1)))];
    for (const s of scripts.slice(0, 6)) {
      const url = s.startsWith('http') ? s : new URL(s, p).href;
      try {
        const jr = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        const js = await jr.text();
        const api = [...new Set((js.match(/["'`][^"'`]*api\/[A-Za-z0-9_\/\-.]+/g) || []))]
          .map(x => x.slice(1));
        if (api.length) console.log(' ', url.split('/').pop(), '->', api.join(', '));
      } catch {}
    }
  } catch (e) { console.log('ERR', p, e.message); }
}
