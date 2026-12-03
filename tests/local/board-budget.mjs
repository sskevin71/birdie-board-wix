// Checks the bbs-budget block (Treasurer: budget and planned expenses) with sample data.
// usage: node tests/local/board-budget.mjs <board.html> <mocks.js>
import { open } from './harness.mjs';
const [,, html, mocks] = process.argv;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(html, mocks, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(3000);
  await page.evaluate(() => window.go('treasurer'));
  await page.waitForTimeout(2200);
  const s = await page.evaluate(() => ({ card: !!document.getElementById('bgCard'), bars: [...document.querySelectorAll('#bgCard .bg-bar')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), tiles: document.querySelectorAll('.tr-tile').length, side: document.documentElement.scrollWidth <= innerWidth }));
  console.log('    ', JSON.stringify(s));
  ok(s.card && s.tiles >= 3, w + ' Treasurer page keeps its tiles and has the Budget card');
  ok(s.bars.length === 2 && /December 2026 planned expenses.*plan.*\$3,620\.00/.test(s.bars[0]) && /2027 budget.*draft budget.*\$16,740\.00/.test(s.bars[1]), w + ' one bar per plan and budget with its end figure');
  if (await page.evaluate(() => document.getElementById('bgCard').classList.contains('bbs-cx-shut'))) { await page.click('#bgCard h3'); await page.waitForTimeout(400); } // bbs-compact shuts titled cards on this screen: tap the title first
  await page.click('#bgCard .bg-bar'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /Listed as outgoing/.test(document.querySelector('#bgCard .bg-sec').textContent) && /Beginning balance/.test(document.querySelector('#bgCard .bg-sec').textContent)), w + ' plan opens: lines, running balance and the note on the odd line');
  await page.click('[data-bg-edit]'); await page.waitForTimeout(300);
  await page.locator('#bgCard .bg-ed .r [data-bg-a]').first().fill('(1700)');
  await page.click('[data-bg-save]'); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => window.__bgSaved && window.__bgSaved.type === 'plan' && window.__bgSaved.period === '2026-12' && window.__bgSaved.lines.length === 2 && window.__bgSaved.lines[0].amount === '(1700)' && window.__bgSaved.lines[1].flag !== ''), w + ' Change the lines: saves every line with its note flag');
  ok(s.side && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  await page.screenshot({ path: '/tmp/w/budget-' + w + '.png', fullPage: true });
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 300));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
