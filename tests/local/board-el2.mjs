// B128 (Dec 6 2026, run 0636): /board Board election: with a titled election the settings (title, seats, dates,
// incumbents, note) are one bar in the card; tap to open; Save still sends every box; a new election shows them open.
// usage: node tests/local/board-el2.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const base = fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8');
const f1 = '/tmp/board-el2-mocks.js', f0 = '/tmp/board-el2-new.js';
const spy = `\nwindow.__elSaved = []; MOCK.boardElectionSave = function(){ window.__elSaved.push([].slice.call(arguments)); return {}; };`;
fs.writeFileSync(f1, base + spy);
fs.writeFileSync(f0, base + spy + `\nMOCK.boardElection = (function(o){ o = JSON.parse(JSON.stringify(o)); if (o && o.election) { o.election.title = ''; } return o; })(MOCK.boardElection);`);
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], f1, w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  page.on('dialog', d => d.accept());
  await page.evaluate(() => go('election')); await page.waitForTimeout(3500);
  let s = await page.evaluate(() => { const b = document.querySelector('#app .card.el1 > button.el2-bar'); return { b: b && b.textContent, a: b && b.getAttribute('aria-expanded'), g2: document.querySelector('#app .card.el1 > .g2').offsetHeight, g3: document.querySelector('#app .card.el1 > .g3').offsetHeight, note: document.getElementById('elNote').offsetHeight, save: [...document.querySelectorAll('#app .card.el1 button')].some(x => /^Save$/.test(x.textContent.trim()) && x.offsetHeight > 0), scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(/⚙️ Settings · 3 seats · voting \w+ \d+ – \w+ \d+/.test(s.b || '') && s.a === 'false', w + ' settings are a shut bar: ' + s.b);
  ok(s.g2 === 0 && s.g3 === 0 && s.note === 0 && s.save, w + ' boxes hidden, Save still shows');
  if (w < 560) ok(s.scr <= 1.5, w + ' Election ' + s.scr.toFixed(2) + ' screens (was 2.13)');
  await page.click('#app .card.el1 > button.el2-bar'); await page.waitForTimeout(400);
  s = await page.evaluate(() => ({ g2: document.querySelector('#app .card.el1 > .g2').offsetHeight, note: document.getElementById('elNote').offsetHeight, a: document.querySelector('#app .card.el1 > button.el2-bar').getAttribute('aria-expanded') }));
  ok(s.g2 > 100 && s.note > 0 && s.a === 'true', w + ' tap: the boxes show');
  await page.click('#app .card.el1 > button.el2-bar'); await page.waitForTimeout(300);
  await page.evaluate(() => { document.getElementById('elSeats').value = '4'; [...document.querySelectorAll('#app .card.el1 button')].find(x => /^Save$/.test(x.textContent.trim())).click(); });
  await page.waitForTimeout(1200);
  const sv = await page.evaluate(() => JSON.stringify(window.__elSaved));
  ok(/Sample Board of Directors election/.test(sv) && /4/.test(sv), w + ' Save while shut sends the title and the changed seats');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
  const o = await open(process.argv[2], f0, w);
  await o.page.evaluate(() => go('election')); await o.page.waitForTimeout(4500);
  const n = await o.page.evaluate(() => { const g = document.querySelector('#app .card.el1 > .g2'); return g ? g.offsetHeight : -1; });
  ok(n > 100, w + ' a new election (no title): the boxes show (' + n + ' px)');
  await o.browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
