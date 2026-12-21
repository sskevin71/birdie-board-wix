// Plus handicaps read "+N" everywhere (Kevin, Dec 21 2026). No browser: checks the code that hcp-plus-everywhere-patch.mjs put in.
//   node tests/local/hcp-plus-everywhere.mjs     PASS / FAIL lines
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url';
import { hcpNumber, hcpText, strokesOnHole } from '../../src/backend/handicaps.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
let bad = 0; const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) bad++; };
const app = n => JSON.parse(fs.readFileSync(path.join(root, 'src/public', n + '.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/)[1]);
const fn = (h, name) => { const i = h.indexOf('function ' + name + '('); if (i < 0) throw new Error('no ' + name); let d = 0, j = h.indexOf('{', i); for (; j < h.length; j++) { if (h[j] === '{') d++; else if (h[j] === '}' && !--d) break; } return h.slice(i, j + 1); };
// 1. every change is in place (nothing left to change)
const list = JSON.parse(fs.readFileSync(path.join(here, 'hcp-plus-everywhere.json'), 'utf8'));
for (const [a, reps] of Object.entries(list)) { const h = app(a); const left = reps.filter(r => !r.to.includes(r.from) && h.includes(r.from)).length; ok(!left && h.includes('function hcpN('), a + ': all ' + reps.length + ' changes in place, helpers there'); }
// 2. scorecards app: chip, strokes and net for a plus 2, a scratch and a 14
const cap = app('captureApp');
ok(cap.includes("(p.hcp==null?'–':esc(hcpT(p.hcp)))") && !cap.includes("esc(p.hcp))+'</span>'"), 'scorecards: the tee-colored handicap chip goes through hcpT');
const S = { INFO: { si: [7,3,15,1,9,5,17,11,13,8,16,4,2,10,6,18,12,14] }, pars: () => [4,4,3,5,4,4,3,4,5,4,3,4,5,4,4,3,4,5] };
vm.createContext(S); vm.runInContext([fn(cap, 'hcpT'), fn(cap, 'toPar'), fn(cap, 'strokes'), fn(cap, 'netToPar'), fn(cap, 'fmt'), fn(cap, 'standing'), fn(cap, 'thru'), 'function esc(s){return String(s)}', fn(cap, 'hcpBox'), 'function teeColor(){return "#fff"}'].join('\n'), S);
ok(S.hcpT(-2) === '+2' && S.hcpT(0) === '0' && S.hcpT(14) === '14' && S.hcpT('+1.5') === '+1.5' && S.hcpT(null) === '–', 'scorecards hcpT: -2 → +2, 0, 14, "+1.5", none → –');
ok(/>\+2<\/span>$/.test(S.hcpBox({ hcp: -2, tee: 'Blue' })), 'scorecards chip for a stored -2 reads +2: ' + S.hcpBox({ hcp: -2, tee: 'Blue' }));
const give = S.INFO.si.map((x, i) => S.strokes(-2, i)), take = S.INFO.si.map((x, i) => S.strokes(14, i));
ok(give.filter(x => x === -1).length === 2 && S.INFO.si.filter((x, i) => give[i] === -1).sort().join() === '17,18', 'plus 2 gives one back on stroke index 17 and 18, nothing elsewhere');
ok(S.INFO.si.every((x, i) => give[i] === strokesOnHole(-2, x) && take[i] === strokesOnHole(14, x)), 'scorecards strokes match backend handicaps.js strokesOnHole hole by hole (+2 and 14)');
const par = S.pars(), even = par.slice();
ok(S.netToPar(even, -2) === 2 && S.netToPar(even, 0) === 0 && S.netToPar(even, 14) === -14, 'all pars: plus 2 nets +2, scratch E, a 14 nets -14');
ok(S.standing(even, -2) === 'Gross E · Net +2', 'standing line for a plus 2 who shoots even: ' + S.standing(even, -2));
ok(cap.includes("call('setEntryHandicap',EV,r.entryId,String(v).trim(),'Set from scorecard')") && cap.includes("value=\"'+(r.hcp==null?'':esc(hcpT(r.hcp)))+'\""), 'scorecards ✏️ Handicap box shows +2 and sends what was typed');
// 3. backend reads what the box sends
ok(hcpNumber('+3') === -3 && hcpNumber('3') === 3 && hcpNumber('-3') === -3 && hcpNumber('+0.5') === -0.5 && hcpText(-3) === '+3', 'backend: "+3" is a plus 3, "-3" too, hcpText(-3) is +3');
const mga = fs.readFileSync(path.join(root, 'src/backend/mga.web.js'), 'utf8');
ok(/const h = _hcpNum\(hcp\);[^\n]*\n\s*if \(h === null/.test(mga) && mga.includes("or +3 for a plus 3"), 'setEntryHandicap reads "+3" as a plus 3 (it was Number("+3") = 3)');
// 4. members Explain my handicap: results read +N
const mem = app('membersApp'); const M = {}; vm.createContext(M);
const i0 = mem.indexOf("var DASH='–',MINUS='−'"); vm.runInContext(mem.slice(i0, mem.indexOf('function when(d)', i0)).replace(/^/, 'function esc(s){return String(s)}\n'), M);
ok(M.Q(-4) === "−4, which is a plus handicap: <b>+4</b>" && M.Q(12) === '<b>12</b>' && M.Q(0) === '<b>0</b>', 'Explain my handicap: a plus result says so and reads +4 ' + M.Q(-4));
ok(!/X\(S\(t\.(lower|play)\)\)/.test(mem) && !mem.includes("'<b>'+X(S(t.ch))+'</b></div></div>'"), 'Explain my handicap: no handicap result is written with a minus');
ok(mem.includes('` (${hcpT(ev.competition)})`') && mem.includes('hcpT(d.handicapCard.index)'), 'members: tee picker note and the Handicap tile read +N');
// 5. /board and My Event Center
const bd = app('mgaBoardApp');
ok(bd.includes("' · net = gross ' + (Number(u.teamHcp.value) < 0 ? '+ '") && bd.includes("String(hcpT(u.teamHcp.value))"), '/board team handicap box: a plus team reads "net = gross + 2", the Hcp cell +2');
ok(bd.includes("tournamentHandicap:this.value.trim()===''?null:Number(this.value.trim().replace('+','-')"), '/board Field handicap box reads a typed +2 as a plus 2');
const ec = app('eventCenterApp');
ok(ec.includes("'team handicap ' + hcpT(t.value) + ' ('") && ec.includes("(f.hcp==null?'—':E(hcpT(f.hcp)))"), 'My Event Center: printed team handicap and group sheet read +N');
// 6. event apps' helpers
const trip = app('tripApp'); const T = {}; vm.createContext(T); vm.runInContext([fn(trip, 'hcpT'), fn(trip, 'hcpV'), fn(trip, 'hcpN')].join('\n'), T);
ok(T.hcpT(-2) === '+2' && T.hcpT(3) === '3' && T.hcpV(null) === '' && T.hcpV(-1.5) === '+1.5' && T.hcpN('+2') === -2 && T.hcpN('2') === 2 && T.hcpN('') === null && T.hcpN('−2') === -2 && isNaN(T.hcpN('abc')), 'event apps: hcpT / hcpV / hcpN');
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
