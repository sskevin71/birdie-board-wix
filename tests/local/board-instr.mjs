// Checks the bbs-instr block (Sterling MGA board plan P3 item 13): the members' log-in email draft on /board.
// usage: node tests/local/board-instr.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mk = (title) => { const f = '/tmp/board-instr-' + (title ? 's' : 'o') + '.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + (title ? `\nvar __bi = MOCK.boardInit; MOCK.boardInit = function () { var r = typeof __bi === 'function' ? __bi.apply(this, arguments) : __bi; if (r && r.org) r.org.title = ${JSON.stringify(title)}; return r; };\n` : '')); return f; };
for (const w of [390, 1280]) {
  let { browser, page, errs } = await open(process.argv[2], mk('Sterling Country Club MGA'), w);
  page.setDefaultTimeout(8000);
  await page.evaluate(() => { if (S.org) S.org.title = 'Sterling Country Club MGA'; go('home'); }); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const l = document.getElementById('inLine'), qa = document.querySelector('#app .qa'); return { t: l ? l.textContent : '', before: !!(l && qa && (l.compareDocumentPosition(qa) & 4)), h: l ? l.getBoundingClientRect().height : 0 }; });
  ok(/Log-in email · Wed, Dec 16/.test(s.t) && s.before && s.h < 70, w + ' Today: one line above the tiles ' + JSON.stringify(s));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll on Today');
  await page.click('#inOpen'); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, sub: (document.getElementById('inS') || {}).value, t: (document.getElementById('inT') || {}).value || '', mail: (document.getElementById('inMail') || {}).href || '', small: [...document.querySelectorAll('#app button, #app a.btn')].filter(b => b.offsetHeight && b.offsetHeight < 44).length }));
  ok(s.h === "Members' log-in email" && /^Sterling MGA website: how to log in/.test(s.sub), w + ' draft screen, first email subject');
  ok(/members\?club=sterling-mga/.test(s.t) && /last name and your GHIN number/.test(s.t) && /Sunday, January 10, 2027, at 12:00 AM Central/.test(s.t) && /Rust Buster \(Saturday, February 13\)/.test(s.t) && /January 9 2-Man Modified Pinehurst stays on the old site/.test(s.t), w + ' message: link, how to log in, sign-up opens Jan 10, Jan 9 on the old site');
  ok(/^mailto:\?subject=/.test(s.mail) && s.small === 0, w + ' Open in my email (no address filled in), buttons 44 px');
  await page.click('[data-in-k="reminder"]'); await page.waitForTimeout(200);
  s = await page.evaluate(() => ({ sub: document.getElementById('inS').value, t: document.getElementById('inT').value }));
  ok(/^Reminder: /.test(s.sub) && /A reminder/.test(s.t), w + ' Reminder version for Dec 23 – Jan 6');
  await page.fill('#inT', 'Edited text'); await page.waitForTimeout(100);
  ok(await page.evaluate(() => /Edited%20text/.test(document.getElementById('inMail').href)), w + ' edits carry into Open in my email');
  await page.click('#inCopy'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => !window.__calls || !window.__calls.some(c => /Send|send/.test(String(c)))), w + ' no send call made');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  if (w === 390) await page.screenshot({ path: '/tmp/w/board-instr-390.png', fullPage: true });
  await browser.close();
  ({ browser, page, errs } = await open(process.argv[2], mk(''), w));
  await page.evaluate(() => { if (S.org) S.org.title = 'Sample MGA'; go('home'); }); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => !document.getElementById('inLine')), w + ' another club: no line');
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
