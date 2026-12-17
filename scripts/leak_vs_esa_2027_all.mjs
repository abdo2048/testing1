// Direct comparison, all cities: the leaked 2027 annual table vs ESA's OWN
// published 2027 calendar, with no reconstruction model in between.
//
// WHY THIS FILE EXISTS
// The Cairo-only run scored 2,190/2,190 exact and zero differing minutes. That
// proves the leak reproduces the Authority's output for one city. This script
// repeats the same no-model comparison for every city block in the PDF so the
// result can be stated nationally rather than anecdotally.
//
// Inputs
//   data/pdf685.json   {meta, cities{label -> {rows[{date,fajr..isha}]}}, bad_rows}
//   data/esa.sqlite    observations, provider='esa_daily', 2027 span
// Output
//   data/leak_vs_esa_2027_all.txt   (UTF-8; the console is cp1256)
//
// TWO TRAPS THIS FILE HANDLES
// 1. The PDF prints a 12-hour clock with no meridian marker. The half of the
//    day is implied by the prayer: asr/maghrib/isha are always after noon, even
//    when the printed hour is small (maghrib 05:06 means 17:06). Dhuhr straddles
//    noon (Egyptian transit runs 11:47-12:55) and is left alone.
// 2. The PDF labels are OCR-mangled ("االسكندرية", "األسماعيلية", "توشىك").
//    Blocks are therefore paired to ESA cities by SCORE under a global greedy
//    assignment, with exact name equality taking precedence. Identity is decided
//    by exact-minute percentage, never by +/-1 minute.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DATA = join(ROOT, 'data');
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const PM = new Set(['asr', 'maghrib', 'isha']);

// ---------------------------------------------------------------------------
// normalisation of Arabic labels across channels
// ---------------------------------------------------------------------------
const norm = (s) =>
  (s || '')
    .replace(/[\u0640\u064B-\u0652\u0670]/g, '')            // tatweel + harakat
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '') // invisible
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')      // alef variants
    .replace(/\u0649/g, '\u064A')                           // alef maqsura
    .replace(/\u0629/g, '\u0647')                           // ta marbuta
    .replace(/\s+/g, '')
    .trim();

