// LT-003 piece 4 (Le Triomphe queue, Dec 9 2026): Cajun Four Ball live board and team scorecard, preview on sample data (block bbs-ltcfb4).
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html && node tests/local/lt-cfb4.mjs /tmp/client.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { LT_CLUB, LT_TYPES, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const html = process.argv[2]; if (!html) throw new Error('usage: lt-cfb4.mjs <client.html>');
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [], questions: [] });
const f = path.join(os.tmpdir(), 'lt-cfb4-mocks.js');
fs.writeFileSync(f, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
// the math, in the page
{ const { browser, page, errs } = await openClient(html, f, 'player', 390);
  const r = await page.evaluate(() => { const L = window.ltCfb4; const n = Array(18).fill(null);
    const a = [4, 5, 3, 6, null, 4, 4, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], b = [5, 4, 3, 7, 5, null, 3, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4];
    const rd = L.round(a, b), empty = L.round(n, n), part = L.round(a.slice(0, 9).concat(Array(9).fill(null)), b.slice(0, 9).concat(Array(9).fill(null)));
    const T = (nm, s1, s2) => ({ a: nm, b: nm + '2', r1: [s1, s1], r2: [s2, s2] });
    const full = (v) => Array(18).fill(v);
    const st = L.standings([T('X', full(4), full(4)), T('Y', full(4), full(4)), T('Z', full(5), full(4)), T('W', full(3), full(4).slice(0, 10).concat(Array(8).fill(null)))]);
    const sm = L.sample();
    return { b1: L.best(4, 5), b2: L.best(null, 6), b3: L.best('', null), holes: rd.holes.slice(0, 8), who: rd.who.slice(0, 8), tot: rd.total, thru: rd.thru,
      empty: [empty.total, empty.thru], part: [part.total, part.thru], st: st.map(x => [x.t.a, x.pos, L.toPar(x)]),
      sm: { n: sm.length, fl: [...new Set(sm.map(x => x.flight))].length, j: sm.some(x => /J1/.test(x.a)), out: sm.filter(x => L.team(x).thru < 36).length } }; });
  ok(r.b1 === 4 && r.b2 === 6 && r.b3 === null, 'best ball of a hole: the lower score; one missing = the other; none = none');
  ok(JSON.stringify(r.holes) === JSON.stringify([4, 4, 3, 6, 5, 4, 3, 5]) && JSON.stringify(r.who) === JSON.stringify(['a', 'b', 'both', 'a', 'b', 'a', 'b', 'both']), 'round: best ball per hole and who counted ' + JSON.stringify(r.who));
  ok(r.tot === 74 && r.thru === 18, 'round total = sum of best balls (' + r.tot + ')');
  ok(r.empty[0] === null && r.empty[1] === 0 && r.part[0] === 38 && r.part[1] === 9, 'round not started = none; under way = thru 9');
  ok(JSON.stringify(r.st) === JSON.stringify([['X', 'T1', 'E'], ['Y', 'T1', 'E'], ['Z', 3, '+18'], ['W', 4, 'thru 28']]), '36 holes against 72 a round, ties share a place, teams still out after: ' + JSON.stringify(r.st));
  ok(r.sm.n === 8 && r.sm.fl === 3 && !r.sm.j && r.sm.out === 2, 'sample: 8 teams in 3 flights (team with one index left out), 2 still on the course');
  const pc = await page.evaluate((holes) => { const L = window.ltCfb4; const out = {};
    L.setClub({ holes }); out.good = (L.pars() || []).join(',');
    L.setClub({ holes: holes.slice(0, 17) }); out.short = L.pars();
    L.setClub({ holes: holes.map((h, i) => i ? h : [h[0], h[1], 4]) }); out.bad = L.pars();
    L.setClub(null); out.none = L.pars(); L.setClub({ holes }); return out; }, LT_CLUB.holes);
  ok(pc.good === '5,4,3,4,5,3,5,3,4,4,3,5,4,5,4,3,4,4' && pc.short === null && pc.bad === null && pc.none === null, 'pars: from the club card only when 18 holes add up to 72');
  ok(!errs.length, 'no page errors'); await browser.close(); }
for (const admin of [true, false]) for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(html, f, admin ? 'admin' : 'player', w);
  await page.click('#main .tile[data-go="cajun"]'); await page.waitForTimeout(400);
  const tag = (admin ? 'admin ' : 'golfer ') + w;
  const s = await page.evaluate(() => { const d = document.getElementById('ltCfbLb'); return { d: !!d, open: d && d.open, t: d ? d.textContent : '', flt: !!document.getElementById('ltCfbFlt') }; });
  ok(s.d && !s.open && s.flt, tag + ': Live board bar shown, shut, after Flights and start sheet');
  ok(/lower of its two scores/.test(s.t) && /To confirm with the golf shop/.test(s.t) && /not saved and not sent/.test(s.t) && !/\$\d/.test(s.t), tag + ': explains best ball, to confirm items, sample only, no money');
  await page.click('#ltCfbLb summary'); await page.waitForTimeout(150);
  const n0 = await page.evaluate(() => (window.__msgs || []).length + (window.__saves || []).length);
  const b = await page.evaluate(() => ({ fl: document.querySelectorAll('#ltCfbLb .ltb-f').length, rows: document.querySelectorAll('#ltCfbLb [data-lbteam]').length, thru: /thru \d+/.test(document.querySelector('#ltCfbLb').textContent) }));
  ok(b.fl === 3 && b.rows === 8 && b.thru, tag + ': board: 3 flights, 8 teams, teams on the course show thru');
  await page.click('#ltCfbLb [data-lbteam]'); await page.waitForTimeout(150);
  const c = await page.evaluate(() => { const k = document.querySelector('#ltCfbLb [data-lbcard]'); if (!k) return null;
    const bb = [...k.querySelectorAll('tr.ltb-bb')].map(tr => [...tr.cells].slice(1, 10).map(td => td.textContent));
    const rows = [...k.querySelectorAll('table')].map(t => [...t.rows].filter(tr => !tr.classList.contains('ltb-par')).slice(1, 3).map(tr => [...tr.cells].slice(1, 10).map(td => td.textContent)));
    const okBest = rows.every((t, ti) => t[0].every((v, i) => v === '' || String(Math.min(Number(v), Number(t[1][i]))) === bb[ti][i]));
    const par = [...k.querySelectorAll('tr.ltb-par')].map(tr => [...tr.cells].slice(1).map(td => td.textContent).join(','));
    return { t: k.textContent, tables: k.querySelectorAll('table').length, shaded: k.querySelectorAll('td.ltb-c').length, okBest, par }; });
  ok(c && JSON.stringify(c.par) === JSON.stringify(['5,4,3,4,5,3,5,3,4,36', '4,3,5,4,5,4,3,4,4,36']) && /Par line from the club's card/.test(c.t) && !/to confirm, so no par line/.test(c.t), tag + ': Par line from the club card (36 out / 36 in) ' + JSON.stringify(c && c.par));
  ok(c && c.tables === 2 && c.shaded >= 18 && c.okBest && /Round 2/.test(c.t), tag + ': tap a team: Round 2 scorecard, two nines, best ball row = lower of the two, counting scores shaded');
  await page.click('#ltCfbLb [data-lbrnd="1"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => /Round 1/.test((document.querySelector('#ltCfbLb [data-lbcard]') || {}).textContent || '')), tag + ': Round 1 card button switches the card');
  await page.click('#ltCfbLb [data-lbclose]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => !document.querySelector('#ltCfbLb [data-lbcard]')), tag + ': Close scorecard');
  await page.click('#ltCfbLb [data-lbteam]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => (window.__msgs || []).length + (window.__saves || []).length) === n0, tag + ': nothing saved or sent');
  const side = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!side, tag + ': no sideways scroll');
  const small = await page.evaluate(() => [...document.querySelectorAll('#ltCfbLb *')].filter(e => e.offsetParent && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15).map(e => e.tagName + ':' + getComputedStyle(e).fontSize));
  ok(!small.length, tag + ': no text under 15 px ' + small.slice(0, 3).join(' '));
  const taps = await page.evaluate(() => [...document.querySelectorAll('#ltCfbLb button')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).length);
  ok(!taps, tag + ': buttons 44 px tall');
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
