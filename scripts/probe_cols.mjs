import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync("data/esa.sqlite");
const cols = db.prepare("select name,type from pragma_table_info('observations')").all();
console.log("columns:", cols.map(c=>c.name).join(", "));
const r = db.prepare("select * from observations where provider='esa_daily' limit 2").all();
console.log("sample rows:");
for (const row of r) console.log(JSON.stringify(row));
