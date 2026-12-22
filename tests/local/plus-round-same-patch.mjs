// One rounding for a plus handicap ending in .5 (Dec 22 2026). The site's rule is handicaps.js roundHalfUp: .5 away from zero, a +1.5
// plays off +2 (Kevin's rule, BUILD-AGENT.md Dec 9; the MGA workbook). hcp-round-patch.mjs (Dec 8) brought the Course Handicap and
// allowance helpers to it; a few plain Math.round were left, and JavaScript rounds -1.5 to -1. So "How did I get this handicap?" showed
// Course handicap +1 beside "You play off +2", and side games / team net / a typed "+1.5" in Play a round used +1.
// (The World Handicap System rounds .5 upwards, toward zero for a plus: +1. That is a different rule, not applied here.)
// Works on the app files by pattern; safe to run again.   usage: node tests/local/plus-round-same-patch.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const W = (x) => `((x)=>{let q=Math.round(Math.abs(x)+1e-9)*Math.sign(x);return q===0?0:q})(${x})`;
const EVENT = [
  { name: 'explainer: course handicap without a slope', re: /c\.ch=Math\.round\(e\),c\.chExact=e/g, to: () => `c.ch=${W('e')},c.chExact=e` },
  { name: 'side games: playing handicap', re: /Math\.round\(\((Number\(s\.hcp\)\|\|0)\)\*n\)/g, to: (m, a) => W(`(${a})*n`) },
  { name: 'flight sheet: net', re: /-Math\.round\(([a-z])\.hcp\?\?0\)/g, to: (m, a) => `-${W(`${a}.hcp??0`)}` },
  { name: 'team net: whole strokes', re: /([\w$]+)=e=>Math\.round\(Number\(e\)\|\|0\)/g, to: (m, a) => `${a}=e=>${W('Number(e)||0')}` },
];
const CAPTURE = [{ name: 'scorecards: strokes on a hole', n: 2, re: /Math\.round\(Number\(hcp\|\|0\)\)/g, to: () => W('Number(hcp||0)') }];
const FILES = Object.fromEntries(['tripApp', 'groupsApp', 'willettApp', 'ryderApp', 'santaApp', 'mgApp'].map((a) => [a, EVENT]).concat([['captureApp', CAPTURE]]));
let bad = 0;
for (const [a, list] of Object.entries(FILES)) {
  const f = path.join(root, 'src/public', a + '.js'), src = fs.readFileSync(f, 'utf8');
  const m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); let h = JSON.parse(m[2]); const was = h; const out = [];
  for (const { name, re, to, n = 1 } of list) {
    const k = (h.match(re) || []).length; h = h.replace(re, to);
    if (k !== 0 && k !== n) { bad++; out.push(`${name}: ${k} places, expected ${n}`); } else out.push(`${name}: ${k ? 'patched ' + k : 'already done'}`);
  }
  if (h !== was) fs.writeFileSync(f, m[1] + JSON.stringify(h) + m[3]);
  console.log(a + '\n  ' + out.join('\n  '));
}
if (bad) process.exit(1);
