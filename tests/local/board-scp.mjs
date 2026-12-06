// B128 (Dec 6 2026, run 0236): /board Scores & results "Results by flight": flight buttons on one row, print buttons behind one bar.
// usage: node tests/local/board-scp.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
  // since bbs-sr1 (Dec 6 2026, run 0836) Results by flight starts as a shut bar: open it
  await page.evaluate(() => { const b = document.getElementById('sr1-flights'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }); await page.waitForTimeout(400);
  const fb = await page.evaluate(() => { const b = document.querySelector('#scFlBtns'); return { h: b.offsetHeight, n: b.querySelectorAll('button').length, all: !!b.querySelector('button[aria-label="All flights"]') }; });
  ok(fb.n >= 3 && fb.h < 60 && fb.all, w + ' flight buttons on one row (' + fb.n + ' buttons, ' + fb.h + ' px)');
  const bar = await page.evaluate(() => { const d = document.querySelector('#scPrintBtnsBar'); return d && { open: d.open, inside: !!d.querySelector('#scPrintBtns'), t: d.querySelector('#scPrintBtns').textContent }; });
  ok(bar && !bar.open && bar.inside && /Print flight 1/.test(bar.t) && /Winnings sign-out sheet/.test(bar.t) && /Include scorecards/.test(bar.t), w + ' print buttons are inside one shut bar');
  ok(await page.evaluate(() => document.querySelector('#scFlights .card').offsetHeight) < 300, w + ' Results by flight card ' + await page.evaluate(() => document.querySelector('#scFlights .card').offsetHeight) + ' px (was 487 at 390)');
  await page.click('#scFlBtns button[data-f="2"]'); await page.waitForTimeout(400);
  ok(/Flight 2/.test(await page.textContent('#scFlOut')) && /Print flight 2/.test(await page.textContent('#scPrintBtns')), w + ' Flight 2 shows flight 2, print button follows');
  await page.click('#scPrintBtnsBar summary'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector('#scPrintBtns button').offsetParent !== null), w + ' bar opens to the print buttons');
  await page.click('#scFlBtns button[data-f="all"]'); await page.waitForTimeout(400);
  ok(/Print shown flights/.test(await page.textContent('#scPrintBtns')), w + ' All shows every flight');
  ok(await page.evaluate(() => document.querySelectorAll('#scPrintBtnsBar').length === 1 && document.querySelectorAll('#scPrintBtns').length === 1), w + ' one bar, not wrapped twice');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  console.log('     screens ' + (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(2));
  // Preview results: each flight a bar, one open (the one that does not balance first)
  await page.evaluate(() => preview()); await page.waitForTimeout(1500);
  const pv = await page.evaluate(() => { const c = [...document.querySelectorAll('#pv > .card.scp1-pv')]; return { n: c.length, on: c.filter(x => x.classList.contains('scp1-on')).map(x => x.querySelector('.scp1-h').textContent.trim()), tables: c.map(x => x.querySelector('table').offsetParent !== null) }; });
  ok(pv.n >= 2 && pv.on.length === 1 && /short|not|do not/.test(pv.on[0]) && pv.tables.filter(Boolean).length === 1, w + ' preview: ' + pv.n + ' flight bars, open: ' + pv.on.join(''));
  await page.click('#pv > .card.scp1-pv .scp1-h >> nth=0'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => { const c = [...document.querySelectorAll('#pv > .card.scp1-pv')]; return c[0].classList.contains('scp1-on') && c.filter(x => x.classList.contains('scp1-on')).length === 1; }), w + ' tapping Flight 1 opens it and shuts the other');
  ok(await page.evaluate(() => !!document.querySelector('#pv button[onclick="publishNow()"]') && document.querySelector('#pv button[onclick="publishNow()"]').offsetParent !== null), w + ' Publish results still in view');
  console.log('     preview screens ' + (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(2));
  // Flights & pairings → Suggest flights: each flight a bar, one open (the one whose spread is over first); every box still on the page
  await page.evaluate(() => go('flights').then(() => suggest())); await page.waitForTimeout(2500);
  const fl = await page.evaluate(() => { const c = [...document.querySelectorAll('#fl > .card.scp1-pv')]; return { n: c.length, on: c.filter(x => x.classList.contains('scp1-on')).map(x => x.querySelector('.scp1-h').textContent.trim()), fn: document.querySelectorAll('#fl .fn').length, shown: [...document.querySelectorAll('#fl .fn')].filter(i => i.offsetParent).length }; });
  ok(fl.n === 3 && fl.on.length === 1 && /spread over/.test(fl.on[0]) && fl.fn === 11 && fl.shown < fl.fn, w + ' flights: 3 bars, open: ' + fl.on.join('') + ', ' + fl.fn + ' flight boxes on the page');
  await page.evaluate(() => { window.__flSent = null; const c0 = window.call; window.call = function (fn, ...a) { if (fn === 'boardSaveFlights') window.__flSent = a[1]; return c0.apply(this, [fn, ...a]); }; });
  await page.click('#app button[onclick="saveFl(false)"]').catch(() => page.evaluate(() => saveFl(false))); await page.waitForTimeout(800);
  ok(await page.evaluate(() => { const f = window.__flSent; return !!f && f.reduce((a, x) => a + x.players.length, 0) === 11; }), w + ' Save draft sends all 11 players');
  console.log('     flights screens ' + (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(2));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
