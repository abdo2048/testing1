import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const db = new DatabaseSync(join(ROOT, 'data', 'esa.sqlite'));
const rows = db.prepare(`select city_key, city_label, count(*) n from observations
  where provider='esa_daily' group by city_key order by city_key`).all();
for (const r of rows) console.log(`${r.city_key}\t${r.city_label}\t${r.n}`);
