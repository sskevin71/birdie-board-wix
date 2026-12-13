// Kevin, Dec 13 2026: /members, an event with live scoring off. Block bbs-lv2 (lv2-block.html, apply name lv2).
// usage: node tests/local/mem-lv2.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mk = path.join(os.tmpdir(), 'mem-lv2-mocks.js');
fs.writeFileSync(mk, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + "\n;MOCK.eventDayEvents = [{ id: 'evOff', title: 'Sample Event Off', startDate: new Date().toISOString(), canCapture: false, liveOff: true }, { id: 'evOn', title: 'Sample Event On', startDate: new Date().toISOString(), canCapture: false }];\n(function(){ var l0 = MOCK.liveLeaderboard; MOCK.liveLeaderboard = function (id) { var L = l0.apply(this, arguments); if (id === 'evOff') { L.liveOff = true; L.flights = []; L.official = []; L.cardsIn = 0; } return L; }; })();\n");
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], mk, w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.waitForTimeout(3000);
  const d = await page.evaluate(() => [...document.querySelectorAll('.bbs-day')].map(x => ({ t: x.querySelector('.t').textContent, btns: [...x.querySelectorAll('button')].map(b => b.textContent.trim()).join('|'), note: (x.querySelector('.lv2-n') || {}).textContent || '' })));
  const off = d.find(x => /Off/.test(x.t)), on = d.find(x => /On/.test(x.t));
  ok(d.length === 2, w + ' two event-day cards (' + d.length + ')');
  ok(off && off.btns === '' && /Live scoring is off/.test(off.note), w + ' the off event has no Score hole by hole or Live leaderboard button and says why');
  ok(on && /Score hole by hole/.test(on.btns) && /Live leaderboard/.test(on.btns) && !on.note, w + ' the other event keeps both buttons');
  await page.evaluate(() => go('live', 'evOff')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => { const L = document.getElementById('bbsLive'), n = L && L.querySelector('.lv2-off'); return !!n && /Live scoring is off/.test(n.textContent) && parseFloat(getComputedStyle(n).fontSize) >= 16 && L.querySelector('.meta').offsetParent === null; }), w + ' the live board of the off event says scoring is off');
  await page.evaluate(() => go('live', 'evOn')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => { const L = document.getElementById('bbsLive'); return !!L && !L.querySelector('.lv2-off') && L.querySelector('.meta').offsetParent !== null; }), w + ' the live board of the other event is as before');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
