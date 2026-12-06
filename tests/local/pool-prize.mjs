// Checks poolPrize (Kevin, Dec 6 2026: $50 a man signed up per flight, 65% 1st / 35% 2nd, gross and net). usage: node tests/local/pool-prize.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pool-'));
fs.copyFileSync(path.join(here, '../../src/backend/handicaps.js'), path.join(dir, 'handicaps.js'));
fs.writeFileSync(path.join(dir, 'results.js'), fs.readFileSync(path.join(here, '../../src/backend/results.js'), 'utf8').replace("from 'backend/handicaps'", "from './handicaps.js'"));
const { poolPrize, computeFlightResults } = await import(path.join(dir, 'results.js'));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
ok(poolPrize(null, 30) === null && poolPrize({ perPlayer: 0 }, 30) === null, 'no pot set → null (prize table is used)');
const a = poolPrize({ perPlayer: 50 }, 30, 3);
ok(a.total === 1500, '30 men × $50 = $1,500');
ok(a.gross.join() === '162.5,87.5' && a.net.join() === '162.5,87.5', '3-man teams: each player 1st $162.50, 2nd $87.50 (team $487.50 / $262.50) ' + a.gross);
ok(/\$50 × 30 signed up = \$1,500; gross \$750 \(1st \$487\.50, 2nd \$262\.50\), net \$750/.test(a.note), 'note: ' + a.note);
const b = poolPrize({ perPlayer: 50 }, 24, 2);
ok(b.gross.join() === '195,105', '2-man: 24 men $1,200, gross $600: 1st $390 team = $195 each');
const c = poolPrize({ perPlayer: 50, grossShare: 100 }, 10, 1);
ok(c.gross.join() === '325,175' && c.net.length === 0, 'all gross when the board says so');
// in results: one flight of 4 three-man teams, $50 a man
const units = [['A', 60, 54], ['B', 62, 55], ['C', 63, 57], ['D', 65, 58]].map(([id, g, n]) => ({ id, name: id, status: 'played', gross: g, net: n, members: [1, 2, 3].map(i => ({ memberId: id + i, name: id + i })) }));
const p = poolPrize({ perPlayer: 50 }, 12, 3);
const r = computeFlightResults(units, { pointsTable: [10, 7, 5, 3], prize: { gross: p.gross, net: p.net }, tieRule: 'split', participation: 2, grossMoneyPlaces: 2, netMoneyPlaces: 2, finishPoints: true });
const paid = new Map(); r.rows.forEach(x => paid.set(x.unitId, x.moneyExact));
const sum = [...paid.values()].reduce((s, x) => s + x, 0) * 3;
ok(Math.abs(sum - 600) < 0.05, 'the four prizes pay out the whole $600 pot (' + sum + ')');
ok(r.balance.balanced, 'flight balances: ' + r.balance.label);
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
