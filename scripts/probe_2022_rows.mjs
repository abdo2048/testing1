// Probe: how many rows does the live ESA calendar return for dates inside 2022?
// Confirms whether the "one city per day, Feb–Dec 2022" anomaly is site-side or harvest-side.
import { EsaSession, parseRows, cityKey } from './lib/esa.mjs';

const s = new EsaSession();
await s.load();
const now = new Date();
s.month = { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1 };

const targets = [
  [2022, 1, 15],
  [2022, 6, 15],
  [2022, 11, 20],
  [2023, 6, 15],
];

for (const [y, m, d] of targets) {
  const ok = await s.goToMonth(y, m);
  const { status, text } = await s.day(y, m, d);
  const parsed = parseRows(text);
  const keys = parsed.map((r) => cityKey(r.city));
  console.log(
    `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    'nav=' + (ok ? 'ok' : 'FAIL'),
    'http=' + status,
    'rows=' + parsed.length,
    'cities=' + new Set(keys).size,
    parsed.length ? 'first=' + keys[0] + ' last=' + keys[keys.length - 1] : '',
  );
}
console.log('requests:', s.requests);
