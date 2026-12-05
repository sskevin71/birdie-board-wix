// Checks the bbs-sutest block (Sterling MGA board plan P1 item 9, Dec 5 2026): /board → Events → an event → "Test sign-up
// messages" shows two sample members' Sign Up screens and the event's player messages; nothing is sent or saved.
// usage: node tests/local/board-sutest.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-sutest-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
MOCK.boardSignupTest = function (id) { window.__sut = id; return { event: { _id: id, title: 'Sample Event' }, stored: true,
  samples: [{ name: 'Sample Golfer One', tee: 'White', handicap: 14, entered: 'You are signed up from the White tees \\u2014 your tournament handicap is 14.', waitlist: 'The field is full. You are #1 on the waitlist.', money: 'Charged: Skins $20. Payment collection: not connected yet.', moneyWait: 'You are on the waitlist, so nothing is charged yet.' },
            { name: 'Sample Golfer Two', tee: 'Gold', handicap: 21, entered: 'You are signed up from the Gold tees \\u2014 your tournament handicap is 21.', waitlist: 'The field is full. You are #2 on the waitlist.', money: '', moneyWait: '' }],
  messages: [{ kind: 'announce', audience: 'all members', sendAt: '2027-01-10T06:00:00Z', status: 'suggested', subject: 'Sign up is open', text: 'Line one\\nLine two', sms: null, perPlayer: false },
             { kind: 'handicap', audience: 'each player entered', sendAt: '2027-02-10T18:00:00Z', status: 'approved', subject: 'Your handicap: 14', text: 'Sample,\\nYou will play to: 14', sms: 'Sterling MGA: you play to 14', perPlayer: true }] }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2500);
  await page.evaluate(() => { go('events', 'ev2') }); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => !!document.querySelector('#msgs #suBtn')), w + ' the event\'s Messages to players card has "Test sign-up messages"');
  await page.evaluate(() => document.getElementById('suBtn').click()); await page.waitForTimeout(1500);
  let s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, id: window.__sut, t: document.getElementById('app').textContent, secs: document.querySelectorAll('#app .su-sec').length, open: document.querySelectorAll('#app .su-in').length }));
  ok(s.h === 'Test sign-up messages' && s.id === 'ev2' && /Sample members, made up\. Nothing is saved, charged or sent/.test(s.t), w + ' screen opens for that event and says it is samples only');
  ok(s.secs === 3 && s.open === 1 && /You are signed up from the White tees/.test(s.t) && /You are #1 on the waitlist/.test(s.t) && /Charged: Skins \$20/.test(s.t), w + ' What Sign Up shows: in the field, waitlist and the charge line, open first');
  await page.evaluate(() => document.querySelector('[data-su="m1"]').click()); await page.waitForTimeout(300);
  s = await page.evaluate(() => ({ t: document.getElementById('app').textContent, open: document.querySelectorAll('#app .su-in').length }));
  ok(s.open === 1 && /You will play to: 14/.test(s.t) && /you play to 14/.test(s.t) && /Filled in for Sample Golfer One/.test(s.t), w + ' a message opens (one at a time) with its email and text');
  ok(await page.evaluate(() => !window.__calls.some(c => /Send|Save/.test(c))), w + ' nothing sent or saved');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  await page.evaluate(() => document.getElementById('suBack').click()); await page.waitForTimeout(1800);
  ok(await page.evaluate(() => S.cur === 'events' && !!document.getElementById('f_status')), w + ' Back returns to the event form');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
