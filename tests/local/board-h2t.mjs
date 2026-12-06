// B128 (Dec 6 2026, run 1636): /board on a phone, a tab heading that only repeats the page bar's name is for screen readers
// only (block bbs-h2t). Today's heading (bbs-td1 looks after it), a heading with a control in it and every heading on a computer stay.
// usage: node tests/local/board-h2t.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  const tabs = await page.evaluate(() => TABS.map(t => t[0]));
  const shown = [], hidden = [], lost = [];
  for (const t of tabs) {
    await page.evaluate(x => { try { go(x) } catch (e) { } }, t); await page.waitForTimeout(1100);
    const r = await page.evaluate(() => { const h = document.querySelector('#app > h2'); if (!h) return null;
      return { vis: h.getBoundingClientRect().height > 2, text: h.textContent.trim(), mark: h.hasAttribute('data-h2t'), ctl: !!h.querySelector('button,a,input,select,textarea,label') }; });
    if (!r) continue;
    if (!r.text) lost.push(t);
    if (t === 'home') { if (r.mark) lost.push('Today heading marked (bbs-td1 decides it)'); continue; }
    if (r.vis) shown.push(t); else hidden.push(t);
    if (r.ctl && !r.vis) lost.push(t + ' heading with a control hidden');
  }
  if (w < 560) {
    for (const t of ['field', 'race', 'cards', 'scores', 'events', 'handicaps']) ok(hidden.includes(t), w + ' ' + t + ' heading kept for screen readers only');
  } else ok(!hidden.length, w + ' every heading shows on a computer ' + hidden.join(' '));
  ok(!lost.length, w + ' headings keep their words ' + lost.join(' '));
  if (w === 390) {
    for (const [t, max] of [['field', 1.61], ['race', 1.59], ['cards', 1.62], ['scores', 1.45]]) {
      await page.evaluate(x => go(x), t); await page.waitForTimeout(1300);
      const s = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
      ok(s <= max, '390 ' + t + ' ' + s.toFixed(2) + ' screens (at most ' + max + ')');
    }
    await page.evaluate(() => go('field')); await page.waitForTimeout(1300);
    ok(await page.evaluate(() => document.querySelector('#bbsMenuBtn .bbsCur').textContent.trim() === 'Field'), '390 the page bar still names the page');
  }
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
