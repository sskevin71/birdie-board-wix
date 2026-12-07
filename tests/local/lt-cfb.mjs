// LT-003 piece 1 (Le Triomphe queue, Dec 7 2026): the Cajun Four Ball screen on /le-triomphe-club shows Format and rules
// (old page facts only, the rest 'to confirm') and, for admins, 'Set up in My Event Center' for the draft event cfb-2027.
// usage: node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html && node tests/local/lt-cfb.mjs /tmp/client.html
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { LT_CLUB, LT_TYPES, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const html = process.argv[2]; if (!html) throw new Error('usage: lt-cfb.mjs <client.html>');
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [{ _id: 'x1', year: 2026, event: 'Cajun Four Ball', flight: 'Flight 2', place: 1, placeLabel: '1', title: 'Sample A / Sample B', round1: 70, round2: 71, total: 141 }], questions: [] });
const f = path.join(os.tmpdir(), 'lt-cfb-mocks.js');
fs.writeFileSync(f, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
for (const admin of [true, false]) for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(html, f, admin ? 'admin' : 'player', w);
  await page.evaluate(() => { window.__sent = []; addEventListener('message', e => { if ((e.data || {}).type === 'bbs-manage') window.__sent.push(e.data.event); }); });
  await page.click('#main .tile[data-go="cajun"]');
  await page.waitForTimeout(400);
  const s = await page.evaluate(() => { const f = document.getElementById('ltCfbFmt'), a = document.getElementById('ltCfbAdm');
    return { fmt: f ? f.textContent : '', adm: !!a, side: document.documentElement.scrollWidth > innerWidth + 1 }; });
  const tag = (admin ? 'admin ' : 'golfer ') + w;
  ok(/Two-man best ball/.test(s.fmt) && /36 holes, 18 each day/.test(s.fmt) && /Flighted/.test(s.fmt) && /September, dates to confirm/.test(s.fmt), tag + ': Format and rules from the old page');
  ok(/To confirm with the golf shop/.test(s.fmt) && !/\$\d/.test(s.fmt), tag + ': unconfirmed items say to confirm, no prices');
  ok(s.adm === admin, tag + ': Set up card ' + (admin ? 'shown' : 'hidden'));
  if (admin) { await page.click('#ltCfbAdm h3'); await page.waitForTimeout(200); await page.click('[data-cfbmanage]'); await page.waitForTimeout(200); ok((await page.evaluate(() => window.__sent)).join() === 'cfb-2027', tag + ': Set up asks the page to open cfb-2027 in My Event Center'); }
  ok(!s.side, tag + ': no sideways scroll');
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  await browser.close();
}
const pc = fs.readFileSync(path.join(here, '../../src/pages/Le Triomphe.d9gk9.js'), 'utf8');
ok(/m\.type === 'bbs-manage'[\s\S]*g~le-triomphe~/.test(pc), 'page code opens /dashboard?view=g~le-triomphe~<event>');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
