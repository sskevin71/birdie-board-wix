// Checks perPlayerPrize with prizeFromPot (Dec 6 2026): a team's pot prize is shared by its players, not paid to each.
// usage: node tests/local/pot-team.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pt-'));
fs.copyFileSync(path.join(here, '../../src/backend/handicaps.js'), path.join(dir, 'handicaps.js'));
fs.writeFileSync(path.join(dir, 'results.js'), fs.readFileSync(path.join(here, '../../src/backend/results.js'), 'utf8').replace("from 'backend/handicaps'", "from './handicaps.js'"));
const { prizeFromPot, perPlayerPrize, computeFlightResults } = await import(path.join(dir, 'results.js'));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const ev = { entryFee: 50, teamSize: 3, details: { payoutSplit: [65, 35] } };
const team = prizeFromPot(ev, 30), each = perPlayerPrize(team, 3);
ok(team.gross.join() === '488,263', '30 men x $50: gross $750, team 1st $488, 2nd $263 ' + team.gross);
ok(each.gross.join() === '163,88' && each.net.join() === '163,88', 'each of the 3 players: $163 and $88 ' + each.gross);
ok(perPlayerPrize(prizeFromPot({ entryFee: 50, details: {} }, 10), 1).gross.join() === '163,88', 'one-man events unchanged');
ok(perPlayerPrize(null, 3) === null, 'no pot: prize table used as before');
// in results: 4 teams of 3 (12 men, $600): the winnings paid out come to about the pot, not 3x it
const units = [['A', 60, 54], ['B', 62, 55], ['C', 63, 57], ['D', 65, 58]].map(([id, g, n]) => ({ id, name: id, status: 'played', gross: g, net: n, members: [1, 2, 3].map(i => ({ memberId: id + i, name: id + i })) }));
const p = perPlayerPrize(prizeFromPot(ev, 12), 3);
const r = computeFlightResults(units, { pointsTable: [10, 7, 5, 3], prize: { gross: p.gross, net: p.net }, tieRule: 'split', participation: 2, grossMoneyPlaces: 2, netMoneyPlaces: 2, finishPoints: true });
const paid = r.rows.reduce((s, x) => s + (x.money || 0), 0);
ok(paid >= 600 && paid <= 612, 'every player row added up (what the winnings sheet pays): $' + paid + ' for a $600 pot');
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
