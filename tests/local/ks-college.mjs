// KS-002 checks the College tab (Hardin-Simmons tile) of the player page (block bbs-plyr1): the data matches data/katie/hardin-simmons.json,
// every "to confirm" of the plan doc shows, the four views open, it fits phone, tablet and laptop, and no money words or contact details.
// usage: node tests/local/ks-college.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { open } from './harness.mjs';
import { execFileSync } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// Data: block and app carry the JSON; no addresses, phone numbers, emails or prices; every course row has a name, town and access.
let synced = true; try { execFileSync('node', [path.join(here, 'ks-college-sync.mjs'), '--check'], { stdio: 'pipe' }); } catch (e) { synced = false; }
ok(synced, 'plyr1 block and eventCenterApp.js carry data/katie/hardin-simmons.json (ks-college-sync.mjs --check)');
const raw = fs.readFileSync(path.join(here, '../../data/katie/hardin-simmons.json'), 'utf8'); const d = JSON.parse(raw);
ok(!/@|\(\d{3}\)|\d{3}-\d{3}-\d{4}|\$\d|\d+ [A-Z][a-z]+ (Blvd|St|Rd|Ave|Dr)\b/.test(raw), 'no email, phone number, price or street address in the data file');
ok(d.nearby.length === 10 && d.nearby.every(n => n.name && n.town && n.access), 'the 10 courses around Abilene, each with town and access');
ok(d.home.libraryId === 'live-oak-golf-club-abilene-tx', 'Live Oak Golf Club tied to its course library row');
const confirms = d.team_facts.filter(f => f.confirm).map(f => f.k);
ok(confirms.includes('Coaches') && confirms.includes('Planned clubhouse'), 'coaches and the clubhouse carry "to confirm", as the plan doc says');

