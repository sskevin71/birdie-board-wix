// Checks the My Event Center bbs-ppl1 block (Players / Groups / Event tabs shorter on a phone) with sample data.
// usage: node tests/local/ec-ppl1.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const ADM = 'Only this group’s admins see this card.';
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  const phone = w < 700, vh = phone ? 844 : 800;
  const go = async (g, t) => { await page.goto('file://' + path.resolve(process.argv[2])); await page.waitForTimeout(1600); await page.click(`#bbsGroups [data-o="${g}"]`); await page.waitForTimeout(1300); await page.click(`#bbsTabs button[data-tb="${t}"]`); await page.waitForTimeout(700); };
  await go('trip-one', 'people');
  const a = await page.evaluate(() => { const c = document.getElementById('bbsAH'), L = [...c.querySelectorAll(':scope>label')], ahC = c.querySelector('#ahC'), ahT = c.querySelector('#ahT'), n = c.querySelector(':scope>.ahn.ppl1-n'), names = [...c.querySelectorAll('.ahw tr td:first-child')].filter(e => e.offsetParent);
    return { forC: L.some(l => l.htmlFor === 'ahC'), forT: L.some(l => l.htmlFor === 'ahT'), oneC: Math.abs(L[0].getBoundingClientRect().top - ahC.getBoundingClientRect().top) < 14, oneT: Math.abs(L[1].getBoundingClientRect().top - ahT.getBoundingClientRect().top) < 14,
      nameLines: Math.max(...names.map(e => Math.round(e.offsetHeight / parseFloat(getComputedStyle(e).lineHeight || 20)))), nh: n ? n.offsetHeight : 0, ntext: n ? n.innerText : '', admShown: [...c.querySelectorAll('.ahn')].filter(e => e.offsetParent && e.innerText.indexOf('Only this group’s admins see this card.') >= 0).length, ff: c.querySelectorAll('input,select').length, h: document.documentElement.scrollHeight }; });
  ok(a.forC && a.forT, w + ' Course and Tee labels are tied to their boxes');
  ok(phone ? (a.oneC && a.oneT) : true, w + (phone ? ' Course and Tee: label beside its box' : ' Course and Tee as before'));
  ok(a.admShown === 1, w + ' the admins-only line shows once');
  ok(a.ff >= 2, w + ' every box still there (' + a.ff + ')');
  if (phone) {
    ok(a.nh <= 26 && a.ntext.indexOf(ADM) === 0, w + ' note under the table is one line starting with the admins-only line (' + a.nh + ' px)');
    await page.click('#bbsAH>.ahn.ppl1-n'); await page.waitForTimeout(150);
    const nh2 = await page.evaluate(() => { const n = document.querySelector('#bbsAH>.ahn.ppl1-n'); return { h: n.offsetHeight, x: n.getAttribute('aria-expanded') }; });
    ok(nh2.h > a.nh && nh2.x === 'true', w + ' tapping the note opens all of it');
    ok(a.h <= vh * 1.5 + 2, w + ' Players tab ' + (a.h / vh).toFixed(2) + ' screens (was 1.77)');
  }
  await go('trip-one', 'groups');
  const g = await page.evaluate(() => { const m = document.getElementById('bbsMG'), d = m.querySelector('#mgDay'), s = m.querySelector('label.mgsw'); return { beside: Math.abs(d.getBoundingClientRect().top - s.getBoundingClientRect().top) < 20 && s.getBoundingClientRect().left > d.getBoundingClientRect().right - 2, ff: m.querySelectorAll('input,select,textarea').length, h: document.documentElement.scrollHeight }; });
  ok(phone ? g.beside : !g.beside, w + (phone ? ' Golf day and Avoid repeat pairings share a line' : ' Make groups as before'));
  ok(g.ff === 58, w + ' Make groups: all 58 fields still there');
  if (phone) ok(g.h <= vh * 1.5 + 2, w + ' Groups tab ' + (g.h / vh).toFixed(2) + ' screens (was 1.56)');
  const av0 = await page.evaluate(() => document.getElementById('mgAvoid').checked);
  await page.click('#mgAvoid'); await page.waitForTimeout(150);
  ok(await page.evaluate(v => document.getElementById('mgAvoid').checked !== v, av0), w + ' Avoid repeat pairings still ticks');
  await go('game-one', 'event');
  const e = await page.evaluate(() => { const c = [...document.querySelectorAll('#bbsGV .cd')].find(x => /^Your handicap at /.test((x.querySelector('h3') || {}).textContent || '')); const tds = [...c.querySelectorAll('td:first-child')]; return { cls: c.classList.contains('ppl1-h'), maxH: Math.max(...tds.map(t => t.offsetHeight)), h: document.documentElement.scrollHeight }; });
  ok(e.cls, w + ' Your handicap card found');
  if (phone) { ok(e.maxH <= 40, w + ' each tee is one line (' + e.maxH + ' px)'); ok(e.h <= vh * 1.5 + 2, w + ' Event tab ' + (e.h / vh).toFixed(2) + ' screens (was 1.51)'); }
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
