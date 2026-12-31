// The MGA Ryder Cup page with a finished cup: it shows the points on offer, says who gets none before posting, and what it saves gives the
// season points with the 2 for playing (Kevin, Dec 30 2026). Santa's Revenge shows no points. Phone and laptop, made-up players.
// usage: node tests/local/ryder-points-screens.mjs [folder for screenshots]     needs Playwright (harness.mjs)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const { open } = await import(process.env.HARNESS || './harness.mjs');
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), OUT = process.argv[2] || '', tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rypts-'));
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}'); fs.writeFileSync(path.join(tmp, 'p.js'), fs.readFileSync(path.join(root, 'src/backend/ryderPoints.js'), 'utf8').replace(/^import .*safeData';$/m, ''));
const { ryderRows, RYDER_STORE } = await import(pathToFileURL(path.join(tmp, 'p.js')).href);
const page0 = (f, q) => { const p = path.join(tmp, f + '.html'); fs.writeFileSync(p, JSON.parse(fs.readFileSync(path.join(root, 'src/public', f + '.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/)[1]).replace('"__BBS_Q__"', q)); return p; };
const N = [['Al', 'Ace'], ['Bo', 'Bogey'], ['Cy', 'Chip'], ['Di', 'Draw']], players = N.map(([first, last], i) => ({ id: 'p' + (i + 1), first, last, hcp: 10, addedAt: '2027-07-01T12:00:00Z' }));
const card = { holes: { A: Array(18).fill(3), B: Array(18).fill(6) } }, pair = { n: 1, A: ['p1', 'p2'], B: ['p3', 'p4'] };
const id = RYDER_STORE.split('/')[1], doc = { id, name: 'Sterling MGA Ryder Cup', short: 'MGA Ryder Cup', org: 'Sterling MGA', config: 'sterling', settings: {}, players, captains: { A: { captain: 'p1', co: 'p2' }, B: { captain: 'p3', co: 'p4' } }, toss: { winner: 'A', choice: 'pick', at: '2027-08-01T12:00:00Z' }, picks: [], pairings: { 1: [pair], 2: [pair] }, scores: {}, pay: {}, posted: null, status: 'playing' };
for (const r of [1, 2]) for (const k of [`r${r}m1`, `r${r}-m1`, `r${r}-1`, `${r}-1`]) doc.scores[k] = card;
const store = { [RYDER_STORE]: doc }; for (const [i, [first, last]] of N.slice(0, 3).entries()) store['portalMembers/' + i] = { first, last }; // Di Draw is not on the roster
const mocks = path.join(tmp, 'mocks.js'); fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8').replace('var STORE={};', 'var STORE=window.__store=' + JSON.stringify(store) + ';'));
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(page0('ryderApp', '{"cup":"mga"}'), mocks, w); await page.waitForTimeout(2500);
  await page.evaluate(() => window.__bbsOpen.ryder('sterling')); await page.waitForTimeout(900);
  const tap = t => page.evaluate(t => { const b = [...document.querySelectorAll('.rc [role=tab], .rc button')].find(x => x.getClientRects().length && x.textContent.trim().includes(t)); if (b) b.click(); return !!b; }, t);
  ok(await tap('Results'), `${w}: Results opens`); await page.waitForTimeout(500); const pts = await page.evaluate(() => [...document.querySelectorAll('.rc-tbl')].filter(x => /Points/.test(x.rows[0].textContent)).map(x => [...x.rows].slice(1).map(r => [...r.cells].map(c => c.textContent.trim()).join(' '))).flat()); // a phone folds the card, so read the table
  ok(pts.length === 4 && ['Ace', 'Bogey'].every(n => pts.some(x => x.includes(n) && / 8$/.test(x))) && ['Chip', 'Draw'].every(n => pts.some(x => x.includes(n) && / 3$/.test(x))), `${w}: the points on offer, 8 and 3, and no added 2: ${pts.join(' | ')}`);
  if (OUT) await page.screenshot({ path: path.join(OUT, `ryder-points-${w}.png`), fullPage: true });
  ok(await tap('Post final results'), `${w}: the board can post`); await page.waitForTimeout(700); const ask = await page.evaluate(() => (document.querySelector('.rc-ask') || {}).innerText || '');
  ok(/go on the season points list/.test(ask) && /so no points: Di Draw\./.test(ask), `${w}: it asks first, and names who gets none: ${ask.replace(/\s+/g, ' ').slice(0, 220)}`);
  await tap('Yes, post'); await page.waitForTimeout(700); const saved = await page.evaluate(p => window.__store[p], RYDER_STORE);
  ok(saved && saved.posted && Array.isArray(saved.posted.poy) && saved.posted.poy.length === 4 && saved.posted.per === 140, `${w}: posting saves the four lines and $140`);
  const o = ryderRows(saved.posted.poy, N.slice(0, 3).map(([firstName, lastName], i) => ({ _id: 'm' + i, firstName, lastName })), { _id: 'e', organizationId: 'sterling-mga', participationPoints: 2 }, saved.posted.per), by = n => o.rows.find(r => r.playerName.includes(n));
  ok(by('Ace').points === 10 && by('Bogey').points === 10 && by('Chip').points === 5 && by('Draw').points === 0 && o.missing.join() === 'Di Draw', `${w}: what it saved puts 10 and 5 on the season list, the 2 for playing in both`);
  ok(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) && !errs.length, `${w}: fits, no page errors ${errs.slice(0, 2).join(' | ')}`); await browser.close();
  const s = await open(page0('santaApp', '{}'), path.join(here, 'pe-mocks.js'), w); await s.page.waitForTimeout(2500); await s.page.evaluate(() => window.__bbsOpen && window.__bbsOpen.santa && window.__bbsOpen.santa()); await s.page.waitForTimeout(900); const st = await s.page.evaluate(() => [...document.querySelectorAll('.sr *')].filter(x => x.children.length === 0).map(x => x.textContent.trim()).filter(Boolean).join(' '));
  ok(/POY points No\b/.test(st) && !(await s.page.evaluate(() => [...document.querySelectorAll('[role=tab]')].some(x => /POY points/.test(x.textContent)))) && !s.errs.length, `${w}: Santa's Revenge says no Player of the Year points and has no points tab (${(st.match(/.{0,40}POY.{0,40}/g) || [st.slice(0, 200)]).join(' / ')}) ${s.errs.slice(0, 2).join(' | ')}`);
  if (OUT) await s.page.screenshot({ path: path.join(OUT, `santa-${w}.png`) }); await s.browser.close();
}
console.log(bad ? `FAIL (${bad})` : 'PASS'); process.exit(bad ? 1 : 0);
