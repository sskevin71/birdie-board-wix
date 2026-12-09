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
if (bad || tb) { console.log('FAIL'); process.exit(1); } console.log('PASS');
