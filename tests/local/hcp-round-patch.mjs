// Handicap math audit (Kevin, Dec 8 2026, item 2): the six event apps and rackApp round a Course Handicap
// and an allowance like backend handicaps.js roundHalfUp (.5 away from zero, plus handicaps too, float-safe).
// usage: node tests/local/hcp-round-patch.mjs <decoded app.html>   (safe to run again)
import fs from 'fs';
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
const W = (x) => `((x)=>{let q=Math.round(Math.abs(x)+1e-9)*Math.sign(x);return q===0?0:q})(${x})`;
const SITES = [
  'Number(e)*o/113+(a-n)',               // Course Handicap (fa / Li / xi / mi / Xr / bi)
  'Number(e)*(Number(t)||100)/100',      // allowance helper
  'h*Number(a.skinPct)/100',             // trip net skins allowance
  'Number(e.hcp)*(Number(t)||100)/100',  // groups player allowance
  'Number(t.hcp)*(Number(s.hcpPct)||100)/100', // rackApp allowance
];
let n = 0;
for (const x of SITES) { const old = `Math.round(${x})`; while (s.includes(old)) { s = s.replace(old, W(x)); n++; } }
fs.writeFileSync(f, s);
const left = SITES.filter((x) => s.includes(`Math.round(${x})`)).length;
console.log(`${f}: ${n} patched, ${left} plain left`);
