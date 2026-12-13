// Kevin, Dec 13 2026: /board Today, the picked event's options on its card. Block bbs-evact (evact-block.html, apply name evact, then btn-apply.mjs).
// usage: node tests/local/board-evact.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.waitForTimeout(1800);
  const row = () => page.evaluate(() => { const b = [...document.querySelectorAll('#app .card .evact .btn')]; return { n: document.querySelectorAll('#app .evact').length, labels: b.map(x => x.textContent.replace(/\s+/g, ' ').trim()).join('|'), low: b.filter(x => x.offsetHeight < 44 || parseFloat(getComputedStyle(x).fontSize) < 16).length, clip: b.filter(x => x.scrollWidth > x.clientWidth + 1).length, side: document.documentElement.scrollWidth <= innerWidth }; });
  let r = await row();
  ok(r.n === 1 && /Edit event\|Minutes\|Current results/.test(r.labels), w + ' the picked event\'s card has Edit event, Minutes, Current results: ' + r.labels);
  ok(!r.low && !r.clip && r.side, w + ' 44 px and 16 px or more, nothing cut off, no sideways scroll');
  // pick another event: the options follow it
  const second = await page.evaluate(() => { const s = document.getElementById('evSel'); s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); return { id: s.value, title: S.events.find(e => e._id === s.value).title }; });
  await page.waitForTimeout(2000); r = await row();
  ok(r.n === 1 && await page.evaluate(id => S.ev === id, second.id), w + ' after picking another event the row is there once');
  await page.click('#app .evact .btn:nth-child(1)'); await page.waitForTimeout(2500);
  ok(await page.evaluate(t => S.cur === 'events' && [...document.querySelectorAll('#app h2')].some(h => /Edit event/.test(h.textContent)) && [...document.querySelectorAll('#app input')].some(i => i.value === t), second.title), w + ' Edit event opens the edit form of the picked event (' + second.title + ')');
  await page.evaluate(() => go('home')); await page.waitForTimeout(1800);
  await page.click('#app .evact .btn:nth-child(2)'); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => S.cur === 'evmin'), w + ' Minutes opens the event\'s meeting page');
  await page.evaluate(() => go('home')); await page.waitForTimeout(1800);
  await page.click('#app .evact .btn:nth-child(3)'); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => S.cur === 'curres'), w + ' Current results opens the results screen');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
