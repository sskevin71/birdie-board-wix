// /board Scores & results for an own-ball pairs event (Modified Pinehurst, best ball, shamble): a Net box beside the Gross box, both
// partners' handicaps in the Hcp column, and Save sends the net. usage: node tests/local/board-own-net.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-ownnet-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__sc = []; MOCK.boardSaveScores = function (id, rows) { window.__sc.push(rows); return { saved: rows.length }; };
MOCK.boardScores = function () { var two = window.__two; return [
  { key: 't1', entryId: 'e1', flight: 1, status: 'entered', names: ['Able, A', 'Baker, B'], ownNet: true, hcps: [13, -2], handicap: 13, gross: 70, net: two ? 118 : 61, nDays: two ? 2 : 1, days: two ? [{ day: 1, gross: 70, net: 59 }, { day: 2, gross: 71, net: 59 }] : null },
  { key: 't2', entryId: 'e3', flight: 1, status: 'entered', names: ['Dunn, D', 'Eads, E'], ownNet: true, hcps: [8, null], handicap: 8, gross: null, net: null, nDays: two ? 2 : 1, days: two ? [{ day: 1, gross: null, net: null }, { day: 2, gross: null, net: null }] : null } ]; };
`);
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(1500); await page.evaluate(() => go('scores')); await page.waitForTimeout(2000);
  let s = await page.evaluate(() => ({ n: [...document.querySelectorAll('[data-n]')].map(i => i.value), h: document.querySelector('[data-g="e1"]').closest('tr').querySelector('td.n').textContent, p: document.querySelector('#app .card p.muted') && document.querySelector('#app').textContent.includes("best-ball gross and best-ball net"), wide: document.documentElement.scrollWidth <= innerWidth + 1 }));
  ok(s.n.join() === '61,' && s.h === '13 / +2' && s.p && s.wide, w + ' net boxes, both handicaps (plus shown as +2), the words, no sideways scroll ' + JSON.stringify(s));
  await page.fill('[data-g="e3"]', '75'); if (process.env.SHOT) { await page.screenshot({ path: process.env.SHOT.replace('.png', '-' + w + '.png') }); console.log(await page.evaluate(() => { const o = []; for (let e = document.querySelector('[data-n="e3"]'); e && e.id !== 'app'; e = e.parentElement) o.push(e.tagName + '.' + e.className + ' ' + getComputedStyle(e).display + ' ' + e.offsetHeight); return o.join(' < '); })); } await page.fill('[data-n="e3"]', '66'); await page.evaluate(() => saveScores()); await page.waitForTimeout(1200);
  s = await page.evaluate(() => window.__sc.slice(-1)[0]); ok(s.length === 2 && s[1].gross === 75 && s[1].net === 66 && s[0].net === 61, w + ' Save sends gross and net ' + JSON.stringify(s));
  if (process.env.SHOT && w === 390) await page.screenshot({ path: process.env.SHOT });
  await page.evaluate(() => { window.__two = true; return go('scores'); }); await page.waitForTimeout(1800);
  s = await page.evaluate(() => [...document.querySelectorAll('[data-n="e1"]')].map(i => i.dataset.day + ':' + i.value)); ok(s.join() === '1:59,2:59', w + ' two-day event: a net box for each day ' + s);
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | ')); await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
