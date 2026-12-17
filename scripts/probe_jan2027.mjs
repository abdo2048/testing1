// One-shot probe: has ESA published January 2027 yet?
// Navigates the month control (which only allows +/-1 step) then posts a day.
import { EsaSession, parseRows } from './lib/esa.mjs';
import { writeFileSync } from 'node:fs';

const out = [];
const s = new EsaSession();
await s.load();
out.push(`session loaded; month seen = ${s.month.y}-${s.month.m}`);

const reached = await s.goToMonth(2027, 1);
out.push(`goToMonth(2027,1) -> ${reached}; month now = ${s.month.y}-${s.month.m}`);

for (const d of [1, 15]) {
  const { status, text } = await s.day(2027, 1, d);
  let rows = [];
  try {
    rows = parseRows(text);
  } catch (e) {
    out.push(`2027-01-0${d}: parse error ${e.message}`);
  }
  out.push(`2027-01-${d}: status=${status} bytes=${text.length} rows=${rows.length}`);
  if (rows.length) out.push('  first 3: ' + JSON.stringify(rows.slice(0, 3)));
  await new Promise((r) => setTimeout(r, 900));
}

writeFileSync('../data/probe_jan2027.txt', out.join('\n'), 'utf8');
console.log('done');
