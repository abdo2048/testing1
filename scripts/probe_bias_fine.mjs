// scripts/probe_bias_fine.mjs
//
// eras_v2 now scores both the declination AND the equation of time at each
// event instant. That changed the model enough that the latitude bias measured
// by probe_global_offset.mjs (which used the old noon-EOT model) has to be
// re-measured rather than inherited.
//
// This sweeps the single global latitude offset under the current model, on the
// fit window only, and reports held-out 2027 for the winner. The offset is
// searched at the resolution one minute of time needs, because the previous
// coarse 0.010 grid could not resolve the peak.
//
// Usage: node scripts/probe_bias_fine.mjs
import { execFileSync } from 'node:child_process';

const run = (args) => {
  const out = execFileSync('node', ['scripts/eras_v2.mjs', ...args], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  const grab = (re) => {
    const m = out.match(re);
    return m ? Number(m[1]) : NaN;
  };
  return {
    defExact: grab(/definitional[\s\S]{0,200}?exact\s+[\d]+\/[\d]+\s+=\s+([\d.]+)%/),
    testAll: grab(/2027 held out \(all[\s\S]{0,200}?exact\s+[\d]+\/[\d]+\s+=\s+([\d.]+)%/),
    testClean: grab(/label-swapped cities removed[\s\S]{0,300}?exact\s+[\d]+\/[\d]+\s+=\s+([\d.]+)%/),
  };
};

const horizon = process.argv[2] ?? '-0.845';
console.log(`=== global latitude bias sweep under event-EOT, horizon ${horizon} ===`);
console.log('bias     definitional   2027 all   2027 clean');

const biases = [];
for (let b = 0; b <= 0.051; b += 0.005) biases.push(Number(b.toFixed(3)));

let best = null;
for (const b of biases) {
  const r = run(['--horizon', horizon, '--latbias', b.toFixed(3)]);
  console.log(`${b.toFixed(3)}    ${r.defExact.toFixed(3)}        ${r.testAll.toFixed(3)}      ${r.testClean.toFixed(3)}`);
  if (!best || r.defExact > best.defExact) best = { b, ...r };
}
console.log('');
console.log(`best on the FIT window (definitional): bias ${best.b.toFixed(3)}`);
console.log(`  definitional ${best.defExact.toFixed(3)}%`);
console.log(`  2027 all     ${best.testAll.toFixed(3)}%`);
console.log(`  2027 clean   ${best.testClean.toFixed(3)}%`);
