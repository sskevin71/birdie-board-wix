// LT-004 / LT-005 piece 3 (Le Triomphe queue, Dec 10 2026): Flight builder preview for the partner events (block bbs-ltmev3).
// Admins only, on the Member-Guest & Member-Member screen; suggested flights by combined index, groups of two teams; no times; nothing saved or sent.
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html && node tests/local/lt-mev3.mjs /tmp/client.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { LT_CLUB, LT_TYPES, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const html = process.argv[2]; if (!html) throw new Error('usage: lt-mev3.mjs <client.html>');
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [], questions: [] });
const f = path.join(os.tmpdir(), 'lt-mev3-mocks.js');
fs.writeFileSync(f, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
for (const admin of [true, false]) for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(html, f, admin ? 'admin' : 'player', w);
  await page.click('#main .tile[data-go="memberev"]'); await page.waitForTimeout(400);
  const tag = (admin ? 'admin ' : 'golfer ') + w;
  const s = await page.evaluate(() => { const b = document.getElementById('ltMevFb'); return { b: !!b, open: b && b.open, entries: document.querySelectorAll('.ltc-entry').length,
    order: b ? !!(b.compareDocumentPosition(document.querySelector('.ltc-entry')) & Node.DOCUMENT_POSITION_FOLLOWING) : null }; });
  ok(s.b === admin && (!admin || (!s.open && s.order)), tag + ': Flight builder ' + (admin ? 'shown, shut, before the entry previews' : 'hidden'));
  ok(s.entries === 3, tag + ': the three entry previews still there');
  if (admin) {
    await page.click('#ltMevFb summary'); await page.waitForTimeout(150);
    const n0 = await page.evaluate(() => (window.__msgs || []).length + (window.__saves || []).length);
    await page.click('[data-mevsample]'); await page.waitForTimeout(200);
    const o = await page.evaluate(() => { const d = document.querySelector('[data-mevout]'); return { fl: d.querySelectorAll('.ltf-f').length, gr: d.querySelectorAll('.ltf-s').length,
      miss: !!d.querySelector('[data-mevmiss]'), t: d.textContent, n: (window.__msgs || []).length + (window.__saves || []).length }; });
    ok(o.fl === 2 && o.gr === 4 && o.miss && /Sample Member G/.test(o.t) && /Member and Guest/.test(o.t), tag + ': Member-Guest sample: 2 flights, 4 groups, team with one index left out (' + o.fl + '/' + o.gr + ')');
    ok(/Member-Guest · flights/.test(o.t) && /3\.3/.test(o.t) && /to confirm with the golf shop/.test(o.t) && /not saved and not sent/.test(o.t) && o.n === n0, tag + ': title, combined index with a plus handicap (3.3), to confirm, nothing saved or sent');
    ok(!/\d{1,2}:\d\d|AM|PM|\$\d/.test(o.t), tag + ': no times or prices shown');
    // first flight holds the lowest combined index (C: +0.8 + 4.1 = 3.3)
    ok(await page.evaluate(() => /Sample Member C/.test(document.querySelector('[data-mevout] .ltf-f').textContent)), tag + ': lowest combined index in Flight 1');
    await page.selectOption('[data-mev="n"]', '3'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => document.querySelectorAll('[data-mevout] .ltf-f').length) === 3, tag + ': changing the count rebuilds');
    await page.selectOption('[data-mev="ev"]', 'mm-2027'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => /Men's Member-Member · flights/.test(document.querySelector('[data-mevout]').textContent)), tag + ': changing the event rebuilds with its name');
    await page.click('[data-mevsample]'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => /Sample D1/.test(document.querySelector('[data-mevout]').textContent)), tag + ': Member-Member sample teams load');
  }
  const side = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!side, tag + ': no sideways scroll');
  const small = await page.evaluate(() => [...document.querySelectorAll('#ltMevFb *')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15).map(e => e.tagName));
  ok(!small.length, tag + ': no text under 15 px ' + small.slice(0, 3).join(' '));
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
