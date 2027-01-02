// Checks the My Event Center bbs-home1 block (home quick row, Find box opens from its tile) with sample data.
// usage: node tests/local/ec-home.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  const vh = w < 700 ? 844 : 800;
  await page.waitForTimeout(900);
  const q = () => page.evaluate(() => { const r = document.getElementById('bbsQk'); const t = r ? [...r.querySelectorAll('.qk')].filter(b => b.offsetParent) : []; const box = id => { const e = document.getElementById(id); return e ? e.getBoundingClientRect() : null; };
    return { row: !!r && !!r.offsetParent, n: t.length, oneRow: new Set(t.map(b => Math.round(b.getBoundingClientRect().top))).size === 1, min: Math.min(...t.map(b => b.offsetHeight)), font: Math.min(...t.map(b => parseFloat(getComputedStyle(b).fontSize))), cut: t.some(b => b.scrollWidth > b.clientWidth + 1),
      real: ['bbsFindJump', 'bbsAEBtn', 'bbsPlay'].map(id => { const b = box(id); return b ? Math.round(b.width) : -1; }), find: !!document.getElementById('bbsFind') && !!document.getElementById('bbsFind').offsetParent, exp: r ? r.querySelector('[data-q="find"]').getAttribute('aria-expanded') : '', h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth }; });
  let s = await q();
  if (w > 700) console.log('FAIL-info ' + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.offsetHeight > 20 && e.id).map(e => e.id + ' ' + Math.round(e.getBoundingClientRect().top + scrollY) + '+' + e.offsetHeight).slice(0, 40))) + ' ' + (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 1500));
  ok(s.row && s.n === 3 && s.oneRow, w + ' home: one row of 3 quick tiles (' + s.n + ')');
  ok(s.min >= 44 && s.font >= 16 && !s.cut, w + ' home: quick tiles 44 px or taller, 16 px text, nothing cut off');
  ok(s.real.every(x => x >= 0 && x <= 1), w + ' home: the three original buttons are still on the page, out of sight (' + s.real + ')');
  ok(!s.find && s.exp === 'false', w + ' home: Find golf events box is shut until its tile is tapped');
  ok(s.h <= vh * (w < 700 ? 1.7 : 1.2), w + ' home: ' + (s.h / vh).toFixed(1) + ' screens (' + s.h + ' px)');
  ok(s.side, w + ' home: no sideways scroll');
  await page.click('#bbsQk [data-q="find"]'); await page.waitForTimeout(500); s = await q();
  ok(s.find && s.exp === 'true', w + ' Find tile opens the Find golf events box');
  ok(await page.evaluate(() => !!document.querySelector('#bbsFind select, #bbsFind button')), w + ' Find box has its controls');
  await page.click('#bbsQk [data-q="find"]'); await page.waitForTimeout(300); s = await q();
  ok(!s.find && s.exp === 'false', w + ' Find tile shuts it again');
  await page.evaluate(() => { window.__msgs.length = 0; scrollTo(0, 0); });
  await page.click('#bbsQk [data-q="play"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => window.__msgs.includes('playRound')), w + ' Play a round tile presses the Play bar (playRound sent)');
  await page.click('#bbsQk [data-q="add"]'); await page.waitForTimeout(900); s = await q();
  ok(await page.evaluate(() => document.body.classList.contains('bbs-ae') && !!document.getElementById('bbsAE').offsetParent) && !s.row, w + ' Add a golf event tile opens the Add form; quick row hidden there');
  await page.evaluate(() => { const b = document.querySelector('#bbsAE .bk'); if (b) b.click(); }); await page.waitForTimeout(900); s = await q();
  ok(s.row && s.n === 3, w + ' Back from the Add form: quick row is back');
  await page.click('#bbsGroups [data-o="willett-one"]'); await page.waitForTimeout(1000); s = await q();
  ok(!s.row && await page.evaluate(() => document.getElementById('bbsGV').style.display === 'block'), w + ' group screen: quick row hidden');
  ok(await page.evaluate(() => !document.body.classList.contains('bbs-qk')), w + ' group screen: original buttons left as they were');
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: My Event Center home quick row');
process.exit(bad ? 1 : 0);
