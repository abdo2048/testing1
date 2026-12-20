import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const p = join(ROOT, '1447', 'القاهرة2_ocr.html');
const html = readFileSync(p, 'utf8');

const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(m =>
  [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)]
    .map(c => c[1].replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
);

console.log('rows:', rows.length);
console.log('first 4 rows:');
for (const r of rows.slice(0, 4)) console.log(JSON.stringify(r));

const times = [...html.matchAll(/(\d{1,2})\s*:\s*(\d{2})/g)].map(m => `${m[1]}:${m[2]}`);
console.log('time tokens:', times.length, 'unique sample:', [...new Set(times)].slice(0, 12).join(' '));
console.log('title:', (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
