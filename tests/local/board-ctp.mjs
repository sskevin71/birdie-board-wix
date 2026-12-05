// Checks the bbs-ctp block (P2, Santa's Revenge Dec 12 2026): closest-to-the-hole winners on /board Scores & results.
// usage: node tests/local/board-ctp.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-ctp-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__ctp = []; var CTPS = [];
MOCK.boardCtp = function (id) { if (window.__noCtp) return { title: 'Other', teamEvent: false, sideGames: '', holes: [], amount: null, units: [], saved: [] };
  return { title: "Santa's Revenge 3-Man Scramble", teamEvent: true, sideGames: 'Closest to the hole: two $150 team prizes, on the par 3 holes 8 and 13.', holes: [8, 13], amount: 150,
    units: [{ key: 't1', label: 'Able, A / Baker, B / Cole, C', flight: 1 }, { key: 't2', label: 'Dunn, D / Eads, E / Fox, F', flight: 2 }], saved: CTPS.slice() }; };
MOCK.boardCtpSave = function (id, list) { window.__ctp.push(list); var U = { t1: 'Able, A / Baker, B / Cole, C', t2: 'Dunn, D / Eads, E / Fox, F' };
  CTPS = list.filter(function (x) { return x.unit; }).map(function (x) { return { hole: x.hole, unit: x.unit, names: U[x.unit] + (x.note ? ' (' + x.note + ')' : ''), amount: x.amount === '' ? null : Number(x.amount), note: x.note }; });
  return { saved: CTPS.length, rows: CTPS }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const c = document.getElementById('ctpCard'); return c ? c.textContent : ''; });
  ok(/Closest to the hole/.test(s) && /Hole 8: not picked yet/.test(s) && /Hole 13: not picked yet/.test(s), w + ' Scores & results: one card with holes 8 and 13 ' + s.slice(0, 90));
  await page.click('#ctpOpen'); await page.waitForTimeout(1200);
  s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, holes: [...document.querySelectorAll('[data-ctp-h]')].map(x => x.getAttribute('data-ctp-h')), amt: (document.querySelector('[data-ctp-a="8"]') || {}).value, opts: document.querySelectorAll('[data-ctp-u="8"] option').length, side: document.documentElement.scrollWidth <= innerWidth + 1, small: [...document.querySelectorAll('#app button, #app select, #app input')].filter(b => b.offsetHeight && b.offsetHeight < 44).length }));
  ok(s.h === 'Closest to the hole' && s.holes.join() === '8,13' && s.amt === '150' && s.opts === 3, w + ' screen: holes 8 and 13, $150, the teams to pick ' + JSON.stringify(s));
  ok(s.side && s.small === 0, w + ' no sideways scroll, 44 px controls');
  await page.selectOption('[data-ctp-u="8"]', 't2'); await page.fill('[data-ctp-n="8"]', '4 ft 2 in');
  await page.selectOption('#ctpAdd', '17'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector('[data-ctp-u="8"]').value === 't2' && !!document.querySelector('[data-ctp-h="17"]')), w + ' Add a hole keeps what was picked');
  await page.click('#ctpSave'); await page.waitForTimeout(600);
  s = await page.evaluate(() => ({ sent: window.__ctp.slice(-1)[0], m: (document.getElementById('ctpMsg') || {}).textContent }));
  ok(s.sent.length === 3 && s.sent[0].hole === 8 && s.sent[0].unit === 't2' && s.sent[0].note === '4 ft 2 in' && String(s.sent[0].amount) === '150' && s.sent[1].unit === '', w + ' Save sends each hole (empty ones too) ' + JSON.stringify(s.sent));
  ok(/Saved: hole 8 Dunn, D \/ Eads, E \/ Fox, F \(4 ft 2 in\) \$150/.test(s.m), w + ' says what was saved: ' + s.m);
  if (w === 390) await page.screenshot({ path: '/tmp/w/ctp-390.png', fullPage: true });
  await page.click('#ctpBack'); await page.waitForTimeout(2000);
  s = await page.evaluate(() => (document.getElementById('ctpCard') || {}).textContent || '');
  ok(/Hole 8: Dunn, D \/ Eads, E \/ Fox, F \(4 ft 2 in\) · \$150/.test(s) && /Hole 13: not picked yet/.test(s), w + ' back on Scores: the card shows the winner ' + s.slice(0, 120));
  await page.evaluate(() => { window.__noCtp = 1; go('scores'); }); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => !document.getElementById('ctpCard')), w + ' an event with no closest-to-the-hole prize: no card');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
