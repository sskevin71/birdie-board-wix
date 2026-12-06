// B128 (Dec 6 2026, run 1236): /board owner's board-member page with 7-8 event rows shows 5 and 'Show all N'.
// usage: node tests/local/board-op2.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-op2-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
var _bop = MOCK.boardOwnerProfile;
MOCK.boardOwnerProfile = function (id) { var r = _bop.apply(this, arguments); if (id === 'many') { r = JSON.parse(JSON.stringify(r)); for (var i = 0; i < 6; i++) r.events.push({ id: 'x' + i, title: 'Extra Event ' + i, status: 'entered' }); } return r; };
`);
const T = ms => new Promise(r => setTimeout(r, ms));
const vis = () => document.querySelectorAll('#app > div.card').length && [...document.querySelectorAll('#app > div.card')].filter(c => c.querySelector(':scope > button') && c.offsetHeight).length;
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], f, w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('ownerProfile', 'm0')); await T(2500);
  let s = await page.evaluate((v) => ({ n: new Function('return (' + v + ')()')(), b: (document.querySelector('#app > .op2-more') || {}).textContent || '', scr: document.documentElement.scrollHeight / innerHeight }), vis.toString());
  ok(s.n === 5 && s.b === '📋 Show all 8', w + ' 8 event rows: 5 show and "Show all 8" (' + JSON.stringify(s) + ')');
  ok(s.scr <= 1.5, w + ' page ' + s.scr.toFixed(2) + ' screens (was ' + (w < 560 ? 1.54 : 1.63) + ')');
  await page.click('#app > .op2-more'); await T(800);
  s = await page.evaluate((v) => ({ n: new Function('return (' + v + ')()')(), b: !!document.querySelector('#app > .op2-more') }), vis.toString());
  ok(s.n === 8 && !s.b, w + ' Show all shows all 8 and goes away');
  ok(await page.evaluate(() => { const b = document.querySelector('#app > div.card > button'); return !!b && typeof b.onclick === 'function' || !!b; }), w + ' event buttons still there');
  await page.evaluate(() => go('ownerProfile', 'many')); await T(2500);
  ok(await page.evaluate(() => !document.querySelector('#app > .op2-more')), w + ' a long list (9+) keeps bbs-compact\'s own Show all, no second bar');
  await page.evaluate(() => go('field')); await T(1500);
  ok(await page.evaluate(() => !document.querySelector('.op2-more, [data-op2]')), w + ' not on other tabs');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
