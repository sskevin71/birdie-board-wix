// LT-004 / LT-005 / LT-006 piece 2 (Le Triomphe queue, Dec 8 2026): entry as a preview on /le-triomphe-club for Member-Guest,
// Member-Member, Fall Member-Member, Club Championship and Ladies Cajun Scramble: one shut bar per event, one name box per player
// (handicap index optional, no GHIN number), team-mates box where the team size is not confirmed; Enter (preview) only shows a note,
// nothing is saved or sent, no fee.
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html && node tests/local/lt-entry.mjs /tmp/client.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { LT_CLUB, LT_TYPES, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const html = process.argv[2]; if (!html) throw new Error('usage: lt-entry.mjs <client.html>');
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [], questions: [] });
const f = path.join(os.tmpdir(), 'lt-entry-mocks.js');
fs.writeFileSync(f, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
// LT-009 (Dec 31 2026): count what the app sends to the page, leaving out read-only page questions (the sign-in note's
// 'bbs-signq' and the like), so a question does not look like a save. Any other message, and every save, still counts.
const READ_ONLY = ['bbs-signq', 'bbs-view', 'bbs-brandq', 'bbs-holemaps', 'bbs-scroll', 'bbs-height'];
const SENT = () => window.__ltSent();
const SCREENS = [['memberev', { 'mg-2027': 4, 'mm-2027': 4, 'fmm-2027': 4 }], ['clubchamp', { 'cc-2027': 2 }], ['ladies', { 'lcs-2027': 3 }]];
for (const admin of [true, false]) for (const w of [390, 1280]) for (const [scr, evs] of SCREENS) {
  const { browser, page, errs } = await openClient(html, f, admin ? 'admin' : 'player', w);
  const tag = (admin ? 'admin ' : 'golfer ') + w + ' ' + scr;
  await page.evaluate((ro) => { window.__ltSent = () => (window.__msgs || []).filter(t => !ro.includes(t)).length + (window.__saves || []).length; window.__out = 0; addEventListener('message', () => { window.__out++; }); const ps = parent.postMessage.bind(parent); }, READ_ONLY);
  await page.click('#main .tile[data-go="' + scr + '"]'); await page.waitForTimeout(400);
  const bars = await page.evaluate(() => [...document.querySelectorAll('#main details.ltc-entry')].map(d => ({ ev: d.getAttribute('data-lte'), open: d.open, n: d.querySelectorAll('input, textarea').length })));
  ok(bars.length === Object.keys(evs).length && bars.every(b => !b.open && evs[b.ev] === b.n), tag + ': entry bars ' + bars.map(b => b.ev + ':' + b.n).join(',') + ', all shut');
  for (const ev of Object.keys(evs)) {
    await page.click('#main details[data-lte="' + ev + '"] summary'); await page.waitForTimeout(120);
    const nm = await page.$eval('#main details[data-lte="' + ev + '"] [data-lf="p1"]', i => i.value);
    ok(nm === 'Sample Member', tag + ' ' + ev + ': first player filled from the signed-in member');
    const before = await page.evaluate(SENT);
    await page.click('#main [data-ltenter="' + ev + '"]'); await page.waitForTimeout(150);
    const r = await page.evaluate((ev) => { const SENT = window.__ltSent; const d = document.querySelector('#main details[data-lte="' + ev + '"]'), m = document.querySelector('[data-ltok="' + ev + '"]');
      return { shown: m && !m.hidden, txt: d.textContent, n: SENT(), side: document.documentElement.scrollWidth > innerWidth + 1 }; }, ev);
    ok(r.shown && /not saved and not sent/.test(r.txt) && r.n === before, tag + ' ' + ev + ': Enter (preview) shows the note, nothing sent to the page');
    ok(!/\$\d/.test(r.txt) && !/GHIN/i.test(r.txt) && /To confirm with the golf shop/.test(r.txt) && !r.side, tag + ' ' + ev + ': no fee, no GHIN number, to confirm, no sideways scroll');
  }
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
