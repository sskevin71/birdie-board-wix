// Plus players give strokes back (Kevin, Dec 21 2026). No browser: runs the real strokes functions of every app and of the backend.
//   node tests/local/hcp-plus-giveback.mjs     PASS / FAIL lines (screens: hcp-plus-giveback-screens.mjs)
// Rule: a plus player gives back one stroke for each plus on the easiest holes (18 holes); in a 9-hole match he gives back half on
// each nine from the nine's easiest hole, .5 rounded away from zero like everybody's strokes. Off the low player: no change.
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url';
import { strokesOnHole, applyAllowance, hcpNumber } from '../../src/backend/handicaps.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + msg); };
const src = n => fs.readFileSync(path.join(root, 'src', n), 'utf8');
const app = n => JSON.parse(src('public/' + n + '.js').match(/export const \w+ = ("[\s\S]*")(;\s*)$/)[1]);
const body = (h, i) => { let d = 0, j = h.indexOf('{', i); for (; j < h.length; j++) { if (h[j] === '{') d++; else if (h[j] === '}' && !--d) break; } return h.slice(i, j + 1); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Sterling's card: holes 5 and 13 are stroke index 17 and 18
const FRONT = [1, 7, 9, 3, 17, 13, 5, 15, 11], BACK = [4, 8, 12, 18, 14, 16, 2, 6, 10], SI = [...FRONT, ...BACK];
const away = x => Math.sign(x) * Math.round(Math.abs(x) + 1e-9) || 0;
const nineHoles = (n, si) => { const o = si.map((s, i) => i).sort((a, b) => si[a] - si[b]), r = Array(9).fill(0); for (let k = 0; k < Math.abs(n); k++) n > 0 ? r[o[k % 9]]++ : r[o[8 - (k % 9)]]--; return r; };
const oldStrokes = (e, t) => { const n = (t.allow || 100) / 100, o = e.map(s => (s == null || s === '' ? 0 : Number(s))), a = Math.min(...o); return o.map(s => Math.max(0, Math.round((n * (t.strokes === 'full' ? s : s - a)) / 2 + 1e-9))); };

const EVENT = ['mgApp', 'ryderApp', 'groupsApp', 'santaApp', 'tripApp', 'willettApp'];
for (const a of EVENT) {
  const h = app(a);
  const at = h.search(/function [\w$]+\(e,t\)\{let n=\(t\.allow\|\|100\)\/100/), ho = body(h, at);
  const at2 = h.indexOf('function ', at + ho.length - 1), ca = body(h, at2);
  const g = h.match(/function ([\w$]+)\(e,t\)\{let n=Number\(e\)\|\|0;return n>=0\?/), gi = body(h, g.index);
  const F = vm.runInNewContext(`(()=>{${ho};${ca};${gi};return{ho:${ho.match(/function ([\w$]+)/)[1]},ca:${ca.match(/function ([\w$]+)/)[1]},gi:${g[1]}}})()`);
  // 1. off the low player: exactly as before, plus players included; full handicap: exactly as before for everybody at scratch or more
  let low = 0, full = 0, plus = 0;
  for (const allow of [100, 90, 85, 80, 75, 50]) for (let p = -10; p <= 36; p += 0.5) for (const q of [-7, -2, 0, 5.5, 14, 28]) {
    const four = [p, q, 9, 21];
    if (!eq(F.ho(four, { allow, strokes: 'low' }), oldStrokes(four, { allow, strokes: 'low' }))) low++;
    const now = F.ho(four, { allow, strokes: 'full' }), was = oldStrokes(four, { allow, strokes: 'full' });
    four.forEach((x, i) => { if (x >= 0 && now[i] !== was[i]) full++; if (x < 0 && now[i] !== away((x * allow) / 200)) plus++; });
  }
  ok(!low, a + ': off the low player, nothing changed (' + low + ' different)');
  ok(!full, a + ': full handicap, nothing changed at scratch or higher (' + full + ')');
  ok(!plus, a + ': full handicap, a plus player gives back half his plus on each nine (' + plus + ' wrong)');
  // 2. on which holes
  let holes = 0; for (let n = -12; n <= 20; n++) for (const si of [FRONT, BACK]) if (!eq(F.ca(n, si), nineHoles(n, si))) holes++;
  ok(!holes, a + ': strokes fall on the right holes of the nine, -12 to 20');
  const f1 = (hcp, si, off) => F.ca(F.ho([hcp, 0, 5, 9], { allow: 100, strokes: 'full' })[0], si).map((x, i) => (x ? i + 1 + off + (x < -1 ? 'x' + -x : '') : 0)).filter(Boolean).join(' ');
  ok(f1(-2, FRONT, 0) === '5' && f1(-2, BACK, 9) === '13', a + ': +2 gives one back on 5 and on 13');
  ok(f1(-1, FRONT, 0) === '5' && f1(-3, FRONT, 0) === '5 8' && f1(-3, BACK, 9) === '13 15', a + ': +1 gives one a nine, +3 two a nine (5, 8 / 13, 15)');
  ok(f1(-7, FRONT, 0) === '5 6 8 9' && f1(-7, BACK, 9) === '12 13 14 15', a + ': +7 gives four a nine, as a 7 gets four');
  // 3. individual stroke play (18-hole strokes)
  let sp = 0; for (let n = -20; n <= 40; n++) for (let s = 1; s <= 18; s++) if ((F.gi(n, s) || 0) !== strokesOnHole(n, s)) sp++;
  ok(!sp, a + ': stroke play strokes the same as the backend on every hole');
}
const give = (fn, hcp) => SI.map((s, i) => (fn(hcp, i) < 0 ? i + 1 : 0)).filter(Boolean).join(' ');
// 4. backend: stroke play, live board, skins
ok(give((h, i) => strokesOnHole(h, SI[i]), -2) === '5 13' && give((h, i) => strokesOnHole(h, SI[i]), -7) === '5 6 8 12 13 14 15', 'backend: +2 gives back on 5 and 13, +7 on 5 6 8 12 13 14 15');
{ const m = src('backend/mga.web.js'), i = m.indexOf('function _strokesOnHole('); const f = vm.runInNewContext('(' + body(m, i) + ')');
  let d = 0; for (let n = -20; n <= 40; n++) for (let k = 0; k < 18; k++) if ((f(n, SI, k) || 0) !== strokesOnHole(n, SI[k])) d++; ok(!d, 'live board: same strokes as results on every hole'); }
{ const c = src('backend/skins.js').replace(/import [^\n]*\n/, '').replace(/export /g, ''); const skins = vm.runInNewContext('(()=>{' + c + ';return computeSkins})()', { strokesOnHole, applyAllowance });
  const par = [4, 5, 4, 3, 4, 4, 3, 5, 4, 4, 5, 4, 3, 4, 4, 5, 3, 4], cards = (hcp, birdie) => par.map((p, i) => p - (i + 1 === birdie ? 1 : 0));
  const r = skins([{ id: 'plus', name: 'Plus', holes: cards(-2, 13), handicap: -2 }, { id: 'scr', name: 'Scratch', holes: cards(0, 0), handicap: 0 }], { kind: 'net', strokeIndex: SI, buyIn: 20 });
  const w = Object.fromEntries(r.winners.map(x => [x.id, x.holes]));
  ok(eq(w, { scr: [5] }), 'net skins: a +2 with a birdie 2 on 13 nets 3 and ties; his par on 5 loses to a scratch par'); }
// 5. scorecards app and Bill Henry's rack
{ const h = app('captureApp'); const re = /function strokes\(hcp,\s*i\)\s*\{/g; let m, n = 0; while ((m = re.exec(h))) { n++; const f = vm.runInNewContext('var INFO={si:SI},D={si:SI};(' + body(h, m.index) + ')', { SI }); ok(give(f, -2) === '5 13' && give(f, -7) === '5 6 8 12 13 14 15', 'scorecards app strokes ' + n + ': +2 and +7'); } ok(n === 2, 'scorecards app: both strokes functions found'); }
{ const h = app('rackApp'), m = h.match(/function ([\w$]+)\(t,s\)\{let a=Math\.round\(Number\(t\)\|\|0\);/), u = h.match(/[,(=]U=(\[[\d,]+\])/); ok(!!m, 'rack: strokes function found'); if (m) { const f = vm.runInNewContext('(' + body(h, m.index) + ')', { U: SI }); ok(give(f, -2) === '5 13' && give(f, -7) === '5 6 8 12 13 14 15', "Bill Henry's rack: +2 and +7"); } void u; }
// 6. a round started by a member: the typed handicap
{ const m = src('backend/mga.web.js'), f = vm.runInNewContext('(' + body(m, m.indexOf('function _prHcp(')) + ')', { _hcpNum: hcpNumber, _rhu: x => Math.sign(x) * Math.round(Math.abs(x) + 1e-9) || 0 });
  ok(eq(['+2', '+7', '-2', '+0', '12', 5, '', null, 'abc', '60', '+11'].map(f), [-2, -7, -2, 0, 12, 5, null, null, null, null, null]), 'Play a round: +2 is kept as a plus 2, 12 as 12, nonsense as nothing'); }
console.log(bad ? 'FAIL ' + bad : 'PASS hcp-plus-giveback'); process.exit(bad ? 1 : 0);
