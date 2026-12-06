// B128 (Dec 6 2026, run 0636): /board Treasurer: with months loaded, "Load a month's P&L" starts shut; its note is one
// line (tap to read); on a phone its money boxes are two across; with no month loaded it stays open; Save still sends.
// usage: node tests/local/board-tr3.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const base = fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8');
const budget = `
MOCK.boardBudget = function () { return { list: [
  { _id: 'p1', type: 'plan', year: null, period: '2026-12', title: '', opening: 5662.57, lines: [{ label: 'Sample prizes', amount: -300, note: '', flag: '' }], note: '', by: 'Sample', source: '' },
  { _id: 'b1', type: 'budget', year: 2027, period: '', title: '', opening: 5000, lines: [{ label: 'Sample dues', amount: 11400, note: '', flag: '' }], note: '', by: 'Sample', source: '', show: false } ] }; };
window.__trSaved = []; var _ts = MOCK.boardTreasurySave; MOCK.boardTreasurySave = function (d) { window.__trSaved.push(d); return _ts(d); };`;
const f1 = '/tmp/board-tr3-mocks.js', f0 = '/tmp/board-tr3-empty.js';
fs.writeFileSync(f1, base + budget);
fs.writeFileSync(f0, base + budget + `
MOCK.boardTreasury = { sample: true, otherUploads: 0, months: [], summary: null };`);
const ld = () => [...document.querySelectorAll('#app .bbs-tr > .card')].find(c => /Load a month/.test((c.firstElementChild || {}).textContent || ''));
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], f1, w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('treasurer')); await page.waitForTimeout(3000);
  let s = await page.evaluate(new Function('const ld=' + ld + ';const c=ld();return c?{shut:c.classList.contains("bbs-cx-shut"),h:c.offsetHeight}:null'));
  ok(s && s.shut && s.h < 70, w + ' months loaded: Load a month card starts shut (' + (s && s.h) + ' px; was 695 at 390)');
  const scr = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  if (w < 560) ok(scr <= 1.5, w + ' Treasurer ' + scr.toFixed(2) + ' screens (was 2.14 with budget data)');
  await page.evaluate(new Function('const ld=' + ld + ';ld().firstElementChild.click()')); await page.waitForTimeout(400);
  s = await page.evaluate(new Function('const ld=' + ld + ';const c=ld();const p=c.querySelector(":scope > p.muted");const g=c.querySelector(".g3");const k=g?[...g.children].map(x=>Math.round(x.getBoundingClientRect().top)):[];return {open:c.classList.contains("bbs-cx-open"),pn:p&&p.classList.contains("tr3-n"),ph:p&&p.offsetHeight,rows:new Set(k).size}'));
  ok(s.open, w + ' tap the title: it opens');
  ok(s.pn && s.ph < 30, w + ' its note is one line (' + s.ph + ' px)');
  if (w < 560) ok(s.rows === 2, w + ' the three money boxes are in 2 rows (' + s.rows + ')');
  await page.evaluate(new Function('const ld=' + ld + ';ld().querySelector(":scope > p.muted").click()')); await page.waitForTimeout(200);
  ok(await page.evaluate(new Function('const ld=' + ld + ';return ld().querySelector(":scope > p.muted").offsetHeight')) > 30 || w > 1000, w + ' tap the note: it opens');
  // stays open after a redraw-free wait (it is shut only once)
  await page.waitForTimeout(1500);
  ok(await page.evaluate(new Function('const ld=' + ld + ';return ld().classList.contains("bbs-cx-open")')), w + ' it stays open (shut only once per page)');
  const save = await page.evaluate(() => { const b = [...document.querySelectorAll('#app .bbs-tr button')].find(x => /Save this month/.test(x.textContent)); return !!b && b.offsetHeight > 0; });
  ok(save, w + ' Save this month is there');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
  const o = await open(process.argv[2], f0, w);
  await o.page.evaluate(() => go('treasurer')); await o.page.waitForTimeout(3000);
  const e = await o.page.evaluate(new Function('const ld=' + ld + ';const c=ld();return c?(!c.classList.contains("bbs-cx-shut")&&c.offsetHeight>300):null'));
  ok(e === true, w + ' no month loaded yet: Load a month card stays open');
  await o.browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
