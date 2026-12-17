// Probe how far into 2027 ESA's calendar will serve.
import { EsaSession, parseRows } from './lib/esa.mjs';
import { writeFileSync } from 'node:fs';

const out = [];
const s = new EsaSession();
await s.load();
out.push(`month seen = ${s.month.y}-${s.month.m}`);

const probes = [
  [2027, 1, 31], [2027, 2, 1], [2027, 2, 28], [2027, 3, 1],
  [2027, 3, 31], [2027, 6, 15], [2027, 12, 31], [2028, 1, 1],
];
for (const [y, m, d] of probes) {
  const ok = await s.goToMonth(y, m);
  const { status, text } = await s.day(y, m, d);
  let rows = [];
  try { rows = parseRows(text); } catch { /* leave empty */ }
  const first = rows[0];
  out.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}: nav=${ok} status=${status} rows=${rows.length}` +
    (first ? `  first=${JSON.stringify(first.raw)}` : '  <no rows>'));
  await new Promise((r) => setTimeout(r, 700));
}

writeFileSync('../data/probe_2027_extent.txt', out.join('\n'), 'utf8');
console.log('done');
