// PDF-vs-PDF: are the three anomalous blocks literally copies of another block?
//
// No model involved. If PDF["طابا"] equals PDF["القاهرة"] cell-for-cell, the 2027
// spreadsheet was filled by copy-pasting a block and relabelling it. That is a
// data-integrity defect in the source document, independent of any astronomy.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const pdf = JSON.parse(readFileSync(join(ROOT, 'data', 'pdf685.json'), 'utf8'));
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

// Build date -> "f,s,d,a,m,i" signature per city
const sig = {};
for (const [lab, c] of Object.entries(pdf.cities)) {
  const m = new Map();
  for (const r of c.rows) m.set(r.date, PRAYERS.map((p) => r[p]).join(' '));
  sig[lab] = m;
}

const out = [];
const suspects = ['طابا', 'الحمام', 'بلطيم'];

// also test the well-behaved controls, to prove the method is not trivially matching
const controls = ['القاهرة', 'الإسكندرية', 'اسوان'];

function compare(a, b) {
  const A = sig[a], B = sig[b];
  if (!A || !B) return null;
  const shared = [...A.keys()].filter((d) => B.has(d));
  if (!shared.length) return { shared: 0 };
  let same = 0;
  for (const d of shared) if (A.get(d) === B.get(d)) same++;
  return { shared: shared.length, same, pct: (100 * same) / shared.length };
}

for (const s of [...suspects, ...controls]) {
  out.push(`=== ${s} vs every other block (${sig[s] ? sig[s].size : 'MISSING'} dates) ===`);
  if (!sig[s]) { out.push('  MISSING'); continue; }
  const res = [];
  for (const lab of Object.keys(sig)) {
    if (lab === s) continue;
    const c = compare(s, lab);
    if (c && c.shared > 300) res.push({ lab, ...c });
  }
  res.sort((x, y) => y.pct - x.pct);
  for (const r of res.slice(0, 5)) {
    out.push(`  ${String(r.pct.toFixed(1)).padStart(6)}% identical  ${String(r.same).padStart(4)}/${r.shared}  ${r.lab}`);
  }
  // any full 100% clone?
  const clone = res.find((r) => r.pct === 100);
  out.push(clone ? `  >>> FULL CLONE OF: ${clone.lab}` : '  >>> no full clone');
  out.push('');
}

// Do the 41 good cities ever clone each other? (sanity: this would be catastrophic)
let clonePairs = 0;
const labs = Object.keys(sig);
for (let i = 0; i < labs.length; i++) {
  for (let j = i + 1; j < labs.length; j++) {
    const c = compare(labs[i], labs[j]);
    if (c && c.pct === 100 && c.shared > 300) {
      clonePairs++;
      if (clonePairs <= 20) out.push(`FULL CLONE: ${labs[i]} == ${labs[j]} (${c.shared} dates)`);
    }
  }
}
out.push('');
out.push(`total full-clone pairs among all ${labs.length} blocks: ${clonePairs}`);

// How many cities are within 4 identical days of each other (near-duplicates)?
writeFileSync(join(ROOT, 'data', 'pdf685_clones.txt'), out.join('\n'), 'utf8');
console.log('wrote data/pdf685_clones.txt; clone pairs =', clonePairs);
