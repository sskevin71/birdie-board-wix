// Handicap math audit (Kevin, Dec 8 2026): the backend copies round like handicaps.js applyAllowance / roundHalfUp
// (plus handicaps included). usage: node tests/local/hcp-audit-backend.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..');
const load = async (f, map = {}) => { let s = fs.readFileSync(path.join(root, 'src/backend', f), 'utf8'); for (const [a, b] of Object.entries(map)) s = s.split(a).join(b); const t = path.join('/tmp', 'audit-' + f.replace(/\W/g, '_') + '.mjs'); fs.writeFileSync(t, s); return import(t); };
const H = await load('handicaps.js');
const sc = fs.readFileSync(path.join(root, 'src/backend/scorecards.js'), 'utf8');
const pick = (re) => (sc.match(re) || [''])[0];
const S = new Function(pick(/const _rhu = [^\n]+/) + '\n' + pick(/export function playingHandicap[\s\S]*?\n}\n/).replace('export ', '') + '\nreturn { playingHandicap };')();
const T = await load('teamHandicap.js');
let bad = 0, n = 0;
for (let h = -10; h <= 54; h += 0.1) for (const p of [10, 15, 20, 25, 30, 35, 40, 50, 75, 80, 85, 90, 95]) {
  const hh = Math.round(h * 10) / 10; n++;
  const a = S.playingHandicap({ tournamentHandicap: hh }, { handicapAllowance: p }), b = H.applyAllowance(hh, p);
  if (a !== b) { bad++; if (bad < 5) console.log('FAIL scorecards playingHandicap', hh, p, a, b); }
}
console.log((bad ? 'FAIL ' : 'ok   ') + `scorecards playingHandicap = applyAllowance (${n} cases, ${bad} differ)`);
let tb = 0;
for (const hs of [[-6, -4, 2], [-4, -3, 10], [15, 13, 12], [1, 2, 3, 4], [-2, 5]]) {
  const ev = { teamSize: hs.length, unit: 'team', handicapAllowance: 15 };
  const r = T.teamHandicap ? T.teamHandicap(hs, ev) : null;
  const v = r && typeof r === 'object' ? r.value : r;
  const want = H.applyAllowance(hs.reduce((x, y) => x + y, 0), 15);
  if (v !== want) { tb++; console.log('FAIL teamHandicap', hs, v, want); }
}
console.log((tb ? 'FAIL ' : 'ok   ') + 'teamHandicap 15% of the team total = applyAllowance of the total (plus teams too)');

// captureApp playsTo (scorecard capture's Course Handicap) = handicaps.js courseHandicap
{ const capSrc = fs.readFileSync(path.join(root, 'src/public/captureApp.js'), 'utf8');
  const html = JSON.parse(capSrc.match(/export const \w+ = ("[\s\S]*");\s*$/)[1]);
  const fn = html.match(/function playsTo\(tees,tee,index\)\{[^\n]*?\}(?=\/\*|\n|function)/)[0];
  const P = new Function('teeOf', 'parseIx', fn + '; return playsTo;')((ts, t) => ts[t], x => (x == null ? null : Number(x)));
  const tees = [{ slope: 125, rating: 70.4, par: 72 }, { slope: 117, rating: 67.9, par: 72 }, { slope: 112, rating: 65.1, par: 72 }, { slope: 123, rating: 69.6, par: 72 }, { slope: 131, rating: 71.8, par: 71 }, { slope: 113, rating: 72, par: 72 }];
  let cb = 0, cn = 0;
  for (let i = -50; i <= 540; i++) for (let k = 0; k < tees.length; k++) { cn++; const ix = i / 10; if (P(tees, k, ix) !== H.courseHandicap(ix, tees[k])) { cb++; if (cb < 4) console.log('FAIL capture playsTo', ix, tees[k], P(tees, k, ix), H.courseHandicap(ix, tees[k])); } }
  console.log((cb ? 'FAIL ' : 'ok   ') + `captureApp playsTo = courseHandicap (${cn} cases, ${cb} differ)`); bad += cb; }
