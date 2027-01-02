// Player of the Year points for the MGA Ryder Cup: the page shows the points on offer, the season points add the 2 for playing
// (Kevin, Dec 30 2026). Made-up players over a small table store, no network.   usage: node tests/local/ryder-points.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), src = path.join(root, 'src/backend');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ryp-')); fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
fs.writeFileSync(path.join(dir, 'ryderPoints.js'), fs.readFileSync(path.join(src, 'ryderPoints.js'), 'utf8').replace("'backend/safeData'", "'./db.js'").replace("'backend/eventSetup'", "'./eventSetup.js'").replace("'backend/setupLog'", "'./log.js'"));
fs.writeFileSync(path.join(dir, 'log.js'), 'export const logSetup = async () => true;');
for (const f of ['results.js', 'handicaps.js', 'eventSetup.js']) fs.writeFileSync(path.join(dir, f), fs.readFileSync(path.join(src, f), 'utf8').replace(/from 'backend\/(\w+)'/g, "from './$1.js'"));
fs.writeFileSync(path.join(dir, 'db.js'), `export const DB = { Events: [], Members: [], Results: [], down: false };
export default { get: async (c, id) => DB[c].find(x => x._id === id) || null, query: c => { const q = { eq: (k, v) => { q.f = r => r[k] === v; return q; }, limit: () => q, find: async () => ({ items: DB[c].filter(q.f), hasNext: () => false }) }; return q; } };
export const swapStart = async () => ({ seen: '' });
export async function swapRows(c, id, rows, start, more) { if (DB.down) throw new Error('down'); DB[c] = DB[c].filter(r => r.eventId !== id).concat(rows); Object.assign(DB.Events.find(e => e._id === id), more); }`);
const at = f => import(pathToFileURL(path.join(dir, f)).href), { DB } = await at('db.js'), P = await at('ryderPoints.js'), R = await at('results.js');
const j = JSON.parse(fs.readFileSync(path.join(root, 'data/sterling/points-2027-ryder-cup.json'), 'utf8')), note = j.rules['details.formatNotes'].is.join(' ');
DB.Events.push({ _id: P.RYDER_EVENT, organizationId: 'sterling-mga', title: 'Sterling MGA Ryder Cup', season: 2027, startDate: new Date('2027-08-07'), countsForPOY: true, participationPoints: j.rules.participationPoints.is });
const M = (i, f, l) => DB.Members.push({ _id: 'm' + i, organizationId: 'sterling-mga', firstName: f, lastName: l }); M(1, 'Al', 'Ace'); M(2, 'Bo', "O'Birdie"); M(3, 'Cy', 'Twin'); M(4, 'Cy', 'Twin'); M(5, 'Di', 'Driver');
const html = f => JSON.parse(fs.readFileSync(path.join(root, 'src/public', f), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/)[1]), ry = html('ryderApp.js'), sa = html('santaApp.js');
const st = ry.match(/poy:!0,poyWin:(\d+),poyLose:(\d+)/), win = +st[1], lose = +st[2];
ok(new RegExp(`: ${win} to each player on the winning team, ${lose} to each player on the other team`).test(note), `the rules sheet and the Ryder Cup page name the same points on offer: ${win} and ${lose}`);
const line = (name, won) => ({ name, team: won ? 'Blue' : 'Red', won, points: won ? win : lose }), posted = { posted: { at: 'x', winner: 'A', per: 140, poy: [line('Al Ace', true), line("bo  o'birdie", false), line('Cy Twin', true), line('Guest Golfer', false)] } };
let o = await P.ryderPosted(P.RYDER_STORE, {}, posted); const of = n => DB.Results.find(r => r.playerName.includes(n));
ok(of('Ace').finishPoints === win && of('Ace').participationPoints === 2 && of('Ace').points === win + 2 && of('Ace').prize === 140, `a winner: ${win} on offer, 2 for playing added, ${win + 2} on the season list`);
ok(of('Birdie').points === lose + 2 && of('Birdie').prize === 0, `the other team: ${lose} on offer, 2 added, ${lose + 2} on the season list`);
ok(o.missing.join() === 'Cy Twin,Guest Golfer' && of('Guest').points === 0 && !of('Guest').memberId && DB.Results.filter(r => /Twin/.test(r.playerName)).every(r => r.points === 0), 'a guest, or a name two members share, gets no points and is named');
ok(DB.Events[0].status === 'complete' && DB.Events[0].resultsPublishedAt, 'the event reads as complete');
const s = R.poyStandings(DB.Results.filter(r => !r.isGuest).map(r => ({ memberId: r.memberId, name: r.playerName, eventId: r.eventId, points: r.points, money: r.prize })), { cutoff: 24 }); ok(s.length === 2 && s[0].memberId === 'm1' && s[0].points === win + 2, 'the season standings read them');
ok(await P.ryderPosted(P.RYDER_STORE, posted, posted) === null && DB.Results.length === 4, 'saving something else on the page changes nothing');
ok(await P.ryderPosted('bbsEvents/bill-henry-ryder-cup-2027', {}, posted) === null, "Bill Henry's Ryder Cup never reaches the MGA points");
await P.ryderPosted(P.RYDER_STORE, posted, { posted: null }); ok(DB.Results.length === 0 && DB.Events[0].status === 'closed' && !DB.Events[0].resultsPublishedAt, 'reopening the results takes the points off');
DB.down = true; let threw = false; await P.ryderPosted(P.RYDER_STORE, {}, posted).catch(() => { threw = true; }); ok(threw, 'if the season points cannot be saved, posting fails instead of looking done');
const cw = fs.readFileSync(path.join(src, 'clients.web.js'), 'utf8'), a = cw.indexOf('await ryderPosted('); ok(a > 0 && a < cw.indexOf('await wixData.save(ST_COLL', a) && a > cw.indexOf('export const storeSet'), "the page's save passes the season points first");
// every other event: the shared results code adds the event's points for playing to the places' points
const u = i => ({ id: 'u' + i, name: 'P' + i, memberId: 'p' + i, status: 'played', gross: 70 + i, net: 60 + i }), run = (table, part) => R.computeFlightResults(Array.from({ length: 12 }, (_, i) => u(i)), { pointsTable: table, participation: part, countsForPOY: true }).rows;
for (const [t, table, part] of [['a regular event', [10, 7, 5, 3], 2], ['a two-man event', R.DEFAULT_POINTS_TABLES.Team, 2], ['the Masters and Member-Member', [20, 14, 10, 6], 4]]) { const r = run(table, part); ok(r[0].finishPoints === table[0] && r[0].points === table[0] + part && r[11].points === part, `${t}: ${table[0]} to the winner on offer, ${part} for playing added to everyone`); }
// no MGA page names the points for playing as points on offer
ok(!/\+2 for playing \(W\/D/.test(sa) && /pct:"201510",poy:!1/.test(sa) && /ao\(g\.ev\?\.settings\)\.poy&&\["poy"/.test(sa), "Santa's Revenge: no Player of the Year points (bylaws, page 5), so no points tab");
ok(!/for playing|participation/i.test(note), 'the Ryder Cup rules sheet leaves the points for playing out');
process.exit(bad ? 1 : 0);
