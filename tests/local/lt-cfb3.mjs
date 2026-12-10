// LT-003 piece 3 (Le Triomphe queue, Dec 9 2026): Cajun Four Ball flights and start sheet (block bbs-ltcfb3).
// Golfers: 'Flights and start sheet' (how flights work, to confirm items). Admins: 'Flight builder · preview' (nothing saved or sent).
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html && node tests/local/lt-cfb3.mjs /tmp/client.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { LT_CLUB, LT_TYPES, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const html = process.argv[2]; if (!html) throw new Error('usage: lt-cfb3.mjs <client.html>');
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [], questions: [] });
const f = path.join(os.tmpdir(), 'lt-cfb3-mocks.js');
fs.writeFileSync(f, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
// the pure parts, in the page
{ const { browser, page, errs } = await openClient(html, f, 'player', 390);
  const r = await page.evaluate(() => { const L = window.ltCfb3; const t = L.parse('A / B, 10, 12\nC / D, +1.5, 2.0\nE / F, 5\nG / H, 3, 4\nI / J, 20, 20');
    const fl = L.flights(t, 2); const g = L.groups(fl);
    return { plus: L.idx('+1.5'), blank: L.idx(''), bad: L.idx('x'), cd: t[1].idx, ef: t[2].idx, fl: fl.map(x => x.map(y => y.a)), g: g.map(x => [x.flight, x.t1.a, x.t2 && x.t2.a]),
      one: L.flights(t, 9).length, none: L.flights([], 3).length }; });
  ok(r.plus === -1.5 && r.blank === null && r.bad === null, 'index: +1.5 is -1.5, blank and text are none');
  ok(r.cd === 0.5 && r.ef === null, 'combined index: +1.5 and 2.0 = 0.5; a missing index leaves the team out');
  ok(JSON.stringify(r.fl) === JSON.stringify([['C', 'G'], ['A', 'I']]), 'flights: lowest combined first, split evenly ' + JSON.stringify(r.fl));
  ok(JSON.stringify(r.g) === JSON.stringify([[1, 'C', 'G'], [2, 'A', 'I']]), 'groups: two teams from the same flight');
  ok(r.one === 4 && r.none === 0, 'flight count capped at the number of teams; no teams, no flights');
  ok(!errs.length, 'no page errors'); await browser.close(); }
for (const admin of [true, false]) for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(html, f, admin ? 'admin' : 'player', w);
  await page.click('#main .tile[data-go="cajun"]'); await page.waitForTimeout(400);
  const tag = (admin ? 'admin ' : 'golfer ') + w;
  const s = await page.evaluate(() => { const g = document.getElementById('ltCfbFlt'), b = document.getElementById('ltCfbFb');
    return { g: !!g, gopen: g && g.open, gt: g ? g.textContent : '', b: !!b, bopen: b && b.open }; });
  ok(s.g && !s.gopen && /combined handicap index/.test(s.gt) && /two teams from the same flight/.test(s.gt) && /To confirm with the golf shop/.test(s.gt) && !/\$\d/.test(s.gt), tag + ': Flights and start sheet bar, shut, old page facts, to confirm');
  ok(s.b === admin && (!admin || !s.bopen), tag + ': Flight builder ' + (admin ? 'shown, shut' : 'hidden'));
  await page.click('#ltCfbFlt summary'); await page.waitForTimeout(150);
  if (admin) {
    await page.click('#ltCfbFb summary'); await page.waitForTimeout(150);
    const n0 = await page.evaluate(() => (window.__msgs || []).length + (window.__saves || []).length);
    await page.click('[data-fbsample]'); await page.waitForTimeout(200);
    const o = await page.evaluate(() => { const d = document.querySelector('[data-fbout]'); return { fl: d.querySelectorAll('.ltf-f').length, gr: d.querySelectorAll('.ltf-s').length, miss: !!d.querySelector('[data-fbmiss]'), t: d.textContent,
      n: (window.__msgs || []).length + (window.__saves || []).length }; });
    ok(o.fl === 3 && o.gr === 5 && o.miss && /Sample J1/.test(o.t), tag + ': sample teams: 3 flights, 5 groups, the team with one index left out (' + o.fl + '/' + o.gr + ')');
    ok(/\+1\.0|2\.4/.test(o.t) && /Times to confirm/.test(o.t) && /not saved and not sent/.test(o.t) && o.n === n0, tag + ': plus handicap shown, times to confirm, nothing saved or sent');
    await page.selectOption('[data-fb="n"]', '2'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => document.querySelectorAll('[data-fbout] .ltf-f').length) === 2, tag + ': changing the count rebuilds');
  }
  const side = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!side, tag + ': no sideways scroll');
  const small = await page.evaluate(() => [...document.querySelectorAll('#ltCfbFlt *, #ltCfbFb *')].filter(e => e.offsetParent && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15).map(e => e.tagName + ':' + getComputedStyle(e).fontSize));
  ok(!small.length, tag + ': no text under 15 px ' + small.slice(0, 3).join(' '));
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
