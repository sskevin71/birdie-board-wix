// The practice event on the real signed-in screens (Kevin, Dec 29 2026, before Jan 9): two people have /board open and type a 2-Man Modified
// Pinehurst by hand, two phones score a group hole by hole on /scorecards, then Publish is tapped twice. The pages talk to the site's real
// server code over an in-memory store, the way src/pages/Board and src/pages/Scorecards pass calls on. Made-up players; nothing live.
// The best-ball gross and net are worked out here from the cards and compared with what the screens show.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/practice-screens.mjs <board.html> <capture.html> [picture folder]
import path from 'node:path'; import { createRequire } from 'node:module';
import { db, jitter, conditions } from './wixsim/store.mjs';
import { club, event, as, who, checker, card, HCP, SI, PAR } from './wixsim/mga-sample.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), [boardFile, capFile, shots] = process.argv.slice(2);
console.warn = console.error = () => {};
const { ok, done } = checker('practice event on the real screens'), B = await import('../../src/backend/board.web.js'), M = await import('../../src/backend/mga.web.js');
const strokes = (h, i) => (h >= 0 ? Math.floor(h / 18) + (SI[i] <= h % 18 ? 1 : 0) : SI[i] > 18 + h ? -1 : 0), sum = a => a.reduce((x, y) => x + y, 0);
const pair = (a, ha, b, hb) => ({ gross: sum(a.map((v, i) => Math.min(v, b[i]))), net: sum(a.map((v, i) => Math.min(v - strokes(ha, i), b[i] - strokes(hb, i)))) });
club(); conditions('throw'); const ev = event('pinehurst', { scored: false, flights: 2, ev: { title: 'Sample 2-Man Modified Pinehurst', season: 2027, startDate: new Date('2027-01-09T15:00:00Z'), entryFee: 50, details: { skins: 'gross', skinsBuyIn: 20 } } });
db.put('Entries', db.all('Entries').map(e => { const i = Number(e.memberId.slice(1)) - 1; return { ...e, teeTime: ['8:30 AM', '8:40 AM', '8:50 AM', '9:00 AM', '9:10 AM', '9:20 AM'][Math.floor(i / 4)] }; })); jitter(4);
const E = i => db.get('Entries', ev._id + '-e' + (i + 1)), browser = await chromium.launch(), errs = [];
async function open(file, mod, p, init, width = 390) {
  const page = await browser.newPage({ viewport: { width, height: 844 } }); page.setDefaultTimeout(9000); page.on('pageerror', e => errs.push(String(e.message)));
  await page.exposeFunction('__srv', async (fn, args) => { try { if (typeof mod[fn] !== 'function') return { ok: false, error: 'no such call ' + fn }; const d = await as(p, () => mod[fn](...args)); return d && d.say ? { ok: false, error: String(d.say) } : { ok: true, data: JSON.stringify(d === undefined ? null : d) }; } catch (e) { return { ok: false, error: String((e && e.message) || e) }; } });
  await page.addInitScript(init => { addEventListener('message', async e => { const m = e.data || {}; if (m.type === 'ready') init.forEach(x => postMessage(x, '*')); if (m.type === 'call') { const r = await window.__srv(m.fn, m.args || []); postMessage({ bb: 1, type: 'result', id: m.id, ok: r.ok, error: r.error, data: r.ok ? JSON.parse(r.data) : null }, '*'); } }); }, init);
  await page.goto('file://' + path.resolve(file)); await page.waitForTimeout(1800); return page; }
const pic = (p, n, o) => (shots ? p.screenshot({ path: path.join(shots, n + '.png'), ...(o || {}) }) : null);
const noName = p => p.evaluate(() => ![...document.querySelectorAll('header,.top,.bbsclub')].some(x => x.offsetParent && [...x.querySelectorAll('*')].some(y => !y.children.length && y.offsetParent && getComputedStyle(y).visibility !== 'hidden' && /Birdie Board|A Higher Game/i.test(y.textContent))));

