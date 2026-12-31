// The MGA log-in shows MGA things only (Kevin, Dec 30 2026): src/public/mgaDoor.js, the page code that uses it, and the ☰ menus on
// MGA Home and MGA Admin. usage: node tests/local/mga-door.mjs <members.html> <board.html>   (SHOTS=<folder> keeps pictures)
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), src = f => fs.readFileSync(path.join(here, '../../src', f), 'utf8'), SH = process.env.SHOTS;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
// ---- the rules, with a stand-in for the browser's storage and log-in
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mga-door-')), st = {}; globalThis.__in = true;
globalThis.__ls = { getItem: k => (k in st ? st[k] : null), setItem: (k, v) => { st[k] = String(v); }, removeItem: k => { delete st[k]; } };
fs.writeFileSync(path.join(dir, 'd.mjs'), src('public/mgaDoor.js').replace(/^import .*$/gm, '').replace(/^const KEY/m, 'const local = globalThis.__ls, authentication = { loggedIn: () => globalThis.__in };\nconst KEY'));
const D = await import(pathToFileURL(path.join(dir, 'd.mjs')));
ok(D.mgaDoor() === false, 'no mark: not the MGA log-in');
D.cameByMga(); ok(D.mgaDoor() === true, 'after the MGA log-in: MGA only');
D.otherLogin(); ok(D.mgaDoor() === true, 'the log-in event that the MGA log-in itself causes does not clear it');
globalThis.__in = false; ok(D.mgaDoor() === false, 'signed out: no mark counts'); globalThis.__in = true;
st.bbsDoor = JSON.stringify({ d: 'mga', t: Date.now() - 61000 }); ok(D.mgaDoor() === true, 'it lasts for as long as he stays signed in');
D.otherLogin(); ok(D.mgaDoor() === false, 'signing in the other way (My Event Center, email) clears it');
D.cameByMga(); D.leftMga(); ok(D.mgaDoor() === false, 'signing out clears it');
st.bbsDoor = '{broken'; ok(D.mgaDoor() === false, 'a damaged mark is ignored');
ok(D.directLink({ games: 'x' }) && D.directLink({ view: 'g~cox-classic' }) && D.directLink({ view: 'g%7Ecox-classic~e' }) && !D.directLink({ view: 'c~list' }) && !D.directLink({}) && !D.directLink(), 'a link to one group or a games page still opens; the home screen does not');
// ---- the page code
const mem = src('pages/Members.r4pxi.js'), brd = src('pages/Board.ung8p.js'), dash = src('pages/Dashboard.wnss9.js'), mas = src('pages/masterPage.js');
const before = (s, a, b) => { let i = -1, n = 0; while ((i = s.indexOf(b, i + 1)) >= 0) { n++; const k = s.lastIndexOf(a, i); if (k < 0 || i - k > 80) return 0; } return n; };
ok(before(mem, 'cameByMga();', 'await authentication.applySessionToken(') === 2 && before(brd, 'cameByMga();', 'await authentication.applySessionToken(') >= 1, 'every MGA log-in (last name + GHIN, emailed code, board code) sets the mark first');
ok(/leftMga\(\);\s*authentication\.logout\(\)/.test(mem) && /leftMga\(\);/.test(brd) && /onLogout\(\(\) => leftMga\(\)\)/.test(mas) && /onLogin\(\(\) => otherLogin\(\)\)/.test(mas), 'log out clears it on every page');
ok(/if \(await toMga\(\)\) return;/.test(dash) && /o\.owner \|\| o\.viewAs/.test(dash) && /leftMga\(\); return load\(\);/.test(dash), 'My Event Center sends an MGA log-in to MGA Home; not the platform owner; its own log-in opens it');
ok(/if \(await myEventsAllowed\(\)\.catch\(\(\) => false\)\) return false;/.test(dash) && /trips\.me\.myEvents/.test(mas), 'the one exception is the member’s own roster setting (one-login.mjs)');
ok(/ec: owner \|\| !mgaDoor\(\)/.test(mas), 'the site-wide tiles leave My Event Center off');
// ---- the menus
const menu = async (file, mocks, w, door, owner, sel, btn, name) => {
  const f = '/tmp/mga-door-mocks.js'; let m = fs.readFileSync(path.join(here, mocks), 'utf8');
  m += mocks[0] === 'm' ? "\nDASH.org.title='Sterling Sample MGA';" : "\nMOCK.boardInit.org.title='Sterling Sample MGA';";
  if (owner) m += "\nMOCK.ownerStatus={owner:true};";
  m += `\nvar HOST=function(m,post){if(m.type==='ready')post({bb:1,type:'init',loggedIn:true,view:'',base:'https://example.invalid',club:'sterling-mga',door:'${door}'})};`;
  fs.writeFileSync(f, m); const { browser, page, errs } = await open(file, f, w); await page.waitForSelector(sel, { state: 'attached', timeout: 12000 }).catch(() => null); await page.waitForTimeout(3000);
  const r = await page.evaluate(([sel, btn]) => { const b = document.querySelector(btn), v = e => !!e && e.getClientRects().length > 0, m = document.querySelector(sel); return { btn: v(b), items: [...(m ? m.querySelectorAll('button') : [])].map(x => x.textContent.trim()), body: document.body.innerText, ec: [...document.querySelectorAll('button,a')].filter(x => v(x) && /My Event\s*Center/i.test((x.textContent || '') + (x.getAttribute('aria-label') || ''))).length, side: document.documentElement.scrollWidth <= innerWidth + 1 }; }, [sel, btn]);
  if (SH) await page.screenshot({ path: path.join(SH, name + (door || 'other') + (owner ? 'own' : '') + '-' + w + '.jpg'), type: 'jpeg', quality: 80 });
  if (r.btn) { await page.click(btn); await page.waitForTimeout(300); if (SH) await page.screenshot({ path: path.join(SH, name + (door || 'other') + (owner ? 'own' : '') + '-menu-' + w + '.jpg'), type: 'jpeg', quality: 80 }); }
  await browser.close(); return { ...r, errs: errs.filter(e => !/no mock/.test(e)) };
};
for (const w of [390, 768, 1280]) for (const [file, mocks, sel, btn, name] of [[process.argv[2], 'mem-mocks.js', '#shMenu', '#shMenuBtn', 'home-'], [process.argv[3], 'board-mocks.js', '#chMenu', '#chMenuBtn', 'admin-']]) {
  const a = await menu(file, mocks, w, 'mga', false, sel, btn, name), b = await menu(file, mocks, w, '', false, sel, btn, name);
  ok(!a.items.some(x => /Event Center/.test(x)) && a.ec === 0, w + ' ' + name + 'MGA log-in: no My Event Center button or menu line anywhere (' + (a.items.join(', ') || 'no menu') + ')');
  ok(a.btn === (a.items.length > 0), w + ' ' + name + 'the ☰ button shows only when its menu has something in it');
  ok(!/Birdie Board Solutions/.test(a.body.slice(0, 400)), w + ' ' + name + 'no Birdie Board Solutions at the top' + (/Birdie Board Solutions/.test(a.body.slice(0, 400)) ? ': ' + a.body.slice(0, 300).replace(/\s+/g, ' ') : ''));
  ok(a.side || !b.side, w + ' ' + name + 'no sideways scroll that was not there before');
  ok(!a.errs.length, w + ' ' + name + 'no script errors ' + (a.errs[0] || ''));
  ok(b.items.some(x => /Event Center/.test(x)) && b.btn, w + ' ' + name + 'email log-in: My Event Center is still in the ☰ menu');
}
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: the MGA log-in shows MGA things only');
process.exit(bad ? 1 : 0);
