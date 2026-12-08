// B120 piece 2 (Dec 8 2026): roster import preview card on a group event's Players tab (block bbs-rimp in eventCenterApp.js,
// tests/local/rimp-block.html, apply name rimp). Sample data only; the mock stands in for backend groupImportPreview.
// usage: node tests/local/codec.mjs dec src/public/eventCenterApp.js /tmp/ec.html && node tests/local/ec-rimp.mjs /tmp/ec.html
import { open } from './harness.mjs';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const csv = 'Player,E-mail,Notes,Hdcp,Team\n' + Array.from({ length: 144 }, (_, i) => 'Sample Golfer ' + (i + 1) + ',golfer' + (i + 1) + '@example.invalid,,' + (i % 30) + ',' + (1 + Math.floor(i / 4))).join('\n') + '\n,,,,\n';
const file = path.join(os.tmpdir(), 'bbs-rimp-144.csv'); fs.writeFileSync(file, csv);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="charity-one"]'); await page.waitForTimeout(1200);
  ok(!(await page.$('#bbsRI')), w + ' not on a charity event');
  await page.goto('file://' + path.resolve(process.argv[2])); await page.waitForTimeout(1500);
  await page.click('#bbsGroups [data-o="game-one"]'); await page.waitForTimeout(1200);
  const tab = await page.$('#bbsTabs button[data-tb="people"]'); if (tab) { await tab.click(); await page.waitForTimeout(700); }
  ok(await page.evaluate(() => { const g = document.getElementById('bbsGG'), r = document.getElementById('bbsRI'); return !!(g && r && g.nextElementSibling === r); }), w + ' card sits right after the Guests card');
  ok(/import a list of players/i.test(await page.$eval('#bbsRI h3', e => e.textContent)), w + ' title names it (Players tab)');
  if (await page.evaluate(() => document.getElementById('bbsRI').classList.contains('bbs-cx-shut'))) { await page.click('#bbsRI > h3'); await page.waitForTimeout(300); }
  ok(await page.evaluate(() => !!document.getElementById('riFile').offsetParent), w + ' opens to the file box');
  await page.click('#riGo'); await page.waitForTimeout(500);
  ok(/Choose a file or paste/.test(await page.$eval('#bbsRI .rie', e => e.textContent)) && !(await page.evaluate(() => window.__rimp)), w + ' an empty list asks for one and calls nothing');
  await page.setInputFiles('#riFile', file); await page.waitForTimeout(600);
  ok((await page.$eval('#riTxt', e => e.value)).split('\n').length >= 145, w + ' the chosen file is read into the box');
  await page.click('#riGo'); await page.waitForTimeout(800);
  const a = await page.evaluate(() => window.__rimp);
  ok(a && a[0] === 'game-one' && a[3] === 'add', w + ' asks the backend for an Add preview of this event');
  const sum = await page.$eval('#bbsRI .risum', e => e.textContent);
  ok(/144 people read · 1 bad row/.test(sum) && /Did you mean/.test(sum), w + ' counts first: ' + sum);
  const what = await page.$eval('#bbsRI details[data-ri="what"]', e => ({ open: e.open, t: e.textContent }));
  ok(what.open && /New: 144/.test(what.t) && /Players after: 154/.test(what.t), w + ' What this would do is open with New and Players after');
  const secs = await page.$$eval('#bbsRI details[data-ri]', d => d.map(x => x.getAttribute('data-ri') + (x.open ? '+' : '')).join(' '));
  ok(secs === 'what+ cols bad near add chg', w + ' other parts shut: ' + secs);
  await page.click('#bbsRI details[data-ri="cols"] summary'); await page.waitForTimeout(200);
  const cols = await page.$eval('#bbsRI details[data-ri="cols"]', e => e.textContent);
  ok(/Hdcp → Handicap \(guessed: check it\)/.test(cols) && /Notes → not used/.test(cols) && /Not in the list: Phone/.test(cols), w + ' columns found / guessed / unused / missing');
  await page.click('#bbsRI details[data-ri="add"] summary'); await page.waitForTimeout(200);
  ok((await page.$$('#bbsRI details[data-ri="add"] .ril')).length === 8, w + ' new players: 8 shown first');
  await page.click('#bbsRI [data-all="add"]'); await page.waitForTimeout(500);
  ok((await page.$$('#bbsRI details[data-ri="add"] .ril')).length === 144, w + ' Show all lists all 144');
  await page.click('#bbsRI [data-md="replace"]'); await page.waitForTimeout(900);
  const b = await page.evaluate(() => window.__rimp);
  const wt = await page.$eval('#bbsRI details[data-ri="what"]', e => e.textContent);
  ok(b[3] === 'replace' && /Coming off: 1/.test(wt) && /Players after: 146/.test(wt) && !!(await page.$('#bbsRI details[data-ri="off"]')), w + ' Replace shows who comes off and the total after');
  ok(/nothing has been added, changed or removed/.test(await page.$eval('#bbsRI .rifoot', e => e.textContent)), w + ' says it is a preview');
  const calls = await page.evaluate(() => window.__calls);
  ok(!calls.some(f => /groupAddGuest|groupRemoveGuest|groupSet|groupSave/.test(f)), w + ' nothing saved: ' + calls.filter(f => /group/.test(f)).join(','));
  const small = await page.evaluate(() => [...document.querySelectorAll('#bbsRI button, #bbsRI summary')].filter(e => e.offsetParent).filter(e => e.offsetHeight < 44 || parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.textContent.trim().slice(0, 20)));
  ok(!small.length, w + ' taps 44 px, text 16 px ' + small.join('|'));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