// 1. two people with the same /board screen open, each typing the paper cards of three teams
const bInit = [{ bb: 1, type: 'init', loggedIn: true, base: 'https://example.invalid' }], k = await open(boardFile, B, who.board1, bInit), l = await open(boardFile, B, who.board2, bInit);
const scores = async p => { await p.evaluate(id => { S.ev = id; return go('scores'); }, ev._id); await p.waitForSelector('[data-g]'); await p.waitForTimeout(600); };
await scores(k); await scores(l);
const C = i => card(i, 5), want = i => pair(C(i), HCP(i), C(i + 1), HCP(i + 1)), type = async (p, i) => { await p.fill(`[data-g="${E(i)._id}"]`, String(want(i).gross)); await p.fill(`[data-n="${E(i)._id}"]`, String(want(i).net)); };
ok(await k.evaluate(() => /best-ball gross and best-ball net/.test(document.querySelector('#app').innerText)), 'the Scores screen says to type the best-ball gross and the best-ball net');
for (const i of [0, 2, 4]) await type(k, i); for (const i of [6, 8, 10]) await type(l, i);
await Promise.all([k.evaluate(() => saveScores()), l.evaluate(() => saveScores())]); await k.waitForTimeout(500); await scores(k); await scores(l);
const shown = (p, i) => p.evaluate(id => [document.querySelector(`[data-g="${id}"]`).value, document.querySelector(`[data-n="${id}"]`).value].map(v => (v === '' ? null : Number(v))), E(i)._id), row = i => db.all('Scores').find(s => s.teamId === E(i).teamId);
let off = []; for (const i of [0, 2, 4, 6, 8, 10]) { const a = await shown(k, i), b = await shown(l, i), w = want(i), r = row(i) || {}; if (String(a) !== String([w.gross, w.net]) || String(b) !== String(a) || r.gross !== w.gross || r.net !== w.net) off.push(i + ': ' + a + ' / ' + b + ' want ' + [w.gross, w.net]); }
ok(!off.length, 'both tap Save at the same moment: all 6 teams are in, and both screens show the same gross and net ' + off.join('; '));
ok(await k.evaluate(id => document.querySelector(`[data-g="${id}"]`).closest('tr').textContent.includes('+2 / 3'), E(0)._id), 'each partner\'s own handicap is shown, the plus 2 as +2'); ok(await k.evaluate(id => ['Gross', 'Net'].every(t => [...document.querySelector(`[data-g="${id}"]`).closest('td').querySelectorAll('.on-lab')].some(x => x.textContent === t && x.offsetParent)), E(0)._id), 'filled boxes still say which is gross and which is net');
await k.evaluate(id => document.querySelector(`[data-g="${id}"]`).closest('table').scrollIntoView({ block: 'start' }), E(0)._id);  await k.waitForTimeout(300); await pic(k, 'practice-board-scores-390');
// both change the same team: the second is shown both
await k.fill(`[data-n="${E(0)._id}"]`, String(want(0).net + 1)); await l.fill(`[data-n="${E(0)._id}"]`, String(want(0).net + 3)); await k.evaluate(() => saveScores()); await k.waitForTimeout(400);
const saving = l.evaluate(() => saveScores()); await l.waitForSelector('#bbsClash'); const t = await l.evaluate(() => document.getElementById('bbsClash').innerText); ok(/Net/.test(t) && t.includes(String(want(0).net + 1)) && t.includes(String(want(0).net + 3)), 'two different nets typed for one team: both are shown'); await pic(l, 'practice-board-clash-390');
await l.click('#bbsClash [data-w="mine"]'); await l.click('#bbsClash .cl-go'); await saving; ok(row(0).net === want(0).net + 3, 'the picked one is saved'); await scores(k); await type(k, 0); await k.evaluate(() => saveScores()); ok(row(0).net === want(0).net && row(0).gross === want(0).gross, 'and the right one can be typed back in');

