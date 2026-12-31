// Checks the My Event Center bbs-gjoin block: Find a group to join, Ask to join, the organizer's Let in / No (Kevin, Dec 30 2026).
// usage: node tests/local/ec-gjoin.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>   (SHOTS=<folder> keeps pictures)
import { open } from './harness.mjs';
import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), SH = process.env.SHOTS;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
process.on('uncaughtException', e => { console.log('FAIL stopped: ' + String(e.message).split('\n').slice(0, 3).join(' ')); process.exit(1); });
const base = fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + `
window.__asks = [{ org: 'willett-one', group: 'Sample 2-Man', id: 'p1', name: 'Sample Asker', email: 'asker@example.invalid', at: iso(-1), in: false }, { org: 'willett-one', group: 'Sample 2-Man', id: 'p2', name: 'Sample Joined', email: 'joined@example.invalid', at: iso(-9), in: true }];
`;
async function go(w, extra) { const f = '/tmp/ec-gjoin-mocks.js'; fs.writeFileSync(f, base + '\n' + (extra || '')); const r = await open(process.argv[2], f, w); await r.page.waitForTimeout(1500); return r; }
for (const w of [390, 768, 1280]) {
  let { browser, page, errs } = await go(w);
  const shot = async n => { if (SH) await page.screenshot({ path: path.join(SH, n + '-' + w + '.jpg'), type: 'jpeg', quality: 80 }); };
  const q = () => page.evaluate(() => { const b = document.getElementById('bbsGJ'), v = e => !!e && e.getClientRects().length > 0, bt = [...b.querySelectorAll('button,input,summary')].filter(v);
    const fonts = [...b.querySelectorAll('*')].filter(e => v(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => parseFloat(getComputedStyle(e).fontSize));
    return { on: v(b), text: b.innerText, low: Math.min(...bt.map(x => x.offsetHeight)), font: Math.min(...fonts), side: document.documentElement.scrollWidth <= innerWidth + 1, after: b.previousElementSibling && b.previousElementSibling.id, n: document.querySelectorAll('#bbsGJ').length, exp: (document.getElementById('bbsGJb') || b.querySelector('.jt') || b).getAttribute('aria-expanded'), btn: v(document.getElementById('bbsGJb')), btnH: document.getElementById('bbsGJb') ? document.getElementById('bbsGJb').offsetHeight : 99 }; });
  let s = await q();
  ok(s.on && s.n === 1 && s.after === 'bbsGroups' && s.btn && s.btnH >= 44, w + ' home: Find a group is on the My groups line, 44 px or taller');
  ok(/1 person is asking to join/.test(s.text) && /Sample Asker/.test(s.text) && !/Sample Joined/.test(s.text), w + ' the organizer sees who is asking');
  ok(s.exp === 'false' && !/organizer says yes/.test(s.text), w + ' the search is shut until it is tapped');
  await shot('gj-home');
  await page.click('#bbsGJb'); await page.waitForTimeout(300); s = await q();
  ok(s.exp === 'true' && /organizer says yes before you can see it/.test(s.text), w + ' a tap opens it');
  await page.fill('#bbsGJq', 'sa'); await page.press('#bbsGJq', 'Enter'); await page.waitForTimeout(200);
  ok(/at least 3 letters/.test((await q()).text) && !(await page.evaluate(() => window.__gjq)), w + ' two letters: asks for more, no search sent');
  await page.fill('#bbsGJq', 'none here'); await page.click('#bbsGJs button'); await page.waitForTimeout(300);
  ok(/No group by that name/.test((await q()).text), w + ' nothing found: says so');
  await page.fill('#bbsGJq', 'sample'); await page.click('#bbsGJs button'); await page.waitForTimeout(400); s = await q();
  ok(/You are in this group/.test(s.text) && /Asked. Waiting/.test(s.text) && /Not approved/.test(s.text) && await page.locator('#bbsGJ [data-gj="ask"]').count() === 1, w + ' results show in, asked, not approved and one Ask to join');
  ok(s.low >= 44 && s.font >= 16 && s.side, w + ' every tap 44 px or taller, no text under 16 px, no sideways scroll (' + s.low + ', ' + s.font + ')');
  await shot('gj-find');
  await page.click('#bbsGJ [data-gj="ask"]'); await page.waitForTimeout(300); s = await q();
  ok(await page.evaluate(() => window.__gjask) === 'c' && (s.text.match(/Asked. Waiting/g) || []).length === 2, w + ' Ask to join sends one request and shows Asked');
  await page.click('#bbsGJ [data-gj="yes"]'); await page.waitForTimeout(300); s = await q();
  ok(JSON.stringify(await page.evaluate(() => window.__gjans)) === '["willett-one","p1",true]' && !/asking to join/.test(s.text) && /People you let in \(2\)/.test(s.text), w + ' Let in: the request goes and the person is listed as let in');
  await page.click('#bbsGJ summary'); await page.click('#bbsGJ details [data-gj="no"] >> nth=0'); await page.waitForTimeout(300);
  ok((await page.evaluate(() => window.__gjans))[2] === false && /People you let in \(1\)/.test((await q()).text), w + ' Take out undoes it');
  await page.click('#bbsGroups [data-o="willett-one"]'); await page.waitForTimeout(1200);
  s = await q(); ok(!s.on && !s.btn, w + ' inside a group it is hidden');
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
  ({ browser, page, errs } = await go(w, 'MOCK.myGroups=[];window.__asks=[];HOME.limited=true;HOME.traveler=true;HOME.myTrips=[];HOME.sterling=null;HOME.ryder=null;HOME.willett=null;HOME.barnett=null;HOME.cox=null;HOME.barnettTrips=[];HOME.capture=[];HOME.groupAdmins={};HOME.myOrgs=[];'));
  s = await q();
  ok(s.on && !s.btn && /Find a group to join/.test(s.text) && !/asking/.test(s.text) && !/2-Man|Sample Ryder/.test(await page.evaluate(() => document.body.innerText)), w + ' someone in no group: no group shows, only the search');
  if (SH) await page.screenshot({ path: path.join(SH, 'gj-none-' + w + '.jpg'), type: 'jpeg', quality: 80 });
  ok(!errs.length, w + ' (no groups) no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
  ({ browser, page, errs } = await go(w, "HOME.viewAs={name:'Sample Someone',email:'x@example.invalid'};"));
  s = await q(); ok(!s.on && !s.btn, w + ' while viewing as someone it is off (nothing can be sent for them)');
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: Find a group to join');
process.exit(bad ? 1 : 0);
