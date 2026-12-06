// Checks P4 item 14 on /board: the results preview and Current results show the scorecard-playoff notes of a flight.
// usage: node tests/local/board-playoffs.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-po-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
var _pv0 = MOCK.boardPreviewResults; MOCK.boardPreviewResults = function () { var fl = _pv0().flights; fl[0].notes = ['Tie for 1st Gross (money): Team <b>One</b>, Team Two — not played off, no hole-by-hole scores to play off. They tie and split.', 'Decided by scorecard playoff (hardest handicap hole first): Able.'];
  (fl[0].rows || []).forEach(function (r, i) { if (i === 0) { r.decidedByPlayoff = true; r.placeText = r.placeText || '1st Gross'; } }); return { flights: fl }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.evaluate(() => { S.ev = S.ev || (S.events && S.events[0] && S.events[0]._id) || 'ev1'; return R.curres(S.ev); }); await page.waitForTimeout(1500);
  let s = await page.evaluate(() => ({ n: [...document.querySelectorAll('.bbs-po-note')].map(x => x.textContent), b: !!document.querySelector('.bbs-po-note b'), cp: /\(card playoff\)/.test(document.body.innerHTML) && !/&lt;span style/.test(document.body.innerHTML) }));
  ok(s.n.length === 2 && /not played off/.test(s.n[0]) && /Decided by scorecard playoff/.test(s.n[1]), w + ' Current results: both notes under the flight ' + JSON.stringify(s.n).slice(0, 160));
  ok(!s.b, w + ' note text is escaped');
  ok(s.cp, w + ' "(card playoff)" mark shows as a mark, not as code');
  await page.evaluate(() => { document.getElementById('app').innerHTML = '<div id="pv"></div>'; return preview(); }); await page.waitForTimeout(800);
  s = await page.evaluate(() => [...document.querySelectorAll('#pv .bbs-po-note')].map(x => x.textContent));
  ok(s.length === 2, w + ' results preview: notes shown');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
