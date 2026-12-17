// Harvest ESA daily page: one POST per date -> every city stored for that date.
import { DatabaseSync } from 'node:sqlite';
import { gzipSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EsaSession, parseRows, to24, cityKey, monthKey, daysInMonth, dayIndex, sleep } from './lib/esa.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DATA = join(ROOT, 'data');
const RAW = join(DATA, 'raw', 'esa');

const arg = (k, def) => {
  const hit = process.argv.find((a) => a.startsWith(`--${k}=`));
  return hit ? hit.slice(k.length + 3) : def;
};
const flag = (k) => process.argv.includes(`--${k}`);

const FROM = arg('from', '2022-01');
const TO = arg('to', null); // defaults to current month
const WORKERS = Math.max(1, +arg('workers', 3));
const DELAY = +arg('delay', 350);
const LIMIT = +arg('limit', 0);

mkdirSync(RAW, { recursive: true });

const db = new DatabaseSync(join(DATA, 'esa.sqlite'));
db.exec('PRAGMA journal_mode=WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS days (
  date TEXT PRIMARY KEY,
  status TEXT,          -- ok | empty | error
  rows INTEGER,
  bytes INTEGER,
  http INTEGER,
  error TEXT,
  fetched_at TEXT
);
CREATE TABLE IF NOT EXISTS observations (
  provider TEXT, date TEXT, city_key TEXT, city_label TEXT,
  fajr TEXT, sunrise TEXT, dhuhr TEXT, asr TEXT, maghrib TEXT, isha TEXT,
  raw_times TEXT, hijri TEXT, source_url TEXT, fetched_at TEXT, meta TEXT,
  PRIMARY KEY (provider, date, city_key)
);
CREATE INDEX IF NOT EXISTS idx_obs_city ON observations(city_key, date);
CREATE TABLE IF NOT EXISTS runs (id INTEGER PRIMARY KEY AUTOINCREMENT, started_at TEXT, finished_at TEXT, note TEXT, stats TEXT);
`);

const insDay = db.prepare(`INSERT INTO days(date,status,rows,bytes,http,error,fetched_at)
  VALUES(?,?,?,?,?,?,?) ON CONFLICT(date) DO UPDATE SET status=excluded.status, rows=excluded.rows,
  bytes=excluded.bytes, http=excluded.http, error=excluded.error, fetched_at=excluded.fetched_at`);
const insObs = db.prepare(`INSERT OR REPLACE INTO observations
  (provider,date,city_key,city_label,fajr,sunrise,dhuhr,asr,maghrib,isha,raw_times,hijri,source_url,fetched_at,meta)
  VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const getDay = db.prepare('SELECT status, rows FROM days WHERE date=?');

// ---- month plan -------------------------------------------------------------
const now = new Date();
const start = (() => { const [y, m] = FROM.split('-').map(Number); return { y, m }; })();
const end = TO
  ? (() => { const [y, m] = TO.split('-').map(Number); return { y, m }; })()
  : { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1 };

const months = [];
for (let y = start.y, m = start.m; y * 12 + m <= end.y * 12 + end.m; ) {
  months.push({ y, m });
  m++; if (m > 12) { m = 1; y++; }
}
months.reverse(); // newest first

const chunks = [];
for (let i = 0; i < WORKERS; i++) {
  const a = Math.floor((i * months.length) / WORKERS);
  const b = Math.floor(((i + 1) * months.length) / WORKERS);
  chunks.push(months.slice(a, b));
}

// ---- accounting -------------------------------------------------------------
const stats = { dates: 0, rows: 0, empty: 0, errors: 0, http500: 0, skipped: 0, started: new Date().toISOString(), perMonth: {} };
let stop = false;
let doneCount = 0;
const t0 = Date.now();

function log(msg) {
  const el = ((Date.now() - t0) / 1000).toFixed(0);
  console.log(`[${el}s] ${msg}`);
}

