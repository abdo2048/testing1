// Compare Aladhan method=5 against official ESA monthly page for Cairo, Dec 2026
const BASE = 'https://www.esa.gov.eg/monthlymwaket.aspx';

const r1 = await fetch(BASE, { headers: { 'User-Agent': 'Mozilla/5.0' } });
const html = await r1.text();
const cookie = (r1.headers.getSetCookie?.() || []).map(c => c.split(';')[0]).join('; ');

const hidden = (name) => {
  const m = html.match(new RegExp(`id="${name}"[^>]*value="([^"]*)"`)) ||
            html.match(new RegExp(`name="${name}"[^>]*value="([^"]*)"`));
  return m ? m[1] : '';
};
const vs = hidden('__VIEWSTATE');
const vsg = hidden('__VIEWSTATEGENERATOR');
const ev = hidden('__EVENTVALIDATION');

// find Cairo option value (tatweel inside)
const opts = [...html.matchAll(/<option[^>]*value="([^"]*)"[^>]*>([^<]*)<\/option>/g)]
  .map(m => ({ v: m[1], t: m[2] }));
const cairo = opts.find(o => o.t.replace(/[\u0640\s]/g, '') === 'القاهرة');
const monthOpt = opts.find(o => o.v === '12');

console.log('hidden sizes:', vs.length, vsg, ev.length, '| cairo opt:', JSON.stringify(cairo));

const body = new URLSearchParams({
  '__EVENTTARGET': '',
  '__EVENTARGUMENT': '',
  '__VIEWSTATE': vs,
  '__VIEWSTATEGENERATOR': vsg,
  '__EVENTVALIDATION': ev,
  'ctl00$placeholder1$DropDownList1': cairo.v,
  'ctl00$placeholder1$DropDownList2': '12',
});

const r2 = await fetch(BASE, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'User-Agent': 'Mozilla/5.0',
    ...(cookie ? { Cookie: cookie } : {}),
  },
  body,
});
const res = await r2.text();
console.log('POST status', r2.status, 'len', res.length);

const rows = [...res.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
  .map(m => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(c => c[1].replace(/<[^>]*>/g, '').trim()))
  .filter(c => c.length === 9 && /^\d{4}-\d{2}-\d{2}$/.test(c[1]));

const toMin = (s) => {
  const m = s.match(/(\d{1,2}):(\d{1,2})\s*([صم])/);
  if (!m) return null;
  let h = +m[1] % 12;
  if (m[3] === 'م') h += 12;
  return h * 60 + +m[2];
};

const official = new Map(rows.map(c => [c[1], c.slice(3).map(toMin)]));
console.log('ESA rows:', official.size);

const ar = await fetch('https://api.aladhan.com/v1/calendarByCity/2026/12?city=Cairo&country=Egypt&method=5');
const aj = await ar.json();
const adata = aj?.data || [];
console.log('Aladhan status', ar.status, 'days', adata.length, '| method', JSON.stringify(aj?.data?.[0]?.meta?.method));

const NAMES = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const exact = [0, 0, 0, 0, 0, 0];
const hist = NAMES.map(() => ({}));
let n = 0;

for (const d of adata) {
  const date = d.date.gregorian.date.split('-').reverse().join('-'); // dd-mm-yyyy -> yyyy-mm-dd
  const off = official.get(date);
  if (!off) continue;
  n++;
  NAMES.forEach((nm, i) => {
    const t = d.timings[nm].split(' ')[0];
    const [h, mi] = t.split(':').map(Number);
    const diff = (h * 60 + mi) - off[i];
    hist[i][diff] = (hist[i][diff] || 0) + 1;
    if (diff === 0) exact[i]++;
  });
}

console.log(`\nCompared ${n} days — Aladhan method=5 vs ESA (Cairo, Dec 2026)`);
NAMES.forEach((nm, i) => {
  const pct = ((exact[i] / n) * 100).toFixed(1);
  const h = Object.entries(hist[i]).sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k > 0 ? '+' : ''}${k}:${v}`).join('  ');
  console.log(`${nm.padEnd(8)} exact ${String(exact[i]).padStart(2)}/${n} (${pct}%)   diffs ${h}`);
});
