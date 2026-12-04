// Compact screens of the /scorecards app (block bbs-sc1; source sc-body.html, put in by sc-apply.mjs). Sample data: cap-mocks.js.
//   node tests/local/sc-compact.mjs      prints PASS or FAIL lines (about 70 s)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = fs.readFileSync(path.join(here, '../../src/public/captureApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'sc-app.html'); fs.writeFileSync(file, JSON.parse(m[1]));
const mocks = path.join(here, 'cap-mocks.js');
let bad = 0; const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
const start = async (w, v) => { const o = await open(file, mocks, w); if (v) { await o.page.addInitScript('window.__CAPV=' + JSON.stringify(v)); await o.page.reload(); } await o.page.waitForTimeout(2600); return o; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await start(w);
  const H = () => page.evaluate(() => ({ s: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), side: document.documentElement.scrollWidth > innerWidth + 1, err: window.__sc1err || '' }));
  const size = async name => { const r = await H(); hs.push(name + ' ' + r.s); ok(!r.err, w + ' ' + name + ' block error ' + r.err); ok(!r.side, w + ' ' + name + ' scrolls sideways'); ok(r.s <= 1.5, w + ' ' + name + ' is ' + r.s + ' screens'); };
  const vis = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(x => x.offsetHeight).length, sel);
  const hs = [];
  // Scorecards: 14 groups → 6 bars, all shut, Show all, Find
  ok(await page.evaluate(() => !!document.getElementById('bbs-sc1')), w + ' block on the page');
  let r = await page.evaluate(() => ({ g: document.querySelectorAll('.card.grp.sc1-g').length, open: document.querySelectorAll('.sc1-g:not(.sc1-shut)').length, more: (document.getElementById('sc1More') || {}).textContent, find: !!document.querySelector('#sc1Bar input'), first: document.getElementById('main').firstElementChild.className }));
  ok(r.g === 14 && r.open === 0 && await vis('.sc1-g') === 6 && /Show all 14 groups/.test(r.more) && r.find, w + ' groups ' + JSON.stringify(r));
  await size('Scorecards');
  ok(await page.evaluate(() => Math.max(...[...document.querySelectorAll('.sc1-g')].filter(x => x.offsetHeight).map(x => x.offsetHeight)) <= 66), w + ' a shut group is one short bar');
  await page.click('#sc1More'); await page.waitForTimeout(300); ok(await vis('.sc1-g') === 14, w + ' Show all shows 14');
  await page.click('#sc1More'); await page.waitForTimeout(300); ok(await vis('.sc1-g') === 6, w + ' Show fewer shows 6');
  await page.fill('#sc1Bar input', 'naquin'); await page.waitForTimeout(400);
  r = await page.evaluate(() => ({ n: [...document.querySelectorAll('.sc1-g')].filter(x => x.offsetHeight).length, all: [...document.querySelectorAll('.sc1-g')].filter(x => x.offsetHeight).every(c => /naquin/i.test(c.textContent)), focus: document.activeElement === document.querySelector('#sc1Bar input') }));
  ok(r.n >= 1 && r.n < 14 && r.all && r.focus, w + ' Find shows only the groups with the name and keeps the cursor ' + JSON.stringify(r));
  await page.fill('#sc1Bar input', 'zzz'); await page.waitForTimeout(300); ok(await vis('.sc1-g') === 0 && await vis('#sc1None') === 1, w + ' Find with no match says so');
  await page.fill('#sc1Bar input', ''); await page.waitForTimeout(300);
  // open a group: one open at a time, short rows, the four group buttons
  await page.click('.sc1-g >> nth=1 >> h3'); await page.waitForTimeout(2200);
  r = await page.evaluate(() => { const c = document.querySelector('.sc1-g:not(.sc1-shut)'); const rows = [...c.querySelectorAll('.prow')]; return { open: document.querySelectorAll('.sc1-g:not(.sc1-shut)').length, key: c.querySelector('h3').textContent.trim().slice(0, 7), rowH: Math.max(...rows.map(x => x.offsetHeight)), aria: c.querySelector('button[data-cap][data-p]').getAttribute('aria-label'), btnW: c.querySelector('button[data-cap][data-p]').offsetWidth, btns: [...c.querySelectorAll(':scope>div.center>button')].filter(b => b.offsetHeight >= 44).length, exp: c.querySelector('h3').getAttribute('aria-expanded') }; });
  ok(r.open === 1 && r.key === 'Hole 2B' && r.rowH <= (w < 700 ? 70 : 60) && /^Capture card: /.test(r.aria) && r.btnW >= 44 && r.btns === 4 && r.exp === 'true', w + ' open group ' + JSON.stringify(r));
  await size('A group open');
  await page.click('.sc1-g >> nth=3 >> h3'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('.sc1-g')].map(g => g.classList.contains('sc1-shut') ? 0 : 1).join('').slice(0, 6) === '000100'), w + ' another group opens, the first shuts');
  await page.click('.sc1-g:not(.sc1-shut) .bbs-gq'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => { const q = document.querySelector('.sc1-g:not(.sc1-shut) .bbs-gqr'); return !!q && q.offsetHeight > 100 && q.getBoundingClientRect().right <= innerWidth; }), w + ' QR code for this group still draws in the card');
  await page.click('.sc1-g:not(.sc1-shut) .bbs-gq'); await page.waitForTimeout(400);
  // Check the scores: one player open at a time, a typed score is kept, Post sends every row
  await page.click('.sc1-g:not(.sc1-shut) [data-type]'); await page.waitForTimeout(900);
  r = await page.evaluate(() => ({ p: document.querySelectorAll('.sc1-p').length, open: [...document.querySelectorAll('.sc1-p')].map(c => c.classList.contains('sc1-shut') ? 0 : 1).join(''), lab: document.querySelector('.sc1-p>.center').getAttribute('data-sc1'), key: !!document.querySelector('.sc1-keyb'), legend: document.querySelector('.legend').offsetHeight }));
  ok(r.p === 4 && r.open === '1000' && /^Total \d+/.test(r.lab) && r.key && r.legend === 0, w + ' Check the scores ' + JSON.stringify(r));
  await size('Check the scores');
  await page.click('.sc1-keyb'); await page.waitForTimeout(200); ok(await page.evaluate(() => document.querySelector('.legend').offsetHeight > 0), w + ' Colour key opens');
  await page.click('.sc1-keyb');
  const box = page.locator('.sc1-p:not(.sc1-shut) .cell input').first(); await box.click(); await box.fill('9'); await page.locator('.sc1-p:not(.sc1-shut) .cell input').nth(1).click(); await page.waitForTimeout(500);
  r = await page.evaluate(() => ({ open: [...document.querySelectorAll('.sc1-p')].map(c => c.classList.contains('sc1-shut') ? 0 : 1).join(''), v: document.querySelector('.sc1-p .cell input').value, key: document.querySelector('.legend').offsetHeight }));
  ok(r.open === '1000' && r.v === '9' && r.key === 0, w + ' after a typed score the same player is open ' + JSON.stringify(r));
  await page.click('.sc1-p >> nth=2 >> .center >> nth=0'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('.sc1-p')].map(c => c.classList.contains('sc1-shut') ? 0 : 1).join('') === '0010'), w + ' third player opens, the first shuts');
  await page.click('#post'); await page.waitForTimeout(1200);
  r = await page.evaluate(() => { const s = window.__saved; return s && { key: s.key, rows: s.rows.length, holes: s.rows.every(x => x.holes.length === 18), first: s.rows[0].holes[0], open: [...document.querySelectorAll('.sc1-g:not(.sc1-shut) h3')].map(h => h.textContent.trim().slice(0, 7)).join() }; });
  ok(r && r.key === 'Hole 4B' && r.rows === 4 && r.holes && r.first === 9 && r.open === 'Hole 4B', w + ' Post sends all four cards and the group is still open ' + JSON.stringify(r));
  // Live board: 10 rows and your own, Show all, Find a name
  await page.click('#tLive'); await page.waitForTimeout(900);
  r = await page.evaluate(() => ({ rows: [...document.querySelectorAll('table.lb tr')].slice(1).filter(x => x.offsetHeight).length, mine: [...document.querySelectorAll('table.lb tr[style]')].filter(x => x.offsetHeight).length, more: document.querySelector('.sc1-lb .sc1-more').textContent }));
  ok(r.rows === 11 && r.mine === 1 && /Show all 56 players/.test(r.more), w + ' Live board ' + JSON.stringify(r));
  await size('Live board');
  await page.click('.sc1-lb .sc1-more'); await page.waitForTimeout(300); ok(await vis('table.lb tr') === 57, w + ' Show all shows 56 players');
  await page.click('.sc1-lb .sc1-more'); await page.waitForTimeout(300);
  await page.fill('.sc1-lb .sc1-bar input', 'bellamy'); await page.waitForTimeout(300);
  r = await page.evaluate(() => [...document.querySelectorAll('table.lb tr')].slice(1).filter(x => x.offsetHeight).map(x => x.querySelector('td.n').textContent));
  ok(r.length >= 1 && r.every(n => /bellamy/i.test(n)), w + ' Find a name ' + r.join());
  if (w === 390) { // the board redraws every 20 seconds: the search and the cursor are kept
    await page.waitForTimeout(21000);
    r = await page.evaluate(() => ({ v: (document.querySelector('.sc1-lb .sc1-bar input') || {}).value, n: [...document.querySelectorAll('table.lb tr')].slice(1).filter(x => x.offsetHeight).length, all: [...document.querySelectorAll('table.lb tr')].slice(1).filter(x => x.offsetHeight).every(x => /bellamy/i.test(x.textContent)), focus: document.activeElement === document.querySelector('.sc1-lb .sc1-bar input') }));
    ok(r.v === 'bellamy' && r.n >= 1 && r.all && r.focus, w + ' after the 20-second redraw the search is kept ' + JSON.stringify(r));
  }
  // Hole by hole, the Pick screen: 6 groups with Show all and Find; the players and Round so far are bars
  await page.fill('.sc1-lb .sc1-bar input', ''); await page.click('#tHoles'); await page.waitForTimeout(1500);
  r = await page.evaluate(() => { const c = document.getElementById('bbsHH'), acc = [...c.querySelectorAll('.sc1-acc')]; return { g: [...c.querySelectorAll('.hhg[data-g]')].filter(x => x.offsetHeight).length, more: (c.querySelector('.sc1-hc .sc1-more') || {}).textContent, find: !!c.querySelector('.sc1-hc .sc1-bar input'), bars: acc.map(a => a.querySelector('h3').getAttribute('data-sc1') + (a.classList.contains('sc1-shut') ? ' shut' : ' open')).join(), go: document.getElementById('hhGo').offsetHeight > 0, names: [...c.querySelectorAll('label.hhck input[data-k]')].filter(x => x.offsetHeight).length }; });
  ok(r.g === 6 && /Show all 14 groups/.test(r.more) && r.find && r.bars === '4 ticked shut,36 players shut' && r.go && r.names === 0, w + ' Hole by hole pick ' + JSON.stringify(r));
  await size('Hole by hole: pick');
  await page.fill('#bbsHH .sc1-hc .sc1-bar input', 'hole 12'); await page.waitForTimeout(300);
  ok(await vis('#bbsHH .hhg[data-g]') === 1, w + ' Find a group shows the one group');
  await page.fill('#bbsHH .sc1-hc .sc1-bar input', ''); await page.waitForTimeout(300);
  await page.click('#bbsHH .sc1-acc >> nth=0 >> h3'); await page.waitForTimeout(300);
  r = await page.evaluate(() => { const c = document.getElementById('bbsHH'); return { names: [...c.querySelectorAll('label.hhck input[data-k]')].filter(x => x.offsetHeight).length, ticked: [...c.querySelectorAll('label.hhck input[data-k]:checked')].filter(x => x.offsetHeight).length, more: [...c.querySelectorAll('.sc1-acc .sc1-more')].map(x => x.textContent).join() }; });
  ok(r.names === 10 && r.ticked === 4 && /Show all 56 players/.test(r.more), w + ' the players bar opens: 6 names and the 4 ticked ' + JSON.stringify(r));
  await page.locator('#bbsHH label.hhck input[data-k]:not(:checked)').first().click(); await page.waitForTimeout(500);
  r = await page.evaluate(() => { const c = document.getElementById('bbsHH'), a = c.querySelector('.sc1-acc'); return { open: !a.classList.contains('sc1-shut'), lab: a.querySelector('h3').getAttribute('data-sc1'), go: document.getElementById('hhGo').textContent.trim(), ticked: c.querySelectorAll('label.hhck input[data-k]:checked').length }; });
  ok(r.open && r.lab === '5 ticked' && /\(5\)/.test(r.go) && r.ticked === 5, w + ' ticking a player keeps the bar open ' + JSON.stringify(r));
  await page.click('#bbsHH .sc1-acc >> nth=1 >> h3'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const a = document.querySelectorAll('#bbsHH .sc1-acc')[1]; return !a.classList.contains('sc1-shut') && a.querySelector('table.hhsum').offsetHeight > 100; }), w + ' Round so far opens');
  await page.fill('#bbsHH .sc1-hc .sc1-bar input', 'hole 8b'); await page.waitForTimeout(300);
  await page.click('#bbsHH .hhg[data-g]:not(.sc1-hid)'); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => !!document.getElementById('hhPrev') && /Hole 12/.test(document.querySelector('#bbsHH .hhhole').textContent) && !document.querySelector('#bbsHH .sc1-acc')), w + ' a group button still starts scoring for that group (hole 12 is next)');
  ok(!errs.length, w + ' page errors ' + errs.join(';'));
  console.log('heights', w, hs.join(' | '));
  await browser.close();
}
{ // signed out: the live board only
  const { browser, page, errs } = await start(390, { out: 1 });
  const r = await page.evaluate(() => ({ rows: [...document.querySelectorAll('table.lb tr')].slice(1).filter(x => x.offsetHeight).length, signin: !!document.getElementById('li'), s: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), err: window.__sc1err || '' }));
  ok(r.rows === 11 && r.signin && r.s <= 1.5 && !r.err && !errs.length, 'signed out ' + JSON.stringify(r) + errs.join(';')); await browser.close();
}
{ // two groups: both open, no Show all, no Find
  const { browser, page } = await start(390, { groups: 2 });
  const r = await page.evaluate(() => ({ g: document.querySelectorAll('.sc1-g').length, open: document.querySelectorAll('.sc1-g:not(.sc1-shut)').length, more: !!document.getElementById('sc1More'), find: !!document.getElementById('sc1Bar') }));
  ok(r.g === 2 && r.open === 2 && !r.more && !r.find, 'two groups ' + JSON.stringify(r)); await browser.close();
}
{ // opened from a group's QR code: that group only, open
  const { browser, page } = await start(390, { group: 'Hole 3A' });
  const r = await page.evaluate(() => ({ one: document.body.classList.contains('bbs-g1'), shown: [...document.querySelectorAll('.card.grp')].filter(x => x.offsetHeight).map(c => c.querySelector('h3').textContent.trim().slice(0, 7) + (c.classList.contains('sc1-shut') ? ' shut' : ' open')).join(), bar: !!document.getElementById('bbsGBar'), more: !!document.getElementById('sc1More') }));
  ok(r.one && r.shown === 'Hole 3A open' && r.bar && !r.more, 'group link ' + JSON.stringify(r)); await browser.close();
}
{ // no event in the address: the app's own screen, the block stays out of the way
  const { browser, page, errs } = await start(390, { ev: '' });
  const r = await page.evaluate(() => ({ err: window.__sc1err || '', g: document.querySelectorAll('.sc1-g').length, text: document.getElementById('main').textContent.length }));
  ok(!r.err && !errs.length && r.g === 0 && r.text > 10, 'no event ' + JSON.stringify(r) + errs.join(';')); await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS sc-compact');
process.exit(bad ? 1 : 0);
