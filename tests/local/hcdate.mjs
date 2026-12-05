// Checks bbs-hcdate (Sterling MGA board plan P4 item 20): "Handicaps loaded <date>" on the handicap screens of /members and /board.
// usage: node tests/local/hcdate.mjs <members.html> <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const fm = '/tmp/hcdate-m.js', fb = '/tmp/hcdate-b.js';
fs.writeFileSync(fm, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `\nMOCK.handicapsLoaded = function () { return { asOf: '2026-12-01T18:00:00Z', source: 'pro shop CSV' }; };\n`);
fs.writeFileSync(fb, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `\nMOCK.boardHandicapsLoaded = function () { return { asOf: '2026-12-01T18:00:00Z', source: 'GHIN' }; };\n`);
const line = (page) => page.evaluate(() => { const p = document.getElementById('hcdLine'), h = document.querySelector('#app h2'); return { t: p ? p.textContent : '', after: !!(p && h && h.nextElementSibling === p) }; });
for (const w of [390, 1280]) {
  let { browser, page, errs } = await open(process.argv[2], fm, w); page.setDefaultTimeout(8000); await page.waitForTimeout(2500);
  await page.evaluate(() => go('handicaps')); await page.waitForTimeout(1200);
  let s = await line(page); ok(s.t === 'Handicaps loaded Dec 1, 2026 (pro shop list)' && s.after, w + ' /members Handicaps: line under the heading ' + JSON.stringify(s));
  await page.evaluate(() => go('hcWhy')); await page.waitForTimeout(1500);
  s = await line(page); ok(/^Handicaps loaded Dec 1, 2026/.test(s.t), w + ' /members How did I get this handicap: line ' + JSON.stringify(s));
  await page.evaluate(() => go('handicaps')); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => document.querySelectorAll('#hcdLine').length === 1), w + ' one line only after going back and forth');
  ok(!errs.length, w + ' members: no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
  ({ browser, page, errs } = await open(process.argv[3], fb, w)); page.setDefaultTimeout(8000); await page.waitForTimeout(2000);
  await page.evaluate(() => go('handicaps')); await page.waitForTimeout(2000);
  s = await line(page); ok(s.t === 'Handicaps loaded Dec 1, 2026 (GHIN)' && s.after, w + ' /board Handicaps tab: line under the heading ' + JSON.stringify(s));
  ok(await page.evaluate(() => !!document.getElementById('gtHc')), w + ' /board Handicaps still has the Member tees & birthdays button');
  ok(!errs.length, w + ' board: no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
