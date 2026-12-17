import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const sql = process.argv[2];
if (!sql) { console.error('usage: node q.mjs "select ..."'); process.exit(1); }
const rows = db.prepare(sql).all();
for (const r of rows) console.log(JSON.stringify(r));
console.error(`(${rows.length} rows)`);
