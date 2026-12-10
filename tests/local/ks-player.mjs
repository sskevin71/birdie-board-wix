// KS-001 checks the My Event Center player page shell (block bbs-plyr1, kept in plyr1-block.html, apply name plyr1) with sample data.
// usage: node tests/local/ks-player.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
// Sample groups: Katie's row as the live site has it (id cayti-shaffer, type "individual golfer", no events), a made-up row of type "player"
// with events, and an ordinary group (must stay without the player card). All made up except Katie's row id and type.
import { open } from './harness.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const extra = `
GROUPS.push({ id: 'cayti-shaffer', title: 'Cayti Shaffer', sub: '', kind: 'group', role: 'admin', logoUrl: null, next: null });
GROUPS.push({ id: 'player-two', title: 'Sample Player', sub: '', kind: 'group', role: 'admin', logoUrl: null, next: gev('pl1', 'Sample Junior Invitational', 30) });
var __GP = GP; GP = function (orgId) {
  if (orgId === 'cayti-shaffer') return { org: { id: 'cayti-shaffer', title: 'Cayti Shaffer', type: 'individual golfer', kind: 'group', logoUrl: null }, role: 'admin', events: [], event: null, admins: [], viewerIsOwner: false };
  if (orgId === 'player-two') return { org: { id: 'player-two', title: 'Sample Player', type: 'player', kind: 'group', logoUrl: null }, role: 'admin', events: [gev('pl1', 'Sample Junior Invitational', 30), gev('pl0', 'Sample Girls Open', -40)], event: gev('pl1', 'Sample Junior Invitational', 30), admins: [], viewerIsOwner: false };
  return __GP(orgId); };
MOCK.groupPage = function (orgId) { return GP(orgId); };
MOCK.myGroups = GROUPS;
MOCK.playerCalGet = function () { return { tours: [], library: [], calendar: [], reminders: [], changed: [], libraryUpdated: '' }; }; // KS-004 calendar, empty (ks-cal.mjs tests it fully)`;
const mocks = path.join(os.tmpdir(), 'ks-mocks-' + process.pid + '.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + extra);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const openGroup = async (page, id) => { await page.evaluate(i => window.__bbsOpenGroup(i), id); await page.waitForTimeout(1300); };
const st = page => page.evaluate(() => { const c = document.getElementById('bbsPl'); const v = document.getElementById('bbsGV');
  const tabs = c ? [...c.querySelectorAll('.plx')] : [];
  return { card: !!c && !!c.offsetParent, name: c ? (c.querySelector('.plt') || {}).textContent || '' : '', tabs: tabs.map(b => (b.querySelector('span') || b).textContent.trim()), min: tabs.length ? Math.min(...tabs.map(b => b.offsetHeight)) : 0,
    oneRow: new Set(tabs.map(b => Math.round(b.getBoundingClientRect().top))).size === 1, cut: tabs.some(b => b.scrollWidth > b.clientWidth + 1),
    pane: c ? ((c.querySelector('.plp') || {}).textContent || '') : '', side: document.documentElement.scrollWidth <= innerWidth,
    first: !!v && !!c && [...v.children].indexOf(c) <= 2, money: /\$\d|skins|side bet|scramble/i.test(c ? c.textContent.replace(/scrambling/ig, '') : '') }; });
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks, w);
  await page.waitForTimeout(800);
  await openGroup(page, 'cayti-shaffer'); let s = await st(page);
  ok(s.card && s.name.includes('Katie Schaefer'), w + ' Katie\'s group screen shows the player card named Katie Schaefer (' + s.name + ')');
  ok(s.tabs.join('|') === 'My Events|My Stats|Trophy Case|College', w + ' four tabs: ' + s.tabs.join(', '));
  ok(s.oneRow && s.min >= 44 && !s.cut, w + ' tabs on one row, 44 px or taller, nothing cut off');
  ok(s.first, w + ' player card sits at the top of the group screen');
  ok(s.side, w + ' no sideways scroll');
  await page.click('#bbsPl [data-pt="ev"]'); await page.waitForTimeout(600); s = await st(page);
  ok(/Start with ✅ My tours/.test(s.pane), w + ' My Events with no events: says so and what to do first (KS-004 calendar)');
  await page.click('#bbsPl [data-pt="st"]'); await page.waitForTimeout(600); s = await st(page);
  ok(/stats round/.test(s.pane) && !/No events/.test(s.pane), w + ' My Stats tab opens its panel');
  await page.click('#bbsPl [data-pt="tr"]'); await page.waitForTimeout(600); s = await st(page);
  ok(/Trophy Case/.test(s.pane), w + ' Trophy Case tab opens its panel');
  await page.click('#bbsPl [data-pt="co"]'); await page.waitForTimeout(600); s = await st(page);
  ok(/Hardin-Simmons University/.test(s.pane) && /NCAA Division III/.test(s.pane) && /American Southwest Conference/.test(s.pane), w + ' College tab: Hardin-Simmons, NCAA Division III, American Southwest Conference');
  ok(!s.money, w + ' no money, scramble or side-bet words on the player card');
  ok(await page.evaluate(() => sessionStorage.getItem('bbsPl:cayti-shaffer') === 'co'), w + ' open tab remembered for a refresh');
  await page.click('#bbsPl [data-pt="co"]'); await page.waitForTimeout(500); s = await st(page);
  ok(!s.pane, w + ' tapping the open tab again shuts it');
  await openGroup(page, 'player-two'); s = await st(page);
  ok(s.card && s.name.includes('Sample Player'), w + ' a row of type "player" gets the player card too');
  await page.click('#bbsPl [data-pt="ev"]'); await page.waitForTimeout(600); s = await st(page);
  ok(/Sample Junior Invitational/.test(s.pane) && /Sample Girls Open/.test(s.pane), w + ' My Events lists the player\'s events');
  await page.click('#bbsPl [data-ev="pl0"]'); await page.waitForTimeout(1300);
  ok(await page.evaluate(() => window.__calls.filter(f => f === 'groupPage').length >= 3), w + ' tapping an event opens it (groupPage called)');
  await openGroup(page, 'willett-one'); s = await st(page);
  ok(!s.card, w + ' an ordinary group has no player card');
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
}
fs.unlinkSync(mocks);
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: KS-001 player page shell');
process.exit(bad ? 1 : 0);
