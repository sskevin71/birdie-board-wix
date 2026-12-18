// Kurt Lilley's sketch (Dec 16 2026, via Kevin): the My 2027 Season box on the Sterling MGA home has two sections:
// "Player of the Year" (points, place, points out of 1st, points out of the top 24) and "Hole in One Club"
// (Events | Entry | Paid | Owed, one row per Hole-in-One event: Event 1 of 12 ... from clubMoneyMine.year.rows).
// Dec 17 2026 (Kurt): pot amount in plain view under the heading; Next line, Rules and pot buttons removed.
// Sample data follows the sketch (place Tied 30th so the top-24 gap shows): 45 points, 90 out of 1st, 43.27 out of top 24; $5 / $5 / blank paid, $0 / $5 / $10 owed.
// usage: node tests/local/mem-season-kurt.mjs <members.html> [screenshot dir]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), shots = process.argv[3] || '';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const ROWS = Array.from({ length: 12 }, (_, i) => ({ _id: 'h' + i, n: i + 1, title: 'Sample Event ' + (i + 1), startDate: iso(30 * i - 40), fee: 5, paid: i === 0 ? 5 : i === 1 ? 0 : null, owed: i === 0 ? 0 : i === 1 ? 5 : i === 2 ? 10 : null, next: i === 2 }));
function iso(d) { return new Date(Date.now() + d * 864e5).toISOString(); }
const base = `
DASH.org.title = 'Sterling Sample MGA'; MOCK.myLinks = { board: false };
DASH.season = { events: 2, money: 0, points: 45, rankText: 'tied for 30', through: iso(-20), gap: '' };
MOCK.mySeasonList = { season: '2027', rows: [], totals: {}, dues: { total: 0, backTotal: 0 } };
(function () { var L = [{ memberId: 'x0', name: 'Leader, Sample', rankText: '1', points: 135 }], i;
  for (i = 2; i <= 29; i++) L.push({ memberId: 'y' + i, name: 'P' + i, rankText: String(i), points: i === 24 ? 88.27 : 134 - i * 2 });
  L.push({ memberId: 'm1', name: 'Member, Sample', rankText: 'T30', points: 45 }, { memberId: 'z', name: 'Other', rankText: 'T30', points: 45 });
  MOCK.poy = { myId: 'm1', cutoff: 24, list: L }; })();
`;
const CASES = [
  ['in-club', base + `MOCK.clubMoneyMine = { h1On: true, h1Fee: 5, pot: 100, potCash: 60, potStart: 2650, potNow: 2710, potMembers: 4, inClub: true, lines: [], eventsCharged: 1, eventsPaid: 1, owed: 0, moneyBoxes: false, note: 'n', payment: 'p', year: { season: '2027', fee: 5, events: 12, paid: 1, next: 3, behind: 1, balance: 10, rows: ${JSON.stringify(ROWS)} } };`],
  ['not-in', base + `MOCK.clubMoneyMine = { h1On: true, h1Fee: 5, pot: 0, potCash: 0, potStart: 2650, potNow: 2650, potMembers: 0, inClub: false, lines: [], eventsCharged: 0, eventsPaid: 0, owed: 0, moneyBoxes: false, note: 'n', payment: 'p', year: { season: '2027', fee: 5, events: 12, paid: 0, next: 1, behind: 0, balance: 5, rows: ${JSON.stringify(ROWS.map((r, i) => ({ ...r, paid: null, owed: i === 0 ? 5 : null, next: i === 0 })))} } };`],
];
for (const [name, extra] of CASES) for (const w of [390, 1280]) {
  const f = '/tmp/mem-kurt-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra);
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shSeason #shPoy', { timeout: 12000 }).catch(() => null); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => {
    const SE = document.getElementById('shSeason');
    const tiles = [...SE.querySelectorAll('#shPoy > div')].map(d => d.innerText.replace(/\s+/g, ' ').trim());
    const t = SE.querySelector('#shHio'), th = t ? [...t.querySelectorAll('th')].map(x => x.innerText.trim()) : [], rows = t ? [...t.querySelectorAll('tbody tr')].map(r => [...r.cells].map(c => c.innerText.trim())) : [];
    let small = []; SE.querySelectorAll('*').forEach(el => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return; const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (own && parseFloat(getComputedStyle(el).fontSize) < 16) small.push(el.tagName + ':' + el.textContent.trim().slice(0, 30)); });
    return { h3: SE.querySelector('h3').innerText, mr: !!SE.querySelector('#shMyRes'), pills: [...SE.querySelectorAll('.sh-pill')].map(x => x.innerText), tiles, th, rows, nx: (SE.querySelector('#shHio tr.nx td') || {}).innerText || '', note: (document.getElementById('shHioNote') || {}).innerText || '', next: (document.getElementById('shHioNext') || {}).innerText || '', potT: (document.getElementById('shHioPot') || {}).innerText || '', potFs: document.getElementById('shHioPot') ? parseFloat(getComputedStyle(document.querySelector('#shHioPot b')).fontSize) : 0, order: [...SE.querySelectorAll('#shHioH, #shHioPot, #shHio')].map(x => x.id).join('>'), btns: !!(SE.querySelector('#shPot, #shHioRulesBtn, .sh-hbtns')),
      side: document.documentElement.scrollWidth <= innerWidth, small, h: Math.round(SE.getBoundingClientRect().height) };
  });
  const tag = name + ' ' + w;
  ok(/My 2027 Season/.test(s.h3) && s.mr, tag + ': title My 2027 Season with the My Results button');
  ok(s.pills.join('|') === 'Player of the Year|Hole in One Club', tag + ': two sections ' + s.pills.join('|'));
  ok(s.tiles.join('|') === '45 points|Tied 30th place|90 out of 1st|43.27 out of top 24', tag + ': POY ' + s.tiles.join('|'));
  ok(s.th.join('|') === 'Events|Entry|Paid|Owed' && s.rows.length === 12, tag + ': list ' + s.th.join('|') + ', 12 rows (' + s.rows.length + ')');
  // Kurt Lilley, Dec 17 2026: "Current HIO Pot $2,650" right under the Hole in One Club heading, before the list, in plain view;
  // no "Not in the club yet" line, no "Next: Event ..." line, no 📜 Rules or 💰 Hole-in-One pot buttons.
  const want = name === 'in-club' ? 'Current HIO Pot $2,710' : 'Current HIO Pot $2,650';
  ok(s.potT.replace(/\s+/g, ' ').trim() === want && s.potFs >= 20, tag + ': pot in plain view: ' + s.potT + ' (' + s.potFs + ' px)');
  ok(s.order === 'shHioH>shHioPot>shHio', tag + ': pot sits under the heading, before the list: ' + s.order);
  ok(!s.note && !s.next && !s.btns, tag + ': no "Not in the club yet", no "Next:" line, no Rules or pot buttons');
  if (name === 'in-club') ok(JSON.stringify(s.rows.slice(0, 4)) === JSON.stringify([['Event 1 of 12', '$5.00', '$5.00', '$0.00'], ['Event 2 of 12', '$5.00', '$0.00', '$5.00'], ['Event 3 of 12', '$5.00', '', '$10.00'], ['Event 4 of 12', '$5.00', '', '']]) && s.nx === 'Event 3 of 12', tag + ": rows as Kurt drew them " + JSON.stringify(s.rows.slice(0, 3)));
  else ok(s.rows.every(r => r[3] === ''), tag + ': not in the club: no owed');
  ok(s.side && !s.small.length, tag + ': no sideways scroll, no fine print ' + JSON.stringify(s.small));
  ok(!errs.length, tag + ': no page errors ' + errs.join(' | '));
  ok(s.h < 920, tag + ': box height ' + s.h + ' px (the list shows 6 rows, then Show all 12)');
  if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.locator('#shSeason').screenshot({ path: path.join(shots, name + '-' + w + '.png') }); }
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
