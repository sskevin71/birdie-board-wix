// Compact screens of the charity event app (block bbs-ch1; source ch-body.html, put in by ch-apply.mjs). Sample data: ch-mocks.js.
//   node tests/local/ch-compact.mjs      prints PASS or FAIL lines
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-app.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample"}'));
let bad = 0; const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(file, path.join(here, 'ch-mocks.js'), w);
  await page.waitForTimeout(2000);
  const tab = async t => { await page.click(`[role=tab]:has-text("${t}")`); await page.waitForTimeout(500); };
  const vis = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(x => x.offsetHeight).length, sel);
  ok(await page.evaluate(() => !!document.getElementById('bbs-ch1') && (() => { const t = document.querySelector('.ch-tabs'); return t.scrollWidth - t.clientWidth <= 1; })()), w + ' block on the page, tabs do not scroll sideways');
  const n = await page.locator('[role=tab]').count(); const hs = [];
  for (let i = 0; i < n; i++) {
    await page.locator('[role=tab]').nth(i).click(); await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const mn = document.querySelector('.ch-main'); return { tab: document.querySelector('[role=tab][aria-selected=true]').innerText.trim().replace(/\n/g, ' '), s: +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2), side: document.documentElement.scrollWidth > innerWidth + 1 || mn.scrollWidth > mn.clientWidth + 1, err: window.__ch1err || '' }; });
    hs.push(r.tab + ' ' + r.s); ok(!r.err, w + ' ' + r.tab + ' block error ' + r.err); ok(!r.side, w + ' ' + r.tab + ' scrolls sideways'); ok(r.s <= 1.5, w + ' ' + r.tab + ' is ' + r.s + ' screens');
  }
  console.log('heights', w, hs.join(' | '));
  // Who's signed up: 6 one-line teams, Show all 18, Find shows every match, Edit opens the team form
  await tab("Who's signed up");
  ok(await vis('.ch1-team') === 6 && /Show all 18/.test(await page.textContent('.ch1-more')), w + ' teams: 6 rows and Show all 18');
  ok(await page.evaluate(() => Math.max(...[...document.querySelectorAll('.ch1-team')].filter(x => x.offsetHeight).map(x => x.offsetHeight)) <= 66), w + ' a team is one short row');
  await page.click('.ch1-more'); await page.waitForTimeout(300); ok(await vis('.ch1-team') === 18, w + ' Show all shows 18 teams');
  await page.click('.ch1-more'); await page.waitForTimeout(300);
  await page.fill('#tm-f', 'Reyes'); await page.waitForTimeout(500);
  ok(await vis('.ch1-team') >= 2 && await page.evaluate(() => document.activeElement.id === 'tm-f' && !document.querySelector('.ch1-more')), w + ' Find shows every match and keeps the cursor');
  await page.fill('#tm-f', ''); await page.waitForTimeout(400);
  await page.click('.ch1-team button:has-text("Edit") >> nth=1'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => (document.querySelector('#tm-n') || {}).value === 'Team Baker'), w + ' Edit opens the team form');
  await page.click('#tm-cancel'); await page.waitForTimeout(400);
  // Sponsors: a bar per level, one open; Edit opens the sponsor form
  await tab('Sponsors');
  let r = await page.evaluate(() => ({ bars: document.querySelectorAll('.ch1-bar').length, open: document.querySelectorAll('.ch1-acc:not(.ch1-shut)').length, n: [...document.querySelectorAll('.ch1-n')].map(x => x.textContent).join() }));
  ok(r.bars === 7 && r.open === 1 && r.n === '1,1,3,3,3,3', w + ' sponsor level bars (6 levels + Sponsor views, B113) ' + JSON.stringify(r));
  await page.click('.ch1-bar:has-text("Birdie")'); await page.waitForTimeout(300);
  ok(await vis('.ch1-sp') === 3 && await page.evaluate(() => document.querySelectorAll('.ch1-acc:not(.ch1-shut)').length === 1), w + ' Birdie opens with 3 sponsors, the others shut');
  await page.click('.ch1-acc:not(.ch1-shut) button:has-text("Edit") >> nth=0'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => (document.querySelector('#sp-co') || {}).value === 'Sample Sponsor 3'), w + ' Edit opens the sponsor form');
  await page.click('#sp-cancel'); await page.waitForTimeout(400);
  // Sponsor levels: 5 showing, Save still sends all 10 with their prices
  await tab('Sponsor levels');
  ok(await vis('#lv-list [data-l]') === 5 && /Show all 10 levels/.test(await page.textContent('.ch1-more')), w + ' levels: 5 showing');
  await page.fill('#lv-list [data-p="0"]', '5100'); await page.click('#lv-save'); await page.waitForTimeout(500);
  r = await page.evaluate(() => { const s = window.__saved[window.__saved.length - 1]; return { k: s[0], n: s[1].length, p0: s[1][0].price, p9: s[1][9].price, l9: s[1][9].level }; });
  ok(r.k === 'tiers' && r.n === 10 && r.p0 === 5100 && r.p9 === 950 && r.l9 === 'In kind', w + ' Save levels sends all 10 ' + JSON.stringify(r));
  // Money: Not paid yet open with 6 rows; Donations opens and its add row is there
  await tab('Money');
  r = await page.evaluate(() => ({ open: [...document.querySelectorAll('.ch1-acc:not(.ch1-shut) .ch1-tx')].map(x => x.textContent).join(), rows: [...document.querySelectorAll('.ch1-acc:not(.ch1-shut) .ch-row')].filter(x => x.offsetHeight).length }));
  ok(r.open === 'Not paid yet' && r.rows === 6, w + ' Money ' + JSON.stringify(r));
  await page.click('.ch1-bar:has-text("Donations")'); await page.waitForTimeout(300);
  ok(await vis('#dn-n') === 1 && await vis('#dn-add') === 1, w + ' Donations opens with its add row');
  // Extras & contests: the form on top, the two lists shut; Contests opens and saves all 5
  await tab('Extras');
  ok(await page.evaluate(() => document.querySelectorAll('.ch1-acc.ch1-shut').length === 2) && await vis('#ex-save') === 1, w + ' Extras: lists shut under the form');
  await page.click('.ch1-bar:has-text("Contests")'); await page.waitForTimeout(300); await page.click('#ct-save'); await page.waitForTimeout(500);
  r = await page.evaluate(() => { const s = window.__saved[window.__saved.length - 1]; return { k: s[0], n: s[1].length }; });
  ok(r.k === 'contests' && r.n === 5, w + ' Save contests sends all 5 ' + JSON.stringify(r));
  ok(!errs.length, w + ' page errors ' + errs.join(' ; '));
  await browser.close();
  // signed-out visitor: home and sponsors only, nothing broken
  const v = await open(file, path.join(here, 'ch-mocks.js'), w);
  await v.page.addInitScript(() => { window.__CHV = { public: 1 }; }); await v.page.reload(); await v.page.waitForTimeout(2000);
  const pv = await v.page.evaluate(() => ({ tabs: document.querySelectorAll('[role=tab]').length, rows: [...document.querySelectorAll('.ch-card .ch-row')].filter(x => x.offsetHeight).length, more: (document.querySelector('.ch1-more') || {}).textContent, edit: document.querySelectorAll('.ch-main button.ch-btn').length, err: window.__ch1err || '' }));
  ok(pv.tabs === 2 && pv.rows === 6 && /Show all 14/.test(pv.more) && pv.edit === 0 && !pv.err, w + ' signed-out visitor ' + JSON.stringify(pv)); ok(!v.errs.length, w + ' visitor page errors ' + v.errs.join(';'));
  await v.browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS charityApp.js');
process.exit(bad ? 1 : 0);
