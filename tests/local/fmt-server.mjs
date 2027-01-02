// The format box on the server (Kevin, Jan 1 2027): the list of formats, finding one from what is typed, the web look-up, teaching one, and the
// live board never ranking a format the site does not score. Real server code on a made-up group. The look-up is tested on a stand-in for
// Wikipedia; on a branch's robot run it also asks the real one and only prints how long it took (no network is not a failure).
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/fmt-server.mjs
import { db, als } from './wixsim/store.mjs';
import * as G from '../../src/backend/golfFormats.js';
import * as K from '../../src/backend/formatBook.js';
import { build } from './fmt-build.mjs';
import fs from 'fs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const J = JSON.stringify, names = (q, n = 3) => G.findFormats(q).slice(0, n).map(f => G.nameFor(f, q));

// ---- the list
ok(G.FORMATS.length >= 85 && new Set(G.FORMATS.map(f => f.n.toLowerCase())).size === G.FORMATS.length, G.FORMATS.length + ' formats, no name twice');
ok(G.FORMATS.every(f => f.n && f.z.length && ['one', 'own', 'mix'].includes(f.b) && ['low', 'pts', 'match', 'other'].includes(f.w) && f.h.length > 30 && f.h.length <= 190 && !/[<>—]/.test(f.h) && !/\b(he|his|him|she|her)\b/i.test(f.h)), 'each says how it is played, in one or two short sentences');
ok(['4-person scramble', '3-person scramble', '2-person scramble', 'Shamble', '2-person best ball', "Captain's choice", 'Stroke play'].every(n => G.FORMATS.some(f => f.n === n)), 'the seven names that were in the old drop-down are still saved the same way');
ok(G.FORMATS.every(f => G.knownFormat(f.n) === f), 'every name on the list is known by its own name');
ok(fs.readFileSync(new URL('./fmt-block.html', import.meta.url), 'utf8') === build() && JSON.parse(fs.readFileSync(new URL('../../src/public/eventCenterApp.js', import.meta.url), 'utf8').match(/export const \w+ = ("(?:[^"\\]|\\.)*")/)[1]).includes(build().trim()), 'the list in the box is the list on the server');
// ---- typing
for (const [q, want] of [['2-man pinehurst', '2-man Pinehurst (Chapman)'], ['Two-Man Pinehurst', '2-man Pinehurst (Chapman)'], ['pine', '2-person Pinehurst (Chapman)'], ['pinehurt', '2-person Pinehurst (Chapman)'], ['chapman', '2-person Pinehurst (Chapman)'], ['modified pine', '2-person Modified Pinehurst'], ['alt shot', 'Alternate shot'], ['foursomes', 'Alternate shot'], ['3-man shamble', '3-man Shamble'], ['4 man scr', '4-man scramble'], ['scrambel', '4-person scramble'], ['stabelford', 'Stableford'], ['666', '2-person 6-6-6'], ['skins', 'Skins'], ['bloodsome', 'Gruesomes'], ['yellow ball', 'Money ball'], ['best ball', '2-person best ball'], ['cha cha', 'Cha cha cha (1-2-3 best ball)'], ['s', 'Shamble']]) ok(names(q, 1)[0] === want, '“' + q + '” brings up ' + names(q, 2).join(', '));
ok(!names('blue monster shuffle').length && !names('zzz').length, 'a made-up name brings up nothing');
ok(G.findFormats('').length === G.FORMATS.length && G.findFormats('2-man').every(f => f.z.includes(2)), 'nothing typed shows every format; “2-man” shows the two-player ones');
ok(!G.knownFormat('best ball') && !G.knownFormat('pineh') && G.knownFormat('2-Man Best Ball').n === '2-person best ball' && G.knownFormat('Individual Stroke Play').n === 'Stroke play' && !G.knownFormat('2-man Pinehurst') && !G.knownFormat('Pinehurst') && G.knownFormat('2-man Chapman').n === '2-person Pinehurst (Chapman)' && G.knownFormat('2-man Pinehurst (Chapman)').n === '2-person Pinehurst (Chapman)' && G.knownFormat('2-Man Modified Pinehurst').n === '2-person Modified Pinehurst', '“Pinehurst” alone, half a name, or one that could be two formats, is not taken for a format');
// ---- what the site scores
const SIDES = fs.existsSync(new URL('../../src/backend/playSides.js', import.meta.url)), OWN = SIDES ? 'team' : 'keep'; // the side card works out team low gross and low net (Kevin, Jan 1 2027)
const lv = n => G.siteScores(G.knownFormat(n));
ok(lv('Stroke play') === 'all' && ['4-person scramble', '2-man Chapman', 'Alternate shot', 'Greensomes'].every(n => lv(n) === 'gross') && ['Shamble', '2-person best ball', 'Modified Pinehurst'].every(n => lv(n) === OWN) && ['4-person best ball', 'Irish four ball', 'Best ball match play', 'Stableford', 'Match play', 'Skins', 'Wolf', 'Patsome', 'Maximum score', 'Peoria', 'One-person scramble'].every(n => lv(n) === 'keep') && G.siteScores(null) === 'keep' && G.siteScores({ n: 'Stroke play', src: 'taught', b: 'one', w: 'low', z: [2] }) === 'keep', 'only stroke play is fully scored; one-ball teams go in gross order; the rest, and anything taught, looked up or only typed, is never ranked. Modified Pinehurst, 2-man best ball and shamble: ' + (SIDES ? 'team low gross and low net' : 'scores kept'));

// ---- the look-up, on a stand-in for Wikipedia
const PAGE = 'Golf has many forms.\n\n== Scoring ==\n=== Speed golf ===\nSpeed golf is played against the clock with a limited number of clubs. Strokes and minutes are added together. ' + 'Filler sentence here. '.repeat(40) + '\n=== Others ===\nDevil hole: each hole is worth its handicap rank, and the low score on a hole takes its points.\nMany people also enjoy a moonshot while playing golf with friends on a weekend.\n';
const wiki = (own, slow) => async u => { if (slow) await new Promise(r => setTimeout(r, slow)); return { ok: true, json: async () => ({ query: { pages: /titles=Variations_of_golf/.test(u) ? [{ title: 'Variations of golf', extract: PAGE }] : own || [] } }) }; };
let r = await K.lookUp('Speed Golf', wiki());
ok(r.state === 'found' && r.format.src === 'web' && /^Speed golf is played against the clock/.test(r.format.h) && r.format.h.length <= 381 && r.format.link === 'https://en.wikipedia.org/wiki/Variations_of_golf', 'a game with its own heading is found: ' + r.format.h.slice(0, 60) + '…');
r = await K.lookUp('2-man devil hole', wiki()); ok(r.state === 'found' && /handicap rank/.test(r.format.h), 'the team size is left out of the search, and a line about the game counts');
r = await K.lookUp('speed golf', wiki([{ title: 'Speedgolf', extract: 'Speedgolf is a variant of golf which scores both on strokes played and the time taken.', fullurl: 'https://en.wikipedia.org/wiki/Speedgolf' }])); ok(r.state === 'found' && /Speedgolf$/.test(r.format.link), '“speed golf” finds the page named Speedgolf');
ok((await K.lookUp('moonshot', wiki())).state === 'none', 'a word that is only mentioned in passing is not an answer');
ok((await K.lookUp('blue monster shuffle', wiki([{ title: 'Blue Monster', extract: 'A golf course in Florida.', fullurl: 'https://en.wikipedia.org/wiki/Blue_Monster' }, { title: 'Blue monster shuffle', extract: 'A song from 1988.' }]))).state === 'none', 'another thing with a like name is not an answer');
r = await K.lookUp('park golf', wiki([{ title: 'Park golf', extract: 'Park golf is a kind of golf played with one club and a plastic ball. It began in Japan.', fullurl: 'https://en.wikipedia.org/wiki/Park_golf' }])); ok(r.state === 'found' && r.format.link === 'https://en.wikipedia.org/wiki/Park_golf', 'its own page is an answer, with the link');
r = await K.lookUp('park golf', wiki([{ title: 'Park golf', extract: '<img src=x onerror=alert(1)> Park golf is a kind of golf played with one club.', fullurl: 'javascript:alert(1)' }])); ok(r.state === 'found' && !/[<>]/.test(r.format.h) && r.format.link === '', 'no tags or odd links come through');
{ const t = Date.now(); r = await K.lookUp('anything', wiki([], 9000)); ok(r.state === 'down' && Date.now() - t < 5500, 'the web is slow: it gives up after ' + Math.round((Date.now() - t) / 1000) + ' seconds and says so'); }
ok((await K.lookUp('anything', async () => { throw new Error('down'); })).state === 'down' && (await K.lookUp('a', wiki())).state === 'none', 'the web is down: it says so');

// ---- a group's event
const ORG = 'sample-group', A = f => als.run({ who: 'wm-o', email: 'olan@example.invalid' }, f), P = f => als.run({ who: 'wm-p', email: 'pat@example.invalid' }, f), say = e => String((e && e.message) || e);
db.put('Organizations', [{ _id: ORG, title: 'Sample Group', type: 'golf group', settings: { adminList: [{ name: 'Olan Sample', email: 'olan@example.invalid' }], memberList: [{ name: 'Pat Sample', email: 'pat@example.invalid' }] } }, { _id: 'sterling-mga', title: 'Sample MGA', settings: { adminList: [{ name: 'Olan Sample', email: 'olan@example.invalid' }] } }]);
const B = await import('../../src/backend/board.web.js'), M = await import('../../src/backend/mga.web.js'), ev = id => db.get('Events', id);
const add = (title, format, pick) => A(() => B.groupAddEvent(ORG, { title, startDate: '2027-05-01', course: 'Sample Course', format, formatPick: pick, status: 'open' })).then(x => x.eventId);
let id = await add('Pine', '2-man Pinehurst (Chapman)', {}), i = ev(id).gameSettings.formatInfo;
ok(ev(id).format === '2-man Pinehurst (Chapman)' && i.scores === 'gross' && i.src === 'list' && i.ball === 'one' && /tee shot/.test(i.how), '2-man Pinehurst is saved with how it is played');
const old = await add('Old form', '4-person scramble'); ok(!ev(old).gameSettings, 'a save without the new box keeps nothing extra, as before');
const taught = await add('Blue', 'Blue Monster Shuffle', { teach: { h: 'Two-man teams. Add both scores on the back nine <b>and</b> take the best one on the front.', z: 2, b: 'own', w: 'low', src: 'taught' } }); i = ev(taught).gameSettings.formatInfo;
ok(i.src === 'taught' && i.scores === 'keep' && !/[<>]/.test(i.how), 'a taught format is kept with the event, and is not scored');
let list = await A(() => B.groupFormatList(ORG)); ok(list.length === 1 && list[0].n === 'Blue Monster Shuffle' && G.findFormats('blue mon', list)[0].n === 'Blue Monster Shuffle', 'next time it comes up by itself');
const again = await add('Blue 2', 'blue monster shuffle', {}); ok(ev(again).gameSettings.formatInfo.src === 'taught' && /back nine/.test(ev(again).gameSettings.formatInfo.how), 'and another event can use it without teaching it again');
id = await add('Lie', 'Made up game', { scores: 'all', teach: { h: 'The page says this one is scored by the site.', b: 'one', w: 'low', scores: 'all', src: 'list' } }); ok(ev(id).gameSettings.formatInfo.scores === 'keep' && ev(id).gameSettings.formatInfo.src === 'taught', 'the page cannot claim that a format is scored');
id = await add('Skip', 'Mystery Nine', {}); ok(ev(id).gameSettings.formatInfo.src === 'typed' && ev(id).gameSettings.formatInfo.scores === 'keep', 'skipped: the name is kept as typed');
await A(() => B.groupSaveEvent(ORG, id, { title: 'Skip', format: 'Stroke play', formatPick: {} })); ok(ev(id).gameSettings.formatInfo.scores === 'all', 'Edit event: changing to stroke play changes it');
await A(() => B.groupSaveEvent(ORG, id, { title: 'Skip now', format: 'Stroke play' })); ok(ev(id).gameSettings.formatInfo.scores === 'all', 'Edit event: the format not touched, nothing about it changes');
await A(() => B.groupSaveEvent(ORG, id, { format: '', formatPick: {} })); ok(!ev(id).gameSettings.formatInfo && ev(id).format === '', 'Edit event: emptied, it is gone');
ok((await A(() => B.groupPage(ORG, taught))).event.formatNote.says === G.SCORE_WORDS.keep && !('formatNote' in (await A(() => B.groupPage(ORG, old))).event), 'the event page gets how it is played; an older event gets nothing');
const cp = await A(() => B.groupCopyEvent(ORG, taught, '2027-06-01')); ok(ev(cp.eventId).gameSettings.formatInfo.src === 'taught', 'a copied event keeps it');
const log = await A(() => B.groupSetupLog(ORG, taught)).catch(() => null); ok(/How the format is played/.test(J(log)), 'it is in the event’s change record');
for (const [f, w] of [[() => B.groupFormatList(ORG), 'the list'], [() => B.groupFormatLookup(ORG, 'x'), 'the look-up']]) ok(/admins only/.test(say(await P(f).catch(e => e))), 'a player who is not an organizer cannot use ' + w);
ok(/admins only/.test(say(await A(() => B.groupFormatList('sterling-mga')).catch(e => e))), 'not on the Sterling MGA');
for (let k = 0, n = 0; k < 85; k++) { const x = await K.groupLookUp(ORG, 'game ' + 'abcdefghij'[k % 10] + 'qq' + k, 'x', async () => { n++; return { ok: true, json: async () => ({}) }; }); if (k === 84) ok(n === 160 && x.state === 'none', 'at most 80 look-ups a day for a group'); }
ok((await A(() => B.groupFormatList(ORG))).length >= 1, 'and the taught formats are still there');

// ---- the live board
const hol = (d, n = 18) => Array.from({ length: 18 }, (_, k) => (k < n ? 4 + (k < d ? 1 : 0) : null));
const play = (eid, rows) => db.put('Entries', rows.map(([name, hcp, h, st], k) => ({ _id: eid + k, eventId: eid, organizationId: ORG, playerName: name, tournamentHandicap: hcp, holeScores: h, status: st || 'entered' })));
const field = [['Al Sample', 20, hol(6)], ['Bo Sample', 0, hol(2)], ['Cy Sample', -2, hol(2)], ['Di Sample', 9, hol(0, 5)], ['Ed Sample', 5, hol(0, 0)], ['Flo Sample', 5, hol(1), 'WD']];
const live = async eid => { play(eid, field); const d = await M.liveLeaderboard(eid); return { d, rows: d.flights.flatMap(f => f.rows) }; };
let L = await live(taught); ok(L.rows.every(x => x.net === null && x.netToPar === null && (x.pos === '' || x.pos === 'WD')) && L.d.fmtNote.order === 'none' && !L.d.official && L.rows.map(x => x.name[0]).join('') === 'ABCDEF', 'taught format: every score shows, nobody is ranked, no net, and it says why');
L = await live(ev(again) && (await add('Pine 2', '2-man Pinehurst (Chapman)', {}))); ok(L.rows.map(x => x.name[0] + x.pos).join(' ') === 'D1 BT2 CT2 A4 E FWD' && L.rows.every(x => x.netToPar === null) && L.d.fmtNote.order === 'gross', 'one-ball format: gross order, no net: ' + L.rows.map(x => x.name.split(' ')[0] + ' ' + (x.pos || '-')).join(', '));
L = await live(await add('Strokes', 'Stroke play', {})); ok(!L.d.fmtNote && L.rows[0].name === 'Al Sample' && L.rows[0].pos === 1 && L.rows.find(x => x.name === 'Cy Sample').netToPar === 4, 'stroke play: ranked by net, as before; a plus 2 gives strokes back');
L = await live(old); ok(!L.d.fmtNote && L.rows[0].pos === 1, 'an event from before is exactly as it was');
db.put('Events', [{ _id: 'mga1', organizationId: 'sterling-mga', title: 'MGA', format: 'Blue Monster Shuffle', status: 'open', startDate: new Date('2027-05-01T12:00:00Z'), gameSettings: { formatInfo: { name: 'Blue Monster Shuffle', scores: 'keep' } } }]); L = await live('mga1'); ok(!L.d.fmtNote && L.rows[0].pos === 1, 'a Sterling MGA event is never changed');

// ---- the real web, for information only
if (process.env.GITHUB_ACTIONS && process.env.GITHUB_REF_NAME !== 'main') for (const q of ['speed golf', 'foot golf', 'bunker bet', 'blue monster shuffle']) { const t = Date.now(); const x = await K.lookUp(q, (u, o) => globalThis.fetch(u, o)).catch(() => ({ state: 'down' })); console.log('info real look-up “' + q + '”: ' + x.state + ' in ' + ((Date.now() - t) / 1000).toFixed(1) + ' seconds' + (x.format ? ': ' + x.format.h.slice(0, 600) : '')); }
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
