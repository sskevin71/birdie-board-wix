// bbs-cardfmt (Dec 15 2026): printed scorecard layouts per format. Runs the block's script in Node (no browser):
// each format picks its layout, each layout draws its rows, Classic falls back to the old card.
// usage: node tests/local/cardfmt.mjs
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const js = fs.readFileSync(path.join(here, 'cardfmt-block.html'), 'utf8').match(/<script id="bbs-cardfmt">([\s\S]*?)<\/script>/)[1];
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
let lay = 'auto';
const ctx = { document: { getElementById: id => id === 'c_lay' ? { value: lay } : id === 'c_stats' ? { checked: true } : id === 'c_games' ? { value: '6' } : null } };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(js, ctx);
const W = ctx.window;
const pick = f => W.bbsCardLayoutOf({ format: f, teamSize: 1 });
ok(pick('3-Man Scramble') === 'scramble' && pick('Alternate shot') === 'scramble', 'scramble, alternate shot -> one team score');
// Kevin's board, Dec 17: the Pinehurst is a best ball, each player with his pops, no team handicap.
ok(pick('2-Man Modified Pinehurst') === 'bestball', 'Pinehurst -> best ball (each player and his pops)');
ok(pick('2-Man Shamble') === 'bestball' && pick('Two-man best ball · 36 holes') === 'bestball', 'shamble and best ball -> each player and the team');
ok(pick('Individual Stroke Play') === 'individual' && pick('Stableford') === 'stableford' && pick('5-Man Wolf') === 'wolf' && pick("Bill Henry's Rack") === 'games', 'individual, Stableford, wolf, rack');
ok(W.bbsCardLayoutOf({ format: '', teamSize: 2 }) === 'bestball' && W.bbsCardLayoutOf({ format: '' }) === 'individual', 'no format: team size decides');
const par = [4,5,3,4,3,5,4,3,5,4,4,4,3,5,3,4,5,4], si = [1,7,9,3,17,13,5,15,11,4,8,12,18,14,16,2,6,10];
const P = (n, h) => ({ name: n, handicap: h, tee: 'White', teeColor: '#fff', strokes: si.map(s => h < 0 ? (s > 18 + h ? -1 : 0) : (h >= s ? 1 : 0)) });
const ppl = [P('Squyres, Kevin', 16), P('Cadwell, Kris', 12), P('Willett, Mike', 20), P('Lashbrook, James', -2), P('Villarreal, Scott', 14)];
const D = (format, md) => ({ event: { title: 'Test Event', format, startDate: '2027-01-09T15:00:00Z', startTime: '0900', startType: 'shotgun', courseName: 'Sterling', minDrives: md || null }, holes: { par, si, outPar: 36, inPar: 36, totalPar: 72 }, logoUrl: 'https://example.com/logo.png' });
const card = (n, team) => ({ start: 'Starting hole 12A', flights: [3], players: ppl.slice(0, n), tees: [], teams: team ? [{ value: 12, text: '25% of 48' }] : [] });
const o = { w: 4.25, h: 11, fill: true, yards: false };
const rows = (h, cls) => (h.match(new RegExp('<tr class="' + cls + '"', 'g')) || []).length;
{ const hp = W.bbsCardFmt({ start: 'Starting hole 3A', startHole: '3A', flights: [1], players: ppl.slice(0, 2), tees: [], teams: [{ value: 9, text: '' }], team: 'Team 5' }, D('2-man Modified Pinehurst'), { w: 11, h: 4.25, fill: true, yards: false });
  ok(/data-layout="bestball"/.test(hp) && rows(hp, 'pl') >= 2 && /class="dot"/.test(hp) && !/Team handicap/.test(hp) && />Low gross</.test(hp) && />Low net</.test(hp) && !/best ball</.test(hp) && rows(hp, 'team') === 2, 'Pinehurst card: a score row with stroke dots for each player, then Low gross and Low net rows hole by hole, no team handicap'); }
