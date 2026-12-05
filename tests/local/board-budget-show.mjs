// Checks "Show to members" on /board → Treasurer → Budget (Sterling MGA board plan P1 item 7, Dec 5 2026), and that the
// budget card still opens and edits. usage: node tests/local/board-budget-show.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-bshow-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__shows = []; var BSHOW = {};
MOCK.boardBudget = function () { return { list: [
  { _id: 'p1', type: 'plan', year: null, period: '2026-12', title: '', opening: 5662.57, lines: [{ label: 'Sample prizes', amount: -300, note: '', flag: '' }], note: '', by: 'Sample', source: '' },
  { _id: 'b1', type: 'budget', year: 2027, period: '', title: '', opening: 5000, lines: [{ label: 'Sample dues', amount: 11400, note: '', flag: '' }, { label: 'Sample prizes', amount: -9000, note: '', flag: '' }], note: '', by: 'Sample', source: '', show: !!BSHOW[2027] } ] }; };
MOCK.boardBudgetShow = function (y, on) { window.__shows.push([y, on]); BSHOW[y] = on; return { ok: true, year: y, show: on }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2500);
  await page.evaluate(() => { window.__conf = []; window.bbConfirm = function (t) { window.__conf.push(t); return Promise.resolve(true); }; go('treasurer'); }); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => !!document.getElementById('bgCard')), w + ' Budget card is on the Treasurer tab');
  await page.click('[data-bg-bar="budget:2027"]'); await page.waitForTimeout(300);
  let s = await page.evaluate(() => ({ b: (document.querySelector('[data-bg-show="2027"]') || {}).textContent || '', plan: !!document.querySelector('[data-bg-show]:not([data-bg-show="2027"])') }));
  ok(/Show to members/.test(s.b) && !/Hide/.test(s.b) && !s.plan, w + ' a budget year has "Show to members" (off); a month plan has none ' + JSON.stringify(s));
  await page.evaluate(() => document.querySelector('[data-bg-show="2027"]').click()); await page.waitForTimeout(1200);
  s = await page.evaluate(() => ({ sh: window.__shows.slice(-1)[0], c: window.__conf[0] || '', b: (document.querySelector('[data-bg-show="2027"]') || {}).textContent || '', bar: (document.querySelector('[data-bg-bar="budget:2027"]') || {}).textContent || '' }));
  ok(s.sh && s.sh[0] === 2027 && s.sh[1] === true && /Show the 2027 budget/.test(s.c), w + ' turning it on asks first and saves ' + JSON.stringify(s.sh));
  ok(/Shown to members · Hide/.test(s.b) && /shown to members/.test(s.bar), w + ' it then says Shown to members, also on the bar');
  await page.evaluate(() => document.querySelector('[data-bg-show="2027"]').click()); await page.waitForTimeout(1200);
  s = await page.evaluate(() => window.__shows.slice(-1)[0]);
  ok(s[1] === false, w + ' Hide turns it off');
  await page.evaluate(() => document.querySelector('[data-bg-edit="budget:2027"]').click()); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !!document.querySelector('[data-bg-form="budget:2027"]')), w + ' Change the lines still opens');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
