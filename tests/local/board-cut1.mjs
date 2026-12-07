// B128 (Dec 6 2026, run 1436): /board buttons whose words did not fit were cut off on a phone (bbs-cut1): their words now
// wrap inside the button (a single word too wide: the icon steps aside). Checks every tab and the sub-screens of
// board-heights.mjs at 360, 390 and 1280, and that a wrapped button still works.
// usage: node tests/local/board-cut1.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
// the sub-screen list of board-heights.mjs (read, not imported: importing it would run it)
const SUBS = eval(fs.readFileSync(path.join(here, 'board-heights.mjs'), 'utf8').match(/export const SUBS = (\[[\s\S]*?\]);/)[1]);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  const tabs = await page.evaluate(() => TABS.map(t => t[0]));
  const cut = [], marked = [];
  for (const t of [...tabs.map(k => `go('${k}')`), ...SUBS]) {
    await page.evaluate(x => { try { Promise.resolve(eval(x)).catch(() => 0) } catch (e) { } }, t).catch(() => 0);
    await page.waitForTimeout(1300);
    const r = await page.evaluate(() => ({
      cut: [...document.querySelectorAll('#app button, #app .btn')].filter(b => b.offsetHeight && !b.closest('summary') && /flex|grid/.test(getComputedStyle(b).display) && b.scrollWidth > b.clientWidth + 2).map(b => b.textContent.trim().slice(0, 24)),
      marked: [...document.querySelectorAll('#app [data-cut1]')].filter(b => b.offsetHeight).map(b => b.textContent.trim().slice(0, 24)) }));
    if (r.cut.length) cut.push(t + ': ' + r.cut.join(' / '));
    if (r.marked.length) marked.push(t + ': ' + r.marked.join(' / '));
    const dn = await page.$('#bb_dlg_no'); if (dn) await dn.click().catch(() => 0);
  }
  ok(!cut.length, w + ' no button has its words cut off ' + cut.join(' | '));
  // Since bbs-fd4 (run 1636) Download CSV sits beside 'Show all' and fits, so only Suggest flights is sure to need wrapping.
  if (w < 560) ok(marked.some(m => /Suggest flights/.test(m)), w + ' Suggest flights wraps (' + marked.length + ' screens with a wrapped button)');
  else ok(!marked.length, w + ' nothing needs wrapping on a desktop ' + marked.join(' | '));
  await page.evaluate(() => go('flights')); await page.waitForTimeout(1500);
  const before = await page.evaluate(() => document.getElementById('app').innerText.length);
  await page.evaluate(() => [...document.querySelectorAll('#app button')].find(b => /Suggest flights/.test(b.textContent)).click()); await page.waitForTimeout(1500);
  ok(await page.evaluate(b => document.getElementById('app').innerText.length > b + 50, before), w + ' Suggest flights still works (suggested flights drawn)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
