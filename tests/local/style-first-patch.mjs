// Santa's Revenge slid sideways on a phone (Kevin, Dec 29 2026: "Fix it"). The event apps added their own styles only after asking who
// is signed in. When that answer was slow the page was drawn plain for a few seconds, with the club logo at its full size, wider than
// the phone. The six event apps carry the same start-up code; now the styles go in first. Nothing else changes.
// Safe to run again.   usage: node tests/local/style-first-patch.mjs   (test: style-first.mjs)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// if(e){X.db=e; try{...who is signed in...}catch{X.admin=!1} document.head.append(h("style",{"data-..":""},CSS)),
const OLD = /(if\(e\)\{([\w$]+)\.db=e;)(try\{let t=await window\.claude\.use\(\\"user\\"\);(?:(?!document\.head)[^`])*?catch\{\2\.admin=!1\})(document\.head\.append\([\w$]+\(\\"style\\",\{\\"data-(?:sr|mg|rc|gt|ig|wl)\\":\\"\\"\},[\w$+]+\)\)),/g;
const NEW = /if\(e\)\{([\w$]+)\.db=e;document\.head\.append\([\w$]+\(\\"style\\",\{\\"data-(?:sr|mg|rc|gt|ig|wl)\\":/g;
let bad = 0;
for (const n of ['santaApp', 'mgApp', 'ryderApp', 'tripApp', 'groupsApp', 'willettApp']) {
  const f = path.join(root, 'src/public', n + '.js'), s = fs.readFileSync(f, 'utf8'), x = (s.match(OLD) || []).length, y = (s.match(NEW) || []).length;
  if (x === 1 && y === 0) { fs.writeFileSync(f, s.replace(OLD, (m, a, b, who, css) => a + css + ';' + who)); console.log(n + ': changed'); }
  else if (x === 0 && y === 1) console.log(n + ': already done');
  else { bad++; console.log(`FAIL ${n}: found ${x}, already ${y}`); }
}
console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
