// B128 (Dec 6 2026, run 0236): /board Today message drafts are shorter; Send sends what it did.
// usage: node tests/local/board-qa1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('home').then(() => qDraft('reminder'))); await page.waitForTimeout(2500);
  const r = await page.evaluate(() => { const c = document.querySelector('#qa .card'), p = [...c.querySelectorAll('.qa1-aud input[name=qaud]')]; return { h: c.offsetHeight, n: p.length, y: p.map(i => Math.round(i.closest('label').getBoundingClientRect().top)), x: document.getElementById('q_x').offsetParent === null, b: [...c.querySelectorAll('.qa1-btns > .btn')].map(b => Math.round(b.getBoundingClientRect().top)) }; });
  ok(r.n === 2 && r.y[0] === r.y[1], w + ' Who gets it: two choices side by side');
  ok(r.x, w + ' text box hidden while Also send a text is not ticked');
  ok(r.b.length === 2 && Math.abs(r.b[0] - r.b[1]) <= 6, w + ' Send now | Copy message on one line');
  ok(r.h < 650, w + ' reminder card ' + r.h + ' px (was 903 at 390)');
  await page.check('#q_tx'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => document.getElementById('q_x').offsetParent !== null), w + ' ticking it shows the text box');
  await page.evaluate(() => { window.bbConfirm = async () => true; window.__qs = null; const c0 = window.call; window.call = function (fn, ...a) { if (fn === 'boardQuickSend') { window.__qs = a; return Promise.resolve({ emails: 1, people: 1 }); } return c0.apply(this, [fn, ...a]); }; });
  await page.click('#qa label.pick:has(input[value="all members"])'); await page.fill('#q_x', 'Sample text');
  await page.evaluate(() => qSend('reminder')); await page.waitForTimeout(500);
  const s = await page.evaluate(() => window.__qs);
  ok(s && s[2] === 'all members' && s[5] === 'Sample text' && /\S/.test(s[4]), w + ' Send sends the picked audience, message and text');
  // charge list and pro forms
  await page.evaluate(() => chargeForm()); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => { const t = document.getElementById('ch_t'); return t && t.classList.contains('qa1') && t.offsetHeight <= 160; }), w + ' charge list message box 150 px');
  await page.evaluate(() => proForm()); await page.waitForTimeout(1200);
  const pf = await page.evaluate(() => { const g = document.querySelector('#qa .g3'), n = document.querySelector('#qa .card > p.muted'); return { g: g && g.offsetHeight, n: n && n.offsetHeight }; });
  ok(pf.n < 30 && (w > 560 || pf.g < 200), w + ' pro form: note one line, name/email/cell ' + pf.g + ' px (was 276 at 390)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
