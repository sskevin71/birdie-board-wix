// Ryder Cup: best ball plays off full handicap (Kevin, Dec 21 2026: "Member guest and some Ryder Cup formats do play off full handicap";
// Dec 22 2026, asked which of best ball, shamble, alternate shot and scramble: "Best ball").
//  - Best ball: each player gets half of his own handicap on the nine, rounded like the Member-Guest matches (.5 away from zero); a plus
//    player gives his back, on the nine's easiest holes. Shamble, alternate shot and scramble are unchanged (off the low man / team).
//  - A new Setup choice, "Best ball · strokes" (bbStrokes): full handicap (the start for both Ryder Cups) or off the low player.
//  - Bill Henry's Ryder Cup started best ball at the USGA's 90%; at full handicap it starts at 100% (his other formats keep the USGA numbers).
//  - "How did I get this handicap?", the Pairings lines and the scorecard say which way each format goes.
// Safe to run again.   usage: node tests/local/ryder-bestball-full-patch.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const f = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), 'src/public/ryderApp.js');
const src = fs.readFileSync(f, 'utf8'), m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); let h = JSON.parse(m[2]); const was = h;
const W = '[\\w$]+';
const LIST = [
  { name: 'strokes: best ball full', done: 'e==="bestball"&&t.bbStrokes!=="low"',
    re: /let i=\[\.\.\.s\.each,\.\.\.r\.each\],l=Math\.min\(\.\.\.i\),c=d=>Math\.round\(\(d-l\)\/2\);return\{a:s,b:r,/,
    to: () => 'if(e==="bestball"&&t.bbStrokes!=="low"){let i=d=>{let p=d/2,u=Math.round(Math.abs(p)+1e-9);return p<0&&u?-u:u},l=s.each.map(i),c=r.each.map(i);return{a:s,b:r,full:!0,each:{A:l,B:c},text:`Strokes on this nine, full handicap \\u2014 ${a[0]}: ${l.map(hcpT).join(" / ")} \\xB7 ${a[1]}: ${c.map(hcpT).join(" / ")}${[...l,...c].some(d=>d<0)?" (a plus gives that many back, from the nine\'s easiest hole)":""}`}}' + 'let i=[...s.each,...r.each],l=Math.min(...i),c=d=>Math.round((d-l)/2);return{a:s,b:r,' },
  { name: 'start: Bill Henry', done: 'allow:"custom",...Od("usga"),bb:100,bbStrokes:"full"', re: new RegExp(`allow:"usga",\\.\\.\\.(${W})\\("usga"\\)`), to: (x, a) => `allow:"custom",...${a}("usga"),bb:100,bbStrokes:"full"` },
  { name: 'start: Sterling', done: '...Od("sterling"),bbStrokes:"full"', re: new RegExp(`allow:"sterling",\\.\\.\\.(${W})\\("sterling"\\)`), to: (x) => `${x},bbStrokes:"full"` },
  { name: 'Setup choice', done: '{key:"bbStrokes"', re: new RegExp(`\\{key:"bb",label:"Best ball \\\\xB7 each player",choices:${W}\\}|\\{key:"bb",label:"Best ball \u00B7 each player",choices:${W}\\}`),
    to: (x) => `${x},{key:"bbStrokes",label:"Best ball \\xB7 strokes",choices:[["full","Full handicap (each player his own strokes)"],["low","Off the low player"]]}` },
  { name: 'pairings note', done: 'half each player\'s own in best ball', re: /"Pending Kevin: strokes on a nine = half the 18-hole difference, rounded\?"/, to: () => '"Pending Kevin: strokes on a nine = half the 18-hole difference (half each player\'s own in best ball at full handicap), rounded?"' },
  { name: 'explainer: rule', done: 'rule:s.full?', re: /rule:("The 18-hole difference off the low, half of it on each nine \(every nine is its own match\), rounded\.")/, to: (x, a) => `rule:s.full?"Full handicap: half of each player's own on each nine (every nine is its own match), rounded.":${a}` },
  { name: 'explainer: words', done: 'Best ball is full handicap', re: /("Then strokes go off the low: the 18-hole difference, half of it on each nine \(every nine is its own match\), rounded\. The Pairings page shows each match's strokes\.")/,
    to: (x, a) => `e.rc.bbStrokes!=="low"?"Best ball is full handicap: half of each player's own on each nine, rounded, and a plus player gives his back from the nine's easiest hole. The other formats go off the low: the 18-hole difference, half of it on each nine, rounded. The Pairings page shows each match's strokes.":${a}` },
  { name: 'explainer: copied words', done: 'extraText.push(e.rc.bbStrokes', re: /extraText\.push\(("Ryder Cup: strokes go off the low (?:\\u2014|\u2014) the 18-hole difference, half on each nine\.")\)/,
    to: (x, a) => `extraText.push(e.rc.bbStrokes!=="low"?"Ryder Cup: best ball is full handicap, half of each player's own on each nine; the other formats go off the low, half the difference on each nine.":${a})` },
];
let bad = 0;
for (const { name, done, re, to } of LIST) {
  if (h.includes(done)) { console.log(name + ': already done'); continue; }
  const k = (h.match(new RegExp(re.source, 'g')) || []).length; if (k !== 1) { bad++; console.log(`${name}: ${k} places, expected 1`); continue; }
  h = h.replace(re, to); console.log(name + ': ' + (h.includes(done) ? 'patched' : (bad++, 'NOT AS EXPECTED')));
}
if (!bad && h !== was) fs.writeFileSync(f, m[1] + JSON.stringify(h) + m[3]);
process.exit(bad ? 1 : 0);
