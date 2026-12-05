// Checks the bbs-clubland block (Sterling queue S-002): /members?club=sterling-mga shows the club's logo and name with a sign-in pop-up.
// usage: node tests/local/mem-clubland.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='240'%3E%3Crect width='200' height='240' fill='%231F3A2B'/%3E%3C/svg%3E";
const extra = (mode) => `
MOCK.clubBrand = function (id) { window.__cb = id; return id === 'sterling-mga' ? { id: id, title: 'Sample Club MGA', logoUrl: ${JSON.stringify(LOGO)}, primaryColor: '#1F3A2B', accentColor: '#C9A227' } : null; };
var __MODE = ${JSON.stringify(mode)}; if (__MODE.in && !__MODE.club && typeof DASH !== 'undefined' && DASH.org) DASH.org.title = 'Sterling Sample MGA';
var HOST = function (m, post) {
  if (m.type === 'ready') { var im = { bb: 1, type: 'init', loggedIn: __MODE.in, view: '', base: 'https://example.invalid', club: __MODE.club, prefill: __MODE.pre || {} }; post(im); setTimeout(function () { post(im); }, 600); } // the real page sends init at load and again on 'ready'
  if (m.type === 'login') { window.__login = m; post({ bb: 1, type: 'loginResult', ok: true }); }
};`;
const vis = () => `(function(el){ if(!el) return false; var r=el.getBoundingClientRect(); var s=getComputedStyle(el); return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'; })`;
async function run(w, mode) {
  const f = '/tmp/mem-clubland-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra(mode) + "\nwindow.__brandMsgs = []; addEventListener('message', function (e) { var m = e.data || {}; if (m.bb && m.type === 'brand') window.__brandMsgs.push(m.club); });\n");
  const r = await open(process.argv[2], f, w); r.page.setDefaultTimeout(8000); await r.page.waitForTimeout(2500); return r;
}
const look = (page) => page.evaluate((visSrc) => {
  const vis = eval(visSrc);
  const imgs = [...document.querySelectorAll('img')].filter(vis);
  const pop = document.getElementById('clPop');
  return { on: document.body.classList.contains('cl-on'), pop: !!pop && vis(pop.querySelector('.cl-box')), lnInPop: !!(document.getElementById('ln') && document.getElementById('ln').closest('#clPop')),
    homeImg: (document.querySelector('#clHome img') || {}).src || '', bbsImg: imgs.filter(i => /Birdie Board Solutions/i.test(i.alt)).length,
    h2First: (document.querySelector('#app > h2') || {}).textContent || '', title: (document.getElementById('orgTitle') || {}).textContent || '',
    crest: !!document.querySelector('#orgTitle img.bbs-crest'), side: document.documentElement.scrollWidth <= innerWidth,
    ln: (document.getElementById('ln') || {}).value || '', gh: (document.getElementById('gh') || {}).value || '', notMgaInPop: !!(document.getElementById('bbsNotMgaL') && document.getElementById('bbsNotMgaL').closest('#clPop')),
    small: [...document.querySelectorAll('#clPop button, #clHome button')].filter(b => vis(b) && b.offsetHeight < 44).length };
}, vis());
for (const w of [390, 1280]) {
  // 1. Signed out with the club link: club home behind, pop-up on top, no Birdie Board Solutions logo.
  let { browser, page, errs } = await run(w, { in: false, club: 'sterling-mga', pre: { ln: 'Sample', gh: '1234567' } });
  await page.waitForSelector('#clPop', { timeout: 10000 }).catch(() => null); await page.waitForTimeout(800);
  let s = await look(page);
  ok(s.on && s.pop && s.lnInPop, w + ' club link signed out: pop-up with the log-in card (' + JSON.stringify(s) + ')');
  ok(s.homeImg.startsWith('data:image/svg') && s.bbsImg === 0, w + ' club logo behind, no Birdie Board Solutions logo shown');
  ok(/Sample Club MGA/.test(s.title) && s.crest, w + ' header carries the club name and crest');
  ok(s.ln === 'Sample' && s.gh === '1234567', w + ' personal link prefill still fills both boxes');
  ok(s.notMgaInPop, w + ' "Not a Sterling MGA member?" sits in the pop-up');
  ok(s.side && s.small === 0, w + ' no sideways scroll, pop-up buttons 44 px');
  if (w === 390) await page.screenshot({ path: '/tmp/w/clubland-out-390.png' });
  await page.click('#clX'); await page.waitForTimeout(300);
  s = await look(page); ok(!s.pop && await page.isVisible('#clOpen'), w + ' close leaves a Log In button');
  await page.click('#clOpen'); await page.waitForTimeout(300);
  s = await look(page); ok(s.pop, w + ' Log In opens the pop-up again');
  await page.click('#clPop button.big:not(#bbsNotMgaL)'); await page.waitForTimeout(2500);
  const lg = await page.evaluate(() => window.__login);
  s = await look(page);
  ok(lg && lg.lastName === 'Sample' && lg.ghin === '1234567', w + ' Log In sends the same login message');
  ok(s.on && !s.pop && !s.lnInPop, w + ' after sign-in: home, no pop-up, club header (' + JSON.stringify(s) + ')');
  ok(s.bbsImg === 0 && s.crest, w + ' signed in: no Birdie Board Solutions logo, crest in the header');
  if (w === 390) await page.screenshot({ path: '/tmp/w/clubland-in-390.png' });
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
  // 2. Signed in Sterling member, plain /members: branded, no pop-up.
  ({ browser, page, errs } = await run(w, { in: true, club: '' }));
  await page.waitForTimeout(1500);
  s = await look(page);
  ok(s.on && !s.pop && s.crest && s.bbsImg === 0, w + ' signed-in Sterling member on /members: club header, no pop-up (' + JSON.stringify(s) + ')');
  const br = await page.evaluate(() => (window.__brandMsgs || []).slice());
  ok(br.length === 1 && br[0] === 'sterling-mga', w + ' signed-in Sterling member on plain /members: the app tells the page once to hide the site header logo (' + JSON.stringify(br) + ')');
  ok(!errs.length, w + ' no page errors');
  await browser.close();
  // 3. Plain /members signed out: today's log-in card.
  ({ browser, page, errs } = await run(w, { in: false, club: '', pre: { ln: 'Sample', gh: '42' } }));
  s = await look(page);
  ok(!s.on && !s.pop && /Member Log In/.test(s.h2First) && s.ln === 'Sample' && s.gh === '42', w + ' /members with no club: unchanged log-in card (' + JSON.stringify(s) + ')');
  ok(!(await page.evaluate(() => window.__cb)), w + ' no club call without a club');
  await browser.close();
  // 4. A club id that is not Sterling is ignored.
  ({ browser, page, errs } = await run(w, { in: false, club: 'other-club' }));
  s = await look(page);
  ok(!s.on && !s.pop && /Member Log In/.test(s.h2First), w + ' other club id ignored');
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
