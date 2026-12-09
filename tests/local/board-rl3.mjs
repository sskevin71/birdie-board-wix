// B128 (Dec 6 2026, run 1436): /board Board & roles: 'Show all N' and 'Save roles' share a row; on a phone the intro's
// second note shows once the first line is tapped open; from 561 px the officers table fits its card (Remove is its icon).
// usage: node tests/local/board-rl3.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('roles')); await page.waitForTimeout(3000);
  const s = await page.evaluate(() => {
    const t = document.getElementById('rl'), c = t.closest('.card'), m = c.querySelector(':scope > .bd1-more'), sv = [...c.querySelectorAll('button')].find(b => /Save roles/.test(b.textContent));
    const rm = [...t.querySelectorAll('td:last-child > .btn[title="Remove"]')].filter(b => b.offsetHeight);
    const em = [...t.querySelectorAll('td:first-child > .muted')].filter(d => /@/.test(d.textContent) && d.offsetHeight);
    const n2 = document.querySelector('#app > .card.rl1 > p.bd1-n');
    return { m: !!m, mTxt: m && m.textContent.trim(), row: m && sv && Math.abs(m.getBoundingClientRect().top - sv.getBoundingClientRect().top) < 12,
      fitB: [m, sv].every(b => b && b.scrollWidth <= b.clientWidth + 1 && b.offsetHeight <= 60), tw: t.scrollWidth, cw: c.clientWidth,
      rm: rm.length, rmOk: rm.every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44 && /Remove/.test(b.textContent) && b.querySelector('.bb-ic') && b.querySelector('.bb-ic').offsetWidth >= 20),
      em: em.length, emOne: em.every(d => d.offsetHeight <= 26), n2: n2 ? n2.offsetHeight : -1,
      scr: document.documentElement.scrollHeight / innerHeight };
  });
  ok(s.m && /Show all 12/.test(s.mTxt), w + ' Show all 12 is there');
  ok(s.row, w + ' Show all and Save roles on one row');
  ok(s.fitB, w + ' both buttons one line, words not cut');
  if (w < 560) {
    ok(s.scr <= 1.5, '390 Board & roles ' + s.scr.toFixed(2) + ' screens (was 1.59)');
    ok(s.n2 === 0, '390 second intro note hidden until the first line is tapped');
    await page.evaluate(() => document.querySelector('#app > .card.rl1 > p:not(.bd1-n)').click()); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.querySelector('#app > .card.rl1 > p.bd1-n').offsetHeight > 0), '390 tap the intro: the second note shows');
    await page.evaluate(() => document.querySelector('#app > .card.rl1 > p:not(.bd1-n)').click()); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.querySelector('#app > .card.rl1 > p.bd1-n').offsetHeight === 0), '390 tap again: it hides');
  } else {
    ok(s.scr <= 1.9 /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words; area headings stand on their side (bbs-nofine-b) */, '1280 Board & roles ' + s.scr.toFixed(2) + ' screens (was 1.93)');
    ok(s.tw <= s.cw + 1, '1280 officers table fits its card (' + s.tw + ' / ' + s.cw + ', was 1211 / 1190)');
    ok(s.rm >= 6 && s.rmOk, '1280 each Remove is a 44 px+ icon button, word kept for screen readers (' + s.rm + ')');
    ok(s.em >= 2 && s.emOne, '1280 email lines one line (' + s.em + ')');
    ok(await page.evaluate(() => document.querySelector('#app > .card.rl1 > p.bd1-n').offsetHeight > 0), '1280 second intro note shows');
  }
  await page.evaluate(() => document.querySelector('#app .card > .bd1-more').click()); await page.waitForTimeout(500);
  ok(await page.evaluate(() => [...document.querySelectorAll('#rl tbody tr')].filter(r => r.offsetHeight && /,/.test(r.textContent)).length >= 12), w + ' Show all shows all 12');
  await page.evaluate(() => { const s = [...document.querySelectorAll('#app button')].find(x => /Save roles/.test(x.textContent)); s.click(); }); await page.waitForTimeout(900);
  const y = await page.$('#bb_dlg_yes'); if (y) { await y.click().catch(() => 0); await page.waitForTimeout(900); }
  ok(await page.evaluate(() => (window.__rolesSaved || []).length === 12), w + ' Save roles still sends all 12 officers');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
