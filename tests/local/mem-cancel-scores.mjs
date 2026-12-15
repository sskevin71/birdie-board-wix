// Kevin, Dec 15 2026 (bbs-sterhome): 1) once a member is signed up, the Sterling MGA home card shows "Cancel Sign Up" where
// Sign Up was (and Details shows it too); after the deadline (lockedIn) it does not; on the wait list it says "Leave the Wait
// List"; the question names the partners the cancel also takes off; Cancel at the question changes nothing; Yes calls
// cancelSignup and the home comes back with Sign Up. 2) My MGA Tournament Scores, Everyone: one line per player A to Z by
// last name, 20 at a time with "Show all players", a tournament search keeps only those rounds.
// usage: node tests/local/mem-cancel-scores.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/mem-cancel-scores-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
DASH.org.title = 'Sterling Sample MGA'; MOCK.myLinks = { board: false };
MOCK.newsList = []; MOCK.poy = { myId: 'm1', list: [] }; MOCK.clubMoneyMine = null; MOCK.mySeasonList = null; MOCK.myHandicapMath = null;
DASH.nextEvents[0].field = [{ mine: true, players: [{ name: 'Sample Member', me: true }, { name: 'Partner Sample' }] }]; DASH.nextEvents[0].players = 2;
DASH.nextEvents[0].myEntry = { status: 'entered' };
window.__cx = []; window.__DASH = DASH;
MOCK.cancelSignup = function (id) { window.__cx.push(id); DASH.nextEvents[0].state = 'open'; DASH.nextEvents[0].field = []; DASH.nextEvents[0].myEntry = null; return { ok: true, message: 'Your sign up is cancelled.' }; };
var LAST = ['Zane', 'Adams', 'Moore', 'Baker', 'Young', 'Clark', 'Lopez', 'Hall', 'King', 'Wright', 'Scott', 'Green', 'Hill', 'Ward', 'Cook', 'Bell', 'Ross', 'Reed', 'Gray', 'Wood', 'Cole', 'Ford', 'West', 'Lane', 'Shaw', 'Hunt', 'Rice', 'Dunn', 'Hart', 'Webb'];
MOCK.tournamentScores = function (y) { var r = []; for (var i = 0; i < 30; i++) for (var k = 0; k < 2; k++) r.push({ eventId: 'e' + k, event: k ? 'Spring Sample Classic' : 'Fall Sample Open', date: iso(-20 - k * 60), memberId: i ? 'o' + i : 'm1', name: i ? 'Sample ' + LAST[i] : '', gross: 80 + i + k, net: 70 + i, mine: !i });
  return { season: y, since: iso(-365), myId: 'm1', rows: r, events: [{ eventId: 'e0', event: 'Fall Sample Open', date: iso(-20) }, { eventId: 'e1', event: 'Spring Sample Classic', date: iso(-80) }] }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  const dlg = []; let answer = false; page.on('dialog', d => { dlg.push(d.type() + ':' + d.message()); if (d.type() === 'confirm' && !answer) d.dismiss(); else d.accept(); });
  await page.waitForSelector('#shHome .sh-evs', { timeout: 10000 }); await page.waitForTimeout(1000);
  const cards = () => page.evaluate(() => [...document.querySelectorAll('#shHome .sh-evs')].map(c => ({ t: c.querySelector('.t').textContent, cxl: (c.querySelector('[data-sh-cxl]') || {}).textContent || '', sign: !!c.querySelector('[data-sh-sign]'), inn: /You're in/.test(c.innerText) })));
  let c = await cards();
  ok(c[0] && c[0].inn && /Cancel Sign Up/.test(c[0].cxl) && !c[0].sign, w + ' signed up: "You\'re in" with Cancel Sign Up where Sign Up was — ' + JSON.stringify(c[0]));
  ok(c[1] && c[1].sign && !c[1].cxl, w + ' not signed up: Sign Up, no Cancel');
  ok(await page.evaluate(() => { const b = document.querySelector('[data-sh-cxl]'); return b && b.getBoundingClientRect().height >= 44; }), w + ' the Cancel button is a big button');
  await page.click('[data-sh-cxl]'); await page.waitForTimeout(500);
  ok(dlg.length === 1 && /Cancel your sign up for Sample Event 1\\?/.test(dlg[0]) && /also takes Partner Sample off/.test(dlg[0]), w + ' the question names the event and the partner it also takes off — ' + (dlg[0] || '').replace(/\n/g, ' '));
  ok(await page.evaluate(() => window.__cx.length === 0), w + ' answering Cancel at the question changes nothing');
  await page.evaluate(() => go('shDet', 'ev1')); await page.waitForTimeout(600);
  ok(await page.evaluate(() => /Cancel Sign Up/.test((document.querySelector('#shDet [data-sh-cxl]') || {}).textContent || '')), w + ' Details shows Cancel Sign Up too');
  await page.evaluate(() => go('home')); await page.waitForSelector('#shHome .sh-evs [data-sh-cxl]'); await page.waitForTimeout(500);
  answer = true; await page.click('[data-sh-cxl]'); await page.waitForTimeout(1500);
  c = await cards();
  ok(await page.evaluate(() => window.__cx.join() === 'ev1') && dlg.some(x => /alert:Your sign up is cancelled/.test(x)), w + ' Yes calls cancelSignup for that event and shows the answer');
  ok(c[0] && c[0].sign && !c[0].cxl && !c[0].inn, w + ' the home comes back with Sign Up — ' + JSON.stringify(c[0]));
  // after the deadline, and on the wait list
  await page.evaluate(() => { const D = window.__DASH; D.nextEvents[0].state = 'lockedIn'; D.nextEvents[0].myEntry = { status: 'entered' }; D.nextEvents[1].state = 'cancel'; D.nextEvents[1].myEntry = { status: 'waitlist' }; go('home'); }); await page.waitForTimeout(1500);
  c = await cards();
  ok(c[0].inn && !c[0].cxl, w + ' after the deadline (locked in): no Cancel button');
  ok(/Leave the Wait List/.test(c[1].cxl), w + ' on the wait list: "Leave the Wait List" — ' + c[1].cxl);
  // scores by player
  await page.evaluate(() => go('shScores')); await page.waitForTimeout(1200);
  await page.click('[data-sh-mode="all"]'); await page.waitForTimeout(400);
  let s = await page.evaluate(() => ({ n: [...document.querySelectorAll('#shList details.sh-pg summary b')].map(b => b.textContent), all: (document.getElementById('shShowAll') || {}).textContent || '', sub: (document.querySelector('#app h2 ~ p.muted') || {}).textContent || '' }));
  ok(s.n.length === 20 && /Show all players \(30\)/.test(s.all), w + ' Everyone: 20 players, then "Show all players (30)"');
  ok(s.n[0] === 'Sample Adams' && s.n[1] === 'Sample Baker' && /30 players, A to Z/.test(s.sub), w + ' A to Z by last name — ' + s.n.slice(0, 3).join(', ') + ' | ' + s.sub);
  await page.click('#shShowAll'); await page.waitForTimeout(300);
  s = await page.evaluate(() => ({ n: document.querySelectorAll('#shList details.sh-pg').length, me: [...document.querySelectorAll('#shList details.sh-pg summary')].map(x => x.innerText.replace(/\s+/g, ' ')).filter(t => /\(you\)/.test(t)) }));
  ok(s.n === 30 && s.me.length === 1 && /Sample Member \(you\) 2 scores/.test(s.me[0]), w + ' Show all: 30 players; mine is "Sample Member (you)" — ' + s.me[0]);
  await page.fill('#shFind', 'spring'); await page.waitForTimeout(400);
  s = await page.evaluate(() => ({ g: document.querySelectorAll('#shList details.sh-pg').length, rows: [...document.querySelectorAll('#shList .sh-row')].map(r => r.textContent) }));
  ok(s.g === 20 && s.rows.length === 20 && s.rows.every(t => /Spring Sample Classic/.test(t)), w + ' a tournament search keeps each player with only that round, 20 at a time (' + s.g + ' players, ' + s.rows.length + ' rows)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  if (w === 390) { fs.mkdirSync('/tmp/w', { recursive: true }); }
  ok(!errs.length, w + ' no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