// 2. two phones, one group, hole by hole
const cInit = [{ type: 'init', eventId: ev._id, loggedIn: true, view: '', base: 'https://example.invalid' }, { type: 'bbs-brand', brand: { id: 'sterling-mga', title: 'Sterling MGA' } }];
const a = await open(capFile, M, who.board1, cInit), b = await open(capFile, M, who.board2, cInit), G = [12, 13, 14, 15];
ok(await noName(a), 'no Birdie Board Solutions name at the top of the MGA scoring screen');
for (const p of [a, b]) { for (let i = 0; i < 12; i++) { await p.click('#tHoles'); try { await p.waitForSelector('#bbsHH [data-g]', { timeout: 1500 }); break; } catch (e) { /* still loading: tap again */ } } await p.waitForTimeout(300); const g = await p.evaluate(names => { const x = [...document.querySelectorAll('#bbsHH [data-g]')].find(x => names.every(n => x.innerText.includes(n))); if (x) x.click(); return x ? x.dataset.g : [...document.querySelectorAll('#bbsHH [data-g]')].map(x => x.innerText).join(' | ').slice(0, 300); }, G.map(i => E(i).playerName.split(',')[0])); if (isNaN(Number(g))) ok(false, 'the group is on the list: ' + g); await p.waitForTimeout(900); }
const H = {}; G.forEach((i, r) => { H[i] = PAR.map((v, h) => v + ((r + h) % 3 === 0 ? 1 : 0) - ((r * 5 + h) % 11 === 0 ? 1 : 0)); });
const tap = async (p, r, v, hole) => { for (let n = 0; n < 12; n++) { const now = await p.evaluate(r => { const x = [...document.querySelectorAll('#bbsHH .hhval')][r]; return x ? x.textContent.trim() : 'gone'; }, r); if (now === String(v)) return; const up = now === '–' || now === '' || Number(now) < v; await p.click(`#bbsHH [data-sc="${up ? 1 : -1}"][data-r="${r}"]`); await p.waitForTimeout(15); } throw new Error('could not set ' + v + ' on hole ' + hole); };
const save = async p => { await p.click('#hhSave'); await p.waitForTimeout(80); if (await p.$('#hhWY')) await p.click('#hhWY'); }, at = p => p.evaluate(() => (document.querySelector('#bbsHH .hhhole b') || {}).textContent || '');
const goTo = async (p, h) => { for (let n = 0; n < 40 && (await at(p)) !== 'Hole ' + h; n++) { const c = Number((await at(p)).replace(/\D/g, '')); await p.click(c > h ? '#hhPrev' : '#hhNext').catch(() => {}); await p.waitForTimeout(60); } };
const settled = async p => { await p.waitForFunction(() => { const s = document.getElementById('hhSave'); return !document.getElementById('bbsClash') && s && !s.disabled; }); await p.waitForTimeout(60); };
await goTo(a, 1); await goTo(b, 1);
// hole 1: the two phones disagree about one player
await tap(a, 0, H[12][0], 1); await tap(a, 1, H[13][0], 1); await tap(b, 0, H[12][0] + 1, 1); await tap(b, 2, H[14][0], 1); await tap(b, 3, H[15][0], 1); await Promise.all([save(a), save(b)]); await a.waitForTimeout(700);
const ask = (await a.$('#bbsClash')) ? a : b, txt = await ask.evaluate(() => (document.getElementById('bbsClash') || {}).innerText || ''); ok(/Two different scores/.test(txt) && /Hole 1\b/.test(txt), 'hole 1, two scores for one player from two phones at once: one phone is asked which is right'); await pic(ask, 'practice-phone-clash-390');
if (txt) { await ask.click(`#bbsClash [data-w="${ask === a ? 'mine' : 'theirs'}"]`); await ask.click('#bbsClash .cl-go'); } await ask.waitForTimeout(500); ok(G.every(i => (E(i).holeScores || [])[0] === H[i][0]), 'the picked score is saved, and the other three players too');
for (let h = 2; h <= 18; h++) { await Promise.all([[a, 0], [b, 2]].map(async ([p, r]) => { await goTo(p, h); await tap(p, r, H[G[r]][h - 1], h); await tap(p, r + 1, H[G[r + 1]][h - 1], h); })); if (h === 9) await pic(a, 'practice-phone-hole-390'); await Promise.all([save(a), save(b)]); await Promise.all([settled(a), settled(b)]).catch(() => {}); }
await a.waitForTimeout(600); ok(G.every(i => JSON.stringify(E(i).holeScores) === JSON.stringify(H[i])), 'both phones save every hole at the same moment, 18 holes: all 72 scores of the four players are there');
const w1 = pair(H[12], HCP(12), H[13], HCP(13)), w2 = pair(H[14], HCP(14), H[15], HCP(15)); await scores(k); const s1 = await shown(k, 12), s2 = await shown(k, 14);
ok(String([s1, s2]) === String([[w1.gross, w1.net], [w2.gross, w2.net]]), 'the board\'s screen has both pairs\' best-ball gross and net from the phones: ' + s1.join('/') + ' and ' + s2.join('/') + ', worked out here ' + [w1.gross, w1.net].join('/') + ' and ' + [w2.gross, w2.net].join('/'));

// 3. the rest typed in, then Publish, twice
await k.click('#app .bd1-more'); await k.waitForTimeout(400); for (const i of [16, 18, 20, 22]) await type(k, i); await k.evaluate(() => saveScores()); await k.waitForTimeout(300); await k.evaluate(() => preview()); await k.waitForSelector('#pv .card'); ok(await k.evaluate(() => { const c = [...document.querySelectorAll('#pv > .card')]; return c.length === 2 && c.every(x => /Balanced/.test(x.innerText)); }), 'the results preview balances in both flights'); await pic(k, 'practice-preview-390', { fullPage: false });
const publish = async () => { const p = k.evaluate(() => publishNow()); await k.click('#bb_dlg_ok'); await p; return k.evaluate(() => document.getElementById('msg').innerText); };
const rows = () => db.all('Results').filter(r => r.eventId === ev._id), sig = () => JSON.stringify(rows().map(r => [r.memberId, r.gross, r.net, r.placeText, r.points, r.prize]).sort()), m1 = await publish(), r1 = sig(), m2 = await publish();
ok(/Results published/.test(m1) && /Results published/.test(m2) && rows().length === 24 && sig() === r1, 'Publish tapped twice on the screen: 24 lines, the same both times (' + m1.trim() + ')');
ok([...Array(12).keys()].map(x => x * 2).every(i => { const w = i === 12 ? w1 : i === 14 ? w2 : want(i), r = rows().find(x => x.memberId === 'm' + (i + 1)); return r && r.gross === w.gross && r.net === w.net; }), 'every pair\'s published gross and net matches the cards');
ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | ')); await browser.close(); done();
