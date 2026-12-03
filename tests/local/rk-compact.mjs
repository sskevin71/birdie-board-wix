// Compact screens of Bill Henry's Weekend Rack (block bbs-rk1; source rk-body.html, put in by rk-apply.mjs). Sample store: rk-mocks.js.
//   node tests/local/rk-compact.mjs      prints PASS or FAIL lines
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = fs.readFileSync(path.join(here, '../../src/public/rackApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'rk-app.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
let bad = 0; const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(file, path.join(here, 'rk-mocks.js'), w);
  await page.waitForTimeout(2500);
  const tab = async t => { await page.click(`[role=tab]:has-text("${t}")`); await page.waitForTimeout(600); };
  const vis = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(x => x.offsetHeight).length, sel);
  ok(await page.evaluate(() => !!document.getElementById('bbs-rk1') && (() => { const t = document.querySelector('.rk-tabs'); return t.scrollWidth - t.clientWidth <= 1; })()), w + ' block on the page, tabs do not scroll sideways');
  const n = await page.locator('[role=tab]').count(); const hs = [];
  for (let i = 0; i < n; i++) {
    await page.locator('[role=tab]').nth(i).click(); await page.waitForTimeout(600);
    const r = await page.evaluate(() => { const mn = document.querySelector('.rk-main'); return { tab: document.querySelector('[role=tab][aria-selected=true]').innerText.trim().replace(/\n/g, ' '), s: +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2), side: document.documentElement.scrollWidth > innerWidth + 1 || mn.scrollWidth > mn.clientWidth + 1, err: window.__rk1err || '' }; });
    hs.push(r.tab + ' ' + r.s); ok(!r.err, w + ' ' + r.tab + ' block error ' + r.err); ok(!r.side, w + ' ' + r.tab + ' scrolls sideways'); ok(r.s <= 1.5, w + ' ' + r.tab + ' is ' + r.s + ' screens');
  }
  console.log('heights', w, hs.join(' | '));
  // This weekend: Groups open, How the game works shut
  await tab('This weekend');
  let r = await page.evaluate(() => [...document.querySelectorAll('.rk1-acc')].map(c => c.querySelector('.rk1-tx').textContent + (c.classList.contains('rk1-shut') ? ' shut' : ' open')).join());
  ok(r === 'Groups open,How the game works shut', w + ' This weekend ' + r);
  // Who's in: Golfers open (not the group text), 6 of 24, Find shows matches, In saves the day
  await tab("Who's in");
  r = await page.evaluate(() => ({ open: [...document.querySelectorAll('.rk1-acc:not(.rk1-shut) .rk1-tx')].map(x => x.textContent).join(), more: (document.querySelector('.rk1-more') || {}).textContent }));
  ok(r.open === 'Golfers' && /Show all 24/.test(r.more) && await vis('.rk-tog') === 6, w + " Who's in " + JSON.stringify(r));
  await page.fill('#rk-f', 'Young'); await page.waitForTimeout(500);
  ok(await vis('.rk-tog') === 1 && await page.evaluate(() => document.activeElement.id === 'rk-f'), w + ' Find shows the match and keeps the cursor');
  await page.click('.rk-tog button.in'); await page.waitForTimeout(600);
  r = await page.evaluate(() => { const s = window.__sets[window.__sets.length - 1]; return s && /\/days\//.test(s[0]) && Object.keys(s[1].status).length; });
  ok(r === 23, w + ' In saves the day with every status (' + r + ')');
  await page.fill('#rk-f', ''); await page.waitForTimeout(400);
  // Groups: a bar per group, the first open; moving a man still saves
  await tab('Groups');
  r = await page.evaluate(() => ({ bars: document.querySelectorAll('.rk-grp.rk1-acc').length, open: document.querySelectorAll('.rk-grp.rk1-acc:not(.rk1-shut)').length, h: Math.max(...[...document.querySelectorAll('.rk1-mv')].filter(x => x.offsetHeight).map(x => x.offsetHeight)) }));
  ok(r.bars === 4 && r.open === 1 && r.h <= 60, w + ' Groups ' + JSON.stringify(r));
  await page.click('.rk-grp >> nth=2 >> h4'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('.rk-grp.rk1-acc')].map(g => g.classList.contains('rk1-shut') ? 0 : 1).join('') === '0010'), w + ' Group 3 opens, the others shut');
  // Scores: a bar per group; Enter card opens the card
  await tab('Scores');
  await page.click('.rk-grp:not(.rk1-shut) button:has-text("Enter card") >> nth=0'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.querySelectorAll('.rk-main input[data-h]').length === 18), w + ' Enter card opens 18 holes');
  // Results & money: Team games open; Who collects: 6 one-line rows, a tap shows its lines
  await tab('Results');
  await page.click('.rk1-bar:has-text("Who collects")'); await page.waitForTimeout(300);
  r = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.rk1-pay')].filter(x => x.offsetHeight).length, h: Math.max(...[...document.querySelectorAll('.rk1-pay')].filter(x => x.offsetHeight).map(x => x.offsetHeight)) }));
  ok(r.rows === 6 && r.h <= 50, w + ' Who collects ' + JSON.stringify(r));
  await page.click('.rk1-pay >> nth=0'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector('.rk1-pay.rk1-on .mut').offsetHeight > 0), w + ' a payout row opens to its lines');
  // Golfers & numbers: one line a golfer, 6 of 24; a number still saves
  await tab('Golfers');
  r = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.rk1-g')].filter(x => x.offsetHeight).length, h: Math.max(...[...document.querySelectorAll('.rk1-g')].filter(x => x.offsetHeight).map(x => x.offsetHeight)), all: document.querySelectorAll('.rk1-g .rk-num').length }));
  ok(r.rows === 6 && r.h <= 60 && r.all === 24, w + ' golfers ' + JSON.stringify(r));
  await page.fill('.rk1-g .rk-num >> nth=0', '9'); await page.keyboard.press('Tab'); await page.waitForTimeout(600);
  r = await page.evaluate(() => { const s = window.__sets[window.__sets.length - 1]; return s && s[0]; });
  ok(/numbers/.test(r || ''), w + ' a number saves (' + r + ')');
  // Setup: every field on the page, the notes are a shut bar
  await tab('Setup');
  ok(await vis('label.rk-row input, label.rk-row select') >= 14 && await page.evaluate(() => document.querySelectorAll('.rk1-acc.rk1-shut').length === 1), w + ' Setup fields and notes bar');
  ok(!errs.length, w + ' page errors ' + errs.join(' ; '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS rackApp.js');
process.exit(bad ? 1 : 0);
