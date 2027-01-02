// Own-ball pairs (Modified Pinehurst, best ball, shamble, Member-Member): each partner plays his own handicap, the team takes the lowest gross
// and the lowest net on each hole, and skins are team against team. The 2026 results were worked out this way. Before Dec 29 2026 a total typed
// on /board, or a card read from a photo, took 100% of both handicaps off, and partners could tie each other out of a skin. No network.
// usage: node tests/local/pairs-own-ball.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), src = path.join(here, '../../src/backend');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pob-'));
for (const f of ['handicaps.js', 'teamHandicap.js', 'teamBall.js', 'skins.js', 'results.js', 'eventSetup.js', 'tournamentSheet.js', 'playSides.js', 'say.js']) fs.writeFileSync(path.join(dir, f), fs.readFileSync(path.join(src, f), 'utf8').replace(/from 'backend\/(\w+)'/g, "from './$1.js'"));
// Dec 29 2026: a score is now saved through cardSave.js (two phones), so the real file runs here too, over the little table store in db.js.
fs.writeFileSync(path.join(dir, 'cardSave.js'), fs.readFileSync(path.join(src, 'cardSave.js'), 'utf8').replace("'backend/safeData'", "'./db.js'").replace(/from 'backend\/(\w+)'/g, "from './$1.js'"));
fs.writeFileSync(path.join(dir, 'db.js'), `
export const DB = { Events: [], Entries: [], Scores: [], Courses: [], ClubCharges: [] }; const copy = x => JSON.parse(JSON.stringify(x)); let n = 0;
const wixData = { get: async (c, id) => { const x = DB[c].find(x => x._id === id); return x ? copy(x) : null; }, save: async (c, r) => { const i = DB[c].findIndex(x => x._id === r._id); if (i >= 0) DB[c][i] = copy(r); else DB[c].push(copy(r)); return r; },
  insert: async (c, r) => { if (DB[c].some(x => x._id === r._id)) throw new Error('WDE0074'); DB[c].push(copy(r)); return r; }, remove: async (c, id) => { DB[c] = DB[c].filter(x => x._id !== id); },
  query: c => { const f = []; const q = { ne: (k, v) => (f.push(r => r[k] !== v), q), eq: (k, v) => (f.push(r => r[k] === v), q), hasSome: (k, v) => (f.push(r => v.includes(r[k])), q), limit: () => q, run: () => DB[c].filter(r => f.every(g => g(r))), find: async () => ({ items: copy(q.run()) }) }; return q; } };
export default wixData; export class Say extends Error {}
export async function changeRow(c, id, rev, make) { const r = await wixData.get(c, id); if (!r || make(r) === false) return r; r[rev] = String(++n); return wixData.save(c, r); }
`);
fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
const mga = fs.readFileSync(path.join(src, 'mga.web.js'), 'utf8'), board = fs.readFileSync(path.join(src, 'board.web.js'), 'utf8');
const grab = (s, name) => { const i = s.indexOf(name); if (i < 0) throw new Error('not found: ' + name); let j = s.indexOf('\n}', i); return s.slice(i, j + 2) + (s.slice(j + 2, j + 4).startsWith(')') ? ');' : ''); };
const line = (s, name) => { const i = s.indexOf(name); return s.slice(i, s.indexOf('\n', i)); };
fs.writeFileSync(path.join(dir, 'h.js'), `
import { applyAllowance } from './handicaps.js'; import { teamHandicap, isTeamEvent, ownHandicaps, showsTeamHandicap, teamHcps, round2, teamNet } from './teamHandicap.js';
import { teamScore as _teamScore, teamBallKind } from './teamBall.js'; import { computeSkins, skinGames, skinTeams } from './skins.js'; import { scoringDays } from './results.js'; import { skinsPrice, skinsSplit, skinsShare, skinsCharged, skinsDays } from './eventSetup.js';
import wixData, { DB } from './db.js'; import { saveScore as _saveScore, netFromCards as _netFromCards, postFromCards as _postFromCards } from './cardSave.js'; export { DB };
const SA = {}, _FRESH = {}, ORG = 'sterling-mga', _plain = p => p, _round2 = round2;
const ALL = async q => q.run();
const webMethod = (p, f) => f, Permissions = {}, admin = async () => ({ firstName: 'T', lastName: 'B' }), _scAssert = () => {}, splitPct = () => null, _cmbSettings = async () => ({ s: { skinsPerDay: 20 } });
const _teamHcp = teamHandicap, _isTeamEv = isTeamEvent, _ownHcps = ownHandicaps, _teamHcps = teamHcps, _applyAllow = applyAllowance;
const _capCourse = async () => DB.Courses[0];
${line(mga, 'const _hcpPlay = ')}
${line(mga, 'function _capHoles')}
${line(mga, 'function _holes(')}
${grab(mga, 'export async function teamHcpRow')}
${line(mga, 'export function teamHcpSaved')}
${line(mga, 'async function _evSi(')}
${line(mga, 'const _postCard = ')}
${grab(mga, 'export async function saveOwnBallTeam')}
${grab(board, 'function _skinDayHoles')}
export ${grab(board, 'async function skinsData')}
${grab(board, 'export const boardSaveScores')}
`);
const H = await import(pathToFileURL(path.join(dir, 'h.js')).href);
const T = await import(pathToFileURL(path.join(dir, 'teamHandicap.js')).href), S = await import(pathToFileURL(path.join(dir, 'tournamentSheet.js')).href), R = await import(pathToFileURL(path.join(dir, 'results.js')).href), K = await import(pathToFileURL(path.join(dir, 'skins.js')).href);
const pin = { _id: 'pin', format: '2-man Modified Pinehurst', teamSize: 2, unit: 'team', courseId: 'sterling', handicapAllowance: null, details: { skins: 'gross', skinsBuyIn: 20, skinsEntry: 'optin' } };
ok(T.ownHandicaps(pin) && ['2-man best ball', '2-man shamble', 'Member-Member (2 days)', '4-man four-ball'].every(format => T.ownHandicaps({ teamSize: 2, format })), 'own handicaps: Modified Pinehurst, best ball, shamble, Member-Member, four-ball');
ok(!T.ownHandicaps({ teamSize: 3, format: '3-person scramble', handicapAllowance: 25 }) && !T.ownHandicaps({ teamSize: 2, format: '2-man 6-6-6' }) && !T.ownHandicaps({ teamSize: 1, format: 'Individual stroke play' }), 'not a scramble, the 6-6-6 or an individual event');
ok(!T.ownHandicaps({ ...pin, handicapAllowance: 50 }) && T.teamHandicap([10, 20], { ...pin, handicapAllowance: 50 }).value === 15, 'an event with a team percentage keeps its one team number');
ok(T.showsTeamHandicap({ teamSize: 3, format: '3-person scramble' }) && !T.showsTeamHandicap(pin), 'the Team handicap box shows for a scramble only');
const sheet = S.sheetText({ ...pin, title: 'P' }); ok(/uses his own MGA Competition Handicap/.test(sheet) && !/% of the team/.test(sheet), 'rules sheet: own handicaps, no team percentage');
ok(T.teamHcpWords(pin) === S.competitionLines(pin, {}).find(l => /own MGA/.test(l)), 'the sheet and the site say it in the same words');
const par = [4,5,3,4,3,5,4,3,5,4,4,4,3,5,3,4,5,4], si = [1,7,9,3,17,13,5,15,11,4,8,12,18,14,16,2,6,10];
H.DB.Courses.push({ _id: 'sterling', holePars: par, mensHoleHandicaps: si }); H.DB.Events.push(pin);
const E = (id, team, hcp, holes, x = {}) => ({ _id: id, eventId: 'pin', teamId: team, playerName: id, memberId: 'm-' + id, status: 'entered', tournamentHandicap: hcp, flightNumber: 1, holeScores: holes, skins: true, ...x });
const bogey = par.map(p => p + 1);
H.DB.Entries.push(E('A', 't1', 13, bogey), E('B', 't1', 18, null), E('C', 't2', 0, par), E('D', 't2', 0, par.map((p, i) => (i === 0 ? 5 : p))), E('G', 't3', 5, bogey), E('F', 't3', 5, bogey));
ok(await H.saveOwnBallTeam(pin, H.DB.Entries[0], 1, 't') === null && !H.DB.Scores.length, 'one partner\'s card in: the team has no score yet');
H.DB.Entries[1].holeScores = bogey;
let r = await H.saveOwnBallTeam(pin, H.DB.Entries[0], 1, 't');
ok(r.gross === 90 && r.net === 72 && r.handicapUsed === null, 'both in: gross 90, net 72 (not 90 less 31 = 59) ' + r.gross + '/' + r.net);
ok(r.players.length === 2 && r.netHoles.length === 18, 'every partner\'s card is kept');
ok((await H.boardSaveScores('pin', [{ entryId: 'A', gross: 90, net: 72 }])).saved === 1 && H.DB.Scores[0].players, 'Save scores with nothing changed keeps the cards behind the score');
await H.boardSaveScores('pin', [{ entryId: 'C', gross: 72, net: 70 }]); let c = H.DB.Scores.find(s => s.teamId === 't2');
ok(c.gross === 72 && c.net === 70 && c.handicapUsed === null, 'a typed total keeps the typed net');
await H.boardSaveScores('pin', [{ entryId: 'G', gross: 80 }]); c = H.DB.Scores.find(s => s.teamId === 't3');
ok(c.gross === 80 && c.net === null, 'no net typed: left open, never gross less both handicaps');
H.DB.Entries[1].status = 'WD'; H.DB.Entries[1].holeScores = null; r = await H.saveOwnBallTeam(pin, H.DB.Entries[0], 1, 't'); ok(r.gross === 90 && r.net === 77, 'a partner who withdrew: the other plays on alone (90 less 13 = 77) ' + r.net); H.DB.Entries[1].status = 'entered'; H.DB.Entries[1].holeScores = bogey;
// Team skins: C and D both make 5 on hole 2 and nobody else does: the TEAM wins it (partners never tie each other out)
let d = await H.skinsData('pin'), g = d.games[0];
ok(d.games.length === 1 && g.players === 3 && g.pot === 120, 'team skins: 3 teams, $40 a team = $120 ' + g.players + ' ' + g.pot);
ok(g.winners.length === 1 && g.winners[0].name === 'C / D' && g.winners[0].skins === 18, 'partners with the same low score win the hole together ' + JSON.stringify(g.winners[0] && g.winners[0].skins));
ok(d.players[0].memberIds.length === 2, 'both partners are on the win');
H.DB.Entries.forEach(e => { if (e.teamId === 't3') e.skins = false; }); d = await H.skinsData('pin'); ok(d.games[0].players === 2 && d.games[0].pot === 80, 'a team not in the skins is left out');
const one = K.skinTeams([{ id: 'a', teamId: 'x', inSkins: true, holes: Array(18).fill(4) }, { id: 'b', teamId: 'x', inSkins: true, holes: Array(18).fill(null) }], 'one'); ok(one[0].holes[0] === 4 && one[0].count === 2, 'a scramble: the score one partner keyed is the team\'s');
// Net playoff on the team's own net holes
const mk = (id, nh) => ({ id, gross: 80, net: 70, status: 'played', holes: Array(18).fill(4), netHoles: nh, handicap: 12 });
const a = Array(18).fill(4), b = Array(18).fill(4); a[0] = 3; b[17] = 3;
const rk = R.rankWithTies([mk('late', b), mk('early', a)], 'net', 'playoff', si); ok(rk[0].units[0].id === 'early' && rk[0].playoff, 'a net tie is played off on the team\'s net holes');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
