// Checks the bbs-ly1 block: each draft event on /board shows last year's same event (list line and the card on the edit screen).
// usage: node tests/local/board-lastyear.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => { go('events') }); await page.waitForTimeout(1500);
  const ln = await page.evaluate(() => [...document.querySelectorAll('#app .evcard')].map(c => [c.dataset.id, (c.querySelector('.ly1-ln') || {}).textContent || '']).filter(x => x[1]));
  ok(ln.length === 2 && ln[0][0] === 'ev2' && /^2026: Sat, Mar 14 – Sun, Mar 15 · 99 played · limit 124 · Stroke play \(2 days\)$/.test(ln[0][1]), w + ' list: a draft with a match shows last year (date, field, format; no fee because none is on file): ' + (ln[0] || [])[1]);
  ok(ln[1] && ln[1][0] === 'ev3' && /88 entered · \$40$/.test(ln[1][1]), w + ' list: entered count and fee when they are on file: ' + (ln[1] || [])[1]);
  ok(await page.evaluate(() => document.querySelectorAll('#app .evcard').length === document.querySelectorAll('#app .em-evbtn').length && document.documentElement.scrollWidth <= innerWidth + 1), w + ' list: the Meeting minutes button is still under every card, no sideways scroll');
  await page.evaluate(() => { go('events', 'ev2') }); await page.waitForTimeout(2200);
  const t = await page.evaluate(() => { const c = document.getElementById('ly1Card'); return c ? [...c.querySelectorAll('tr')].map(r => [...r.children].map(x => x.textContent.trim()).join(' | ')) : null; });
  ok(t && t.length === 5 && /^Entry fee \| blank \| not on file$/.test(t[3]) && /^Field size \| limit 48 \| 99 played · limit 124$/.test(t[2]) && /2026: Sample Event 3/.test(t[0]), w + ' edit screen: card with Date, Field size, Entry fee, Format; a fee that is blank stays blank: ' + (t || []).join(' / '));
  ok(await page.evaluate(() => !!document.getElementById('f_title') && document.querySelectorAll('#ly1Card').length === 1 && document.documentElement.scrollWidth <= innerWidth + 1), w + ' edit screen: the form is still there, one card, no sideways scroll');
  ok(await page.evaluate(() => (document.getElementById('f_entryFee') || {}).value === ''), w + ' edit screen: the entry fee box is not filled in');
  await page.evaluate(() => { go('events', 'ev4') }); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => /No event with this name is in the 2026 list/.test((document.getElementById('ly1Card') || {}).textContent || '')), w + ' edit screen: a draft with no match says so');
  await page.evaluate(() => { go('events', 'ev0') }); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => !document.getElementById('ly1Card')), w + ' edit screen: an open event has no card');
  const n = await page.evaluate(() => window.__calls.filter(c => c === 'boardLastYear').length);
  ok(n === 1, w + ' boardLastYear asked once (' + n + ')');
  await page.waitForTimeout(2500);
  ok(await page.evaluate(() => window.__calls.length) < 80, w + ' no redraw loop');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board last year');
process.exit(bad ? 1 : 0);
