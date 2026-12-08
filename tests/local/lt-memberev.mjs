// LT-004 piece 1 (Le Triomphe queue, Dec 7 2026): Member-Guest & Member-Member screen on /le-triomphe-club: the club's published facts,
// the rest 'to confirm', and for admins one button per 2027 draft event (mg-2027, mm-2027) to open it in My Event Center.
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html && node tests/local/lt-memberev.mjs /tmp/client.html
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { LT_CLUB, LT_TYPES, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const html = process.argv[2]; if (!html) throw new Error('usage: lt-memberev.mjs <client.html>');
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [{ _id: 'x1', year: 2026, event: 'Cajun Four Ball', flight: 'Flight 2', place: 1, placeLabel: '1', title: 'Sample A / Sample B', round1: 70, round2: 71, total: 141 }], questions: [] });
const f = path.join(os.tmpdir(), 'lt-mg-mocks.js');
fs.writeFileSync(f, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
for (const admin of [true, false]) for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(html, f, admin ? 'admin' : 'player', w);
  await page.evaluate(() => { window.__sent = []; addEventListener('message', e => { if ((e.data || {}).type === 'bbs-manage') window.__sent.push(e.data.event); }); });
  const tl = await page.$$eval('#main .tile', t => t.map(x => x.getAttribute('data-go')));
  ok(tl.indexOf('memberev') === tl.indexOf('cajun') + 1 && tl.indexOf('clubchamp') === tl.indexOf('memberev') + 1, (admin ? 'admin ' : 'golfer ') + w + ': home tile Member-Guest & Member-Member after Cajun Four Ball');
  await page.click('#main .tile[data-go="memberev"]');
  await page.waitForTimeout(400);
  const s = await page.evaluate(() => { const g = document.getElementById('ltMgFmt'), m = document.getElementById('ltMmFmt'), a = document.getElementById('ltMgAdm');
    return { g: g ? g.textContent : '', m: m ? m.textContent : '', all: document.getElementById('main').textContent, adm: !!a, side: document.documentElement.scrollWidth > innerWidth + 1 }; });
  const tag = (admin ? 'admin ' : 'golfer ') + w;
  ok(/one Le Triomphe member and one guest/.test(s.g) && /2027 date to confirm/.test(s.g) && /To confirm with the golf shop/.test(s.g), tag + ': Member-Guest facts and to confirm');
  ok(/Two Le Triomphe members/.test(s.m) && /To confirm with the golf shop/.test(s.m), tag + ': Member-Member facts and to confirm');
  ok(!/\$\d/.test(s.all) && !/better ball|net of handicap|flighted by/i.test(s.all), tag + ': no prices, no unconfirmed format words');
  ok(/On the club calendar/.test(s.all) && /Member-Guest/.test(s.all), tag + ': calendar entries listed');
  ok(/Two Le Triomphe members/.test(await page.evaluate(() => (document.getElementById('ltFmmFmt') || {}).textContent || '')) && /Each fall; 2027 date to confirm/.test(s.all), tag + ': LT-005 Fall Member-Member card');
  ok(s.adm === admin, tag + ': admin card ' + (admin ? 'shown' : 'hidden'));
  if (admin) { await page.click('#ltMgAdm h3'); await page.waitForTimeout(200); for (const id of ['mg-2027', 'mm-2027', 'fmm-2027']) await page.click('[data-mgmanage="' + id + '"]'); await page.waitForTimeout(200); ok((await page.evaluate(() => window.__sent)).join() === 'mg-2027,mm-2027,fmm-2027', tag + ': each button asks the page to open its event in My Event Center'); }
  // LT-005: Club Championship screen
  await page.reload(); await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__sent = []; addEventListener('message', e => { if ((e.data || {}).type === 'bbs-manage') window.__sent.push(e.data.event); }); });
  if (!(await page.$('#main .tile[data-go="clubchamp"]'))) { const h = await page.$('[data-go="home"]'); if (h) { await h.click(); await page.waitForTimeout(300); } }
  await page.click('#main .tile[data-go="clubchamp"]'); await page.waitForTimeout(400);
  const cc = await page.evaluate(() => ({ f: (document.getElementById('ltCcFmt') || {}).textContent || '', a: !!document.getElementById('ltCcAdm'), all: (document.getElementById('main') || {}).textContent || '', side: document.documentElement.scrollWidth > innerWidth + 1 }));
  ok(/Individual: the club's men's title/.test(cc.f) && /2027 date to confirm/.test(cc.f) && /To confirm with the golf shop/.test(cc.f) && !/\$\d|36 holes|low gross/i.test(cc.all), tag + ': Club Championship facts only, the rest to confirm');
  ok(cc.a === admin && !cc.side, tag + ': Club Championship admin card ' + (admin ? 'shown' : 'hidden') + ', no sideways scroll');
  if (admin) { await page.click('#ltCcAdm h3'); await page.waitForTimeout(200); await page.click('[data-mgmanage="cc-2027"]'); await page.waitForTimeout(200); ok((await page.evaluate(() => window.__sent)).join() === 'cc-2027', tag + ': Set up opens cc-2027'); }
  // LT-006: Ladies Cajun Scramble screen
  await page.reload(); await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__sent = []; addEventListener('message', e => { if ((e.data || {}).type === 'bbs-manage') window.__sent.push(e.data.event); }); });
  if (!(await page.$('#main .tile[data-go="ladies"]'))) { const h = await page.$('[data-go="home"]'); if (h) { await h.click(); await page.waitForTimeout(300); } }
  const tl2 = await page.$$eval('#main .tile', t => t.map(x => x.getAttribute('data-go')));
  ok(tl2.indexOf('ladies') === tl2.indexOf('clubchamp') + 1, tag + ': home tile Ladies Cajun Scramble after Club Championship');
  await page.click('#main .tile[data-go="ladies"]'); await page.waitForTimeout(400);
  const lc = await page.evaluate(() => ({ f: (document.getElementById('ltLcsFmt') || {}).textContent || '', a: !!document.getElementById('ltLcsAdm'), all: (document.getElementById('main') || {}).textContent || '', side: document.documentElement.scrollWidth > innerWidth + 1 }));
  ok(/Team scramble/.test(lc.f) && /Lady members and their invited guests/.test(lc.f) && /Each June; 2027 date to confirm/.test(lc.f) && /To confirm with the golf shop/.test(lc.f) && !/\$\d|four ladies|25\/20|par 73|Red tees/i.test(lc.all), tag + ': Ladies Cajun Scramble facts only, the rest to confirm');
  ok(/On the club calendar/.test(lc.all) && lc.a === admin && !lc.side, tag + ': Ladies calendar entries, admin card ' + (admin ? 'shown' : 'hidden') + ', no sideways scroll');
  if (admin) { await page.click('#ltLcsAdm h3'); await page.waitForTimeout(200); await page.click('[data-mgmanage="lcs-2027"]'); await page.waitForTimeout(200); ok((await page.evaluate(() => window.__sent)).join() === 'lcs-2027', tag + ': Set up opens lcs-2027'); }
  ok(!s.side, tag + ': no sideways scroll');
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
const pc = fs.readFileSync(path.join(here, '../../src/pages/Le Triomphe.d9gk9.js'), 'utf8');
ok(/m\.type === 'bbs-manage'[\s\S]*g~le-triomphe~/.test(pc), 'page code opens /dashboard?view=g~le-triomphe~<event>');
const cal = mergeLtCalendar([]); ok(['mg-2026', 'mm-2026', 'mg-2027', 'mm-2027', 'fmm-2026', 'fmm-2027'].every(k => (cal.find(e => e.eventKey === k) || {}).page === 'memberev') && ['cc-2026', 'cc-2027'].every(k => (cal.find(e => e.eventKey === k) || {}).page === 'clubchamp'), 'calendar: Member-Guest / Member-Member / Fall open memberev, Club Championship opens clubchamp');
ok(['lcs-2026', 'lcs-2027'].every(k => (cal.find(e => e.eventKey === k) || {}).page === 'ladies'), 'calendar: Ladies Cajun Scramble opens ladies');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
