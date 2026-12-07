// Shared event-app block bbs-pe2, heads(): on a phone a lone h2 that only repeats the tab name is for screen readers only,
// the live board's Find / Sort labels become aria-labels, Find sits beside Show all, a card-off pick sits beside its label.
//   node tests/local/pe-heads.mjs        (about 90 s)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { console.log(c ? 'PASS' : 'FAIL', msg); if (!c) bad++; };
async function load(a, w) {
  const m = fs.readFileSync(`src/public/${a}App.js`, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
  const file = path.join(os.tmpdir(), 'ph-' + a + '.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
  const o = await open(file, path.join(here, 'pe-mocks.js'), w); await o.page.waitForTimeout(2500); return o;
}
const tab = async (page, t) => { await page.click(`[role=tab]:has-text("${t}")`); await page.waitForTimeout(1200); };
const h2 = page => page.evaluate(() => [...document.querySelector('[class$="-main"]').querySelectorAll(':scope>h2')].map(h => ({ t: h.textContent.trim(), h: h.offsetHeight, m: h.hasAttribute('data-pe2h') })));
for (const w of [390, 1280]) {
  let { browser, page, errs } = await load('groups', w);
  await tab(page, 'Results & money');
  let hs = await h2(page);
  ok(hs.length === 1 && hs[0].m && (w < 560 ? hs[0].h <= 1 : hs[0].h > 20), w + ' groups Results heading ' + JSON.stringify(hs));
  const fm = await page.evaluate(() => { const f = document.querySelector('.pe2-find'), m = f && f.nextElementSibling;
    return f && m && m.classList.contains('pe2-more') ? { ft: f.getBoundingClientRect().top, mt: m.getBoundingClientRect().top, mr: m.getBoundingClientRect().right, cr: f.parentNode.getBoundingClientRect().right, rows: f.parentNode.querySelectorAll('tr:not(.pe2-hide)').length } : null; });
  ok(fm && Math.abs(fm.ft - fm.mt) < 2 && fm.mr <= fm.cr, w + ' Find beside Show all ' + JSON.stringify(fm));
  await page.click('.pe2-more'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.querySelector('.pe2-find').parentNode.querySelectorAll('tr.pe2-hide').length === 0), w + ' Show all still shows every row');
  await page.click('.pe2-more'); await page.waitForTimeout(400);
  await page.fill('.pe2-find', 'Moss'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => { const v = [...document.querySelector('.pe2-find').parentNode.querySelectorAll('tbody tr, table tr')].filter(r => !r.classList.contains('pe2-hide') && !r.querySelector('th')); return v.length >= 1 && v.every(r => /Moss/.test(r.textContent)); }), w + ' Find still filters');
  await tab(page, 'Live board');
  const lb = await page.evaluate(() => [...document.querySelectorAll('.lb-tools .lb-f')].map(l => ({ s: l.querySelector('span').offsetHeight, a: l.querySelector('input,select').getAttribute('aria-label') })));
  ok(lb.length === 2 && lb.every(x => x.a && (w < 560 ? x.s <= 1 : x.s > 10)), w + ' live board labels ' + JSON.stringify(lb));
  await browser.close();
  ({ browser, page, errs } = await load('santa', w));
  await tab(page, 'Results & money');
  hs = await h2(page); ok(hs.length === 1 && hs[0].m, w + ' santa "Results & prize money" heading marked');
  const co = await page.evaluate(() => { const l = document.querySelector('div[class*="-note"]>label.f'), s = l && l.nextElementSibling; if (!s) return null; const a = l.getBoundingClientRect(), b = s.getBoundingClientRect(); return { same: a.bottom > b.top && a.top < b.bottom, right: b.right <= s.parentNode.getBoundingClientRect().right, h: b.height }; });
  ok(co && co.same && co.right && co.h >= 44, w + ' card-off pick beside its label ' + JSON.stringify(co));
  await tab(page, 'POY points'); hs = await h2(page); ok(hs.length === 1 && !hs[0].m && hs[0].h > 20, w + ' santa POY heading (other words) left as it is');
  await browser.close();
  ({ browser, page, errs } = await load('mg', w));
  await tab(page, 'Flights'); hs = await h2(page); ok(hs.length === 2 && hs.every(h => !h.m), w + ' mg Flights two headings left as they are');
  await browser.close();
  ({ browser, page, errs } = await load('willett', w));
  await tab(page, 'Teams'); hs = await h2(page); ok(hs.length === 1 && hs[0].m, w + ' willett "👥 Teams" heading marked');
  ok(!errs.length && !(await page.evaluate(() => window.__pe2err)), w + ' no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
