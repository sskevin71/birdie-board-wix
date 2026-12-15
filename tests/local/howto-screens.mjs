// How-to videos (Kevin, Dec 15 2026): blocks bbs-howto (members, Sterling MGA home) and bbs-howtob (/board) with sample data.
// The HOW-TO VIDEOS tile beside MGA HOME (members, board members) and beside MGA ADMIN (/board), each screen, playing one with
// Next, and the members screen never asking for board videos.
// usage: node tests/local/howto-screens.mjs <members.html> <board.html> [screenshot dir]
import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
import { screenList, videosFor } from '../../src/backend/howToVideos.js';
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [,, memHtml, boardHtml, out] = process.argv;
if (out) fs.mkdirSync(out, { recursive: true });
const allReady = side => Object.fromEntries(videosFor(side).map(v => [v.key, {}]));
const L = { members: screenList('members', allReady('members')), board: screenList('board', allReady('board')) };
const memV = process.env.HOWTO_MEM_VIDEO || 'https://example.invalid/member.mp4', boardV = process.env.HOWTO_BOARD_VIDEO || 'https://example.invalid/board.mp4';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
async function stop(page, sel) { await page.waitForTimeout(1200); await page.evaluate((s) => { const v = document.querySelector(s); if (v) { try { v.pause(); v.currentTime = 2.5; } catch (e) {} } }, sel); await page.waitForTimeout(800); }
// ---- members
for (const [w, board] of [[390, false], [390, true], [1280, false]]) {
  const f = '/tmp/hv-mem-mocks.js';
  fs.writeFileSync(f, fs.readFileSync(path.join(repo, 'tests/local/mem-mocks.js'), 'utf8') + `
DASH.org.title = 'Sterling Country Club MGA';
MOCK.newsList = [{ title: 'Practice news', description: 'Sample text.', updatedAt: iso(-1) }];
MOCK.poy = { myId: 'm1', cutoff: 24, list: [] }; MOCK.clubMoneyMine = false; MOCK.myLinks = { board: ${board} };
MOCK.tournamentScores = { season: 'last12', rows: [], events: [] };
MOCK.howToVideos = ${JSON.stringify(L.members)};
MOCK.howToVideoLink = function (k) { return { key: k, url: ${JSON.stringify(memV)} }; };
`);
  const { browser, page, errs } = await open(memHtml, f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shHome #shVid', { timeout: 10000 }).catch(() => null); await page.waitForTimeout(1200);
  const tag = w + (board ? ' board member' : ' member');
  const s = await page.evaluate(() => { const r = document.querySelector('#shHome .sh-tiles'); return { tiles: r ? [...r.children].map(b => b.innerText.replace(/\s+/g, ' ').trim()) : [], side: document.documentElement.scrollWidth <= innerWidth + 1, row: r ? r.getBoundingClientRect().right : 0 }; });
  ok(s.tiles.length === (board ? 3 : 2) && /VIDEOS/.test(s.tiles[s.tiles.length - 1]), tag + ': tiles ' + JSON.stringify(s.tiles));
  ok(s.side, tag + ': no sideways scroll');
  if (out) await page.screenshot({ path: `${out}/mem-${w}${board ? '-board' : ''}-home.png` });
  await page.click('#shVid'); await page.waitForTimeout(1200);
  const t = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, n: document.querySelectorAll('#app .hv-v').length, side: document.documentElement.scrollWidth <= innerWidth + 1 }));
  ok(t.h === 'How-to Videos' && t.n === 6 && t.side, tag + ': screen with 6 videos ' + JSON.stringify(t));
  if (out) await page.screenshot({ path: `${out}/mem-${w}${board ? '-board' : ''}-list.png`, fullPage: true });
  await page.click('[data-hv="m-home"]'); await stop(page, '#hvVideo');
  const p = await page.evaluate(() => ({ src: (document.querySelector('#hvVideo') || {}).src || '', now: (document.querySelector('.hv-now') || {}).textContent, next: (document.querySelector('.hv-row2 [data-hv]') || {}).textContent }));
  ok(p.src === memV && /3\. Your MGA Home/.test(p.now) && /Next: Results and standings/.test(p.next), tag + ': plays with Next ' + JSON.stringify(p));
  await page.evaluate(() => scrollTo(0, 0)); if (out) await page.screenshot({ path: `${out}/mem-${w}${board ? '-board' : ''}-play.png` });
  ok(!errs.filter(e => !/Failed to load|play\(\)/.test(e)).length, tag + ': no page errors ' + JSON.stringify(errs));
  ok(!(await page.evaluate(() => window.__calls.some(c => /^boardHowTo/.test(c)))), tag + ': never asks for board videos');
  await browser.close();
}
// ---- board
for (const w of [390, 1280]) {
  const f = '/tmp/hv-board-mocks.js';
  fs.writeFileSync(f, fs.readFileSync(path.join(repo, 'tests/local/board-mocks.js'), 'utf8') + `
MOCK.boardHowTo = ${JSON.stringify(L.board)};
MOCK.boardHowToLink = function (k) { return { key: k, url: ${JSON.stringify(boardV)} }; };
`);
  const { browser, page, errs } = await open(boardHtml, f, w); page.setDefaultTimeout(8000);
  await page.evaluate(() => { if (S.org) S.org.title = 'Sterling Country Club MGA'; go('home'); }); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => { const row = document.getElementById('bbsNav2'); const v = document.getElementById('chVid'), m = document.getElementById('chMenuBtn'); const a = v && v.getBoundingClientRect(), b = m && m.getBoundingClientRect();
    const tiles = row ? [...row.querySelectorAll('.bbs-t')].filter(x => x.offsetWidth).map(x => x.innerText.replace(/\s+/g, ' ').trim()) : [];
    return { tiles, overlap: !!(a && b && a.right > b.left && a.bottom > b.top && a.top < b.bottom), side: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  ok(s.tiles.length === 3 && /VIDEOS/.test(s.tiles[2]) && !s.overlap && s.side, w + ' board: tile row ' + JSON.stringify(s));
  if (out) await page.screenshot({ path: `${out}/board-${w}-home.png` });
  await page.click('#chVid'); await page.waitForTimeout(1500);
  const t = await page.evaluate(() => ({ cur: S.cur, h: (document.querySelector('#app h2') || {}).textContent, parts: [...document.querySelectorAll('#app h3.hv-part')].map(x => x.textContent), n: document.querySelectorAll('#app .hv-v').length }));
  ok(t.cur === 'howto' && t.n === 20 && t.parts.join('|') === 'Set up a tournament|The week before|Tournament day|Board jobs', w + ' board: screen ' + JSON.stringify(t));
  if (out) await page.screenshot({ path: `${out}/board-${w}-list.png`, fullPage: true });
  await page.click('[data-hvb="b19-treasurer"]'); await stop(page, '#hvbVideo');
  const p = await page.evaluate(() => ({ now: (document.querySelector('.hv-now') || {}).textContent, next: (document.querySelector('.hv-row2 [data-hvb]') || {}).textContent }));
  ok(/19\. Treasurer/.test(p.now) && /Next: Food & beverage orders/.test(p.next), w + ' board: plays with Next ' + JSON.stringify(p));
  if (out) await page.screenshot({ path: `${out}/board-${w}-play.png` });
  ok(!errs.filter(e => !/Failed to load|play\(\)/.test(e)).length, w + ' board: no page errors ' + JSON.stringify(errs));
  await browser.close();
}
console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0);
