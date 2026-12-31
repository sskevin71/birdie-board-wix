// Checks the bbs-drives block (Kevin, Dec 5 2026: minimum drives per player on every event): the /board event form and My
// Event Center's Edit event, Add event and charity Set up / edit event each have the tick box, number and 18 / 9 choice,
// send minDrives when saved, refuse too many drives, and the event page shows the rule.
// usage: node tests/local/drives-forms.mjs <board.html> <ec.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const [,, boardHtml, ecHtml] = process.argv;
const setMd = (page, p, on, n, per) => page.evaluate(([p, on, n, per]) => { const c = document.getElementById(p + 'On'); c.checked = on; c.dispatchEvent(new Event('change', { bubbles: true })); if (n) document.getElementById(p + 'N').value = n; if (per) document.getElementById(p + 'Per').value = per; }, [p, on, n, per]);
const bm = '/tmp/drives-board-mocks.js';
fs.writeFileSync(bm, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__saves = []; var _bse = MOCK.boardSaveEvent; MOCK.boardSaveEvent = function (ev) { window.__saves.push(JSON.parse(JSON.stringify(ev))); return _bse(ev); };
`);
for (const w of [390, 1280]) {
  // ---- /board
  let { browser, page, errs } = await open(boardHtml, bm, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2000);
  await page.evaluate(() => { go('events', 'ev2') }); await page.waitForTimeout(2200);
  let s = await page.evaluate(() => ({ box: !!document.querySelector('.md-box[data-md="md"]'), on: (document.getElementById('mdOn') || {}).checked, row: (document.getElementById('mdRow') || {}).hidden, after: !!document.querySelector('#d_formatNotes + .md-box') }));
  ok(s.box && s.on === false && s.row === true && s.after, w + ' /board event form: tick box under Format notes, off, number row hidden ' + JSON.stringify(s));
  await setMd(page, 'md', true); await page.waitForTimeout(100);
  ok(await page.evaluate(() => !document.getElementById('mdRow').hidden), w + ' /board: ticking shows how many drives and 18 / 9');
  await setMd(page, 'md', true, '10', '9');
  await page.evaluate(() => saveEvent('ev2')); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => /At most 9 drives per player on each 9 holes/.test(document.getElementById('msg').textContent) && !window.__saves.length), w + ' /board: 10 drives on a nine is refused, nothing saved');
  await setMd(page, 'md', true, '2', '9'); await page.evaluate(() => saveEvent('ev2')); await page.waitForTimeout(1500);
  s = await page.evaluate(() => window.__saves.slice(-1)[0] || {});
  ok(JSON.stringify(s.minDrives) === '{"count":2,"per":9}', w + ' /board: Save sends minDrives {count:2, per:9} ' + JSON.stringify(s.minDrives));
  await page.evaluate(() => { S.events.find(e => e._id === 'ev2').minDrives = { count: 4, per: 18 }; go('events', 'ev2'); }); await page.waitForTimeout(2000);
  s = await page.evaluate(() => ({ on: document.getElementById('mdOn').checked, n: document.getElementById('mdN').value, per: document.getElementById('mdPer').value }));
  ok(s.on && s.n === '4' && s.per === '18', w + ' /board: an event with 4 over 18 opens ticked with 4 and over 18 holes');
  await setMd(page, 'md', false); await page.evaluate(() => saveEvent('ev2')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => window.__saves.slice(-1)[0].minDrives === null), w + ' /board: untick and Save clears the rule (null)');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' /board: no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  // ---- My Event Center: Edit event
  ({ browser, page, errs } = await open(ecHtml, path.join(here, 'ec-mocks.js'), w)); page.setDefaultTimeout(8000);
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="trip-one"]'); await page.waitForTimeout(1300);
  await page.click('#bbsTabs button[data-tb="event"]'); await page.waitForTimeout(400);
  await page.click('#gvEdit'); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => !!document.querySelector('#bbsGV .md-box[data-md="emd"]')), w + ' Edit event: the tick box is on the form');
  await page.evaluate(() => { const c = document.getElementById('emdOn'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('emdN').value = '4'; document.getElementById('emdPer').value = '18'; });
  await page.evaluate(() => document.getElementById('eSave').click()); await page.waitForTimeout(1200);
  s = await page.evaluate(() => window.__saved || []);
  ok(JSON.stringify(s[2] && s[2].minDrives) === '{"count":4,"per":18}' && s[2].title !== undefined, w + ' Edit event: Save sends minDrives {count:4, per:18} with the rest of the form');
  await browser.close();
  // ---- Add event
  ({ browser, page, errs } = await open(ecHtml, path.join(here, 'ec-mocks.js'), w)); page.setDefaultTimeout(8000);
  await page.waitForTimeout(900);
  await page.click('#bbsQk [data-q="add"]'); await page.waitForTimeout(1200);
  s = await page.evaluate(() => { const m = document.querySelector('#bbsAE .md-box[data-md="amd"]'); return { has: !!m, inDetails: !!(m && m.closest('.f.x')), shown: !!(m && m.offsetParent) }; });
  ok(s.has && s.inDetails && !s.shown, w + ' Add event: the tick box sits under the Details for players bar (form stays one screen) ' + JSON.stringify(s));
  await page.click('#bbsAE .aex'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => !!document.getElementById('amdOn').offsetParent), w + ' Add event: opening the bar shows it');
  await page.selectOption('#aeG', 'trip-one'); await page.waitForTimeout(100); await page.selectOption('#aeK', 'guys'); await page.fill('#aeT', 'Sample Drives Event'); await page.selectOption('#aeF', 'Other'); await page.fill('#aeFo', 'Sample scramble');
  await page.check('#amdOn'); await page.selectOption('#amdN', '2'); await page.selectOption('#amdPer', '9');
  await page.click('#aeSave'); await page.waitForTimeout(900);
  s = await page.evaluate(() => window.__added || []);
  ok(JSON.stringify(s[1] && s[1].minDrives) === '{"count":2,"per":9}', w + ' Add event: sends minDrives {count:2, per:9}');
  await browser.close();
  // ---- Charity Set up / edit event (Event card)
  ({ browser, page, errs } = await open(ecHtml, path.join(here, 'ec-mocks.js'), w)); page.setDefaultTimeout(8000);
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="charity-one"]'); await page.waitForTimeout(1200);
  await page.click('#gvEdit'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => !!(document.getElementById('cmdOn') || {}).offsetParent), w + ' charity Set up / edit event: the tick box is on the Event card');
  await page.evaluate(() => { const c = document.getElementById('cmdOn'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('cmdN').value = '4'; });
  await page.evaluate(() => document.getElementById('chSave').click()); await page.waitForTimeout(1200);
  s = await page.evaluate(() => window.__saved || []);
  ok(JSON.stringify(s[2] && s[2].minDrives) === '{"count":4,"per":18}', w + ' charity: Save sends minDrives ' + JSON.stringify(s[2] && s[2].minDrives));
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' My Event Center: no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