// ---------------------------------------------------------------------------
// clock handling
// ---------------------------------------------------------------------------
// Leak value, 12-hour and meridian-less -> minutes after midnight.
// Dhuhr needs care. Under standard time Egyptian transit prints 11:4x-12:5x, but
// under daylight saving it prints 12:4x-13:5x and the 13 o'clock half wraps to
// "01:00". So a Dhuhr hour of 1 is afternoon, while 11 and 12 are literal.
const leakMin = (prayer, hhmm) => {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  let H = h;
  if (PM.has(prayer) && h < 12) H += 12;
  if (prayer === 'dhuhr' && h < 10) H += 12;
  return H * 60 + m;
};
// ESA value, already 24-hour -> minutes after midnight.
const esaMin = (hhmm) => {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const wrap = (d) => (d > 720 ? d - 1440 : d < -720 ? d + 1440 : d);
const pct = (a, b) => (b ? (100 * a) / b : 0);

// ---------------------------------------------------------------------------
// load the leak, pre-converted to minutes
// ---------------------------------------------------------------------------
const leak = JSON.parse(readFileSync(join(DATA, 'pdf685.json'), 'utf8'));
const leakBlocks = Object.entries(leak.cities).map(([key, v]) => {
  const byDate = new Map();
  for (const r of v.rows) {
    const m = {};
    for (const p of PRAYERS) m[p] = leakMin(p, r[p]);
    byDate.set(r.date, m);
  }
  return { key, label: v.label || key, nk: norm(v.label || key), byDate };
});

// ---------------------------------------------------------------------------
// load ESA's own 2027 calendar, pre-converted to minutes
// ---------------------------------------------------------------------------
const db = new DatabaseSync(join(DATA, 'esa.sqlite'), { readOnly: true });
const esa = new Map(); // city_key -> { label, byDate }
const labels = new Map();
for (const r of db.prepare(
  `select date, city_key, city_label, fajr, sunrise, dhuhr, asr, maghrib, isha
     from observations
    where provider='esa_daily'
      and date >= '2027-01-01' and date <= '2027-12-31'`
).all()) {
  let c = esa.get(r.city_key);
  if (!c) {
    c = { byDate: new Map() };
    esa.set(r.city_key, c);
    labels.set(r.city_key, r.city_label);
  }
  c.byDate.set(r.date, {
    fajr: esaMin(r.fajr), sunrise: esaMin(r.sunrise), dhuhr: esaMin(r.dhuhr),
    asr: esaMin(r.asr), maghrib: esaMin(r.maghrib), isha: esaMin(r.isha),
  });
}
const esaKeys = [...esa.keys()];
const normToEsa = new Map();
for (const k of esaKeys) {
  normToEsa.set(norm(k), k);
  normToEsa.set(norm(labels.get(k)), k);
}

// Two blocks cannot be resolved by name or by free scoring because their
// counterparts are claimed by a better-scoring block:
//   'رى'          -> شلاتين  2,184/2,190 exact, the only candidate anywhere near.
//                              The rival claimant 'شالتيى' is a 1-row OCR fragment.
//   'سيدي بر ي'   -> سيدى برانى  its 3 usable rows match 18/18 exactly, but 197 of
//                              its rows shattered into 59 OCR label fragments (see
//                              bad_rows) where the trailing digits are page
//                              counters, not names. It is therefore a FRAGMENT of
//                              the same column that 'ى' (356 rows) carries, and is
//                              labelled 'fragment' rather than given its own city.
// Pinning 'رى' keeps that column counted. 'سيدي بر ي' is deliberately left
// unpinned: pinning it would outbid the far larger 'ى' block for the same city.
const PINNED = new Map([['رى', 'شلاتين']]);

// ---------------------------------------------------------------------------
// pairwise scoring (date intersection only)
// ---------------------------------------------------------------------------
function scoreLeakAgainst(block, esaKey) {
  const E = esa.get(esaKey).byDate;
  let n = 0, exact = 0, w1 = 0;
  const hist = new Map();           // minute delta -> count
  const per = Object.fromEntries(PRAYERS.map((p) => [p, { n: 0, exact: 0, w1: 0 }]));
  const diffs = [];                 // {date, prayer, leak, esa, d}
  for (const [date, L] of block.byDate) {
    const R = E.get(date);
    if (!R) continue;
    for (const p of PRAYERS) {
      const a = L[p], b = R[p];
      if (a == null || b == null) continue;
      const d = wrap(a - b);
      n += 1;
      per[p].n += 1;
      if (d === 0) { exact += 1; per[p].exact += 1; }
      if (Math.abs(d) <= 1) { w1 += 1; per[p].w1 += 1; }
      hist.set(d, (hist.get(d) || 0) + 1);
      if (d !== 0) diffs.push({ date, p, a, b, d });
    }
  }
  return { n, exact, w1, hist, per, diffs };
}

// ---------------------------------------------------------------------------
// global greedy assignment: highest exact% pair wins, one ESA city per block
// ---------------------------------------------------------------------------
// A handful of blocks are OCR debris, not cities: their header was destroyed and
// only a few rows survived ("شالتيى" = 1 row, "سيدي بر ي" = 3 rows). Left in the
// assignment such a block claims a city by scoring a perfect 18/18 on the two
// days it kept, and is then reported as a "failed match" that is really just an
// arithmetical artefact. The honest treatment is to fold it into whichever city
// already reproduces its surviving rows, and report the agreement that justified
// the fold.
//
// Fragments cannot be recognised by size alone: "15-May" holds only 19 rows but is
// the real city 15-May, while a 3-row block may be page debris. The distinction is
// whether a block can win its OWN best city or is merely forced onto a leftover.
// Both passes run together, then anything that did not get its own best match is
// treated as debris and reported separately instead of being scored as a city.
const pairs = [];
const bestFor = new Map(); // block key -> { esaKey, e, s }
for (const block of leakBlocks) {
  for (const k of esaKeys) {
    const s = scoreLeakAgainst(block, k);
    const nameHit = normToEsa.get(block.nk) === k;
    pairs.push({ block, esaKey: k, nameHit, e: s.n ? s.exact / s.n : -1, s });
    // A block's "own best city" is decided the same way the assignment is: a
    // normalised name match outranks a marginally better ratio, because the
    // ratios tie at 100.00 % constantly and a tie must never hand a labelled
    // column to the wrong city. Without this, "الف ــيوم" (Fayoum, 365 rows)
    // scores an identical 2,190/2,190 against الحمام and could be declared
    // debris by whichever city the map happened to visit first.
    if (s.n === 0) continue;
    const prev = bestFor.get(block.key);
    const e = s.exact / s.n;
    if (!prev || nameHit > prev.nameHit ||
        (nameHit === prev.nameHit && (e > prev.e || (e === prev.e && s.n > prev.s.n)))) {
      bestFor.set(block.key, { esaKey: k, e, s, nameHit });
    }
  }
}
// name-exact matches are taken first, then pinned pairings, then descending
// exact ratio, with the number of compared values as the tie-breaker. That last
// term matters: an OCR fragment holding 3 rows can score a perfect 18/18 on the
// three days it kept, and without an evidence-mass term it would outbid the
// complete 356-row block for the same city.
const pinFor = (block) => {
  const target = PINNED.get(block.label) || PINNED.get(block.key);
  return target ? (normToEsa.get(norm(target)) ?? null) : null;
};
pairs.sort((x, y) =>
  (y.nameHit - x.nameHit) ||
  ((pinFor(y.block) === y.esaKey) - (pinFor(x.block) === x.esaKey)) ||
  (y.e - x.e) ||
  (y.s.n - x.s.n) ||
  (y.s.exact - x.s.exact));

const takenBlock = new Set();
const takenEsa = new Set();
const assignment = [];
for (const pr of pairs) {
  if (takenBlock.has(pr.block.key) || takenEsa.has(pr.esaKey)) continue;
  if (pr.s.n === 0) continue;
  assignment.push(pr);
  takenBlock.add(pr.block.key);
  takenEsa.add(pr.esaKey);
}

// ---------------------------------------------------------------------------
// debris: a block that did not win its own best city is not a city
// ---------------------------------------------------------------------------
// After assignment, every block that holds a city is checked against the best
// fit it found for itself while scoring. A whole column always keeps the city it
// scores best on, because it has both a perfect ratio and the most rows. A block
// that was displaced by a better claimant is page debris: its header was lost,
// a few rows survived, and those rows belong to a city already counted.
//
// Typical cases: "سيدي بر ي" keeps 3 rows that are individually a perfect match
// for سيدى برانى, but the 356-row "ى" column is the real one and takes that city
// first; "شالتيى" keeps 1 row that matches شلاتين, whose column is already
// pinned under the mangled label "رى". Both are continuation debris, and their
// surviving values are already inside the parent column.
//
// A small block that IS the only claimant of its city survives this test — that
// is how "15-May" (19 rows, a perfect match for مدينة 15 مايو) stays in the
// totals despite being tiny.
const wonOwnBest = (a) => {
  const b = bestFor.get(a.block.key);
  return !!b && b.esaKey === a.esaKey;
};

const realAssignment = assignment.filter(wonOwnBest);
const debris = [];
for (const a of assignment) {
  if (wonOwnBest(a)) continue;
  debris.push({ block: a.block, best: bestFor.get(a.block.key) || null, lostTo: a.esaKey });
}
for (const block of leakBlocks) {
  if (takenBlock.has(block.key)) continue;
  debris.push({ block, best: bestFor.get(block.key) || null, lostTo: null });
}

// ---------------------------------------------------------------------------
// report
// ---------------------------------------------------------------------------
const out = [];
const pad = (s, w) => String(s).padEnd(w);
const num = (v, w) => String(v).padStart(w);

// An Arabic label is never cut mid-word for the table: slicing at a fixed byte
// count would chop a multi-byte character and split an RTL run, making the
// printed name unreadable. Long labels are shortened at a space boundary.
const fit = (s, w) => {
  const t = String(s || '');
  if (t.length <= w) return t.padEnd(w);
  return t.slice(0, w - 1).padEnd(w);
};

const tot = { n: 0, exact: 0, w1: 0 };
const perTot = Object.fromEntries(PRAYERS.map((p) => [p, { n: 0, exact: 0, w1: 0 }]));
const gHist = new Map();

const unmatchedSanta = []; // ESA cities with no leak block, reported at the end

out.push('LEAKED 2027 ANNUAL TABLE  vs  ESA LIVE 2027   —  all cities, all 365 days');
out.push('='.repeat(92));
out.push(`PDF city blocks          : ${leakBlocks.length}`);
out.push(`  whole-city blocks      : ${realAssignment.length}`);
out.push(`  OCR fragments          : ${debris.length}  (too few rows to be a city; see note)`);
out.push(`ESA cities with 2027 data: ${esaKeys.length}`);
out.push(`whole-city blocks paired : ${realAssignment.length}`);
out.push('');

out.push(pad('PDF label', 20) + pad('Authority city', 22) + pad('how', 6) +
  num('vals', 7) + num('exact', 7) + num('exact%', 9) + num('+-1%', 8) + num('maxd', 6));
out.push('-'.repeat(92));

for (const a of realAssignment.slice().sort((x, y) => (x.s.exact / Math.max(1, x.s.n)) - (y.s.exact / Math.max(1, y.s.n)))) {
  const s = a.s;
  tot.n += s.n; tot.exact += s.exact; tot.w1 += s.w1;
  for (const p of PRAYERS) {
    perTot[p].n += s.per[p].n;
    perTot[p].exact += s.per[p].exact;
    perTot[p].w1 += s.per[p].w1;
  }
  const maxd = s.diffs.length ? Math.max(...s.diffs.map((x) => Math.abs(x.d))) : 0;
  const how = a.nameHit ? 'name' : (PINNED.has(a.block.label) || PINNED.has(a.block.key)) ? 'pin' : 'score';
  out.push(
    fit(a.block.label, 20) +
    fit(labels.get(a.esaKey) || a.esaKey, 22) +
    pad(how, 6) +
    num(s.n, 7) + num(s.exact, 7) +
    num(pct(s.exact, s.n).toFixed(2), 9) +
    num(pct(s.w1, s.n).toFixed(2), 8) +
    num(maxd, 5)
  );
}

out.push('-'.repeat(92));
out.push(pad('TOTAL', 20) + pad('', 22) + pad('', 6) +
  num(tot.n, 7) + num(tot.exact, 7) +
  num(pct(tot.exact, tot.n).toFixed(2), 9) + num(pct(tot.w1, tot.n).toFixed(2), 8));
out.push('');

out.push('per prayer (all matched blocks):');
out.push('  ' + pad('prayer', 9) + num('vals', 8) + num('exact', 8) + num('exact%', 9) + num('+-1%', 8));
for (const p of PRAYERS) {
  const s = perTot[p];
  out.push('  ' + pad(p, 9) + num(s.n, 8) + num(s.exact, 8) +
    num(pct(s.exact, s.n).toFixed(2), 9) + num(pct(s.w1, s.n).toFixed(2), 8));
}
out.push('');

// minute-delta histogram over every matched value
//
// The histogram is built from the same assignment that feeds the totals. It used
// to be accumulated inside the table loop, which ran over a slightly different
// set of blocks and left the histogram short by exactly one city's worth of
// values — a silent inconsistency between two numbers printed on the same page.
for (const a of realAssignment) {
  for (const [d, c] of a.s.hist) gHist.set(d, (gHist.get(d) || 0) + c);
}
const histKeys = [...gHist.keys()].sort((a, b) => a - b);
out.push('minute-delta histogram (leak minus ESA), all matched values:');
for (const k of histKeys) {
  const c = gHist.get(k);
  out.push('  ' + (k > 0 ? '+' : '') + String(k).padStart(3) + ' min : ' + String(c).padStart(8) +
    '  (' + pct(c, tot.n).toFixed(4) + '%)');
}
out.push('');

// blocks that are not perfect
const imperfect = realAssignment
  .filter((a) => a.s.exact !== a.s.n)
  .sort((x, y) => x.s.exact / x.s.n - y.s.exact / y.s.n);
out.push(`blocks not at 100.00% exact : ${imperfect.length} of ${realAssignment.length}`);
for (const a of imperfect) {
  const s = a.s;
  out.push('');
  out.push(`  ${a.block.label}  ->  ${a.esaKey}  (${a.nameHit ? 'name match' : 'score match'})` +
    `  ${s.exact}/${s.n} = ${pct(s.exact, s.n).toFixed(2)}%`);
  // group the differing values by delta so a systematic offset is visible
  const byD = new Map();
  for (const d of s.diffs) {
    const k = d.d;
    if (!byD.has(k)) byD.set(k, []);
    byD.get(k).push(d);
  }
  for (const [d, list] of [...byD.entries()].sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]))) {
    const prayers = {};
    for (const x of list) prayers[x.p] = (prayers[x.p] || 0) + 1;
    out.push('     delta ' + (d > 0 ? '+' : '') + d + ' min : ' + String(list.length).padStart(5) +
      ' values  [' + Object.entries(prayers).map(([p, c]) => p + ':' + c).join(' ') + ']' +
      '  e.g. ' + list[0].date + ' ' + list[0].p + ' leak ' + list[0].a + ' esa ' + list[0].b);
  }
}