let h = W.bbsCardFmt(card(1), D('Individual Stroke Play'), o);
ok(/data-layout="individual"/.test(h) && /Marker&#39;s score/.test(h) && /Putts/.test(h) && /Fairway hit/.test(h) && /Green in reg/.test(h), 'individual: score, Marker and stat rows');
ok(/Kevin Squyres/.test(h) && /Hcp 16 · White tees/.test(h) && /Hole 12A · 9:00 AM shotgun/.test(h) && /<img src="https:\/\/example.com\/logo.png"/.test(h), 'header: name first-last, handicap and tee, start, logo');
h = W.bbsCardFmt(card(3, true), D('3-Man Scramble', { count: 2, per: 18 }), o);
ok(rows(h, 'team') === 2 && /Team score/.test(h) && /Marker&#39;s score/.test(h) && !/class="dot"/.test(h), 'scramble: one Team score row (front and back), no player score rows or stroke dots');
ok(rows(h, 'pl drv') === 8 && /class="tick"/.test(h) && /Team handicap 12/.test(h) && /minimum 2 each/.test(h), 'scramble with minimum drives: a drive tick row for each player, team handicap shown');
// Kevin, Dec 17 (the club's Santa's Revenge cards): landscape scramble = a row per player for drive ticks, then Team, then Marker; big header.
h = W.bbsCardFmt(Object.assign(card(3, true), { label: 'Team 27 · Flight 3', tees: [{ title: 'White', color: '#fff', rating: 71.8, slope: 122 }] }), Object.assign(D('3-Man Scramble', { count: 4, per: 18 }), {}), { w: 11, h: 4.25, fill: true, yards: false });
ok(rows(h, 'pl drv') === 4 && /Team 27/.test(h) && h.indexOf('Team 27') < h.indexOf('Marker&#39;s score') && !/class="who"/.test(h) && /min 4/.test(h) && /Team handicap 12/.test(h), 'landscape scramble: team handicap on the Team row, a drive row per player slot (4 when the team size is not set), Team 27, then Marker, no separate names line');
ok(/Round: 1/.test(h) && /Date: 1\/9\/2027/.test(h) && /Starting Tee: #12A/.test(h) && /Starting Time: 9:00 AM shotgun/.test(h) && /Course Rating = 71.8 · Slope Rating = 122/.test(h), 'landscape header: Round | Date, Starting Tee | Starting Time, course and slope rating');
h = W.bbsCardFmt(card(3), Object.assign(D('3-Man Scramble', { count: 4, per: 18 }), {}), { w: 11, h: 4.25, fill: true, yards: false });
h = W.bbsCardFmt(card(3), (() => { const d = D('3-Man Scramble', { count: 4, per: 18 }); d.event.teamSize = 3; return d; })(), { w: 11, h: 4.25, fill: true, yards: false });
ok(rows(h, 'pl drv') === 3, '3-man scramble: three drive rows');
// Kevin, Dec 17: spare room on a landscape card becomes blank write-in rows; key and signatures on one line.
{ const d = D('2-man Modified Pinehurst'); d.event.teamSize = 2; const hb = W.bbsCardFmt(Object.assign(card(2), { startHole: '3A', team: 'Team 2' }), d, { w: 11, h: 4.25, fill: true, yards: false });
  const nb = (hb.match(/<tr class="xr blank"/g) || []).length;
  ok(nb >= 1 && nb <= 3 && /class="ft one"><span class="key">[^<]*<\/span><span>Marker&#39;s signature [_]+<\/span><span>Attest signature/.test(hb), '2-man card: ' + nb + ' blank write-in rows, key and both signatures on one line'); }
// Kevin, Dec 17: Flight up top on the left, no Flt under the names, no repeats on the right (event named for its format).
{ const d = D('2-man Modified Pinehurst'); d.event.title = '2-man Modified Pinehurst'; const hx = W.bbsCardFmt(Object.assign(card(2), { startHole: '3A', team: 'Team 2', tees: [{ title: 'White', color: '#fff', rating: 71.8, slope: 122, yards: par.map(() => 300), out: 2700, in: 2700, total: 5400 }] }), d, { w: 11, h: 4.25, fill: true, yards: true });
  ok(/Team 2 <i>\|<\/i> Flight 3/.test(hx) && !/Flt /.test(hx) && (hx.match(/2-man Modified Pinehurst/g) || []).length === 1 && (hx.match(/122/g) || []).length === 1, 'landscape header: Flight 3 on the left, no Flt under names, event name once, rating once'); }
// Kevin, Dec 17: starting tee, time and team on every card, tee-time groups included.
h = W.bbsCardFmt(Object.assign(card(3), { start: 'Tee time 08:10', startHole: '1', teeTime: '08:10', team: 'Team 4' }), D('3-Man Scramble'), { w: 11, h: 4.25, fill: true, yards: false });
ok(/Starting Tee: #1/.test(h) && /Starting Time: 8:10 AM/.test(h) && /Round: 1 <i>\|<\/i> Date: 1\/9\/2027 <i>\|<\/i> Team 4/.test(h) && />Team 4<\/span>/.test(h), 'tee-time card: Starting Tee #1, Starting Time, Team 4 in the header and on the team row');
h = W.bbsCardFmt(Object.assign(card(3), { start: 'Starting hole 15A', startHole: '15A', teeTime: '', team: 'Team 9' }), D('3-Man Scramble'), { w: 11, h: 4.25, fill: true, yards: false });
ok(/Starting Tee: #15A/.test(h) && /Starting Time: 9:00 AM shotgun/.test(h) && /Team 9/.test(h), 'shotgun card: Starting Tee #15A, shotgun time, team');
h = W.bbsCardFmt(card(3), D('3-Man Scramble'), o);
ok(!/drive<\/span>/.test(h), 'scramble without minimum drives: no drive rows');
h = W.bbsCardFmt(card(2, true), D('2-Man Shamble', { count: 3, per: 18 }), o);
ok(/Team best ball/.test(h) && /Drive used/.test(h) && rows(h, 'pl') >= 4, 'shamble: each player, Drive used, Team best ball');
h = W.bbsCardFmt(card(4), D('Stableford'), o);
ok((h.match(/>Points</g) || []).length === 8 && /<td class="sum end">/.test(h) && />Pts</.test(h), 'Stableford: a points row under each player, Pts column');
ok(/>Gross</.test(h) && />Net</.test(h), 'Stableford: Gross and Net boxes too');
h = W.bbsCardFmt(card(5), D('5-Man Wolf'), o);
ok(/>Wolf</.test(h) && /Partner \/ Lone/.test(h) && /<span class="pre">KS<\/span>/.test(h) && /<span class="pre">SV<\/span>/.test(h), 'wolf: 5 players, wolf rotation filled in, partner row');
h = W.bbsCardFmt(card(5), D("Bill Henry's Rack"), o);
ok((h.match(/data-game="g1g2"/g) || []).length === 2 && /Front 9<\/span> <span class="wf">game 1/.test(h) && /Back 9<\/span> <span class="wf">game 2/.test(h), 'rack: front 9 (game 1) and back 9 (game 2) share one line');
ok((h.match(/data-game="g3"/g) || []).length === 2 && (h.match(/data-game="g4"/g) || []).length === 2 && /One ball gross/.test(h) && /Par 3s/.test(h) && /td class=" off"/.test(h), 'rack: one ball gross, then par 3s with the other holes shaded');
ok((h.match(/class="lb">Game \d+/g) || []).length === 4 && /Game 5/.test(h) && /Game 6/.test(h), 'rack: games 5 and 6 when 6 games are chosen');
ok(/○/.test(h), 'plus handicap gives a stroke back (○)');
lay = 'classic'; ok(W.bbsCardFmt(card(4), D('3-Man Scramble'), o) === null, 'Classic: the old card draws');
lay = 'individual'; const ex = W.bbsCardExpand({ event: {}, cards: [card(4), card(2)] });
ok(ex && ex.length === 6 && ex.every(c => c.players.length === 1), 'individual: one card per player');
h = W.bbsCardFmt(card(4), D('Individual Stroke Play'), o);
ok(/>Gross<\/td>/.test(h) && />Net<\/td>/.test(h) && /<td class="g">/.test(h), 'every card: Gross and Net boxes; score boxes have the gross/net diagonal');
const hts = [...h.matchAll(/<tr class="pl" style="height:([\d.]+)pt"/g)].map(m => Number(m[1]));
ok(hts.length && Math.min(...hts) >= 18, 'score rows at least 18 pt tall (room for a 5/4): ' + hts.join(', '));
ok(/td\.g\{background:linear-gradient\(to bottom right,/.test(fs.readFileSync(path.join(here, 'cardfmt-block.html'), 'utf8')), 'gross/net line runs top right to bottom left');
for (const f of ['Individual Stroke Play', '3-Man Scramble', '2-Man Shamble']) { const x = W.bbsCardFmt(card(3, true), D(f), o); ok(/Marker&#39;s score/.test(x) && !/Scorer|>Marker</.test(x), f + ': the marker row and line say Marker\'s score'); }

// Kevin, Dec 16: landscape cards, 18 holes across, two a sheet on letter or legal
lay = 'auto';
for (const [w, nm] of [[11, 'letter'], [14, 'legal']]) {
  for (const [f, n, t] of [['Individual Stroke Play', 1], ['3-Man Scramble', 3, true], ['2-Man Shamble', 2, true], ['Stableford', 4], ['5-Man Wolf', 5], ["Bill Henry's Rack", 5]]) {
    const x = W.bbsCardFmt(card(n, t), D(f, /Scramble|Shamble/.test(f) ? { count: 2, per: 18 } : null), { w, h: 4.25, fill: true, yards: true });
    const tables = (x.match(/<table/g) || []).length, holes = (x.match(/<tr class="hole"[\s\S]*?<\/tr>/) || [''])[0];
    const fsz = Number((x.match(/font-size:([\d.]+)pt">/) || [0, 0])[1]);
    const hts = [...x.matchAll(/<tr class="(?:pl|team)" style="height:([\d.]+)pt"/g)].map(m => Number(m[1]));
    ok(tables === 1 && />18</.test(holes) && />Out</.test(holes) && />In</.test(holes) && / land"/.test(x) && fsz >= 6.5 && (!hts.length || Math.min(...hts) >= (/xr blank/.test(x) ? 2.2 : 2.6) * fsz - 0.1) && x.includes('data-layout="' + W.bbsCardLayoutOf({ format: f }) + '"'), nm + ' ' + w + ' × 4.25, ' + f + ': one row of 18 holes, type ' + fsz + ' pt, score rows ' + hts.join('/') + ' pt');
  }
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
