import fs from 'node:fs';

const r = await fetch('https://www.dar-alifta.org/ar/prayer', { headers: { 'User-Agent': 'Mozilla/5.0' } });
const t = await r.text();
console.log('status', r.status, 'len', t.length);
fs.writeFileSync('daralifta.html', t);

const hits = [...t.matchAll(/(api[^"'\s]{0,80})/g)].map(m => m[1]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 20);
console.log('api-ish:', hits);
const scripts = [...t.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]);
console.log('scripts:', scripts.slice(0, 15));

const idx = t.indexOf('الفجر');
console.log('fajr ctx:', idx >= 0 ? t.slice(Math.max(0, idx - 500), idx + 900).replace(/\s+/g, ' ') : 'not found');
