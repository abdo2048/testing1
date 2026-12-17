const towns = ['القاهرة', 'الاسكندرية', 'اسوان', 'الاقصر'];

const r = await fetch('https://www.esa.gov.eg/praytimes.aspx', { headers: { 'User-Agent': 'Mozilla/5.0' } });
const h = await r.text();
const rows = [...h.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
  .map(m => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(c => c[1].replace(/<[^>]*>/g, '').trim()))
  .filter(c => c.length === 9 && /^\d{4}-\d{2}-\d{2}$/.test(c[1]));

const norm = s => s.replace(/[\u0640\s]/g, '').replace(/[أإآ]/g, 'ا');
const findEsa = (name) => rows.find(c => norm(c[0]) === norm(name));

const toMin = (s) => {
  const m = s && s.match(/(\d{1,2}):(\d{1,2})\s*([صم])/);
  if (!m) return null;
  let hh = +m[1] % 12;
  if (m[3] === 'م') hh += 12;
  return hh * 60 + +m[2];
};

const names = ['fajr', 'shroq', 'dhuhr', 'asr', 'maghrib', 'isha'];
const esaCols = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

for (const town of towns) {
  const u = 'https://www.dar-alifta.org/ar/Partial/_TimePrayer?town=' + encodeURIComponent(town);
  const res = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const html = await res.text();
  const vals = names.map(id => {
    const m = html.match(new RegExp(`id="${id}"[^>]*>[^<]*<br>([^<]*)<`));
    return m ? m[1].replace(/\s+/g, ' ').trim() : null;
  });
  const esa = findEsa(town);
  const diffs = vals.map((v, i) => {
    const pm = v && v.match(/(\d{1,2})\s*:\s*(\d{1,2})/);
    const em = esa && esa[i + 3].match(/(\d{1,2}):(\d{1,2})/);
    if (!pm || !em) return '?';
    const a = +pm[1] * 60 + +pm[2];
    const b = +em[1] * 60 + +em[2];
    const d = a - b;
    return (d > 0 ? '+' : '') + d;
  });
  console.log(`${town.padEnd(12)} dar=${JSON.stringify(vals)}`);
  console.log(`${''.padEnd(12)} esa=${JSON.stringify(esa ? esa.slice(3) : null)}  diff=${JSON.stringify(diffs)}`);
}
