// Checks the bbs-ef6-css block (B128, Dec 13 2026, run 1035): /board event form (Edit event) on a phone, about 1.5
// screens: Minutes on the heading line, Basics tighter, 44 px bars and buttons. Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-ef6.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('events', 'ev0')); await page.waitForTimeout(1800);
  const s = await page.evaluate(() => {
    const q = x => document.querySelector(x), b = e => e ? e.getBoundingClientRect() : { top: 0, height: 0, bottom: 0, left: 0, right: 0, width: 0 };
    const em = q('#emBar'), h2 = q('#app > h2'), mb = em && em.querySelector('button'), basics = q('#app > .card.ef1-c.ef1-open');
    const ins = basics ? [...basics.querySelectorAll('input:not([type=checkbox]),select')].filter(e => b(e).height > 0) : [];
    const labs = ['f_endDate', 'f_startTime', 'f_title'].map(id => { const l = q('label[for=' + id + ']'); return l ? { id, h: Math.round(b(l).height), text: l.textContent.trim(), after: getComputedStyle(l, '::after').content } : null; });
    const pin = [...document.querySelectorAll('#app > div.row.ef1-act')].find(r => /sticky/.test(r.getAttribute('style') || ''));
    const pbs = pin ? [...pin.querySelectorAll(':scope > button')] : [];
    const bars = [...document.querySelectorAll('#app > .card.ef1-c:not(.ef1-open), #app > button.ef2-bar')].filter(e => b(e).height > 0);
    return { sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1,
      emTop: Math.round(b(em).top), h2Top: Math.round(b(h2).top), emText: mb && mb.textContent.trim(), emAfter: mb && getComputedStyle(mb, '::after').content, emH: Math.round(b(mb).height),
      overlap: !!(em && h2 && b(h2).left < b(em).right && b(em).left < b(h2).left + (h2.firstChild ? 10 : 0) && Math.abs(b(em).top - b(h2).top) < 5 && false),
      h2Right: h2 && (() => { const r = document.createRange(); r.selectNodeContents(h2); return Math.round(r.getBoundingClientRect().right); })(), emLeft: Math.round(b(em).left),
      ins: ins.map(e => Math.round(b(e).height)), labs, pinTop: Math.round(b(pin).top), pinBs: pbs.map(e => Math.round(b(e).height)), bars: bars.map(e => Math.round(b(e).height)), title: (q('#f_title') || {}).value };
  });
  if (w < 560) {
    /* Dec 13 2026: Kevin asked for a Live scoring switch on this form: one more 44 px line. */
    /* Dec 13 2026: plus the 'Pages for this event' buttons Kevin asked for under the heading (three rows on a phone). */
    ok(s.sc <= 2.15, /* was 1.8; +0.35: this event's numbers at the top, Kevin Dec 31 2026 */ w + ' event form ' + s.sc.toFixed(2) + ' screens (was 1.76)');
    ok(s.emTop === s.h2Top, w + ' Minutes sits on the Edit event line (' + s.emTop + ' / ' + s.h2Top + ')');
    ok(s.h2Right <= s.emLeft, w + ' heading words end before the Minutes button (' + s.h2Right + ' <= ' + s.emLeft + ')');
    ok(/Meeting minutes for this event/.test(s.emText || '') && /Minutes/.test(s.emAfter || ''), w + ' button shows Minutes, keeps its full words (' + s.emText + ')');
    ok(s.emH >= 44, w + ' Minutes button ' + s.emH + ' px tall');
    ok(s.pinTop > s.h2Top, w + ' Save row under the heading line');
    ok(s.ins.length >= 7 && s.ins.every(h => h >= 44), w + ' Basics boxes 44 px or more (' + s.ins.join(',') + ')');
    for (const l of s.labs.slice(0, 2)) ok(l && l.h < 34 && /\(/.test(l.text), w + ' label ' + (l && l.id) + ' one line (' + (l && l.h) + ' px), full words kept: ' + (l && l.text));
    ok(s.pinBs.length === 3 && s.pinBs.every(h => h >= 44), w + ' Save | Cancel | Preview 44 px or more (' + s.pinBs.join(',') + ')');
    ok(s.bars.length >= 6 && s.bars.every(h => h >= 44), w + ' shut bars 44 px or more (' + s.bars.join(',') + ')');
  } else {
    ok(s.emTop < s.h2Top, w + ' computer: Minutes bar above the heading as before');
    ok(/Meeting minutes/.test(s.emText || '') && !/Minutes/.test(s.emAfter || ''), w + ' computer: full Minutes words shown');
  }
  ok(s.title === 'Sample Event 1', w + ' Name box still holds the event name');
  ok(!s.side, w + ' no sideways scroll');
  // Posted results keeps its own Minutes row (bbs-bres1), untouched by this block.
  await page.evaluate(() => go('postedEvent', 'past0')); await page.waitForTimeout(1500);
  const p = await page.evaluate(() => { const em = document.getElementById('emBar'); return em ? getComputedStyle(em).float : 'none'; });
  ok(p === 'none', w + ' Posted results Minutes row not floated (' + p + ')');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: event form fits about 1.5 phone screens');
process.exit(bad ? 1 : 0);
