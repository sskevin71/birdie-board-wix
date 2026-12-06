// B128 (Dec 6 2026, run 0636): /board Today while a draft / charge list / pro form is open: greeting, P&L notice, Find
// and the tile grid fold into one bar over the form; tap it to show them; with no form open Today is unchanged.
// usage: node tests/local/board-qf1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const was = { "qDraft('reminder')": 2.21, 'chargeForm()': 2.20, 'proForm()': 2.04 };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('home')); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => !document.querySelector('#qf1-bar,[data-qf1]') && document.querySelector('#app > div.qa').offsetHeight > 100), w + ' Today with no form: tiles show, no bar');
  for (const f of Object.keys(was)) {
    await page.evaluate(f); await page.waitForTimeout(1200);
    const s = await page.evaluate(() => ({ bar: !!document.getElementById('qf1-bar') && document.getElementById('qf1-bar').nextElementSibling === document.getElementById('qa'),
      tiles: document.querySelector('#app > div.qa').offsetHeight, hello: (document.querySelector('#app > .bb-hello') || { offsetHeight: 0 }).offsetHeight, pnl: (document.getElementById('bb_pnl_notice') || { offsetHeight: 0 }).offsetHeight, hasPnl: !!document.getElementById('bb_pnl_notice'),
      ev: document.getElementById('evSel').offsetHeight, form: document.getElementById('qa').offsetHeight, scr: document.documentElement.scrollHeight / innerHeight }));
    ok(s.bar && s.tiles === 0 && s.hello === 0 && s.ev > 0 && s.form > 200, w + ' ' + f + ': Today folds into a bar over the form; event drop-down stays');
    ok(s.hasPnl && s.pnl === 0, w + ' ' + f + ': the P&L notice folds too (run 1036 fix)');
    if (w < 560) ok(s.scr <= 1.6, w + ' ' + f + ' ' + s.scr.toFixed(2) + ' screens (was ' + was[f] + ')');
  }
  await page.click('#qf1-bar'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelector('#app > div.qa').offsetHeight > 100 && document.getElementById('qf1-bar').getAttribute('aria-expanded') === 'true'), w + ' tap the bar: tiles and Find show');
  await page.evaluate(() => { const b = [...document.querySelectorAll('#app > div.qa button')].find(x => /reminder/i.test(x.textContent)); b && b.click(); }); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => document.getElementById('qa').offsetHeight > 200), w + ' a tile still opens its form');
  await page.click('#qf1-bar'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelector('#app > div.qa').offsetHeight === 0), w + ' tap again: folded');
  await page.evaluate(() => { document.getElementById('qa').innerHTML = ''; }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !document.querySelector('#qf1-bar,[data-qf1]') && document.querySelector('#app > div.qa').offsetHeight > 100), w + ' form closed: Today is back as it was');
  await page.evaluate(() => chargeForm()); await page.waitForTimeout(1000);
  await page.evaluate(() => go('field')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !document.querySelector('#qf1-bar,[data-qf1]')), w + ' another tab: nothing left over');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
