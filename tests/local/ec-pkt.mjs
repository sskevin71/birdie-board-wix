// DESK-004 step 2 (Dec 7 2026): '+ Starting packet' on a charity event's Sponsor levels (block bbs-pkt in
// eventCenterApp.js, tests/local/pkt-block.html, apply name pkt). Sample data only.
// usage: node tests/local/codec.mjs dec src/public/eventCenterApp.js /tmp/ec.html && node tests/local/ec-pkt.mjs /tmp/ec.html
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="charity-one"]'); await page.waitForTimeout(1200);
  ok(!(await page.$('#pktBtn')), w + ' not on the event page itself');
  await page.click('#gvEdit'); await page.waitForTimeout(600);
  await page.click('#ce1Nav button[data-ce1="Levels"]'); await page.waitForTimeout(200);
  const lv = () => page.$$eval('#bbsGV [data-tier]', r => r.map(x => [x.querySelector('.tl').value, x.querySelector('.tp').value, x.querySelector('.ts').value]));
  const before = await lv();
  const b = await page.evaluate(() => { const e = document.getElementById('pktBtn'); return e ? { vis: !!e.offsetParent, h: e.offsetHeight, fs: parseFloat(getComputedStyle(e).fontSize) } : null; });
  ok(b && b.vis && b.h >= 44 && b.fs >= 16, w + ' button beside + Add a level, 44 px, 16 px text');
  await page.fill('#bbsGV [data-tier] >> nth=0 >> .tl', 'Eagle'); // a typed name the packet also has: kept, not doubled
  await page.click('#pktBtn'); await page.waitForTimeout(400);
  const after = await lv();
  const added = after.slice(before.length);
  const PK = ['Presenting / Title', 'Eagle', 'Birdie', 'Par', 'Hole sponsor (pick your hole)', 'Tee-box sign', 'Beverage cart', 'Breakfast', 'Lunch', 'Awards', 'Golf cart', 'Longest drive', 'Closest to the pin', 'Putting contest', 'Mulligan sponsor', 'Raffle sponsor', 'Golfer gift', 'Scoring / Live Leaderboard', 'In-kind / auction donor'];
  const had = new Set(['eagle'].concat(before.slice(1).map(r => r[0].trim().toLowerCase())));
  const want = PK.filter(n => !had.has(n.toLowerCase()));
  ok(after[0][0] === 'Eagle' && after.slice(1, before.length).every((r, i) => r.join() === before[i + 1].join()), w + ' the levels already there are kept as typed');
  ok(want.length >= 14 && added.map(r => r[0]).join('|') === want.join('|') && added.every(r => r[1] === ''), w + ' the ' + want.length + ' packet levels the event lacks added in packet order (Eagle and the sample\'s own names skipped), prices blank');
  ok(added.find(r => r[0] === 'Hole sponsor (pick your hole)')[2] === '18' && added.find(r => r[0] === 'In-kind / auction donor')[2] === '', w + ' how many from the packet');
  const m = await page.$eval('#pktMsg', e => e.textContent);
  ok(new RegExp('^' + want.length + ' levels added, prices blank\\. Tap Save').test(m), w + ' says what it did (' + m + ')');
  await page.click('#pktBtn'); await page.waitForTimeout(300);
  ok((await lv()).length === after.length && /already has every level/.test(await page.$eval('#pktMsg', e => e.textContent)), w + ' a second tap adds nothing');
  ok(!(await page.evaluate(() => window.__saved)), w + ' nothing saved before Save');
  await page.click('#ce1Nav button[data-ce1="Details"]'); await page.waitForTimeout(150);
  await page.click('#chSave'); await page.waitForTimeout(900);
  const sv = await page.evaluate(() => { const a = window.__saved; return a ? a[2].charity.tiers : null; });
  ok(sv && sv.length === after.length && sv.some(t => t.level === 'Golfer gift' && String(t.slots) === '1' && (t.price === '' || t.price == null)), w + ' Save sends the packet levels with the event');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
