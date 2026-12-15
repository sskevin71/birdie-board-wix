// Checks the bbs-clubhead block (Kevin, Dec 5 2026): /board in the Sterling MGA's look, two tiles (MGA HOME, MGA ADMIN),
// My Event Center (and the owner's Clients and Board Members) in a ☰ menu. usage: node tests/local/board-clubhead.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='240'%3E%3Crect width='200' height='240' fill='%231F3A2B'/%3E%3C/svg%3E";
for (const ster of [true, false]) for (const w of [390, 1280]) {
  const f = '/tmp/board-clubhead-mocks.js';
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + (ster ? `\nMOCK.boardInit.org.title='Sterling Sample MGA';MOCK.boardInit.org.logoUrl=${JSON.stringify(LOGO)};MOCK.boardInit.org.primaryColor='#1F3A2B';` : '') + "\nwindow.__nav=[];addEventListener('message',function(e){var m=e.data||{};if(m.bb&&m.type==='nav')window.__nav.push(m.to)});");
  const { browser, page, errs } = await open(process.argv[2], f, w);
  await page.waitForTimeout(3000);
  const s = await page.evaluate(() => { const v = e => !!e && !!e.offsetParent; return { on: document.body.classList.contains('ch-on'), tiles: [...document.querySelectorAll('#bbsNav2 > button:not(#chMenuBtn)')].filter(v).map(b => b.textContent.trim()), bbs: [...document.querySelectorAll('img')].filter(i => v(i) && /Birdie/.test(i.alt)).length, word: (document.querySelector('#title .bbs-crest-word') || { getAttribute: () => '' }).getAttribute('data-w'), menu: v(document.getElementById('chMenuBtn')), side: document.documentElement.scrollWidth <= innerWidth + 1, bg: getComputedStyle(document.querySelector('body > header')).backgroundImage }; });
  if (!ster) { ok(!s.on && !s.menu && s.tiles.some(t => /Event/.test(t)), w + ' a club that is not Sterling keeps today\'s look (' + JSON.stringify(s.tiles) + ')'); await browser.close(); continue; }
  ok(s.on && JSON.stringify(s.tiles.slice(0, 2)) === '["MGA HOME","MGA ADMIN"]' && (s.tiles.length === 2 || /VIDEOS/.test(s.tiles[2] || '')), w + ' two tiles, MGA HOME and MGA ADMIN (' + JSON.stringify(s.tiles) + ')');
  ok(s.bbs === 0 && s.bg === 'none' && /Sterling Sample MGA Admin/.test(s.word), w + ' club header, no Birdie Board Solutions logo or pattern (' + s.word + ', ' + s.bg.slice(0, 40) + ')');
  ok(s.menu && s.side, w + ' ☰ menu button, no sideways scroll');
  await page.click('#chMenuBtn'); await page.waitForTimeout(300);
  const items = await page.evaluate(() => [...document.querySelectorAll('#chMenu button')].filter(b => b.offsetParent).map(b => b.textContent.trim()));
  ok(items.length && /My Event Center/.test(items[0]), w + ' menu: ' + items.join(', '));
  await page.click('#chMenu [data-ch-to="/dashboard"]'); await page.waitForTimeout(300);
  ok((await page.evaluate(() => window.__nav)).includes('/dashboard'), w + ' My Event Center goes to /dashboard');
  await page.click('#bbsNav2 .bbs-t.cr'); await page.waitForTimeout(300);
  ok((await page.evaluate(() => window.__nav)).includes('/members'), w + ' MGA HOME goes to /members');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
