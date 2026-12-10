// KS-005 checks her calendar link: the iCalendar feed (src/backend/playerCalCore.js icsFeed) on the real tour library, the
// link's secret checks (feedKeyOk, isPlayerOrg), the endpoint wiring in http-functions.js and playerCal.web.js, and the
// "On my phone calendar" card on the My Events tab (block bbs-plyr1) at phone, tablet and laptop widths.
// usage: node tests/local/ks-feed.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { applyCal, emptyCal, cleanCal, icsFeed, icsFold, feedKeyOk, isPlayerOrg, playerName } from '../../src/backend/playerCalCore.js';
import { TOUR_LIBRARY } from '../../src/backend/tourLibrary.js';
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const bytes = s => Buffer.byteLength(s, 'utf8');

// The secret and who has a player page.
ok(feedKeyOk('a'.repeat(40)) && !feedKeyOk('short') && !feedKeyOk('G'.repeat(40)) && !feedKeyOk('../' + 'a'.repeat(40)) && !feedKeyOk(null), 'link secret: 32-64 hex only');
ok(isPlayerOrg({ _id: 'cayti-shaffer', type: 'individual golfer' }) && isPlayerOrg({ _id: 'x', type: 'Player' }) && !isPlayerOrg({ _id: 'sterling-mga', type: 'mga' }) && !isPlayerOrg(null), 'only player rows have a calendar link');
ok(playerName({ _id: 'cayti-shaffer', title: 'Cayti Shaffer' }) === 'Katie Schaefer', 'the feed is named Katie Schaefer');
ok(cleanCal({ feed: 'b'.repeat(40) }).feed === 'b'.repeat(40) && cleanCal({ feed: 'nope' }).feed === '', 'the secret is kept on her row and a bad one is dropped');
let c = emptyCal(); c.feed = 'c'.repeat(40);
c = applyCal(c, { in: 'tapps-1a-state-2027' }, TOUR_LIBRARY);
ok(c.feed === 'c'.repeat(40), 'other calendar changes keep the link');

// The feed.
c = applyCal(c, { eye: 'ljt-texas-girls-2027' }, TOUR_LIBRARY);
c = applyCal(c, { add: { title: 'Sample, District; Tournament', start: '2027-03-30', end: '2027-03-31', course: 'Sample Hills GC', city: 'Sample City', tour: 'tapps', link: 'https://example.invalid/d' } }, TOUR_LIBRARY, 1);
const ics = icsFeed(c, TOUR_LIBRARY, { name: 'Katie Schaefer', now: Date.parse('2026-12-10T12:00:00Z') });
const lines = ics.split('\r\n');
ok(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && ics.endsWith('END:VCALENDAR\r\n') && !/[^\r]\n/.test(ics), 'iCalendar: begins and ends right, every line ends CRLF');
ok(lines.every(l => bytes(l) <= 75), 'every line folded at 75 octets');
const unf = ics.replace(/\r\n /g, '');
ok((unf.match(/BEGIN:VEVENT/g) || []).length === 3 && (unf.match(/END:VEVENT/g) || []).length === 3, 'three events: TAPPS state, her own event, the Texas Girls\' entry-open day');
ok(/UID:tapps-1a-state-2027@birdieboardsolutions.com\r\nDTSTAMP:20261210T120000Z\r\nDTSTART;VALUE=DATE:20270419\r\nDTEND;VALUE=DATE:20270421\r\n/.test(unf), 'TAPPS state Apr 19-20 2027 as an all-day event (end day exclusive)');
ok(/LOCATION:Cottonwood Creek Golf Course\\, Waco/.test(unf), 'location with the comma escaped');
ok(/SUMMARY:⛳ Sample\\, District\\; Tournament\r\n/.test(unf) && /DTSTART;VALUE=DATE:20270330\r\nDTEND;VALUE=DATE:20270401/.test(unf) && /URL:https:\/\/example.invalid\/d/.test(unf), 'her own event: text escaped, Mar 30-31, her link');
ok(/SUMMARY:Entry opens: Texas Girls' Invitational/.test(unf) && /DTSTART;VALUE=DATE:20270407/.test(unf), 'watched event: entry opens Apr 7 2027');
ok(!/Texas Girls' Invitational\r\n(?!.*Entry)/.test(unf.replace(/SUMMARY:Entry opens: Texas Girls' Invitational/, '')) && !/UID:ljt-texas-girls-2027@/.test(unf), 'the watched event itself is not on the calendar (only its entry day)');
ok(/X-WR-CALNAME:Katie Schaefer golf · Birdie Board Solutions/.test(unf) && /REFRESH-INTERVAL;VALUE=DURATION:PT12H/.test(unf), 'calendar name and refresh every 12 hours');
ok(!/\$\s?\d|@(?!birdieboardsolutions\.com)[a-z0-9-]+\.[a-z]{2,}|\d{3}-\d{3}-\d{4}/i.test(unf), 'no prices, email addresses or phone numbers');
const u = icsFold('DESCRIPTION:' + 'é'.repeat(80));
ok(u.split('\r\n').every(l => bytes(l) <= 75) && u.replace(/\r\n /g, '') === 'DESCRIPTION:' + 'é'.repeat(80), 'folding never splits a two-byte letter and unfolds back');
ok(icsFeed(emptyCal(), TOUR_LIBRARY, { name: 'X' }).indexOf('BEGIN:VEVENT') < 0, 'an empty calendar is a valid feed with no events');