async function handleDate(s, y, m, d, rawEnabled) {
  const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const prev = getDay.get(date);
  if (prev && prev.status === 'ok' && prev.rows > 0 && !flag('force')) { stats.skipped++; return; }
  if (LIMIT && stats.dates >= LIMIT) { stop = true; return; }

  let attempt = 0;
  while (attempt < 3) {
    attempt++;
    const { status, text } = await s.day(y, m, d);
    if (status === 200) {
      const rows = parseRows(text);
      const nowIso = new Date().toISOString();
      if (rawEnabled) writeFileSync(join(RAW, `${date}.html.gz`), gzipSync(text));
      for (const r of rows) {
        insObs.run(
          'esa_daily', r.date, cityKey(r.city), r.city, ...r.raw.map(to24),
          JSON.stringify(r.raw), r.hijri, `https://www.esa.gov.eg/praytimes.aspx#${date}`, nowIso, JSON.stringify({ city: r.city })
        );
      }
      insDay.run(date, rows.length ? 'ok' : 'empty', rows.length, text.length, 200, null, nowIso);
      stats.dates++; stats.rows += rows.length;
      if (!rows.length) stats.empty++;
      const mk = monthKey(y, m);
      stats.perMonth[mk] = (stats.perMonth[mk] || 0) + rows.length;
      doneCount++;
      if (doneCount % 25 === 0) log(`${date} | rows=${rows.length} | total dates=${stats.dates} values=${stats.rows} empty=${stats.empty} err=${stats.errors}`);
      return;
    }
    if (status === 500) { stats.http500++; await sleep(700); }
    else { await sleep(1500); }
  }
  insDay.run(date, 'error', 0, 0, 500, 'day post failed', new Date().toISOString());
  stats.errors++;
}

async function worker(i) {
  const s = new EsaSession(`W${i}`);
  const plan = chunks[i];
  if (!plan.length) return;
  log(`worker ${i}: ${plan.length} months ${plan[0].y}-${plan[0].m} .. ${plan.at(-1).y}-${plan.at(-1).m}`);
  try {
    await s.load();
  } catch (e) {
    log(`worker ${i}: load failed ${e.message}`);
    stats.errors++;
    return;
  }
  const target = plan[0];
  const ok = await s.goToMonth(target.y, target.m);
  if (!ok) { log(`worker ${i}: could not reach ${target.y}-${target.m}`); stats.errors++; return; }

  for (const { y, m } of plan) {
    if (stop) break;
    if (s.month.y !== y || s.month.m !== m) {
      const reached = await s.goToMonth(y, m);
      if (!reached) { log(`worker ${i}: lost month, resync failed`); await s.load(); await s.goToMonth(y, m); }
    }
    const dim = daysInMonth(y, m);
    for (let d = 1; d <= dim; d++) {
      if (stop) break;
      await handleDate(s, y, m, d, !flag('no-raw'));
      await sleep(DELAY + Math.random() * DELAY * 0.4);
    }
    log(`worker ${i}: month ${y}-${m} done | dates=${stats.dates} values=${stats.rows}`);
  }
}

const runId = db.prepare('INSERT INTO runs(started_at,note) VALUES(?,?)').run(stats.started, `from=${FROM} to=${end.y}-${end.m} workers=${WORKERS}`).lastInsertRowid;

log(`plan: ${months.length} months, ${WORKERS} workers, delay=${DELAY}ms, limit=${LIMIT || 'none'}`);
await Promise.allSettled(chunks.map((_, i) => worker(i)));

stats.finished = new Date().toISOString();
stats.elapsedSec = Math.round((Date.now() - t0) / 1000);
db.prepare('UPDATE runs SET finished_at=?,stats=? WHERE id=?').run(stats.finished, JSON.stringify(stats), runId);
log(`DONE dates=${stats.dates} values=${stats.rows} empty=${stats.empty} error=${stats.errors} skipped=${stats.skipped} http500=${stats.http500} in ${stats.elapsedSec}s`);
console.log(JSON.stringify(stats.perMonth, null, 1));
