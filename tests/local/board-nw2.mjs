// Kevin, Dec 13 2026: /board Post news did nothing. Block bbs-nw2 (nw2-block.html, apply name nw2, then btn-apply.mjs).
// usage: node tests/local/board-nw2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.waitForTimeout(1500);
  ok(await page.evaluate(() => { const t = document.getElementById('nw2Tile'); return !!t && /Post news/.test(t.textContent); }), w + ' Today has a Post news tile');
  ok(await page.evaluate(() => { const l = [...document.querySelectorAll('#app .qa > .btn.big')].map(b => b.textContent.replace(/\s+/g, ' ').trim()); const f = l.slice(0, 8).join('|'), r = l.slice(8).join('|'); return l.length === 15 && /Post news/.test(l[1]) && /Sign-up stats/.test(l[3]) && !/his handicap|pairings to the pro/.test(f) && /his handicap/.test(r) && /pairings to the pro/.test(r); }), w + ' Post news and Sign-up stats are in the first 8 tiles; the handicap and pairings-to-the-pro tiles are after them (Kevin, Dec 13)');
  if (w < 700) { ok(await page.evaluate(() => /More \(7\)/.test(document.querySelector('#app .qa .td1-more').textContent)), w + ' on a phone it is counted in More (7)'); await page.click('#app .qa .td1-more'); await page.waitForTimeout(200); }
  ok(await page.evaluate(() => document.getElementById('nw2Tile').getBoundingClientRect().height >= 44), w + ' the tile is 44 px or taller');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' Today: no sideways scroll');
  await page.click('#nw2Tile'); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => S.cur === 'news' && !!document.querySelector('#nw1Post[open] #n_t') && document.activeElement && document.activeElement.id === 'n_t'), w + ' the tile opens the news form with the cursor in Headline');
  ok(await page.evaluate(() => { const b = document.querySelector('#app button[onclick="postNews()"]'); return b && b.textContent === 'Post news'; }), w + ' the button says Post news');
  ok(await page.evaluate(() => /Sample welcome headline/.test((document.getElementById('nw2List') || {}).textContent || '')), w + ' the list of what members see is under the form');
  // no headline: told in words
  await page.click('#app button[onclick="postNews()"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /headline first/i.test(document.querySelector('#msg .msg.err')?.textContent || '')), w + ' no headline: says so');
  // the server refuses: told in words (before Dec 13 nothing showed)
  await page.evaluate(() => { window.__nw = { mode: 'fail' }; const c0 = window.call; window.call = function (fn, ...a) { if (fn === 'boardPostNews') { if (window.__nw.mode === 'fail') return Promise.reject(new Error('Sample refusal.')); window.__nw.sent = a[0]; window.__newsRows = [{ _id: 'n2', title: a[0].title, description: a[0].description, updatedAt: '2026-12-13T15:00:00.000Z', featured: false, topHeadline: true }, { _id: 'welcome', title: 'Sample welcome headline', description: '', updatedAt: '2026-11-10T19:01:09.990Z', featured: true, topHeadline: true }]; return Promise.resolve({ _id: 'n2' }); } return c0.apply(this, [fn, ...a]); }; });
  await page.fill('#n_t', 'Sample headline'); await page.fill('#n_d', 'Sample words');
  await page.click('#app button[onclick="postNews()"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => /NOT posted.*Sample refusal/.test(document.querySelector('#msg .msg.err')?.textContent || '') && document.getElementById('n_t').value === 'Sample headline'), w + ' a refused post says why and keeps what was typed');
  await page.evaluate(() => { window.__nw.mode = 'ok'; });
  await page.click('#app button[onclick="postNews()"]'); await page.waitForTimeout(900);
  ok(await page.evaluate(() => { const x = window.__nw.sent; return x && x.title === 'Sample headline' && x.description === 'Sample words' && x.topHeadline === true && x.featured === false; }), w + ' Post news sends the headline, words and tick boxes');
  ok(await page.evaluate(() => /Posted/.test(document.querySelector('#msg .msg.ok')?.textContent || '') && document.getElementById('n_t').value === '' && document.getElementById('n_d').value === ''), w + ' after posting: Posted message, boxes emptied');
  ok(await page.evaluate(() => { const r = document.querySelectorAll('#nw2List .nw2-r'); return r.length === 2 && /Sample headline/.test(r[0].textContent); }), w + ' the new item is first in the members\' list');
  ok(await page.evaluate(() => document.querySelectorAll('#nw2List').length === 1 && document.querySelectorAll('#nw2Tile').length === 0), w + ' one list, no tile on the News page');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' News: no sideways scroll');
  ok(await page.evaluate(() => [...document.querySelectorAll('#nw2List *')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)), w + ' nothing under 16 px in the list');
  await page.evaluate(() => go('home')); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => document.querySelectorAll('#nw2Tile').length === 1), w + ' back on Today: one Post news tile');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