// Wiring: the endpoint checks the secret against her row; the web method makes and clears it.
const http = fs.readFileSync(path.join(here, '../../src/backend/http-functions.js'), 'utf8');
ok(/export async function get_playerCal\(request\)/.test(http) && /isPlayerOrg\(org\)/.test(http) && /feedKeyOk\(key\)/.test(http) && /text\/calendar/.test(http) && /X-Robots-Tag': 'noindex'/.test(http), 'endpoint /_functions/playerCal: player rows only, secret checked, text/calendar, noindex');
const web = fs.readFileSync(path.join(here, '../../src/backend/playerCal.web.js'), 'utf8');
ok(/p\.feed === 'new'/.test(web) && /randomBytes\(20\)/.test(web) && /feedUrl/.test(web) && /delete view\.feed/.test(web), 'web method: new link from 20 random bytes, off clears it, page gets the URL only');

// The card on My Events.
const core = fs.readFileSync(path.join(here, '../../src/backend/playerCalCore.js'), 'utf8').replace(/^export /gm, '');
const T = '2026-12-10';
const extra = `
GROUPS.push({ id: 'cayti-shaffer', title: 'Cayti Shaffer', sub: '', kind: 'group', role: 'admin', logoUrl: null, next: null });
var __GP = GP; GP = function (orgId) {
  if (orgId === 'cayti-shaffer') return { org: { id: 'cayti-shaffer', title: 'Cayti Shaffer', type: 'individual golfer', kind: 'group', logoUrl: null }, role: 'admin', events: [], event: null, admins: [], viewerIsOwner: false };
  return __GP(orgId); };
MOCK.groupPage = function (orgId) { return GP(orgId); };
MOCK.myGroups = GROUPS;
var KSCORE = (function () {
${core}
return { emptyCal: emptyCal, calView: calView, applyCal: applyCal, cleanCal: cleanCal }; })();
var LIB = ${JSON.stringify(TOUR_LIBRARY)}; var KSC = KSCORE.emptyCal(); window.__ksSaves = []; var KN = 0;
function view() { var v = KSCORE.calView(KSC, LIB, '${T}'); var k = v.feed; delete v.feed; v.feedUrl = k ? 'https://www.birdieboardsolutions.com/_functions/playerCal/cayti-shaffer/' + k + '.ics' : ''; return v; }
MOCK.playerCalGet = function (org) { return view(); };
MOCK.playerCalSave = function (org, patch) { window.__ksSaves.push(patch);
  if (patch.feed) { KSC = KSCORE.cleanCal(KSC); KSC.feed = patch.feed === 'new' ? (++KN % 10).toString().repeat(40) : ''; }
  else KSC = KSCORE.applyCal(KSC, patch, LIB, Date.now()); return view(); };`;
const mocks = path.join(os.tmpdir(), 'ks-feed-mocks-' + process.pid + '.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + extra);
const pane = page => page.evaluate(() => { const p = document.querySelector('#bbsPl .plp'); const btns = p ? [...p.querySelectorAll('button,a,input,select')] : [];
  return { text: p ? p.textContent : '', side: document.documentElement.scrollWidth <= innerWidth, small: btns.filter(b => b.offsetParent && b.getBoundingClientRect().height < 43).map(b => b.textContent.trim() || b.id).slice(0, 3) }; });
const sv = async (page, sel, wait = 800) => { await page.click(sel); await page.waitForTimeout(wait); return pane(page); };
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks, w);
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__bbsOpenGroup('cayti-shaffer')); await page.waitForTimeout(1300);
  let s = await sv(page, '#bbsPl [data-pt="ev"]', 1000);
  if (!/Coming up/.test(s.text)) s = await sv(page, '#bbsPl [data-evv="cal"]');
  ok(/On my phone calendar/.test(s.text) && /Make my calendar link/.test(s.text), w + ' calendar shows "On my phone calendar" with Make my calendar link');
  s = await sv(page, '#bbsPl [data-feed="new"]', 1000);
  const links = await page.evaluate(() => ({ v: (document.querySelector('#pcFU') || {}).value || '', a: [...document.querySelectorAll('#bbsPl a.pcb')].map(a => a.getAttribute('href')) }));
  ok(/^https:\/\/www\.birdieboardsolutions\.com\/_functions\/playerCal\/cayti-shaffer\/1{40}\.ics$/.test(links.v), w + ' link made and shown');
  ok(links.a.includes('webcal://www.birdieboardsolutions.com/_functions/playerCal/cayti-shaffer/' + '1'.repeat(40) + '.ics') && links.a.some(h => /^https:\/\/calendar\.google\.com\/calendar\/r\?cid=webcal%3A%2F%2F/.test(h)), w + ' iPhone / Mac (webcal) and Google Calendar buttons');
  ok(/Your calendar link is ready/.test(s.text) && /Keep it to yourself/.test(s.text), w + ' says it is ready and private');
  s = await sv(page, '#bbsPl [data-fcopy]', 600);
  ok(/Link copied/.test(s.text), w + ' Copy link');
  s = await sv(page, '#bbsPl [data-feed="new"]', 1000);
  ok(/2{40}\.ics/.test(await page.evaluate(() => document.querySelector('#pcFU').value)) && /old one no longer works/.test(s.text), w + ' New link replaces the old one');
  s = await sv(page, '#bbsPl [data-feed="off"]', 1000);
  ok(/turned off/.test(s.text) && /Make my calendar link/.test(s.text) && !(await page.$('#pcFU')), w + ' Turn off removes the link');
  ok(JSON.stringify(await page.evaluate(() => window.__ksSaves.map(p => p.feed))) === '["new","new","off"]', w + ' saves: new, new, off');
  await sv(page, '#bbsPl [data-feed="new"]', 1000); s = await pane(page);
  ok(s.side, w + ' no sideways scroll');
  ok(!s.small.length, w + ' every button at least 44 px tall' + (s.small.length ? ': ' + s.small.join(' | ') : ''));
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
}
if (!bad) fs.unlinkSync(mocks);
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: KS-005 her calendar link');
process.exit(bad ? 1 : 0);
