#!/usr/bin/env node
// Rebuild data/esa.sqlite from the committed plain-text export.
//
//   node scripts/rebuild_db.mjs [--out <path>] [--verify] [--write-digest]
//
// `data/esa.sqlite` is a binary file that changes on every harvest, so the
// canonical dataset in git is the gzip CSV export in `data/export/` plus the
// schema in `data/schema.sql`. This script is the inverse map: CSV -> SQLite.
// It is deterministic, so `--verify` reproduces the archive and compares a
// SHA-256 digest of the six time columns against the live database. On a
// machine without the live database (CI, a fresh clone) it compares against
// the committed `data/export/observations.sha256` instead, so the check is
// meaningful everywhere; `--write-digest` refreshes that file from the live
// database.
//
// No dependencies beyond Node's own `node:sqlite` and `node:zlib`.

import { DatabaseSync } from "node:sqlite";
import { createReadStream } from "node:fs";
import { readFileSync, writeFileSync, existsSync, rmSync, statSync } from "node:fs";
import { createGunzip } from "node:zlib";
import { createHash } from "node:crypto";
import { StringDecoder } from "node:string_decoder";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const DATA = join(ROOT, "data");
const EXPORT = join(DATA, "export");

const argv = process.argv.slice(2);
const outArg = argv.indexOf("--out");
const OUT = outArg >= 0 ? resolve(argv[outArg + 1]) : join(DATA, "esa.sqlite");
const VERIFY = argv.includes("--verify");
const WRITE_DIGEST = argv.includes("--write-digest");
const FORCE = argv.includes("--force");

const TABLES = ["observations", "days", "runs"];

/** Stream a gzipped CSV line by line without loading the file into memory. */
async function* rows(path) {
  const stream = createReadStream(path).pipe(createGunzip());
  // UTF-8 characters straddle chunk boundaries; a raw `toString` per chunk
  // mangles them. StringDecoder holds the incomplete tail back until the next
  // chunk completes the sequence.
  const dec = new StringDecoder("utf8");
  let buf = "";
  let header = null;
  for await (const chunk of stream) {
    buf += dec.write(chunk);
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).replace(/\r$/, "");
      buf = buf.slice(nl + 1);
      const cells = parseCsvLine(line);
      if (!header) {
        header = cells;
        continue;
      }
      if (cells.length === 1 && cells[0] === "") continue;
      yield cells;
    }
  }
  if (buf.length) {
    const cells = parseCsvLine(buf);
    if (!(cells.length === 1 && cells[0] === "")) yield cells;
  }
}

/** Minimal RFC-4180 parser: quotes, doubled quotes, embedded newlines excluded. */
function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

/** The export writes empty cells for NULL. Restore them. */
const columnNames = (path) =>
  new Promise((res) => {
    const s = createReadStream(path).pipe(createGunzip());
    let buf = "";
    s.on("data", (c) => {
      buf += c.toString("utf8");
      const nl = buf.indexOf("\n");
      if (nl >= 0) { s.destroy(); res(parseCsvLine(buf.slice(0, nl))); }
    });
  });

async function main() {
  if (WRITE_DIGEST) {
    const live = join(DATA, "esa.sqlite");
    if (!existsSync(live)) {
      console.error(`no database at ${live} to take a digest from`);
      process.exit(1);
    }
    const d = digest(live);
    writeFileSync(join(EXPORT, "observations.sha256"), d + "\n");
    console.log(`wrote data/export/observations.sha256  ${d}`);
    return;
  }
  if (existsSync(OUT) && !FORCE) {
    if (!VERIFY) {
      console.error(`refusing to overwrite ${OUT} (pass --force, or --verify to a temp file)`);
      process.exit(1);
    }
  }
  const target = VERIFY ? join(DATA, ".esa.verify.sqlite") : OUT;
  if (existsSync(target)) rmSync(target);

  const t0 = Date.now();
  const db = new DatabaseSync(target);
  db.exec(readFileSync(join(DATA, "schema.sql"), "utf8").replace(/^--.*$/gm, ""));

  for (const table of TABLES) {
    const path = join(EXPORT, `${table}.csv.gz`);
    if (!existsSync(path)) throw new Error(`missing export: ${path}`);
    const cols = await columnNames(path);
    const placeholders = cols.map(() => "?").join(",");
    const stmt = db.prepare(
      `INSERT INTO ${table} (${cols.join(",")}) VALUES (${placeholders})`
    );
    let n = 0;
    db.exec("BEGIN");
    for await (const cells of rows(path)) {
      if (cells.length !== cols.length) {
        throw new Error(`${table}: row ${n + 2} has ${cells.length} cells, expected ${cols.length}`);
      }
      stmt.run(...cells.map((c) => (c === "" ? null : c)));
      if (++n % 25000 === 0) { db.exec("COMMIT"); db.exec("BEGIN"); }
    }
    db.exec("COMMIT");
    console.log(`  ${table.padEnd(13)} ${String(n).padStart(7)} rows`);
  }
  db.close();

  const mb = (statSync(target).size / 1048576).toFixed(1);
  console.log(`built ${target}  ${mb} MB  ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  if (VERIFY) {
    const live = join(DATA, "esa.sqlite");
    const b = digest(target);
    if (!existsSync(live)) {
      // CI and fresh clones have no data/esa.sqlite. The committed digest is
      // the same content hash taken from the live database, so the export is
      // still verified rather than merely parsed.
      const digestFile = join(EXPORT, "observations.sha256");
      if (!existsSync(digestFile)) {
        console.log("no live database and no committed digest; nothing verified");
        return;
      }
      const want = readFileSync(digestFile, "utf8").trim().split(/\s+/)[0];
      console.log(`expected ${want.slice(0, 16)}  (data/export/observations.sha256)`);
      console.log(`rebuilt  ${b.slice(0, 16)}`);
      console.log(want === b ? "IDENTICAL" : "MISMATCH — the export is stale");
      process.exitCode = want === b ? 0 : 1;
      return;
    }
    const a = digest(live);
    console.log(`live    ${a.slice(0, 16)}`);
    console.log(`rebuilt ${b.slice(0, 16)}`);
    console.log(a === b ? "IDENTICAL" : "MISMATCH — the export is stale");
    process.exitCode = a === b ? 0 : 1;
  }
}

function digest(path) {
  const db = new DatabaseSync(path, { readOnly: true });
  const h = createHash("sha256");
  for (const r of db.prepare(
    "SELECT date, city_key, fajr, sunrise, dhuhr, asr, maghrib, isha FROM observations ORDER BY date, city_key"
  ).all()) {
    h.update(JSON.stringify([r.date, r.city_key, r.fajr, r.sunrise, r.dhuhr, r.asr, r.maghrib, r.isha]));
  }
  db.close();
  return h.digest("hex");
}

await main();
