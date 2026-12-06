// Checks the bbs-golive block (Kevin, Dec 5 2026): on /board a Draft event can be made active from its form,
// and a failed save says why. usage: node tests/local/board-golive.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-golive-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__saves = [];
var _bse = MOCK.boardSaveEvent;
MOCK.boardSaveEvent = function (ev) { window.__saves.push(JSON.parse(JSON.stringify(ev))); if (window.__fail) throw new Error('Sample save problem'); return _bse(ev); };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w);
  page.setDefaultTimeout(8000);
  // the form of a draft
  await page.evaluate(() => { go('events', 'ev2') }); await page.waitForTimeout(2200);
  let s = await page.evaluate(() => ({ st: document.getElementById('f_status').value, go: !!document.getElementById('glGo'), save: [...document.querySelectorAll('#app button')].some(b => b.textContent.trim() === 'Save draft'), note: (document.getElementById('glNote') || {}).textContent || '' }));
  ok(s.st === 'draft' && s.go && s.save && /Draft: members can't sign up yet/.test(s.note), w + ' draft form: Save draft, Save and make active, and the draft line (' + JSON.stringify(s) + ')');
  await page.click('#glGo'); await page.waitForTimeout(1800);
  let sv = await page.evaluate(() => window.__saves.slice(-1)[0]);
  ok(sv && sv._id === 'ev2' && sv.status === 'open' && !!sv.title, w + ' Save and make active saves the whole form with Status Open');
  s = await page.evaluate(() => ({ st: (document.getElementById('f_status') || {}).value, go: !!document.getElementById('glGo'), note: (document.getElementById('glNote') || {}).textContent || '', msg: (document.getElementById('msg') || {}).textContent || '' }));
  ok(s.st === 'open' && !s.go && /Status: Open/.test(s.note) && /Saved/.test(s.msg), w + ' after it: the form says Open, one Save button, "Saved" shown (' + JSON.stringify(s) + ')');
  // a failed save says why
  await page.evaluate(() => { window.__fail = true; });
  await page.evaluate(() => { [...document.querySelectorAll('#app button')].find(b => b.textContent.trim() === 'Save').click(); }); await page.waitForTimeout(1200);
  ok(/Not saved: Sample save problem/.test(await page.evaluate(() => document.getElementById('msg').textContent)), w + ' a failed save shows its reason');
  await page.evaluate(() => { window.__fail = false; });
  // choosing Draft by hand brings the two buttons back
  await page.evaluate(() => { const b = document.querySelector('#app > .ef1-su:not(.ef1-open) > .ef1-h'); if (b) b.click(); }); // Status is in the Sign-up & field bar (bbs-ef1, Dec 6 2026)
  await page.selectOption('#f_status', 'draft'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!document.getElementById('glGo')), w + ' setting Status back to Draft shows Save and make active again');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
