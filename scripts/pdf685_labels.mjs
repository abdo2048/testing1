import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const pdf = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685.json'), 'utf8'));
const out = [];
for (const [lab, c] of Object.entries(pdf.cities)) {
  out.push(JSON.stringify(lab) + '  n=' + (c.n_dates || 0));
}
writeFileSync(join(ROOT, 'data', 'pdf685_labels.txt'), out.join('\n'), 'utf8');
console.log('labels written:', out.length);
