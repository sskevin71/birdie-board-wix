// Checks the bbs-lhelp block (Sterling MGA board plan P3 item 13): log-in help and walkthrough from the MGA link.
// usage: node tests/local/mem-lhelp.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const extra = (mode) => `
MOCK.clubBrand = function (id) { return id === 'sterling-mga' ? { id: id, title: 'Sample Club MGA', logoUrl: null, primaryColor: '#1F3A2B', accentColor: '#C9A227' } : null; };
var __MODE = ${JSON.stringify(mode)}; if (__MODE.in && typeof DASH !== 'undefined' && DASH.org) DASH.org.title = 'Sterling Sample MGA';
var HOST = function (m, post) {
  if (m.type === 'ready') { var im = { bb: 1, type: 'init', loggedIn: __MODE.in, view: '', base: 'https://example.invalid', club: __MODE.club, prefill: {} }; post(im); setTimeout(function () { post(im); }, 600); }
  if (m.type === 'login') { post({ bb: 1, type: 'loginResult', ok: true }); }
};`;
async function run(w, mode) {
  const f = '/tmp/mem-lhelp-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra(mode));
  const r = await open(process.argv[2], f, w); r.page.setDefaultTimeout(8000); await r.page.waitForTimeout(2500); return r;
}
const look = (page) => page.evaluate(() => {
  const o = document.getElementById('lhPop'), vis = el => { if (!el) return false; const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  return { open: !!o && !o.hidden && vis(o.querySelector('.lh-box')), text: o && !o.hidden ? o.textContent : '', side: document.documentElement.scrollWidth <= innerWidth,
    small: o && !o.hidden ? [...o.querySelectorAll('button')].filter(b => vis(b) && b.offsetHeight < 44).length : 0,
    onTop: o && !o.hidden ? +getComputedStyle(o).zIndex > +(getComputedStyle(document.getElementById('clPop') || document.body).zIndex || 0) : false,
    fits: o && !o.hidden ? o.querySelector('.lh-box').getBoundingClientRect().height : 0 };
});
for (const w of [390, 1280]) {
  let { browser, page, errs } = await run(w, { in: false, club: 'sterling-mga' });
  await page.waitForSelector('#clPop', { timeout: 10000 }).catch(() => null); await page.waitForTimeout(800);
  ok(await page.isVisible('#lhCard'), w + ' Log In box has "How to log in, step by step"');
  await page.click('#lhCard'); await page.waitForTimeout(300);
  let s = await look(page);
  ok(s.open && s.onTop, w + ' help opens on top of the Log In pop-up');
  ok(/last name/.test(s.text) && /GHIN number/.test(s.text) && /first time only/.test(s.text) && /Having trouble logging in\?/.test(s.text) && /members\?club=sterling-mga/.test(s.text), w + ' How to log in: link, last name + GHIN, email first time, trouble');
  ok(s.side && s.small === 0, w + ' no sideways scroll, buttons 44 px');
  if (w === 390) await page.screenshot({ path: '/tmp/w/lhelp-login-390.png' });
  await page.click('[data-lh-t="see"]'); await page.waitForTimeout(200); s = await look(page);
  ok(/My Handicap/.test(s.text) && /Explain My Handicap/.test(s.text) && /How you got your MGA Competition Handicap/.test(s.text) && /did not play/.test(s.text) && /All 2027 events/.test(s.text), w + ' What you see lists the MGA Home parts');
  await page.click('[data-lh-t="sign"]'); await page.waitForTimeout(200); s = await look(page);
  ok(/Sunday, January 10, 2027, at 12:00 AM Central/.test(s.text) && /Rust Buster on Saturday, February 13/.test(s.text) && /Sign Up opens Sun, Jan 10/.test(s.text) && /January 9 2-Man Modified Pinehurst stays on the old site/.test(s.text), w + ' Sign-up: opens Jan 10, Rust Buster first, Jan 9 on the old site');
  if (w === 390) await page.screenshot({ path: '/tmp/w/lhelp-sign-390.png' });
  ok(s.fits <= (w === 390 ? 844 : 800) * 1.5, w + ' each topic about one screen (' + Math.round(s.fits) + ' px)');
  await page.click('#lhX'); await page.waitForTimeout(200); s = await look(page);
  ok(!s.open && await page.isVisible('#clPop .cl-box'), w + ' × closes the help, the Log In box is still there');
  await page.click('#clX'); await page.waitForTimeout(300);
  ok(await page.isVisible('#lhHome'), w + ' club page has a "Log-in help" button under Log In');
  await page.click('#lhHome'); await page.waitForTimeout(300); s = await look(page);
  ok(s.open && /GHIN number/.test(s.text), w + ' Log-in help button opens the help');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); s = await look(page); ok(!s.open, w + ' Esc closes it');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
  ({ browser, page, errs } = await run(w, { in: false, club: '' }));
  await page.waitForTimeout(800);
  ok(await page.isVisible('#lhCard') && !(await page.$('#lhHome')), w + ' plain /members Log In: the step-by-step button, no club page');
  await browser.close();
  ({ browser, page, errs } = await run(w, { in: true, club: '' }));
  await page.waitForTimeout(2000);
  const mb = await page.$('#shMenuBtn');
  ok(!!mb, w + ' signed-in Sterling member has the ☰ menu');
  if (mb) { await mb.click(); await page.waitForTimeout(300);
    ok(await page.isVisible('#shMenu [data-lh-open]'), w + ' ☰ menu has "How this site works"');
    await page.click('#shMenu [data-lh-open]'); await page.waitForTimeout(300); s = await look(page);
    ok(s.open && /My Handicap/.test(s.text) && await page.isHidden('#shMenu'), w + ' it opens What you see and shuts the menu'); }
  ok(!errs.length, w + ' signed in: no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