// The six event apps (one shared bundle) and rackApp: Course Handicap and allowance = handicaps.js (run 2236 Dec 8)
{ const dec = (f) => JSON.parse(fs.readFileSync(path.join(root, 'src/public', f), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/)[1]);
  const block = (h, at) => { let i = h.indexOf('{', at), d = 0; for (let j = i; j < h.length; j++) { if (h[j] === '{') d++; else if (h[j] === '}' && !--d) return h.slice(at, j + 1); } };
  const tees = [{ slope: 125, rating: 70.4, par: 72 }, { slope: 117, rating: 67.9, par: 72 }, { slope: 112, rating: 65.1, par: 72 }, { slope: 123, rating: 69.6, par: 72 }, { slope: 131, rating: 71.8, par: 71 }, { slope: 113, rating: 72, par: 72 }];
  for (const f of ['tripApp.js', 'groupsApp.js', 'willettApp.js', 'ryderApp.js', 'santaApp.js', 'mgApp.js']) {
    const h = dec(f);
    const at = h.search(/function \w+\(e,t,n\)\{if\(e==null\|\|e===""\)return null;let o=Number\(t\?\.slope\)\|\|113/);
    const C = new Function('return (' + block(h, at) + ')')();
    let cb = 0, cn = 0;
    for (let i = -50; i <= 540; i++) for (const t of tees) { cn++; const ix = i / 10; if (C(ix, t, t.par) !== H.courseHandicap(ix, t)) { cb++; if (cb < 4) console.log('FAIL', f, 'course', ix, t, C(ix, t, t.par), H.courseHandicap(ix, t)); } }
    const am = h.match(/(\w+)=\(e,t=100\)=>e==null\|\|e===""\|\|!Number\.isFinite\(Number\(e\)\)\?0:[\s\S]{0,200}?\(Number\(e\)\*\(Number\(t\)\|\|100\)\/100\)/);
    const A = am ? new Function('return (' + am[0].slice(am[1].length + 1) + ')')() : null;
    let ab = 0, an = 0;
    if (!A) { ab++; console.log('FAIL', f, 'allowance helper not found'); }
    else for (let i = -100; i <= 540; i++) for (const p of [10, 15, 20, 25, 35, 50, 75, 80, 85, 90, 100]) { an++; const x = i / 10, hh = Math.round(x); if (A(hh, p) !== H.applyAllowance(hh, p)) { ab++; if (ab < 4) console.log('FAIL', f, 'allowance', hh, p, A(hh, p), H.applyAllowance(hh, p)); } }
    console.log((cb + ab ? 'FAIL ' : 'ok   ') + `${f} course handicap (${cn} cases, ${cb} differ), allowance (${an} cases, ${ab} differ)`); bad += cb + ab;
  }
  const rk = dec('rackApp.js'), rm = rk.match(/\$e=\(t,s\)=>t&&t\.hcp!=null&&t\.hcp!==""\?[\s\S]{0,200}?\/100\):0;/);
  const R = rm ? new Function('return (' + rm[0].slice(3, -1) + ')')() : null;
  let rb = 0, rn = 0;
  if (!R) { rb++; console.log('FAIL rackApp allowance not found'); }
  else for (let hh = -10; hh <= 54; hh++) for (const p of [10, 25, 50, 75, 80, 85, 90, 100]) { rn++; if (R({ hcp: hh }, { hcpPct: p }) !== H.applyAllowance(hh, p)) { rb++; if (rb < 4) console.log('FAIL rack', hh, p); } }
  console.log((rb ? 'FAIL ' : 'ok   ') + `rackApp allowance = applyAllowance (${rn} cases, ${rb} differ)`); bad += rb; }
if (bad || tb) { console.log('FAIL'); process.exit(1); } console.log('PASS');
