// Checks the bbs-qt block on /board (Kevin, Dec 15 2026): the phone Skins & Hole-in-One sign-up. One row a player with flight,
// tee time and hole; a Skins box and an HIO box that save at once (one player, one box a call); find by name; show by tee
// time / flight / A–Z with a pick list; another board member's ticks arrive within 5 seconds and flash; a box being saved
// on this phone is not overwritten by that read. Made-up people only.
// usage: node tests/local/board-qt.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-qt-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + fs.readFileSync(path.join(here, 'qt-mocks.js'), 'utf8'));
const shots = process.argv[3] || '';
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(9000);
  await page.evaluate(() => go('home')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => { var b = document.getElementById('qtOpenHome'); return !!b && b.nextElementSibling === document.querySelector('#app .qa') && /Skins & HIO sign-up/.test(b.textContent); }), w + ' Today: 📱 Skins & HIO sign-up button right above the tiles');
  ok(await page.evaluate(() => TABS.some(t => t[0] === 'qt')), w + ' in All pages');
  await page.evaluate(() => go('cmoney')); await page.waitForTimeout(1800);
  ok(await page.evaluate(() => document.querySelectorAll('#qtOpenCm').length === 1), w + ' Club money: one 📱 button');
  await page.click('#qtOpenCm'); await page.waitForTimeout(1200);
  let s = await page.evaluate(() => ({ h: document.querySelector('#app h2').textContent, rows: document.querySelectorAll('[data-qt-row]').length, mode: (document.querySelector('[data-qt-mode].on') || {}).textContent, g: [...document.querySelectorAll('.qt-g')].map(x => x.textContent).slice(0, 3), count: document.getElementById('qtCount').textContent, first: document.querySelector('[data-qt-row] .qt-n span').textContent }));
  ok(/Skins & HIO sign-up/.test(s.h) && s.rows === 65 && s.mode === 'Tee time', w + ' opens on the field, grouped by tee time ' + JSON.stringify([s.rows, s.mode]));
  ok(s.g[0] === '8:00 AM · Hole 1 (4)' && s.g[1] === '8:00 AM · Hole 10 (4)' && /8:08 AM · Hole 1/.test(s.g[2]), w + ' tee time groups in time order: ' + s.g.join(' | '));
  ok(/Flight \d · 8:00 AM · Hole 1/.test(s.first), w + ' each row shows flight, tee time and hole: ' + s.first);
  ok(/Skins 2 paid/.test(s.count) && /HIO 3 paid/.test(s.count) && /65 players/.test(s.count), w + ' counts: ' + s.count);
  if (shots && w === 390) await page.screenshot({ path: shots + '/1-by-tee-time.png' });
  // tick skins
  await page.click('[data-qt-row="e5"] [data-qt-box="skins"]', { force: true }); await page.waitForTimeout(500);
  s = await page.evaluate(() => ({ c: window.__qt.calls.slice(-1)[0], on: document.querySelector('[data-qt-row="e5"] .qt-pill.on') ? document.querySelector('[data-qt-row="e5"] .qt-pill.on').textContent : '', msg: document.getElementById('qtMsg').textContent, count: document.getElementById('qtCount').textContent, save: !!document.getElementById('qtSave') || /Save \d/.test(document.getElementById('app').innerText) }));
  ok(s.c && s.c.join() === 'ev0,e5,skins,true' && /✓ Skins/.test(s.on) && /skins \$20 paid/.test(s.msg) && /Skins 3 paid/.test(s.count) && !s.save, w + ' a tick saves at once (one player, one box), no Save button: ' + JSON.stringify(s.c) + ' ' + s.on);
  await page.click('[data-qt-row="e5"] [data-qt-box="hio"]', { force: true }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__qt.calls.slice(-1)[0].join() === 'ev0,e5,hio,true' && document.querySelectorAll('[data-qt-row="e5"] .qt-pill.on').length === 2), w + ' HIO tick too: both boxes green');
  await page.click('[data-qt-row="e5"] [data-qt-box="skins"]', { force: true }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__qt.calls.slice(-1)[0].join() === 'ev0,e5,skins,false' && document.querySelectorAll('[data-qt-row="e5"] .qt-pill.on').length === 1), w + ' tap again takes skins off');
  // back pay, guest, paid ahead
  s = await page.evaluate(() => ({ back: (document.querySelector('[data-qt-row="e9"] .qt-note') || {}).textContent, hio9: document.querySelector('[data-qt-row="e9"] [data-qt-box="hio"]').closest('label').textContent, guest: document.querySelectorAll('[data-qt-row="g1"] .qt-pill').length, gtxt: document.querySelector('[data-qt-row="g1"]').textContent, ahead: (document.querySelector('[data-qt-row="e7"] .qt-pill.lock') || {}).textContent }));
  ok(/HIO \$15 includes \$10 back pay \(2 missed events\)/.test(s.back) && /\$15/.test(s.hio9), w + ' back pay shown on the HIO box and under the name: ' + s.back);
  ok(s.guest === 1 && /guest/.test(s.gtxt), w + ' guest: Skins box only');
  ok(/paid ahead/.test(s.ahead || ''), w + ' paid ahead: HIO shown ticked, locked');
  // find a name
  await page.fill('#qtQ', 'wig'); await page.waitForTimeout(300);
  s = await page.evaluate(() => [...document.querySelectorAll('[data-qt-row] .qt-n b')].map(b => b.textContent));
  ok(s.length === 1 && /Wiggins/.test(s[0]) && await page.evaluate(() => document.activeElement && document.activeElement.id === 'qtQ'), w + ' find a name: ' + s.join());
  if (shots && w === 390) await page.screenshot({ path: shots + '/3-find-a-name.png' });
  await page.fill('#qtQ', ''); await page.waitForTimeout(200);
  // by flight + pick one flight
  await page.click('[data-qt-mode="flight"]'); await page.waitForTimeout(300);
  s = await page.evaluate(() => ({ g: [...document.querySelectorAll('.qt-g')].map(x => x.textContent), opts: [...document.querySelectorAll('#qtPick option')].map(o => o.textContent) }));
  ok(s.g[0] === 'Flight 1 (16)' && s.g.length === 4 && s.g[3] === 'Flight 4 (17)' && s.opts[0] === 'All flights' && s.opts.length === 5, w + ' by flight: ' + s.g.join(' | '));
  await page.selectOption('#qtPick', 'Flight 3'); await page.waitForTimeout(300);
  s = await page.evaluate(() => ({ n: document.querySelectorAll('[data-qt-row]').length, g: [...document.querySelectorAll('.qt-g')].map(x => x.textContent) }));
  ok(s.n === 16 && s.g.join() === 'Flight 3 (16)', w + ' pick one flight: ' + JSON.stringify(s));
  if (shots && w === 390) await page.screenshot({ path: shots + '/2-one-flight.png' });
  await page.click('[data-qt-mode="tee"]'); await page.waitForTimeout(300);
  await page.selectOption('#qtPick', '8:16 AM · Hole 1'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelectorAll('[data-qt-row]').length === 4), w + ' pick one tee time: its 4 players');
  await page.selectOption('#qtPick', ''); await page.waitForTimeout(200);
  await page.click('[data-qt-mode="az"]'); await page.waitForTimeout(300);
  s = await page.evaluate(() => [...document.querySelectorAll('[data-qt-row] .qt-n b')].map(b => b.textContent.toLowerCase()));
  ok(s.length === 65 && JSON.stringify(s) === JSON.stringify(s.slice().sort((a, b) => a.localeCompare(b))) && !(await page.evaluate(() => !!document.getElementById('qtPick'))), w + ' A–Z: all players in name order');
  await page.click('[data-qt-mode="tee"]'); await page.waitForTimeout(300);
  // a second board member ticks: arrives within 5 seconds, flashes, says who
  await page.evaluate(() => { window.__qt.other('e12', { sk: true, skBy: 'Lee' }); window.__qt.other('e13', { hio: true, hioBy: 'Lee' }); });
  await page.waitForTimeout(5600);
  s = await page.evaluate(() => ({ t12: document.querySelector('[data-qt-row="e12"] .qt-pill').textContent, on13: document.querySelectorAll('[data-qt-row="e13"] .qt-pill.on').length, flash: document.querySelectorAll('.qt-flash').length, live: document.getElementById('qtLive').textContent, polls: window.__qt.polls }));
  ok(/✓ Skins/.test(s.t12) && /by Lee/.test(s.t12) && s.on13 === 1 && s.flash === 2 && s.polls >= 1, w + ' another board member\'s ticks show within 5 seconds, flash, say who: ' + JSON.stringify(s));
  // a box being saved here is not overwritten by the 5-second read
  await page.evaluate(() => { var c = window.call; window.call = function (fn, ...a) { if (fn === 'boardQuickTick') return new Promise(r => setTimeout(() => r(c(fn, ...a)), 6500)); return c(fn, ...a); }; window.__qt.other('e20', { sk: false }); });
  await page.click('[data-qt-row="e20"] [data-qt-box="skins"]', { force: true }); await page.waitForTimeout(5800);
  s = await page.evaluate(() => (document.querySelector('[data-qt-row="e20"] .qt-pill') || {}).textContent);
  ok(/Saving/.test(s) && /✓/.test(s), w + ' while saving, the 5-second read leaves that box alone: ' + s);
  await page.waitForTimeout(1500);
  s = await page.evaluate(() => (document.querySelector('[data-qt-row="e20"] .qt-pill') || {}).textContent);
  ok(/✓ Skins/.test(s) && !/Saving/.test(s), w + ' then it shows saved: ' + s);
  // a refused tick goes back
  await page.evaluate(() => { window.__qt.refuse = 'That player is not in this event\'s field.'; });
  await page.click('[data-qt-row="e21"] [data-qt-box="skins"]', { force: true }); await page.waitForTimeout(7500);
  s = await page.evaluate(() => ({ on: document.querySelectorAll('[data-qt-row="e21"] .qt-pill.on').length, m: document.getElementById('qtMsg').textContent }));
  ok(s.on === 0 && /not in this event/.test(s.m), w + ' a refused tick goes back and says why: ' + s.m);
  await page.evaluate(() => { window.__qt.refuse = ''; });
  // new player added to the field by someone else: list reloads
  await page.evaluate(() => window.__qt.addPlayer());
  await page.waitForTimeout(5600);
  ok(await page.evaluate(() => document.querySelectorAll('[data-qt-row]').length === 66), w + ' a player added to the field shows without reopening');
  if (shots && w === 390) { await page.evaluate(() => { window.scrollTo(0, 0); }); await page.screenshot({ path: shots + '/4-ticked.png' }); }
  s = await page.evaluate(() => ({ side: document.documentElement.scrollWidth <= innerWidth + 1, small: [...document.querySelectorAll('#app button, #app select, #app input:not([type=checkbox]), #app .qt-pill')].filter(b => b.offsetHeight && b.offsetHeight < 44).map(b => b.id || b.textContent).slice(0, 4), tiny: [...document.querySelectorAll('#app .qt-row *, #app .qt-top *')].filter(x => x.offsetHeight && parseFloat(getComputedStyle(x).fontSize) < 16).map(x => x.tagName + ':' + x.textContent).slice(0, 4) }));
  ok(s.side && !s.small.length && !s.tiny.length, w + ' no sideways scroll, 44 px controls, no text under 16 px ' + JSON.stringify(s));
  await page.click('#qtBack'); await page.waitForTimeout(6000);
  ok(await page.evaluate(() => S.cur === 'home'), w + ' Back to Today');
  const polls = await page.evaluate(() => window.__qt.polls); await page.waitForTimeout(5600);
  ok(await page.evaluate(p => window.__qt.polls === p, polls), w + ' leaving the screen stops the 5-second read');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
