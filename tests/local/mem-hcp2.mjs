// Kevin, Dec 13 2026: handicaps keep two decimals on the Add cards screen. usage: node tests/local/mem-hcp2.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const add = `
;(function(){ var H = function(){ var a = []; for (var i = 0; i < 18; i++) a.push(null); return a; };
MOCK.eventDayEvents = [{ id: 'evS', title: 'Sample Scramble', startDate: new Date().toISOString(), canCapture: true }];
MOCK.captureAccess = { ok: true };
MOCK.captureInfo = function () { return { isAdmin: true, event: { id: 'evS', title: 'Sample Scramble', format: '3-person scramble', teamScore: true }, pars: [4,4,3,5,4,4,3,5,4,4,4,3,5,4,4,3,5,4], si: null, photos: [],
  groups: [{ key: '1A', time: '9:00', posted: false, players: [{ entryId: 'c1', status: 'entered', name: 'Sample Able / Sample Baker / Sample Charlie', hcp: 11, tee: '', flight: 1, holes: H(), team: true, size: 3 }] }] }; };
window.__set = null;
MOCK.setEntryHandicap = function (ev, id, hcp, why) { window.__set = { ev: ev, id: id, hcp: hcp }; return { ok: true, entryId: id, was: null, hcp: Math.round(hcp * 100) / 100, net: null, team: true }; };
})();
`;
const mk = path.join(os.tmpdir(), 'mem-hcp2-mocks.js');
fs.writeFileSync(mk, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + add);
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], mk, w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  let asked = '';
  page.on('dialog', async d => { if (/new handicap/.test(d.message())) { asked = d.message(); await d.accept('10.75'); } else await d.accept(''); });
  await page.waitForTimeout(2500);
  await page.evaluate(() => go('capture', 'evS')); await page.waitForTimeout(1500);
  await page.click('.cap-grps button[data-g="1A"]'); await page.waitForTimeout(400);
  await page.click('.cap-grps button[data-n="1"]'); await page.waitForTimeout(600);
  await page.click('.cap-pl .hcp-ed'); await page.waitForTimeout(900);
  ok(/two decimals/.test(asked), w + ' the handicap box says two decimals are kept');
  const s = await page.evaluate(() => ({ sent: window.__set, btn: document.querySelector('.cap-pl .hcp-ed').textContent }));
  ok(s.sent && s.sent.hcp === 10.75 && s.sent.id === 'c1', w + ' 10.75 is sent as typed (' + JSON.stringify(s.sent && s.sent.hcp) + ')');
  ok(/Hcp 10\.75/.test(s.btn), w + ' the row then shows Hcp 10.75');
  await page.evaluate(() => { document.querySelectorAll('.cap-pl input').forEach(i => { i.value = '4'; i.dispatchEvent(new Event('input', { bubbles: true })); }); });
  await page.waitForTimeout(300);
  const net = await page.evaluate(() => document.querySelector('.cap-pl [data-nt]').textContent);
  ok(net === '61.25', w + ' net under the holes keeps two decimals: 72 - 10.75 = ' + net);
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
