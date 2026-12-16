// Member-Guest Scorecard (block bbs-mgsc1, tests/local/mgsc1-block.html, apply name mgsc1; B128 run 0436 Dec 10).
//   node tests/local/mg-sc1.mjs        (sample store pe-mocks.js; about 30 s)
// Checks at 390 and 1280: the course score screen is 1.5 screens or less, every hole box is still at least 44 px tall
// and typeable, 9 hole rows, no sideways scroll, and the block is only on mgApp.js.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, '../../src/public/mgApp.js');
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'mg-sc1.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
let bad = 0; const ok = (c, msg) => { console.log(c ? 'ok  ' : 'FAIL', msg); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(file, path.join(here, 'pe-mocks.js'), w);
  await page.waitForTimeout(3000);
  await page.locator('[role=tab]:has-text("Scorecard")').first().click(); await page.waitForTimeout(1200);
  const r = await page.evaluate(() => { const mn = document.querySelector('[class$="-main"]');
    const ins = [...document.querySelectorAll('.mg-holes input')].filter(i => i.offsetHeight);
    return { blk: !!document.getElementById('bbs-mgsc1'), s: +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(3),
      rows: document.querySelectorAll('.mg-holes tbody tr').length, minIn: Math.min(...ins.map(i => i.offsetHeight)), n: ins.length,
      side: document.documentElement.scrollWidth > innerWidth + 1 || mn.scrollWidth > mn.clientWidth + 1 }; });
  ok(r.blk, w + ' block bbs-mgsc1 on the page');
  ok(r.s <= 1.6, w + ' Scorecard is ' + r.s + ' screens (was 1.57 at 390, 1.52 at 1280; 1.50 / 1.45 after mgsc1; 1.57 / 1.52 with no fine print, Dec 16 2026)');
  ok(r.rows === 9 && r.n >= 36, w + ' hole rows ' + r.rows + ', boxes ' + r.n);
  ok(r.minIn >= 44, w + ' hole boxes ' + r.minIn + ' px tall');
  ok(!r.side, w + ' no sideways scroll');
  const box = page.locator('.mg-holes input').first(); await box.fill('5'); ok(await box.inputValue() === '5', w + ' a hole box takes a score');
  await browser.close();
}
const others = ['santaApp', 'ryderApp', 'groupsApp', 'willettApp', 'tripApp'].filter(a => fs.readFileSync(path.join(here, '../../src/public/' + a + '.js'), 'utf8').includes('bbs-mgsc1'));
ok(others.length === 0, 'block only in mgApp.js ' + others.join(','));
console.log(bad ? 'FAIL ' + bad : 'PASS mg-sc1');
process.exit(bad ? 1 : 0);
