// LT-007 piece 1 (Le Triomphe queue, Dec 7 2026): Charity outings screen on /le-triomphe-club: the three outings held at the club
// (Mike Maraist Memorial Invitational, Drives for Change, Broussard Chamber), 2026 facts and 2026 sponsor tiers labelled
// '2026 tiers, 2027 to confirm', no pay / pledge / sponsor buttons; admins get one Set up button per 2027 draft event.
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html && node tests/local/lt-charity.mjs /tmp/client.html
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { LT_CLUB, LT_TYPES, LT_OUTINGS, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const html = process.argv[2]; if (!html) throw new Error('usage: lt-charity.mjs <client.html>');
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [], questions: [] });
const f = path.join(os.tmpdir(), 'lt-ch-mocks.js');
fs.writeFileSync(f, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
// data
ok(LT_OUTINGS.map(o => o.id).join() === 'mmmi-2027,dfc-2027,chamber-2027', 'data: three outings');
ok(LT_OUTINGS.every(o => o.tiers.every(t => t.price > 0 && t.name && t.gets.length)), 'data: every tier shown has a 2026 price and what it gets');
ok(LT_OUTINGS.find(o => o.id === 'chamber-2027').tiers.length === 0, 'data: no made-up Chamber levels (package not published)');
ok(!/Sample sponsor|sample team/i.test(JSON.stringify(LT_OUTINGS)), 'data: no sample sponsors or teams from the old page');
for (const o of LT_OUTINGS) { const j = JSON.parse(fs.readFileSync(path.join(here, '../../data/le-triomphe', o.id + '.json'), 'utf8'));
  ok(j.row._id === o.id && j.row.status === 'draft' && j.row.organizationId === 'le-triomphe' && /To confirm/.test(j.row.description) && !j.row.entryFee, 'data file ' + o.id + ': draft row, to confirm list, no fee field'); }
const cal = mergeLtCalendar([]); ok(['mmmi-2026', 'mmmi-2027', 'dfc-2026', 'dfc-2027', 'chamber-2026', 'chamber-2027'].every(k => (cal.find(e => e.eventKey === k) || {}).page === 'charity'), 'calendar: outings open charity');
for (const admin of [true, false]) for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(html, f, admin ? 'admin' : 'player', w);
  const tag = (admin ? 'admin ' : 'golfer ') + w;
  await page.evaluate(() => { window.__sent = []; addEventListener('message', e => { if ((e.data || {}).type === 'bbs-manage') window.__sent.push(e.data.event); }); });
  const tl = await page.$$eval('#main .tile', t => t.map(x => x.getAttribute('data-go')));
  ok(tl.indexOf('charity') === tl.indexOf('ladies') + 1 && tl.indexOf('socials') === tl.indexOf('charity') + 1, tag + ': home tile Charity outings after Ladies Cajun Scramble');
  await page.click('#main .tile[data-go="charity"]'); await page.waitForTimeout(400);
  const s = await page.evaluate(() => ({ bars: document.querySelectorAll('#ltOut > details').length, all: document.getElementById('main').textContent,
    btns: Array.from(document.querySelectorAll('#main button')).map(b => b.textContent.trim()), side: document.documentElement.scrollWidth > innerWidth + 1, h: document.documentElement.scrollHeight / innerHeight }));
  ok(s.bars === 3, tag + ': three outing bars');
  ok(/Mike Maraist Memorial Invitational/.test(s.all) && /Drives for Change/.test(s.all) && /Business on the Green/.test(s.all), tag + ': names');
  ok((s.all.match(/2026 tiers, 2027 to confirm/g) || []).length === 3, tag + ': every tier list labelled 2026 tiers, 2027 to confirm');
  ok(!s.btns.some(b => /pay|pledge|sponsor|sign up|register|rsvp/i.test(b)), tag + ': no pay / pledge / sponsor / sign-up buttons (' + s.btns.join(' | ') + ')');
  ok(!/Sample sponsor/i.test(s.all), tag + ': no sample sponsors');
  // open Maraist, then its tiers
  await page.click('#ltOut > details[data-out="mmmi-2027"] > summary'); await page.waitForTimeout(150);
  await page.click('#ltOut > details[data-out="mmmi-2027"] .lto-t > summary'); await page.waitForTimeout(150);
  const m = await page.evaluate(() => { const d = document.querySelector('[data-out="mmmi-2027"]'); return { t: d.textContent, n: d.querySelectorAll('.lto-l').length }; });
  ok(m.n === 8 && /Little Darlin'/.test(m.t) && /\$15,000/.test(m.t) && /\$1,600 \(2026 price\)/.test(m.t) && /\$60,000 raised/.test(m.t), tag + ': Maraist facts and 8 tiers with 2026 prices');
  await page.click('#ltOut > details[data-out="dfc-2027"] > summary'); await page.waitForTimeout(150);
  const one = await page.evaluate(() => Array.from(document.querySelectorAll('#ltOut > details')).filter(d => d.open).map(d => d.getAttribute('data-out')).join());
  ok(one === 'dfc-2027', tag + ': one outing open at a time (' + one + ')');
  await page.click('#ltOut > details[data-out="dfc-2027"] .lto-t > summary'); await page.waitForTimeout(150);
  const d = await page.evaluate(() => { const x = document.querySelector('[data-out="dfc-2027"]'); return { t: x.textContent, n: x.querySelectorAll('.lto-l').length, side: document.documentElement.scrollWidth > innerWidth + 1 }; });
  ok(d.n === 14 && /Title Sponsor/.test(d.t) && /\$7,500/.test(d.t) && /Hole sponsor sign: \$250 \(2026\)/.test(d.t) && !d.side, tag + ': Drives for Change 14 tiers, no sideways scroll open');
  await page.click('#ltOut > details[data-out="chamber-2027"] > summary'); await page.waitForTimeout(150);
  const c = await page.evaluate(() => document.querySelector('[data-out="chamber-2027"]').textContent);
  ok(/not published/.test(c) && /Pye Barker/.test(c) && /\$700 per four-person team \(2026 price\)/.test(c), tag + ': Chamber facts, package not published');
  ok(s.btns.filter(b => /Set up in My Event Center/.test(b)).length === (admin ? 3 : 0), tag + ': Set up buttons ' + (admin ? '3' : 'none'));
  if (admin) { await page.click('[data-mgmanage="chamber-2027"]'); await page.waitForTimeout(150); ok((await page.evaluate(() => window.__sent)).join() === 'chamber-2027', tag + ': Set up opens chamber-2027'); }
  ok(!s.side, tag + ': no sideways scroll'); console.log('     screen height ' + s.h.toFixed(2) + ' screens (all shut)');
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
