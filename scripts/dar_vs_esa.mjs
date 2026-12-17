import fs from 'node:fs';

const t = fs.readFileSync('daralifta.html', 'utf8');
const grab = (id) => {
  const m = t.match(new RegExp(`id="${id}"[^>]*>([^<]*)<`));
  return m ? m[1].trim() : null;
};
const day = (t.match(/<td>([^<]*\d{4}[^<]*)<\/td>/) || [])[1];
const dar = {
  date: day,
  fajr: grab('fajr'), sunrise: grab('shurooq'), dhuhr: grab('dhuhr'),
  asr: grab('asr'), maghrib: grab('maghrib'), isha: grab('isha'),
};
console.log('Dar al-Ifta:', JSON.stringify(dar, null, 0));

// ESA daily page
const r = await fetch('https://www.esa.gov.eg/praytimes.aspx', { headers: { 'User-Agent': 'Mozilla/5.0' } });
const h = await r.text();
const rows = [...h.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
  .map(m => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(c => c[1].replace(/<[^>]*>/g, '').trim()))
  .filter(c => c.length === 9 && /^\d{4}-\d{2}-\d{2}$/.test(c[1]));
console.log('ESA rows', rows.length);
const norm = s => s.replace(/[\u0640\s]/g, '');
const cairo = rows.find(c => norm(c[0]) === 'القاهرة');
console.log('ESA Cairo:', JSON.stringify(cairo));

const toMin = (s) => {
  const m = s && s.match(/(\d{1,2}):(\d{1,2})\s*([صم])/);
  if (!m) return null;
  let hh = +m[1] % 12;
  if (m[3] === 'م') hh += 12;
  return hh * 60 + +m[2];
};
const names = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
console.log('\nDiff (Dar al-Ifta - ESA), minutes:');
names.forEach((n, i) => {
  const a = toMin(dar[n]); const b = toMin(cairo[i + 3]);
  console.log(n.padEnd(8), dar[n], '|', cairo[i + 3], '=>', a !== null && b !== null ? (a - b > 0 ? '+' : '') + (a - b) : 'parse fail');
});
