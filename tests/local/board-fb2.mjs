// Checks the bbs-fb2 block (Kevin, Dec 5 2026): /board Food & beverage shows the club's menu as tick boxes; an orderer fills
// what it is for, date, time and people, ticks items (with how many and the menu's choices) and sends; a board admin who
// is not an orderer sees the menu only. Sample menu items only (made up here, not the club's file).
// usage: node tests/local/board-fb2.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mocks = (can) => { const f = '/tmp/board-fb2-mocks-' + can + '.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
var F2 = [
  { id: 'i1', category: 'Sample appetizers', name: 'Sample Wings', price: '$2.00 per piece', unit: 'piece', desc: 'Sample wings with a sauce', perPerson: false, choices: ['Ranch', 'Blue Cheese'], pick: 1 },
  { id: 'i2', category: 'Sample appetizers', name: 'Sample Tenders', price: '$6.00 per serving', unit: 'serving', desc: '', perPerson: true, choices: ['Ketchup', 'BBQ', 'Ranch'], pick: 2 },
  { id: 'i3', category: 'Sample buffets', name: 'Sample BBQ Buffet', price: '$27 per person', unit: 'person', desc: 'Sample sides', perPerson: true, choices: [], pick: 0 } ];
window.__sent = [];
MOCK.boardMyTools = { name: 'Sample', title: 'Director', owner: false, fb: true, fbOrder: ${can}, treasurer: false };
MOCK.boardFbHome = { isOwner: false, canOrder: ${can}, club: 'Sample Club', menu: { sample: false, items: F2 }, recipient: { hasEmail: true, name: 'Sample Clubhouse', email: 'club@example.invalid' }, canSend: ${can}, orders: [], duties: {} };
MOCK.boardFbSend = function (o) { window.__sent.push(o); return { ok: true, sent: true, status: 'Sent to Sample Clubhouse', order: { id: 'o1', by: 'Sample', forDate: o.forDate, forTime: o.forTime, people: o.people, eventName: o.eventName, items: [], status: 'Sent', sent: true }, draft: null }; };
`); return f; };
for (const w of [390, 1280]) {
  let { browser, page, errs } = await open(process.argv[2], mocks(true), w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2200);
  await page.evaluate(() => go('fb')); await page.waitForTimeout(1500);
  let s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, bars: [...document.querySelectorAll('.f2-bar')].map(b => b.textContent), boxes: document.querySelectorAll('[data-f2t]').length, send: (document.getElementById('f2Send') || {}).disabled }));
  ok(/Club menu and food order/.test(s.h) && s.bars.length === 3 && s.boxes === 2 && s.send === true, w + ' orderer: category bars (first open), tick boxes, Send waits ' + JSON.stringify(s.bars));
  await page.fill('#f2Ev', 'Sample lunch'); await page.fill('#f2Date', '2027-02-13'); await page.fill('#f2Time', '11:30'); await page.fill('#f2Ppl', '40');
  await page.check('[data-f2t="i2"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => document.getElementById('f2q_i2').value === '40'), w + ' a per-person item starts at the head count (40)');
  await page.check('[data-f2t="i1"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => document.getElementById('f2q_i1').value === '1'), w + ' a per-piece item starts at 1');
  await page.fill('#f2q_i1', '80');
  ok(await page.evaluate(() => document.getElementById('f2Send').disabled && /Sample Wings: pick one/.test(document.getElementById('f2Sum').textContent)), w + ' Send waits until the picks are made');
  await page.check('[data-f2c="i1"][value="Ranch"]'); await page.check('[data-f2c="i2"][value="BBQ"]'); await page.check('[data-f2c="i2"][value="Ranch"]'); await page.check('[data-f2c="i2"][value="Ketchup"]').catch(() => {});
  s = await page.evaluate(() => ({ k: document.querySelector('[data-f2c="i2"][value="Ketchup"]').checked, dis: document.getElementById('f2Send').disabled, sum: document.getElementById('f2Sum').textContent }));
  ok(!s.k && !s.dis && /80 × Sample Wings: Ranch/.test(s.sum) && /40 × Sample Tenders: BBQ, Ranch/.test(s.sum), w + ' pick 2 stops at two; summary lists both items ' + s.sum.slice(0, 90));
  await page.fill('#f2Note', 'Sample note');
  await page.click('#f2Send'); await page.waitForTimeout(800);
  s = await page.evaluate(() => window.__sent[0] || {});
  ok(s.forDate === '2027-02-13' && s.forTime === '11:30' && s.people === 40 && s.eventName === 'Sample lunch' && s.note === 'Sample note' && JSON.stringify(s.items) === '[{"id":"i1","qty":80,"choices":["Ranch"]},{"id":"i2","qty":40,"choices":["BBQ","Ranch"]}]', w + ' Send sends date, time, people, what it is for, items with how many and picks');
  ok(await page.evaluate(() => /Sent to Sample Clubhouse/.test(document.getElementById('app').textContent) && !document.querySelector('[data-f2t]:checked')), w + ' it says sent and the ticks clear');
  await page.fill('#f2Q', 'buffet'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelectorAll('.f2-it').length === 1 && document.activeElement.id === 'f2Q'), w + ' Find narrows the menu and keeps typing');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  ({ browser, page, errs } = await open(process.argv[2], mocks(false), w)); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2200); await page.evaluate(() => go('fb')); await page.waitForTimeout(1500);
  s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, boxes: document.querySelectorAll('[data-f2t]').length, send: !!document.getElementById('f2Send'), t: document.getElementById('app').textContent }));
  ok(s.h.trim() === '🍽️ Club menu' && !s.boxes && !s.send && /Zip Rodgers, Kurt Lilley and Kevin place the orders/.test(s.t) && /Sample Wings/.test(s.t), w + ' other board admins: menu only, no tick boxes or Send');
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