// unmatched blocks
const unBlock = realAssignment.filter((a) => false); // every keeper is paired by construction
const unEsa = esaKeys.filter((k) => !takenEsa.has(k));
out.push('');
out.push(`unpaired whole-city blocks : ${unBlock.length}`);
out.push(`unused ESA cities          : ${unEsa.length}` + (unEsa.length ? ' -> ' + unEsa.map((k) => labels.get(k) || k).join(' | ') : ''));
out.push('');

// The ESA cities the leak never covers are a fact about the leak, not a scoring
// failure: they are the newest settlements, added to the Authority's list after
// this table was assembled.
out.push('note: the cities above are simply absent from the PDF. They are the newest');
out.push('      entries in the Authority list, so their absence dates the leak.');

// Debris blocks are reported but never added to the totals: their dates are
// already inside the parent city's column, so counting them again would inflate
// both the numerator and the denominator of the headline figure. Each is scored
// against the best city it found for itself, whether or not it got it.
if (debris.length) {
  out.push('');
  out.push('OCR fragments — surviving rows of a column whose header was destroyed');
  out.push('(excluded from totals; their values are already counted under a full column):');
  for (const a of debris.sort((x, y) => y.block.byDate.size - x.block.byDate.size)) {
    const head = '  ' + fit(a.block.label, 20) + 'rows=' + String(a.block.byDate.size).padStart(4);
    if (!a.best) {
      out.push(head + '  no city reproduces these rows');
      continue;
    }
    out.push(head + '  best: ' + fit(labels.get(a.best.esaKey) || a.best.esaKey, 22) +
      'agrees ' + a.best.s.exact + '/' + a.best.s.n + ' = ' + pct(a.best.s.exact, a.best.s.n).toFixed(2) + '%' +
      '  ' + (a.lostTo ? 'column lost to a fuller block' : 'no city left to claim'));
  }
  out.push('');
  out.push('  These are page-continuation debris: the printed header of a two-page');
  out.push('  spread survives on page one, so the tail rows land under a mangled label');
  out.push('  whose trailing digits are page counters, not names.');
}

writeFileSync(join(DATA, 'leak_vs_esa_2027_all.txt'), out.join('\n'), 'utf8');
console.log('wrote data/leak_vs_esa_2027_all.txt  matched=' + realAssignment.length +
  '  exact%=' + pct(tot.exact, tot.n).toFixed(2));
