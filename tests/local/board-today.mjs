// Checks the bbs-td1 block: /board Today is short (greeting, P&L bar, Find line, event facts, 8 tiles + More on a phone, Sent bar).
// usage: node tests/local/board-today.mjs <board.html made by codec.mjs dec src/public/mgaBoardApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const T = ms => page.waitForTimeout(ms), phone = w < 700;
  await page.evaluate(() => { go('home') }); await T(2000);
  const st = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, q = s => [...document.querySelectorAll(s)], app = document.getElementById('app');
    const tiles = q('#app .qa > .btn.big'), more = document.querySelector('#app .qa .td1-more'), sent = q('#app > .card.td1-c').pop(), pn = document.getElementById('bb_pnl_notice'), inf = document.querySelector('#app .bbs-evinfo');
    return { h: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth <= innerWidth + 1, tiles: tiles.length, shown: tiles.filter(vis).length, more: vis(more) ? more.textContent.replace(/\s+/g, ' ').trim() : '',
      cols: getComputedStyle(document.querySelector('#app .qa')).gridTemplateColumns.split(' ').length,
      sentBar: sent ? sent.querySelector('.td1-t').textContent.trim() : '', sentOpen: sent ? sent.classList.contains('td1-on') : null, sentRows: sent ? [...sent.children].filter(c => c.tagName === 'DIV' && /border-bottom/.test(c.getAttribute('style') || '') && vis(c)).length : -1,
      pnBar: pn && pn.querySelector('.td1-t') ? pn.querySelector('.td1-t').textContent.trim() : '', pnBtns: pn ? [...pn.querySelectorAll('button')].filter(vis).length : -1,
      find: (() => { const r = document.querySelector('#app .findbar > .row').getBoundingClientRect(), t = document.querySelector('#app .findbar > .bbs-qtoggle').getBoundingClientRect(); return Math.abs(r.top - t.top) < 3 && t.left >= r.right - 1; })(),
      chips: q('#app .findbar .chips button').filter(vis).length, label: document.querySelector('#app .findbar > .bbs-qtoggle').getAttribute('aria-label') + '|' + document.getElementById('evSel').getAttribute('aria-label'),
      info: inf.innerText.replace(/\s+/g, ' ').trim(), infoAll: inf.textContent.replace(/\s+/g, ' ').trim(),
      low: q('#app .td1-t, #app .qa .btn, #app .findbar button, #app .findbar input, #evSel').filter(e => vis(e) && e.offsetHeight < 44).length,
      small: q('#app .td1-t, #app .qa .btn, #app .bb-hello b, #app .bb-hello span:not(.bb-big), #app .bb-myrole, #app .bbs-evinfo div:not(.row)').filter(e => vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16).length,
      clip: q('#app .qa .btn').filter(e => vis(e) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)).length, h2: !!document.querySelector('#app > h2') }; });
  let s = await st();
  /* Dec 13 2026: Kevin asked for the picked event's options (Edit event, Minutes, Current results) on its card: one more 44 px line on a phone. */
  ok(s.h <= (phone ? 1.58 : 1.5) && s.side, w + ' Today is ' + s.h.toFixed(2) + ' screens (was ' + (phone ? '3.28' : '2.90') + '; ' + (phone ? '1.58' : '1.5') + ' or less), no sideways scroll');
  ok(s.tiles === 15 && (phone ? s.shown === 8 && s.more === '⋯More (7)' && s.cols === 3 : s.shown === 15 && !s.more && s.cols === 7), w + ' 15 tiles on the page (Dec 13: Post news added); ' + (phone ? '8 show with a "More (7)" tile, 3 across' : 'all 15 show, 7 across') + ': ' + s.shown + ' ' + s.more + ' ' + s.cols);
  ok(s.sentBar === 'Sent for this event (12)' && s.sentOpen === false && s.sentRows === 0, w + ' "Sent for this event (12)" is a shut bar');
  ok(/^💵 New P&L from the club's accountant: Sample P&L, last month$/.test(s.pnBar) && s.pnBtns === 0, w + ' the P&L notice is a shut bar with its title: ' + s.pnBar);
  ok(s.find && s.chips === 0 && s.label === 'Quick searches|Event', w + ' Find and Quick searches share a line; both unlabeled controls have a spoken name');
  ok(/40 entered · 2 waitlist/.test(s.info) && /Pairings: not sent yet/.test(s.info) && /Results: not published/.test(s.info) && /Sample Event 1 · Sun, Jan 10, 2027/.test(s.infoAll) && (phone ? !/Sample Event 1/.test(s.info) : /Sample Event 1/.test(s.info)), w + ' event facts: counts, pairings and results show' + (phone ? '; the name and date are in the drop-down above' : ' under the name and date'));
  ok(!s.low && !s.small && !s.clip && s.h2, w + ' 44 px controls, 16 px text, no cut tile label; the Today heading is still on the page for screen readers ' + [s.low, s.small, s.clip]);
  if (phone) { await page.click('#app .qa .td1-more'); await T(200); s = await st(); ok(s.shown === 15 && !s.more, w + ' More shows all 15 tiles'); }
  await page.evaluate(() => [...document.querySelectorAll('#app > .card.td1-c')].pop().querySelector('.td1-t').click()); await T(200); s = await st();
  ok(s.sentOpen === true && s.sentRows === 6, w + ' the Sent bar opens (6 rows, then Show all)');
  await page.click('#bb_pnl_notice .td1-t'); await T(200); s = await st();
  ok(s.pnBtns === 2, w + ' the P&L bar opens with Open Money and Got it');
  await page.click('#app .findbar > .bbs-qtoggle'); await T(300); s = await st();
  ok(s.chips === 11, w + ' Quick searches still opens its 11 searches');
  await page.evaluate(() => { go('events') }); await T(1200); await page.evaluate(() => { go('home') }); await T(2000); s = await st();
  ok(s.sentOpen === true && s.pnBtns === 2 && (phone ? s.shown === 15 : true), w + ' choices are kept when Today is drawn again');
  const role = await page.evaluate(() => { const r = document.querySelector('#app .bb-myrole'); const a = r.scrollWidth > r.clientWidth; r.click(); return [a, r.classList.contains('td1-open'), r.getAttribute('aria-expanded')].join(); });
  ok(/,true,true$/.test(role), w + ' the role line opens on a tap: ' + role);
  await page.click('#app .qa .btn.big >> nth=5'); await T(800);
  ok(await page.evaluate(() => S.cur) === 'cards', w + ' a tile still opens its screen');
  await page.evaluate(() => { go('events') }); await T(1200);
  ok(await page.evaluate(() => !document.querySelector('#app .td1-c, #app .td1-h, #app .td1')), w + ' other screens are untouched');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
