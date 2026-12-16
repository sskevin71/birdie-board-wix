// Checks Sterling queue S-015 (Kevin, Dec 9 2026, 2:47 PM Central: "we've got to shorten this up a bit on this page"), sample data:
// 1 the next two events are short cards (name, one line of day / date / start, status with team-mates or Not signed up + Sign Up,
//   Who's playing and Details buttons; no description or rules on home), Details opens its own screen with them;
// 2 My Season on home: (Dec 15 2026, Kevin) no banner; four big POY tiles and one red line only when back pay is owed, with the 📊 My Results button; no
//   per-tournament list on home; 3 My Results shows the whole year: totals (points, place, money, owed) and red unpaid rows.
// usage: node tests/local/mem-s015.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const extra = `
DASH.org.title = 'Sterling Sample MGA'; MOCK.myLinks = { board: false };
MOCK.newsList = [{ title: 'Sample news one', description: 'Sample text.', updatedAt: iso(-1) }];
MOCK.poy = { myId: 'm1', cutoff: 24, list: [{ memberId: 'm1', name: 'Sample Member', rankText: '1', points: 10 }] };
MOCK.clubMoneyMine = { h1On: true, h1Fee: 5, pot: 100, potMembers: 4, inClub: true, lines: [], eventsCharged: 0, eventsPaid: 0, owed: 0, note: 'n', payment: 'p' };
DASH.handicapCard = { index: -1.5, asOf: iso(-2), competition: -2, tees: [{ course: 'Sample Country Club', tee: 'White', color: '#fff', ch: -3, comp: -2, play: -3, mine: true }, { course: 'Sample Country Club', tee: 'Gold', color: '#C9A86A', ch: -1, comp: 0, play: -1, mine: false }] };
DASH.nextEvents.forEach(function (e, i) { e.players = 5 + i; e.fieldLimit = 24; e.field = [{ mine: i === 0, players: [{ name: 'Member, Sample', hcp: -2, me: true }, { name: 'Partner, Sample', hcp: 7 }] }, { players: [{ name: 'Other, Sample', hcp: 12 }, { name: 'Fourth, Sample', hcp: 9 }] }]; e.teamSize = 2;
  e.description = i === 1 ? '' : 'Sample description for event ' + (i + 1) + '.';
  e.rules = i === 1 ? [] : [{ label: 'Time', lines: ['8:30 AM Shotgun Start'] }, { label: 'Format', lines: ['The format is Two-man best ball', 'Minimum 2 drives per player over 18 holes', 'Team handicap: 25% of the team\\'s total handicap.'] }, { label: 'Skins', lines: ['Gross skins, $20 (optional: tick it at Sign Up)'] }, { label: 'Hole-in-One Club', lines: ['Counts for the Hole-in-One Club: $5 (tick it at Sign Up).'] }];
  e.opensLabel = ''; e.closesLabel = 'Sign-up closes Thu, Jan 7, 6 PM'; });
MOCK.mySeasonList = { season: '2027', missed: 2, banner: "You've played 2 of 3 qualifying events. Next event (Sample Masters) you owe $20 back pay + this event's $5 hole-in-one and $20 skins.", next: { _id: 'd', title: 'Sample Masters' }, dues: { total: 45, backTotal: 20, why: 'x', thisHio: 5, thisSkins: 20, played: 2, qualifying: 3 }, totals: { points: 35, won: 163, skinsWon: 40, owed: 45, backOwed: 20 }, owe: "You've missed 2 tournaments — you now owe $10 to stay in the Hole-in-One Club.", rows: [
  { eventId: 'a', title: 'Sample Pinehurst', startDate: iso(-40), past: true, signedUp: iso(-50), played: 'yes', hio: 'paid', skins: 'paid', paidText: '$25', red: false, why: '', finish: 'Net 1st', points: 25, won: 163, wonText: '$163', skinsWon: 40 },
  { eventId: 'b', title: 'Sample Rust Buster', startDate: iso(-20), past: true, signedUp: null, played: 'skipped', hio: 'not paid', skins: 'not offered', paidText: '–', red: true, why: 'skipped · Hole-in-One not paid' },
  { eventId: 'c', title: 'Sample St Patrick', startDate: iso(-5), past: true, signedUp: iso(-9), played: 'yes', hio: 'not paid', skins: 'not paid', paidText: '–', red: true, why: 'Hole-in-One not paid' },
  { eventId: 'd', title: 'Sample Masters', startDate: iso(20), past: false, signedUp: null, played: 'coming up', hio: '–', skins: '–', paidText: '–', red: false, why: '' }] };
MOCK.myHandicapMath = { handicap: -2, par: 72, average: 70.5, same: false, shown: -1, head: 'Your MGA Competition Handicap: +3 (White tees)', onFile: { own: -1, comp: -1, ch: -3, play: -3, adjustment: 0, tee: 'White' },
  last: [{ eventId: 'x', event: 'Sample Classic', day: 1, days: 1, date: iso(-60), score: 70, counts: true }, { eventId: 'y', event: 'Sample Open', day: 1, days: 1, date: iso(-90), score: 71, counts: true }], lines: ['x'], missing: [] };
MOCK.tournamentScores = function (y) { return { season: y, since: iso(-365), myId: 'm1', rows: [], events: [], math: MOCK.myHandicapMath }; };
`;

const f = '/tmp/mem-s015-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shHome #shOwe', { timeout: 12000 }).catch(() => null); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => {
    const H = document.getElementById('shHome'), U = document.getElementById('shUpcoming'), SE = document.getElementById('shSeason');
    const top = (sel) => { const el = document.querySelector(sel); return el ? Math.round(el.getBoundingClientRect().top + scrollY) : -1; };
    let small = []; H.querySelectorAll('*').forEach(el => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return; const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (own && parseFloat(getComputedStyle(el).fontSize) < 16) small.push(el.tagName + ':' + el.textContent.trim().slice(0, 30)); });
    const cards = [...U.querySelectorAll('.sh-evs')].map(c => c.innerText.replace(/\s+/g, ' '));
    return { cards, n: cards.length, rules: !!U.querySelector('.sh-rules, .sh-evdesc'), desc: /Sample description/.test(U.innerText), who: U.querySelectorAll('[data-sh-who]').length, det: U.querySelectorAll('[data-sh-det]').length,
      upH: Math.round(U.getBoundingClientRect().height), seH: Math.round(SE.getBoundingClientRect().height), owe: (document.getElementById('shOwe') || {}).innerText || '', se: SE.innerText.replace(/\s+/g, ' '),
      list: !!H.querySelector('#shPaid, .sh-pr'), tiles: SE.querySelectorAll('#shPoy > div').length, hiBig: parseFloat(getComputedStyle(SE.querySelector('#shPoy .hi b') || SE).fontSize), mr: (document.getElementById('shMyRes') || {}).innerText || '', mrIn: !!SE.querySelector('#shMyRes'),
      t: { up: top('#shUpcoming'), hc: top('#shHcp'), se: top('#shSeason'), wel: top('#shWelcome') }, small: small.slice(0, 5), side: document.documentElement.scrollWidth <= innerWidth, small44: [...U.querySelectorAll('button'), ...SE.querySelectorAll('button')].filter(b => b.offsetHeight < 44).length };
  });
  ok(s.n === 2 && s.who === 2 && s.det === 2, w + ' 1: two short cards, each with Who\'s playing and Details (' + [s.n, s.who, s.det] + ')');
  ok(/Sample Event 1 \w+day, \w{3} \d+ · Shotgun 8:30 AM ✅ You're in · with Partner, Sample · Starting hole 4A/.test(s.cards[0]), w + ' 1: card 1 one line of day/date/start, "You\'re in" with his partner: ' + s.cards[0]);
  ok(/Sample Event 2 \w+day, \w{3} \d+ · Shotgun 8:30 AM Not signed up Sign Up/.test(s.cards[1]), w + ' 1: card 2 "Not signed up" + Sign Up: ' + s.cards[1]);
  ok(!s.rules && !s.desc, w + ' 1: no format / rules / description on home');
  ok(/^⚠ You owe \$20\.00 back pay at Sample Masters\./.test(s.owe) && !/You've played/.test(s.se) && /Player of the Year 412\.5 points 14th place of 120/.test(s.se) && /Hole in One Club/.test(s.se), w + ' 2 (Dec 15: no banner, one red back-pay line; Dec 16 Kurt: Player of the Year and Hole in One Club sections): ' + s.se);
  ok(s.tiles === 4 && s.hiBig >= 30, w + ' 2 (Dec 16, Kurt): four POY tiles (points, place, out of 1st, out of top 24), the place in big type (' + [s.tiles, s.hiBig] + ')');
  ok(!s.list, w + ' 2: no per-tournament results list on home (the Hole in One Club list is mem-season-kurt.mjs)');
  ok(s.mrIn && /📊 My Results/.test(s.mr), w + ' 2: the 📊 My Results icon on the My Season box');
  ok(w >= 760 || (s.t.wel < s.t.up && s.t.up < s.t.hc && s.t.hc < s.t.se), w + ' layout order (phone, Kurt Dec 16 2026: Welcome, events, My Handicap, My Season) ' + JSON.stringify(s.t));
  ok(s.upH < (w < 700 ? 620 : 520) && s.seH < 520, w + ' short: Upcoming ' + s.upH + ' px, My Season ' + s.seH + ' px');
  ok(!s.small.length && s.side && !s.small44, w + ' no fine print, no sideways scroll, 44 px buttons ' + JSON.stringify([s.small, s.small44]));
  await page.evaluate(() => { window.__views = []; addEventListener('message', e => { if (e.data && e.data.type === 'view') window.__views.push(e.data.view + '|' + e.data.arg); }); });
  await page.click('[data-sh-det="ev1"]'); await page.waitForTimeout(800);
  const det = await page.evaluate(() => ({ h2: (document.querySelector('#app h2') || {}).textContent, t: (document.getElementById('shDet') || {}).innerText || '', side: document.documentElement.scrollWidth <= innerWidth, v: window.__views.slice() }));
  ok(det.h2 === 'Event details' && /Sample description for event 1/.test(det.t) && /Minimum 2 drives/.test(det.t) && /\$60 entry/.test(det.t) && /Sign-up closes/.test(det.t) && /Hole-in-One Club/.test(det.t) && det.side, w + ' 1: Details screen has the description, fee, sign-up dates and rules');
  ok(det.v.includes('shDet|ev1'), w + ' 1: Details is a go() screen (survives a refresh): ' + det.v.join(','));
  await page.evaluate(() => go('home')); await page.waitForTimeout(1200);
  await page.click('[data-sh-who="ev2"]'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => (document.querySelector('#app h2') || {}).textContent === "Who's playing"), w + " 1: Who's playing still opens its screen");
  await page.evaluate(() => go('home')); await page.waitForTimeout(1200);
  await page.click('#shMyRes'); await page.waitForTimeout(1500);
  const mr = await page.evaluate(() => { const c = document.getElementById('shPaidR'); return c ? { tot: [...c.querySelectorAll('.sh-tot div')].map(d => d.innerText.replace(/\s+/g, ' ')), red: c.querySelectorAll('.sh-pr.red').length, rows: c.querySelectorAll('.sh-pr').length, t: c.innerText.replace(/\s+/g, ' '), side: document.documentElement.scrollWidth <= innerWidth, owe: !!c.querySelector('.sh-tot .owe') } : null; });
  ok(mr && mr.rows === 4 && mr.red === 2, w + ' 3: My Results opens with the whole year, 2 red rows ' + JSON.stringify(mr && [mr.rows, mr.red]));
  ok(mr && !mr.tot.length && !mr.owe && !/Place on the POY list|Horse Race|Hole-in-One pot/.test(mr.t), w + ' 3 (Dec 16, Kurt: remove that section): no banner, totals or POY / Hole-in-One lines on My Results ' + (mr && mr.t.slice(0, 120)));
  ok(mr && /Finish: Net 1st/.test(mr.t) && /POY points: 25/.test(mr.t) && /Money won: \$163/.test(mr.t) && /won \$40/.test(mr.t) && mr.side, w + ' 3: a row shows finish, points, money won, skins won');
  ok(!errs.length, w + ' no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
