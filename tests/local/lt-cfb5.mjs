// LT-003 piece 5 (Le Triomphe queue, Dec 9 2026): Cajun Four Ball sponsors and photos placeholder (block bbs-ltcfb5).
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html && node tests/local/lt-cfb5.mjs /tmp/client.html
import fs from 'fs'; import os from 'os'; import path from 'path';
import { LT_CLUB, LT_TYPES, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const html = process.argv[2]; if (!html) throw new Error('usage: lt-cfb5.mjs <client.html>');
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [], questions: [] });
const f = path.join(os.tmpdir(), 'lt-cfb5-mocks.js');
fs.writeFileSync(f, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
for (const admin of [true, false]) for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(html, f, admin ? 'admin' : 'player', w);
  await page.click('#main .tile[data-go="cajun"]'); await page.waitForTimeout(400);
  const tag = (admin ? 'admin ' : 'golfer ') + w;
  const s = await page.evaluate(() => { const sp = document.getElementById('ltCfbSp'), ph = document.getElementById('ltCfbPh'), lb = document.getElementById('ltCfbLb');
    return { sp: !!sp, ph: !!ph, shut: sp && !sp.open && ph && !ph.open, after: !!(lb && sp && (lb.compareDocumentPosition(sp) & 4) && (sp.compareDocumentPosition(ph) & 4)),
      t: (sp ? sp.textContent : '') + ' ' + (ph ? ph.textContent : '') }; });
  ok(s.sp && s.ph && s.shut && s.after, tag + ': Sponsors and Photos bars shown, shut, after the Live board bar');
  ok(/TABASCO® \(2013\)/.test(s.t) && /first Cajun Four Ball in 2013/.test(s.t) && /to be confirmed by the club/.test(s.t), tag + ': presenting sponsor 2013 fact, current sponsors to confirm');
  ok(!/\$\d/.test(s.t) && !/Available/i.test(s.t) && /Photos · coming/.test(s.t) && /No photos yet/.test(s.t), tag + ': no prices, no "available" claim, photos placeholder');
  const n0 = await page.evaluate(() => (window.__msgs || []).filter(t => t !== 'bbs-signq').length + (window.__saves || []).length);
  await page.click('#ltCfbSp summary'); await page.click('#ltCfbPh summary'); await page.waitForTimeout(150);
  const o = await page.evaluate(() => ({ cards: document.querySelectorAll('#ltCfbSp .lts-c').length, img: document.querySelectorAll('#ltCfbPh img, #ltCfbPh input').length,
    open: document.getElementById('ltCfbSp').open && document.getElementById('ltCfbPh').open }));
  ok(o.open && o.cards === 3 && o.img === 0, tag + ': open: 3 sponsor spots, no pictures or upload box');
  ok(await page.evaluate(() => (window.__msgs || []).filter(t => t !== 'bbs-signq').length + (window.__saves || []).length) === n0, tag + ': nothing saved or sent');
  ok(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), tag + ': no sideways scroll');
  const small = await page.evaluate(() => [...document.querySelectorAll('#ltCfbSp *, #ltCfbPh *')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15).map(e => e.tagName + ':' + getComputedStyle(e).fontSize));
  ok(!small.length, tag + ': no text under 15 px ' + small.slice(0, 3).join(' '));
  const sum = await page.evaluate(() => [...document.querySelectorAll('#ltCfbSp > summary, #ltCfbPh > summary')].every(e => e.getBoundingClientRect().height >= 43.5));
  ok(sum, tag + ': bars 44 px tall');
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
