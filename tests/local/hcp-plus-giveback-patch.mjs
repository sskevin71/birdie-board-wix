// Plus players give strokes back (Kevin, Dec 21 2026: Member-Guest and some Ryder Cup formats play off full handicap, and "in
// individual stroke play, the plus handicapper gives back ... if he made a par on number 13, a par 3, then he really made a 4";
// then "that applies to all individual stroke play events, no matter what").
//  1. The 9-hole match strokes shared by the six event apps (Member-Guest matches and its net skins use them; the "How did I get
//     this handicap?" page too) stopped a plus player at 0 at full handicap. Now a plus player gives back half his handicap on
//     each nine, from the nine's easiest hole, rounded like everybody else's (.5 away from zero: a 1 gets 1 a nine, a +1 gives 1).
//     Off the low player nothing changes (the low man is 0, nobody is below him).
//  2. The live-board cards, the Game Day and Trip scorecards and the Member-Guest hole boxes show a give-back (○), as the club's
//     printed cards do.
//  3. Scorecards app, "Play a round" on a course with no tee list: the typed handicap box dropped the + (+2 was saved as a 2, who
//     GETS 2) and a member picked from the list was filled in as 0. Now +2 can be typed, is filled in and is saved as a plus 2
//     (backend/mga.web.js _prHcp).
// Works on the app files by pattern (the six event apps are the same code with other short names) and on any block source holding
// the same code. Safe to run again.   usage: node tests/local/hcp-plus-giveback-patch.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const W = '[\\w$]+';
// {name, re: the code to change, to: what it becomes, n: how many places (1)}
const SHARED = [
  { name: 'match strokes: plus gives back', re: /return o\.map\(s=>Math\.max\(0,Math\.round\(n\*\(t\.strokes==="full"\?s:s-a\)\/2\+1e-9\)\)\)\}/g,
    to: 'return o.map(s=>{let r=n*(t.strokes==="full"?s:s-a)/2,i=Math.round(Math.abs(r)+1e-9);return r<0&&i?-i:i})}' },
  { name: 'match strokes on the holes: plus from the easiest', re: /for\(let a=0;a<e;a\+\+\)o\[n\[a%9\]\]\+\+;return o\}/g,
    to: 'for(let a=0;a<e;a++)o[n[a%9]]++;for(let a=0;a<-e;a++)o[n[8-a%9]]--;return o}' },
  { name: 'board card words', re: /s=o\?`, \$\{o\} handicap stroke\$\{o===1\?"":"s"\}`:""/g,
    to: 's=o<0?`, gives ${-o} stroke${o===-1?"":"s"} back`:o?`, ${o} handicap stroke${o===1?"":"s"}`:""' },
  { name: 'board card dots', re: /dots:Math\.max\(0,Number\(o\[c\]\)\|\|0\)/g, to: 'dots:Number(o[c])||0' },
  { name: 'match card dots', re: /dots:Math\.max\(0,Number\(d\.dots\?\.\[i\]\)\|\|0\)/g, to: 'dots:Number(d.dots?.[i])||0' },
  { name: 'match card words', re: /i=Math\.max\(0,Number\(s\.dots\?\.\[e\]\)\|\|0\),l=i\?/g, to: 'i=Number(s.dots?.[e])||0,l=i<0?` (gives ${-i} stroke${i===-1?"":"s"} back)`:i?' },
  { name: 'board card marks', re: /("aria-hidden":"true"\},)("\\u2022"|"•")\.repeat\(Math\.min\(c\.dots,3\)\)/g, to: '$1c.dots<0?"\\u25CB".repeat(Math.min(-c.dots,3)):"\\u2022".repeat(Math.min(c.dots,3))' },
  { name: 'match card marks', re: /\{class:"dd"\},c\.dots\?/g, to: '{class:"dd"},c.dots<0?"\\u25CB":c.dots?' },
  { name: 'board card legend', re: new RegExp(`(e\\.dots\\?\\.some\\(l=>l>0\\)&&o\\.append\\((${W})\\("p",\\{class:"lb-out"\\},"Shapes show the gross score on each hole; a dot is a handicap stroke\\."\\)\\)),e\\.extra`, 'g'),
    to: '$1,e.dots?.some(l=>l<0)&&o.append($2("p",{class:"lb-out"},"\\u25CB gives one back")),e.extra' },
  { name: 'how it works: text', re: /(`Each player gets \$\{(?:[\w$]+)\(i\)\} of their own handicap, half of it on a 9-hole match, rounded\.`)(?!\+)/g,
    to: '$1+(o.some(c=>c<0)?" A plus player gives strokes back instead, starting on the nine\'s easiest hole.":"")' },
  { name: 'how it works: holes', re: new RegExp(`(${W})\\("td",\\{\\},(${W})\\.holes\\.length\\?\\2\\.holes\\.join\\(", "\\)`, 'g'), to: '$1("td",{},$2.holes.length?($2.strokes<0?"gives back on ":"")+$2.holes.join(", ")' },
];
const MG = [
  { name: 'pairings strokes', re: /`\$\{r\?\.last\|\|"\?"\} \$\{s\[i\]\}`/g, to: '`${r?.last||"?"} ${hcpT(s[i])}`' },
  { name: 'match card strokes', re: /`\$\{Y\?\.last\|\|"\?"\} \$\{h\[ne\]\}`/g, to: '`${Y?.last||"?"} ${hcpT(h[ne])}`' },
  { name: 'scorecard strokes', re: /`\$\{I\.last\} \$\{p\.strokes\[ee\]\}`/g, to: '`${I.last} ${hcpT(p.strokes[ee])}`' },
  { name: 'hole box', re: /\{class:p\.dots\[ht\]\[I\]\?"dot":""\}/g, to: '{class:p.dots[ht][I]<0?"dot back":p.dots[ht][I]?"dot":""}' },
  { name: 'hole box words', re: /\$\{p\.dots\[ht\]\[I\]\?" \(gets a stroke\)":""\}/g, to: '${p.dots[ht][I]<0?" (gives a stroke back)":p.dots[ht][I]?" (gets a stroke)":""}' },
  { name: 'hole box help', re: /(,f\("p",\{class:"mut"\},"Type each player's gross score\. A gold box means a stroke on that hole\. Leave a box empty if the player picked up\."\))(?=\))/g,
    to: '$1,p.dots.some(I=>I.some(ee=>ee<0))?f("p",{class:"mut","data-giveback":""},"A dashed box means a plus player gives one back on that hole."):null' },
  { name: 'match card legend', re: /(best-ball net \(\\xBD = halved\)\."|best-ball net \(½ = halved\)\.")(?=\})/g, to: '$1+(g.some(Y=>Y.dots.some(ne=>ne<0))?" \\u25CB gives one back.":"")' },
  { name: 'hole box look', re: /(\.mg-holes td\.dot input\{border-color:var\(--gold\)!important;background:var\(--warnbg\)!important\})(?!\n?\.mg-holes td\.back)/g,
    to: '$1\n.mg-holes td.back input{border-style:dashed!important;background:var(--card)!important}' },
];
const GROUPS = [
  { name: 'Game Day hole boxes', re: new RegExp(`C=Math\\.max\\(0,Math\\.floor\\(A\\/18\\)\\+\\(a\\[y\\]<=A%18\\?1:0\\)\\);`, 'g'), to: 'C=@DOTS@(A,a[y]);' },
  { name: 'Game Day hole marks', re: /"aria-label":`\$\{C\} stroke\$\{C>1\?"s":""\}`\}," "\+("\\u2022"|"•")\.repeat\(C\)/g,
    to: '"aria-label":C<0?`gives ${-C} back`:`${C} stroke${C>1?"s":""}`}," "+(C<0?"\\u25CB".repeat(-C):"\\u2022".repeat(C))' },
];
const TRIP = [
  { name: 'Trip hole marks', re: new RegExp(`let u=("\\\\u2022"|"•")\\.repeat\\(Math\\.max\\(0,(${W})\\(s\\.ch\\?\\?0,o\\.si\\[p\\]\\)\\)\\);`, 'g'),
    to: 'let u=(y=>y<0?"\\u25CB".repeat(-y):"\\u2022".repeat(y))($2(s.ch??0,o.si[p]));' },
  { name: 'Trip hole mark words', re: /\{class:"dot",title:"stroke"\}/g, to: '{class:"dot",title:u.charAt(0)==="\\u25CB"?"gives one back":"stroke"}' },
];
const CAP = [
  { name: 'round: member picked from the list', re: /p\.hcp=String\(Math\.max\(0,Math\.round\(x\.index\)\)\)/g, to: "p.hcp=hcpT(Math.sign(x.index)*Math.round(Math.abs(x.index)))" },
  { name: 'round: typed handicap keeps the +', re: /f\.players\[\+el\.getAttribute\('data-ph'\)\]\.hcp=el\.value\.replace\(\/\\D\/g,''\)/g,
    to: "f.players[+el.getAttribute('data-ph')].hcp=(/^\\s*\\+/.test(el.value)?'+':'')+el.value.replace(/\\D/g,'')" },
  { name: 'round: handicap box', re: /inputmode="numeric" maxlength="2" autocomplete="off" placeholder="Plays to \(handicap, optional\)"/g, to: 'inputmode="text" maxlength="3" autocomplete="off" placeholder="Plays to (handicap, optional)"' },
  { name: 'round: add a player, handicap box', re: /id="hhAH" inputmode="numeric" maxlength="2"/g, to: 'id="hhAH" inputmode="text" maxlength="3"' },
  { name: 'round: index box', re: /inputmode="decimal" maxlength="5" autocomplete="off" placeholder="Index"/g, to: 'inputmode="text" maxlength="5" autocomplete="off" placeholder="Index"' },
  { name: 'round: index boxes on the players screen', re: /inputmode="decimal" maxlength="5" placeholder="Index"/g, to: 'inputmode="text" maxlength="5" placeholder="Index"', n: 3 },
  { name: 'hole by hole: gives one back here', re: /' here">'\+\(sk>1\?sk\+' strokes':'1 stroke'\)\+' here ⓘ<\/button>':''\)/g,
    to: "' here\">'+(sk>1?sk+' strokes':'1 stroke')+' here ⓘ</button>':sk<0?' <button type=\"button\" class=\"chip chk\" data-why=\"'+ri+'\" style=\"border:0;cursor:pointer;font:inherit\" aria-label=\"Why '+E(r.name)+' gives '+(-sk)+' back here\">gives '+(-sk)+' back here ⓘ</button>':'')" },
  { name: 'Spanish', re: /\['1 stroke here ⓘ', '1 golpe aquí ⓘ'\],/g, to: "['1 stroke here ⓘ', '1 golpe aquí ⓘ'], ['gives (\\\\d+) back here ⓘ', 'devuelve $$1 aquí ⓘ']," },
  { name: 'French', re: /\['1 stroke here ⓘ', '1 coup ici ⓘ'\],/g, to: "['1 stroke here ⓘ', '1 coup ici ⓘ'], ['gives (\\\\d+) back here ⓘ', 'rend $$1 ici ⓘ']," },
];
const PLAN = { mgApp: [...SHARED, ...MG], ryderApp: SHARED, groupsApp: [...SHARED, ...GROUPS], santaApp: SHARED, tripApp: [...SHARED, ...TRIP], willettApp: SHARED, captureApp: CAP };
const count = (h, re) => (h.match(re) || []).length;
let bad = 0;
function run(h, list, label, strict) {
  let done = 0;
  for (const r of list) {
    let to = r.to;
    if (to.includes('@DOTS@')) { const m = h.match(new RegExp(`dots:i\\.map\\(\\(m,g\\)=>(${W})\\(u\\.c\\.ph,l\\[g\\]\\)\\)`)); if (!m) { if (strict) { console.log('FAIL ' + label + ': no strokes function'); bad++; } continue; } to = to.replace('@DOTS@', m[1].replace(/\$/g, '$$$$')); }
    const n = count(h, r.re), after = h.replace(r.re, to);
    if (n === (r.n || 1) || (!strict && n)) {
      // a pattern that still matches its own result was already done
      if (count(after, r.re) === n && after !== h && h.includes(probe(r, to))) continue;
      h = after; done++;
    } else if (strict && !h.includes(probe(r, to))) { console.log('FAIL ' + label + ': ' + r.name + ' (found ' + n + ')'); bad++; }
  }
  return [h, done];
}
// the longest plain piece of the new text (no $1 pieces): it is in the file once the change is made
function probe(r, to) { return to.split(/\$\d/).map(x => x.replace(/\$\$/g, '$')).sort((a, b) => b.length - a.length)[0]; }
for (const [app, list] of Object.entries(PLAN)) {
  const p = path.join(root, 'src/public', app + '.js'), src = fs.readFileSync(p, 'utf8');
  const m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape ' + app);
  const [h, done] = run(JSON.parse(m[2]), list, app, true);
  if (done) fs.writeFileSync(p, m[1] + JSON.stringify(h) + m[3]);
  console.log(app + ': ' + done + ' changed');
}
for (const f of fs.readdirSync(here).filter(f => f.endsWith('.html'))) {
  const b = path.join(here, f), h0 = fs.readFileSync(b, 'utf8'); let h = h0;
  for (const list of [SHARED, MG, GROUPS, TRIP, CAP]) [h] = run(h, list, f, false);
  if (h !== h0) { fs.writeFileSync(b, h); console.log(f + ': changed'); }
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
