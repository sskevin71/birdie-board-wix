// Member-Guest starts on full handicap ("Each player his own strokes"). Kevin, Dec 21 2026: "Member guest and some Ryder Cup formats
// do play off full handicap." Off the low player stays a choice in Setup, and an event that has it saved keeps it.
// The six event apps carry the same code, so all six change together. Nothing about the Ryder Cup changes.
// Safe to run again.   usage: node tests/local/mg-starts-full-patch.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SWAPS = [
  ['starting setting', 'allow:100,strokes:\\"low\\",bonus:', 'allow:100,strokes:\\"full\\",bonus:'],
  ['rules text', 'lower net ball of each team wins the hole; strokes off the low player. Putts', 'lower net ball of each team wins the hole; strokes as shown on the card. Putts'],
];
let bad = 0;
for (const n of ['mgApp', 'ryderApp', 'groupsApp', 'santaApp', 'tripApp', 'willettApp']) {
  const f = path.join(root, 'src/public', n + '.js'); let s = fs.readFileSync(f, 'utf8'), c = 0;
  for (const [name, a, b] of SWAPS) {
    const x = s.split(a).length - 1, y = s.split(b).length - 1;
    if (x === 1 && y === 0) { s = s.replace(a, () => b); c++; } else if (!(x === 0 && y === 1)) { bad++; console.log(`FAIL ${n}: ${name} found ${x}, already ${y}`); }
  }
  if (c && !bad) fs.writeFileSync(f, s); console.log(`${n}: ${c} changed`);
}
console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
