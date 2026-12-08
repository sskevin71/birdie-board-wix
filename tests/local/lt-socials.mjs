// LT-008 pieces 1-2 (Le Triomphe queue, Dec 7 2026): Club socials screen on /le-triomphe-club: one bar per social with its next date
// from the club calendar, who runs it and where the date comes from, what is not published yet, and no RSVP form (next piece).
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html && node tests/local/lt-socials.mjs /tmp/client.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { LT_CLUB, LT_TYPES, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const html = process.argv[2]; if (!html) throw new Error('usage: lt-socials.mjs <client.html>');
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [], questions: [] });
const f = path.join(os.tmpdir(), 'lt-soc-mocks.js');
fs.writeFileSync(f, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
for (const admin of [true, false]) for (const w of [390, 1280]) {
  const tag = (admin ? 'admin ' : 'golfer ') + w;
  const { browser, page, errs } = await openClient(html, f, admin ? 'admin' : 'player', w);
  const tl = await page.$$eval('#main .tile', t => t.map(x => x.getAttribute('data-go')));
  ok(tl.indexOf('socials') === tl.indexOf('charity') + 1 && tl.indexOf('charity') === tl.indexOf('ladies') + 1, tag + ': home tile Club socials after Charity outings (LT-007) after Ladies Cajun Scramble');
  await page.click('#main .tile[data-go="socials"]'); await page.waitForTimeout(400);
  const s = await page.evaluate(() => { const w = document.getElementById('ltSoc'); return { n: w ? w.querySelectorAll('details').length : 0, open: w ? w.querySelectorAll('details[open]').length : 9, txt: (document.getElementById('main') || {}).textContent || '', forms: document.querySelectorAll('#main input, #main select, #main textarea').length, adm: !!document.getElementById('ltSocAdm'), side: document.documentElement.scrollWidth > innerWidth + 1, h: +(document.documentElement.scrollHeight / innerHeight).toFixed(2) }; });
  ok(s.n === 7 && s.open === 0, tag + ': seven socials, all shut');
  ok(/Easter Brunch/.test(s.txt) && /Cuvée Wine Dinner/.test(s.txt) && /Labor Day Golf Games/.test(s.txt) && /to confirm/i.test(s.txt), tag + ': names and to confirm');
  ok(!/\$\d/.test(s.txt) && s.forms === 7 * 4, tag + ': no prices; one RSVP preview form (name, adults, children, note) per social');
  ok(s.adm === admin && !s.side, tag + ': admin note ' + (admin ? 'shown' : 'hidden') + ', no sideways scroll (' + s.h + ' screens)');
  await page.click('#ltSoc details[data-soc="easter"] summary'); await page.waitForTimeout(150);
  await page.click('#ltSoc details[data-soc="nye"] summary'); await page.waitForTimeout(150);
  const o = await page.evaluate(() => [...document.querySelectorAll('#ltSoc details[open]')].map(d => d.getAttribute('data-soc') + ':' + d.textContent));
  ok(o.length === 1 && /^nye:/.test(o[0]) && /Run by/.test(o[0]) && /Source/.test(o[0]) && /To confirm with the club/.test(o[0]) && /RSVP · preview/.test(o[0]), tag + ': one open at a time, with when / run by / source / to confirm');
  const nm = await page.$eval('#ltSoc details[data-soc="nye"] [data-rf="name"]', i => i.value);
  ok(nm === 'Sample Member', tag + ': name filled from the signed-in member');
  const before = await page.evaluate(() => (window.__msgs || []).length + (window.__saves || []).length);
  await page.click('#ltSoc details[data-soc="nye"] [data-rsvp="nye"]'); await page.waitForTimeout(200);
  const r = await page.evaluate(() => ({ shown: !document.querySelector('[data-rok="nye"]').hidden, txt: document.querySelector('[data-rok="nye"]').textContent, n: (window.__msgs || []).length + (window.__saves || []).length }));
  ok(r.shown && /not saved and not sent/.test(r.txt) && r.n === before, tag + ': RSVP (preview) shows the preview note and sends nothing to the page');
  if (admin) { const l = await page.$$eval('#ltSocList [data-socl]', x => x.map(d => d.textContent)); ok(l.length === 7 && l.every(t => /0 RSVPs · not open/.test(t)), tag + ': admin RSVP list, seven socials, empty, not open'); }
  const side2 = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); ok(!side2, tag + ': open form, no sideways scroll');
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
const cal = mergeLtCalendar([]);
ok(['easter', 'mday', 'jul4', 'labor', 'thx', 'nye', 'cuvee'].every(k => ['2026', '2027'].every(y => (cal.find(e => e.eventKey === k + '-' + y) || {}).page === 'socials')), 'calendar: every social opens the Club socials screen');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
