#!/usr/bin/env node
// Export `data/esa.sqlite` to the plain-text form that git tracks.
//
//   node scripts/sync_db_export.mjs
//
// `data/esa.sqlite` is committed nowhere: it is a binary file that rewrites
// itself on every harvest, so a diff of it is unreadable and it grows past
// GitHub's file limit as the archive fills. The archive git holds is instead
// `data/export/<table>.csv.gz` plus `data/schema.sql`, and
// `scripts/rebuild_db.mjs` is the inverse: `--verify` must print IDENTICAL
// after this script runs.
//
// Run this after any harvest, before committing.

import { DatabaseSync } from "node:sqlite";
import { createWriteStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createGzip } from "node:zlib";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = resolve(HERE, "..", "data");
const EXPORT = join(DATA, "export");
const DB = process.env.ESA_DB || join(DATA, "esa.sqlite");
const TABLES = ["observations", "days", "runs"];

/** RFC-4180 cell. NULL becomes the empty string; rebuild_db maps it back. */
function cell(v) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

async function writeTable(table) {
  const db = new DatabaseSync(DB, { readOnly: true });
  const stmt = db.prepare(`SELECT * FROM ${table} ORDER BY ${orderBy(table)}`);
  const cols = stmt.columns().map((c) => c.name);
  const out = join(EXPORT, `${table}.csv.gz`);

  // Stream through a gzip as an async generator so a 145k-row table never has
  // to sit in memory as one string.
  async function* text() {
    yield cols.join(",") + "\n";
    for (const row of stmt.iterate()) {
      yield cols.map((c) => cell(row[c])).join(",") + "\n";
    }
  }
  mkdirSync(EXPORT, { recursive: true });
  await pipeline(Readable.from(text()), createGzip({ level: 9 }), createWriteStream(out));

  const n = db.prepare(`SELECT COUNT(*) c FROM ${table}`).get().c;
  db.close();
  const mb = (statSync(out).size / 1048576).toFixed(2);
  console.log(`  ${table.padEnd(13)} ${String(n).padStart(7)} rows  ${mb} MB  ${out}`);
}

/** Deterministic row order, so the export has a stable hash between runs. */
function orderBy(table) {
  if (table === "observations") return "date, city_key, provider";
  if (table === "days") return "date";
  return "id";
}

if (!existsSync(DB)) {
  console.error(`no database at ${DB}`);
  process.exit(1);
}
for (const t of TABLES) await writeTable(t);

// The content digest lets `rebuild_db.mjs --verify` check the export on a
// machine without the live database (CI, a fresh clone). It MUST stay
// identical to digest() in rebuild_db.mjs: same columns, same order, same
// JSON encoding.
{
  const db = new DatabaseSync(DB, { readOnly: true });
  const h = createHash("sha256");
  for (const r of db.prepare(
    "SELECT date, city_key, fajr, sunrise, dhuhr, asr, maghrib, isha FROM observations ORDER BY date, city_key"
  ).all()) {
    h.update(JSON.stringify([r.date, r.city_key, r.fajr, r.sunrise, r.dhuhr, r.asr, r.maghrib, r.isha]));
  }
  db.close();
  const d = h.digest("hex");
  writeFileSync(join(EXPORT, "observations.sha256"), d + "\n");
  console.log(`  observations.sha256  ${d}`);
}
console.log("\nnow run: node scripts/rebuild_db.mjs --verify   (must print IDENTICAL)");
