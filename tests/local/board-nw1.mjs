// B128 (Dec 6 2026, run 0236): /board News: Post news and Add a contact are shut bars; Post and Add contact send what they did.
// usage: node tests/local/board-nw1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('news')); await page.waitForTimeout(2500);
  const r = await page.evaluate(() => ({ p: !!document.querySelector('#nw1Post:not([open]) #n_t'), a: !!document.querySelector('#nw1Add:not([open]) #c_n') && !!document.querySelector('#nw1Add button[onclick^="addContact("]'), s: document.documentElement.scrollHeight / innerHeight }));
  ok(r.p && r.a, w + ' Post news and Add a contact are shut bars holding the form');
  ok(r.s < 1.6, w + ' News ' + r.s.toFixed(2) + ' screens (was 2.16 at 390)');
  await page.evaluate(() => { window.__nw = {}; const c0 = window.call; window.call = function (fn, ...a) { if (fn === 'boardPostNews' || fn === 'boardSaveContact') { window.__nw[fn] = a[0]; return Promise.resolve({}); } return c0.apply(this, [fn, ...a]); }; });
  await page.click('#nw1Post summary'); await page.fill('#n_t', 'Sample headline'); await page.fill('#n_d', 'Sample words');
  await page.click('#nw1Post button[onclick="postNews()"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => { const x = window.__nw.boardPostNews; return x && x.title === 'Sample headline' && x.description === 'Sample words' && x.topHeadline === true; }), w + ' Post sends the headline, words and tick boxes');
  await page.click('#nw1Add summary'); await page.fill('#c_n', 'Sample Name'); await page.fill('#c_e', 'sample@example.invalid');
  await page.click('#nw1Add button[onclick^="addContact("]'); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => { const x = window.__nw.boardSaveContact; return x && x.title === 'Sample Name' && x.email === 'sample@example.invalid'; }), w + ' Add contact sends the boxes');
  ok(await page.evaluate(() => document.querySelectorAll('#nw1Post').length === 1 && document.getElementById('nw1Add').open), w + ' after the redraw one Post bar, Add a contact still open');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
