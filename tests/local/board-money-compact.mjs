// Checks the bbs-bd1 block: /board Club money (Skins & Hole-in-One), Money and Board & roles are short
// (titled cards are bars, a wide table on a phone is short rows that open, long tick-box lists show 6).
// usage: node tests/local/board-money-compact.mjs <board.html made by codec.mjs dec>     (about 60 s)
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const T = ms => page.waitForTimeout(ms), ph = w === 390;
  const H = () => page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  const flat = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const bars = () => page.evaluate(() => [...document.querySelectorAll('#app > .bd1-c')].map(c => c.firstElementChild.textContent.trim() + '|' + c.classList.contains('bd1-open') + '|' + (c.firstElementChild.getAttribute('data-n') || '') + '|' + c.firstElementChild.getAttribute('aria-expanded')));
  const rowsShown = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(r => !r.querySelector('th') && r.offsetParent).length, sel);

  // ---- Club money
  await page.evaluate(() => { go('cmoney') }); await T(1600);
  let h = await H(); ok(h <= 1.5, w + ' Club money is ' + h.toFixed(2) + ' screens (1.5 or less)');
  ok(await flat(), w + ' Club money: no sideways scroll');
  let b = await bars();
  ok(b.length === 2 && b[0] === 'Totals by event|true||true' && b[1] === 'Ledger|false|14 lines|false', w + ' Totals by event is an open bar, Ledger a shut bar with "14 lines" ' + JSON.stringify(b));
  ok(await page.evaluate(() => [...document.querySelectorAll('#app > details.card:not([open]) > summary')].every(s => s.getBoundingClientRect().height <= 60)), w + ' the three drop-down bars are one line each');
  await page.click('#app > .bd1-c:nth-of-type(2) > .bd1-h', { force: true }).catch(() => 0);
  await page.evaluate(() => { const l = [...document.querySelectorAll('#app > .bd1-c')][1]; if (!l.classList.contains('bd1-open')) l.firstElementChild.click(); }); await T(300);
  b = await bars(); ok(b[0].includes('|false|') && b[1].includes('|true|'), w + ' tapping Ledger opens it and shuts Totals');
  const led = '#app > .bd1-c.bd1-open table tr';
  ok(await rowsShown(led) === 6 && await page.evaluate(() => /Show all 14$/.test(document.querySelector('#app .bd1-more').textContent)), w + ' Ledger shows 6 lines with "Show all 14"');
  ok(await page.evaluate(() => { const c = document.querySelector('#app > .bd1-c.bd1-open'); return [...c.querySelectorAll('table,div,select,input,button')].every(x => !x.offsetParent || x.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1); }) === ph || !ph, w + ' nothing in the Ledger card runs past its edge on a phone');
  if (ph) {
    ok(await page.evaluate(() => { const r = document.querySelector('#app .bd1-open table.bd1-pt tr.bd1-r'); const v = [...r.cells].filter(c => c.offsetParent).map(c => c.textContent.trim()); return v.length === 3 && v[1] === 'Adams, A.' && v[2] === '$10' && r.getBoundingClientRect().height <= 50; }), w + ' a ledger line is one short row: tick box, player, amount');
    await page.click('#app .bd1-open table.bd1-pt tr.bd1-r .bd1-k1'); await T(150);
    ok(await page.evaluate(() => { const r = document.querySelector('#app .bd1-open table.bd1-pt tr.bd1-r'); const x = [...r.querySelectorAll('td.bd1-x')].filter(c => c.offsetParent).map(c => c.getAttribute('data-l')); return r.getAttribute('aria-expanded') === 'true' && x.join() === 'Date,Type,Event,Rate,Status'; }), w + ' tapping a line shows Date, Type, Event, Rate and Status with their headings');
    await page.click('#app .bd1-open table.bd1-pt tr.bd1-r:nth-of-type(3) .bd1-k1'); await T(150);
    ok(await page.evaluate(() => document.querySelectorAll('#app .bd1-open table.bd1-pt tr.bd1-on').length === 1), w + ' one line open at a time');
    const f = await page.evaluate(() => { const r = document.querySelector('#app .bd1-f'); return r ? getComputedStyle(r).gridTemplateColumns.split(' ').length : 0; });
    ok(f === 2, w + ' the filter boxes sit two across');
  }
  await page.evaluate(() => { const k = document.querySelectorAll('#app .cmck')[1]; k.click(); }); await T(100);
  ok(await rowsShown(led) === 6, w + ' ticking a box does not open the row or the list');
  await page.evaluate(() => { document.querySelector('#app [data-st="collected"]').click(); }); await T(900);
  const yes = await page.$('#bb_dlg_yes'); if (yes) { await yes.click().catch(() => 0); await T(900); }
  ok(await page.evaluate(() => { const s = window.__cmSet; return !!s && JSON.stringify(s[0]) === '["cm1"]'; }), w + ' Mark collected still sends the ticked line ' + await page.evaluate(() => JSON.stringify(window.__cmSet || null)));
  await T(800);
  ok((await bars())[1].includes('|true|'), w + ' Ledger stays open after the list is drawn again');
  await page.evaluate(() => { document.getElementById('cmall').click(); }); await T(300);
  ok(await rowsShown(led) === 14 && await page.evaluate(() => { const k = [...document.querySelectorAll('#app .cmck')]; return k.length >= 10 && k.every(x => x.checked); }), w + ' the tick-all box shows all 14 lines');
  await page.evaluate(() => { go('cmoney') }); await T(1600);
  ok(await rowsShown('#app > .bd1-c.bd1-open table tr') === 14, w + ' Show all is kept when the screen is drawn again');

  // ---- Money
  await page.evaluate(() => { go('money') }); await T(1600);
  h = await H(); ok(h <= 1.5, w + ' Money is ' + h.toFixed(2) + ' screens (1.5 or less)');
  ok(await flat(), w + ' Money: no sideways scroll');
  b = await bars(); ok(b.length === 3 && b[0].includes('Balances we watch|true') && b[1].includes('|false|') && b[2].includes('|false|'), w + ' three bars, Balances open ' + JSON.stringify(b.map(x => x.split('|')[1])));
  if (ph) ok(await page.evaluate(() => { const t = [...document.querySelectorAll('#app .bd1-open .bb-money-tile')].filter(x => x.offsetParent); return t.length === 4 && Math.abs(t[0].getBoundingClientRect().top - t[1].getBoundingClientRect().top) < 2; }), w + ' the balance tiles are two across');
  await page.evaluate(() => { [...document.querySelectorAll('#app > .bd1-c')][1].firstElementChild.click(); }); await T(300);
  ok(await page.evaluate(() => { const n = document.querySelector('#app .bd1-open p.bd1-n'); if (!n) return false; const a = n.getBoundingClientRect().height; n.click(); const o = n.getBoundingClientRect().height; return a <= 32 && (o > a || n.scrollWidth <= n.clientWidth) && n.getAttribute('aria-expanded') === 'true'; }), w + ' a long note is one line, tap to read');
  if (ph) ok(await page.evaluate(() => { const t = document.querySelector('#app .bd1-open table.bd1-pt'); return !!t && t.getBoundingClientRect().right <= t.closest('.card').getBoundingClientRect().right + 1 && [...t.querySelectorAll('tr.bd1-r')].filter(r => r.offsetParent).length === 6; }), w + ' What the MGA controls: short rows, 6 showing, inside the card');

  // ---- Board & roles
  await page.evaluate(() => { go('roles') }); await T(2200);
  h = await H(); ok(h <= 2.1, w + ' Board & roles is ' + h.toFixed(2) + ' screens (was 4.08 / 3.40)');
  ok(await flat(), w + ' Board & roles: no sideways scroll');
  ok(await rowsShown('#rl tr') === 6 && await page.evaluate(() => /Show all 12$/.test(document.querySelector('#app .bd1-more').textContent)), w + ' 6 officers show with "Show all 12"');
  b = await bars(); ok(b.some(x => /^🙋 Membership requests\|false\|3 waiting\|/.test(x)), w + ' Membership requests is a bar that says "3 waiting" ' + JSON.stringify(b));
  if (ph) {
    ok(await page.evaluate(() => { const t = document.getElementById('rl'); return t.getBoundingClientRect().right <= t.closest('.card').getBoundingClientRect().right + 1 && t.parentNode.scrollWidth <= t.parentNode.clientWidth + 1; }), w + ' the roles table no longer runs past the card');
    await page.click('#rl tr.bd1-r .bd1-k1 b'); await T(150);
    ok(await page.evaluate(() => { const r = document.querySelector('#rl tr.bd1-r'); const x = [...r.querySelectorAll('td.bd1-x')].filter(c => c.offsetParent); return x.length === 11 && /Full access/.test(x[0].getAttribute('data-l')) && !!x[1].querySelector('input.rl-a') && !!x[10].querySelector('button'); }), w + ' tapping an officer shows the ten area boxes with their names, and Remove');
  }
  await page.evaluate(() => { const r = document.querySelectorAll('#rl tr[data-id]'); const i = r[0].querySelector('.rl-title'); i.value = 'President (test)'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); const k = r[9].querySelector('.rl-a:not(:disabled)'); if (k) k.click(); });
  await page.evaluate(() => { const s = [...document.querySelectorAll('#app button')].find(x => /Save roles/.test(x.textContent)); s.click(); }); await T(900);
  const y2 = await page.$('#bb_dlg_yes'); if (y2) { await y2.click().catch(() => 0); await T(900); }
  ok(await page.evaluate(() => { const p = window.__rolesSaved; return Array.isArray(p) && p.length === 12 && JSON.stringify(p[0]).includes('President (test)'); }), w + ' Save roles still sends all 12 officers (the 6 not showing too) ' + await page.evaluate(() => (window.__rolesSaved || []).length));
  const n1 = await page.evaluate(() => window.__calls.length); await T(2500);
  ok(await page.evaluate(() => window.__calls.length) - n1 < 4, w + ' no redraw loop');

  // ---- tabs the block does not look after are left alone
  await page.evaluate(() => { go('home') }); await T(1500);
  ok(await page.evaluate(() => !document.getElementById('app').classList.contains('bd1') && !document.querySelector('#app .bd1-c, #app .bd1-pt')), w + ' Today is not touched');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board money compact');
process.exit(bad ? 1 : 0);