const extra = `
GROUPS.push({ id: 'cayti-shaffer', title: 'Cayti Shaffer', sub: '', kind: 'group', role: 'admin', logoUrl: null, next: null });
var __GP = GP; GP = function (orgId) {
  if (orgId === 'cayti-shaffer') return { org: { id: 'cayti-shaffer', title: 'Cayti Shaffer', type: 'individual golfer', kind: 'group', logoUrl: null }, role: 'admin', events: [], event: null, admins: [], viewerIsOwner: false };
  if (orgId === 'player-two') return { org: { id: 'player-two', title: 'Sample Player', type: 'player', kind: 'group', logoUrl: null }, role: 'admin', events: [], event: null, admins: [], viewerIsOwner: false };
  return __GP(orgId); };
MOCK.groupPage = function (orgId) { return GP(orgId); };
MOCK.myGroups = GROUPS;
MOCK.playerCalGet = function () { return { tours: [], library: [], calendar: [], reminders: [], changed: [], libraryUpdated: '' }; };`;
const mocks = path.join(os.tmpdir(), 'ksc-mocks-' + process.pid + '.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + extra);
const openGroup = async (page, id) => { await page.evaluate(i => window.__bbsOpenGroup(i), id); await page.waitForTimeout(1300); };
const st = page => page.evaluate(() => { const c = document.getElementById('bbsPl'); const p = c ? c.querySelector('.plp') : null;
  const btns = p ? [...p.querySelectorAll('[data-cv]')] : [];
  return { pane: p ? p.textContent : '', views: btns.map(b => b.textContent.trim()), on: (btns.find(b => b.classList.contains('on')) || {}).textContent || '',
    minBtn: btns.length ? Math.min(...btns.map(b => b.offsetHeight)) : 0, cut: btns.some(b => b.scrollWidth > b.clientWidth + 1),
    side: document.documentElement.scrollWidth <= innerWidth, wide: p ? [...p.querySelectorAll('*')].some(e => e.getBoundingClientRect().right > innerWidth + 1) : false,
    links: p ? [...p.querySelectorAll('a')].map(a => a.target === '_blank' && a.rel.includes('noopener')) : [],
    go: p ? !!p.querySelector('[data-go="round"]') : false, money: /\$\d|skins|side bet|scramble/i.test(p ? p.textContent : '') }; });
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks, w);
  await page.waitForTimeout(800);
  await openGroup(page, 'cayti-shaffer');
  await page.click('#bbsPl [data-pt="co"]'); await page.waitForTimeout(600); let s = await st(page);
  ok(/Hardin-Simmons University Cowgirls/.test(s.pane) && /NCAA Division III/.test(s.pane) && /American Southwest Conference/.test(s.pane) && /fall 2027/.test(s.pane), w + ' College tab heading: Hardin-Simmons Cowgirls, NCAA DIII, ASC, starts fall 2027');
  ok(s.views.join('|') === '🎓 Team|⛳ Home course|🏅 Results|🗺️ Courses nearby' && /Team/.test(s.on), w + ' four views, Team open first: ' + s.views.join(', '));
  ok(s.minBtn >= 44 && !s.cut, w + ' view buttons 44 px or taller, nothing cut off');
  ok(/Bart Craig/.test(s.pane) && /To confirm: Confirm on hsuathletics.com/.test(s.pane) && /To confirm: Is it built yet\?/.test(s.pane) && /Tommy Hale Short Game Center/.test(s.pane) && /Clippd/.test(s.pane), w + ' Team: coaches (to confirm), short-game center, clubhouse (to confirm), Clippd');
  ok(s.links.length >= 4 && s.links.every(Boolean), w + ' source links open in a new tab (' + s.links.length + ')');
  await page.click('#bbsPl [data-cv="home"]'); await page.waitForTimeout(500); s = await st(page);
  ok(/Live Oak Golf Club/.test(s.pane) && /formerly Diamondback/.test(s.pane) && /71\.4 \/ slope 131/.test(s.pane) && /6,508 yards/.test(s.pane) && /In the course library/.test(s.pane) && /To confirm: Hole-by-hole/.test(s.pane), w + ' Home course: Live Oak, par, middle tee 6,508 / 71.4 / 131, in the library, scorecard to confirm');
  ok(s.go, w + ' Home course has Start a stats round');
  await page.click('#bbsPl [data-cv="res"]'); await page.waitForTimeout(500); s = await st(page);
  ok(/Space City Classic/.test(s.pane) && /Pine Dunes/.test(s.pane) && /#42 nationally/.test(s.pane) && /Dec 2025 snapshot/.test(s.pane), w + ' Results: Space City Classic win, Pine Dunes 3rd, ranking with its snapshot date');
  await page.click('#bbsPl [data-cv="near"]'); await page.waitForTimeout(500); s = await st(page);
  const libYes = (s.pane.match(/✓ In the course library/g) || []).length, libNo = (s.pane.match(/Not in the course library yet/g) || []).length;
  ok(/Maxwell Municipal/.test(s.pane) && /Tangle Oaks/.test(s.pane) && /Stamford/.test(s.pane) && libYes === 13 && libNo === 1, w + ' Courses nearby: 10 + 4, 13 in the library, Tangle Oaks not yet (' + libYes + '/' + libNo + ')');
  ok(s.side && !s.wide, w + ' no sideways scroll, nothing wider than the screen');
  ok(!s.money, w + ' no money, scramble or side-bet words');
  ok(await page.evaluate(() => sessionStorage.getItem('bbsPlCv') === 'near'), w + ' open view remembered for a refresh');
  await page.click('#bbsPl [data-go="round"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => window.__msgs.includes('playRound')), w + ' Start a stats round asks the page to open a round');
  await openGroup(page, 'player-two'); await page.click('#bbsPl [data-pt="co"]'); await page.waitForTimeout(500); s = await st(page);
  ok(/No college added yet/.test(s.pane), w + ' a player row with no college says so');
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  if (w === 390) await page.screenshot({ path: path.join(os.tmpdir(), 'ks-college-390.png'), fullPage: false });
  await browser.close();
}
fs.unlinkSync(mocks);
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: KS-002 College tab');
process.exit(bad ? 1 : 0);
