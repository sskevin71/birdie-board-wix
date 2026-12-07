// B113 piece 3: sponsor view counts on the charity event page (block bbs-spv, tests/local/spv-block.html, apply name spv).
//   node tests/local/charity-spv.mjs      prints PASS / FAIL lines (sample data ch-mocks.js; a test browser never sends)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
import { cleanBatch } from '../../src/backend/sponsorStats.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-spv.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample"}'));
const pub = path.join(os.tmpdir(), 'ch-spv-pub.js'); fs.writeFileSync(pub, 'window.__CHV={public:1};\n' + fs.readFileSync(path.join(here, 'ch-mocks.js'), 'utf8'));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const hide = (page) => page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
for (const w of [390, 1280]) {
  // Visitor: Event home shows 6 sponsors, Show all 14; the Sponsors tab is gone; one batch of 14 'web' views
  let { browser, page, errs } = await open(file, pub, w);
  await page.waitForTimeout(1200);
  let r = await page.evaluate(() => ({ pub: document.documentElement.dataset.spv, n: Object.keys(window.__spv.seen).length, tabs: [...document.querySelectorAll('[role=tab]')].filter(t => t.offsetHeight).map(t => t.textContent.trim()) }));
  ok(r.pub === 'pub' && r.n === 6, w + ' visitor: 6 sponsors seen on Event home ' + JSON.stringify(r));
  ok(!r.tabs.some(t => /Sponsors/.test(t)) && r.tabs.length === 1, w + ' visitor has no Sponsors tab ' + JSON.stringify(r.tabs));
  await page.click('.ch1-more'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => Object.keys(window.__spv.seen).length) === 14, w + ' Show all: 14 seen');
  ok(await page.evaluate(() => window.__spv.batch === null && !window.__spv.sent()), w + ' nothing sent while the page is open');
  await hide(page); await page.waitForTimeout(100);
  const b = JSON.parse(await page.evaluate(() => window.__spv.batch) || 'null');
  const c = cleanBatch(b);
  ok(b && b.placement === 'web' && b.eventId === 'sample' && b.items.length === 14 && b.items.every(i => i.views === 1 && i.clicks === 0) && /^[A-Za-z0-9]{24}$/.test(b.viewer), w + ' one batch: event, web, 14 sponsors x 1 view');
  ok(c && c.items.length === 14, w + ' the batch passes cleanBatch');
  await hide(page);
  ok(await page.evaluate(() => window.__spv.sent()), w + ' sent once');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | '));
  await browser.close();
  // Organizer: nothing counted, Sponsors tab still there
  ({ browser, page, errs } = await open(file, path.join(here, 'ch-mocks.js'), w));
  await page.waitForTimeout(1200);
  r = await page.evaluate(() => ({ pub: document.documentElement.dataset.spv || '', n: Object.keys(window.__spv.seen).length, sp: [...document.querySelectorAll('[role=tab]')].some(t => t.offsetHeight && /Sponsors/.test(t.textContent)) }));
  await page.click('[role=tab]:has-text("Sponsors") >> nth=0'); await page.waitForTimeout(500); await hide(page);
  r.batch = await page.evaluate(() => window.__spv.batch);
  ok(!r.pub && r.n === 0 && r.sp && r.batch === null, w + ' organizer: nothing counted, Sponsors tab kept ' + JSON.stringify(r));
  // B113 piece 4: Sponsor views bar at the end of the Sponsors tab, shut; opens with totals and 6 rows; Show all; report
  r = await page.evaluate(() => { const c = document.getElementById('spv-card'), m = document.querySelector('.ch-main'); return { at: !!c && m.lastElementChild === c, shut: !!c && c.classList.contains('ch1-shut'), calls: window.__calls.filter(x => x === 'charitySponsorStats').length }; });
  ok(r.at && r.shut && r.calls === 1, w + ' organizer: Sponsor views bar last and shut, read once ' + JSON.stringify(r));
  await page.click('#spv-card .ch1-bar'); await page.waitForTimeout(400);
  r = await page.evaluate(() => ({ sum: document.querySelector('#spv-card .spv-sum').textContent, rows: [...document.querySelectorAll('#spv-card .spv-r:not(.spv-h)')].filter(x => x.offsetHeight).length, first: document.querySelector('#spv-card .spv-r:not(.spv-h) b').textContent, open: document.querySelectorAll('.ch1-acc:not(.ch1-shut)').length, side: document.documentElement.scrollWidth > innerWidth + 1, s: +((document.querySelector('.ch-main').getBoundingClientRect().top + document.querySelector('.ch-main').scrollHeight) / innerHeight).toFixed(2) }));
  ok(/^952 views · 60 browsers · 0 clicks/.test(r.sum) && r.rows === 6 && r.first === 'Sample Sponsor 1' && r.open === 1 && !r.side && r.s <= 1.5, w + ' open: totals, 6 rows, one bar open, ' + r.s + ' screens ' + JSON.stringify(r));
  await page.click('#spv-all'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('#spv-card .spv-r:not(.spv-h)')].filter(x => x.offsetHeight).length) === 14, w + ' Show all: 14 sponsors');
  await page.click('#spv-rep-btn'); await page.waitForTimeout(300);
  r = await page.evaluate(() => { const d = document.getElementById('spv-rep'); return { n: d.querySelectorAll('section').length, t: d.querySelector('section').innerText, price: /\$/.test(d.innerText), cover: d.getBoundingClientRect().height >= innerHeight - 1 }; });
  ok(r.n === 14 && /Sample Sponsor 1/.test(r.t) && /Sample Charity Classic 2027/.test(r.t) && /72 players/.test(r.t) && /Event web page\s+120\s+60\s+0/.test(r.t) && !r.price && r.cover, w + ' report: a page per sponsor, event, players, placement line, no price ' + JSON.stringify(r).slice(0, 200));
  await page.click('#spv-close'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => !document.getElementById('spv-rep')), w + ' Close shuts the report');
  // The other tabs carry no bar
  await page.click('[role=tab]:has-text("Money")'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !document.getElementById('spv-card')), w + ' Money tab: no Sponsor views bar');
  ok(!errs.length, w + ' organizer no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS');
