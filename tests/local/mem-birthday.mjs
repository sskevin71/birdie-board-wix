// Checks P1 item 6 (Sterling MGA board plan, Dec 5 2026) on /members My Account: a Birthday (month, day, year) that
// saves as YYYY-MM-DD, can be left blank, and a half-filled one is not sent.
// usage: node tests/local/mem-birthday.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/mem-birthday-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
window.__acc = [];
MOCK.myAccount = { _id: 'm1', firstName: 'Sample', lastName: 'Member', ghin: '1234567', email: 'sample@example.com', preferences: {}, birthdate: '1962-03-07', defaultTee: 'White' };
MOCK.updateMyAccount = function (c) { window.__acc.push(JSON.parse(JSON.stringify(c))); return { ok: true }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w);
  page.setDefaultTimeout(8000); await page.waitForTimeout(1500);
  await page.evaluate(() => go('account')); await page.waitForTimeout(1500);
  // the compact block may fold My Account into bars: open every bar
  await page.evaluate(() => document.querySelectorAll('#app details:not([open])').forEach(d => d.open = true));
  let s = await page.evaluate(() => ({ m: (document.getElementById('a_bdM') || {}).value, d: (document.getElementById('a_bdD') || {}).value, y: (document.getElementById('a_bdY') || {}).value, side: document.documentElement.scrollWidth <= innerWidth }));
  ok(s.m === '03' && s.d === '7' && s.y === '1962' && s.side, w + ' Birthday shows month, day and year from the row (' + JSON.stringify(s) + ')');
  await page.evaluate(() => { document.getElementById('a_bdM').value = '11'; document.getElementById('a_bdD').value = '9'; document.getElementById('a_bdY').value = '1961'; saveAccount(); }); await page.waitForTimeout(800);
  s = await page.evaluate(() => window.__acc.slice(-1)[0]);
  ok(s && s.birthdate === '1961-11-09' && s.firstName === 'Sample', w + ' Save sends birthdate 1961-11-09 with the other fields');
  await page.evaluate(() => { document.getElementById('a_bdD').value = ''; saveAccount(); }); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ n: window.__acc.length, msg: (document.getElementById('msg') || {}).textContent || '' }));
  ok(s.n === 1 && /birthday/i.test(s.msg), w + ' a half-filled birthday is not sent and says why (' + s.msg + ')');
  await page.evaluate(() => { document.getElementById('a_bdM').value = ''; document.getElementById('a_bdY').value = ''; saveAccount(); }); await page.waitForTimeout(800);
  s = await page.evaluate(() => window.__acc.slice(-1)[0]);
  ok(s && s.birthdate === '' , w + ' all three blank clears it');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
