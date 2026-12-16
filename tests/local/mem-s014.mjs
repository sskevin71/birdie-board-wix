// Checks Sterling queue S-014 (Kevin, Dec 9 2026, reviewing the Sterling MGA home with Kurt Lilley), sample data only:
// 1 no who's-playing list on home, a "👥 Who's playing (N)" button opens it on its own screen (go('shWho', id));
// 2 always the next TWO events, each with time, format, fee, sign-up dates, description and rules (or "not posted yet");
// 3 handicap names (no "Score Average" anywhere on the home or Explain screen); plus handicaps written with '+';
// 4 no math box on home, Explain My Handicap keeps it; 6 layout (left Welcome/news, right events → My Handicap → My Season;
// phone, Kurt Dec 16 2026: Welcome, events, My Handicap, My Season); 7 My Season paid / owed list with red rows and the owe sentence (also on
// My Results); no sideways scroll, no text under 16 px on the home.
// S-015 (Kevin, Dec 9 2026, 2:47 PM) moved the card's description and rules behind 📋 Details and the paid / owed list to My
// Results (home keeps a short banner): items 2 and 7 are checked there; see mem-s015.mjs for the short home.
// usage: node tests/local/mem-s014.mjs <members.html>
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
MOCK.mySeasonList = { season: '2027', missed: 2, owe: "You've missed 2 tournaments — you now owe $10 to stay in the Hole-in-One Club.", rows: [
  { eventId: 'a', title: 'Sample Pinehurst', startDate: iso(-40), past: true, signedUp: iso(-50), played: 'yes', hio: 'paid', skins: 'paid', paidText: '$25', red: false, why: '' },
  { eventId: 'b', title: 'Sample Rust Buster', startDate: iso(-20), past: true, signedUp: null, played: 'skipped', hio: 'not paid', skins: 'not offered', paidText: '–', red: true, why: 'skipped · Hole-in-One not paid' },
  { eventId: 'c', title: 'Sample St Patrick', startDate: iso(-5), past: true, signedUp: iso(-9), played: 'yes', hio: 'not paid', skins: 'not paid', paidText: '–', red: true, why: 'Hole-in-One not paid' },
  { eventId: 'd', title: 'Sample Masters', startDate: iso(20), past: false, signedUp: null, played: 'coming up', hio: '–', skins: '–', paidText: '–', red: false, why: '' }] };
MOCK.myHandicapMath = { handicap: -2, par: 72, average: 70.5, same: false, shown: -1, head: 'Your MGA Competition Handicap: +3 (White tees)', onFile: { own: -1, comp: -1, ch: -3, play: -3, adjustment: 0, tee: 'White' },
  last: [{ eventId: 'x', event: 'Sample Classic', day: 1, days: 1, date: iso(-60), score: 70, counts: true }, { eventId: 'y', event: 'Sample Open', day: 1, days: 1, date: iso(-90), score: 71, counts: true }], lines: ['x'], missing: [] };
MOCK.tournamentScores = function (y) { return { season: y, since: iso(-365), myId: 'm1', rows: [], events: [], math: MOCK.myHandicapMath }; };
`;
const f = '/tmp/mem-s014-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shHome #shOwe', { timeout: 12000 }).catch(() => null); await page.waitForTimeout(1200);
  const s = await page.evaluate(() => {
    const top = (sel) => { const el = document.querySelector(sel); return el ? Math.round(el.getBoundingClientRect().top + scrollY) : -1; };
    const left = (sel) => { const el = document.querySelector(sel); return el ? Math.round(el.getBoundingClientRect().left) : -1; };
    const H = document.getElementById('shHome'), T = H ? H.innerText : '';
    let small = []; if (H) H.querySelectorAll('*').forEach(el => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return; const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (own && parseFloat(getComputedStyle(el).fontSize) < 16) small.push(el.tagName + ':' + el.textContent.trim().slice(0, 30)); });
    return { list: !!H.querySelector('.sh-fl, .sh-field, .sh-myteam'), whoBtns: [...H.querySelectorAll('[data-sh-who]')].map(b => b.innerText.trim()), evs: H.querySelectorAll('#shUpcoming .sh-ev').length,
      up: document.getElementById('shUpcoming').innerText.replace(/\s+/g, ' '), math: !!H.querySelector('#shBig, .sh-big'), sa: /score average/i.test(T),
      nums: [...H.querySelectorAll('#shHcp .sh-tv:not([hidden]) .sh-nums b')].map(b => b.textContent), labels: [...H.querySelectorAll('#shHcp .sh-tv:not([hidden]) .sh-nums span')].map(b => b.textContent).join('|'),
      t: { wel: top('#shWelcome'), up: top('#shUpcoming'), hc: top('#shHcp'), se: top('#shSeason'), pd: top('#shPaid') }, l: { wel: left('#shWelcome'), up: left('#shUpcoming'), hc: left('#shHcp') },
      owe: (document.getElementById('shOwe') || {}).innerText || '', red: H.querySelectorAll('#shPaid .sh-pr.red').length, rows: H.querySelectorAll('#shPaid .sh-pr').length,
      redBg: (() => { const r = H.querySelector('#shPaid .sh-pr.red'); return r ? getComputedStyle(r).backgroundColor : ''; })(),
      small: small.slice(0, 5), side: document.documentElement.scrollWidth <= innerWidth };
  });
  ok(!s.list && s.whoBtns.length === 2 && /^👥 Who's playing \(5\)$/.test(s.whoBtns[0]), w + ' 1: no who\'s-playing list on home, one button per card (' + s.whoBtns.join(' / ') + ')');
  ok(s.evs === 2, w + ' 2: the next TWO events (' + s.evs + ')');
  const detail = async (id) => { await page.evaluate((i) => go('shDet', i), id); await page.waitForTimeout(600); const t = await page.evaluate(() => (document.getElementById('shDet') || {}).innerText.replace(/\s+/g, ' ')); await page.evaluate(() => go('home')); await page.waitForTimeout(1200); return t; };
  s.up = await detail('ev1'); s.up2 = await detail('ev2');
  ok(/8:30 AM shotgun start/.test(s.up) && /Two-man best ball/.test(s.up) && /\$60 entry/.test(s.up) && /Sign-up closes/.test(s.up) && /Sample description for event 1/.test(s.up) && /Minimum 2 drives/.test(s.up) && /25% of the team/.test(s.up) && /Gross skins/.test(s.up) && /Hole-in-One Club/.test(s.up), w + ' 2: card 1 (Details, S-015) has time, format, fee, sign-up dates, description and rules');
  ok(/No description posted yet/.test(s.up2) && /Rules for this event are not posted yet/.test(s.up2), w + ' 2: card 2 shows with "not posted yet" when the row has none');
  ok(!s.sa && s.labels === 'GHIN Handicap Index|Course Handicap (White)|MGA Tournament Handicap|MGA Competition Handicap', w + ' 3: the four names, no "score average" on home (' + s.labels + ')');
  ok(JSON.stringify(s.nums) === '["+1.5","+3","+2","+3"]', w + ' 5: plus handicaps written with + (' + JSON.stringify(s.nums) + ')');
  ok(!s.math, w + ' 4: no math box on the home page');
  const lay = w >= 760 ? (s.l.wel < s.l.up && s.l.hc === s.l.up && s.t.up < s.t.hc && s.t.hc < s.t.se && Math.abs(s.t.wel - s.t.up) < 4)
    : (s.t.wel < s.t.up && s.t.up < s.t.hc && s.t.hc < s.t.se);
  ok(lay, w + ' 6: layout ' + (w >= 760 ? 'Welcome left; events, My Handicap, My Season right' : 'Welcome, then events, My Handicap, My Season') + ' ' + JSON.stringify(s.t) + JSON.stringify(s.l));
  ok(!/missed 2 tournaments/.test(s.owe) && !s.rows, w + ' 7 (S-015; Dec 15: no banner on home, the owe sentence is on My Results): no owe banner, no list (' + s.owe + ')');
  ok(!s.small.length, w + ' no text under 16 px on the home ' + s.small.join(' | '));
  ok(s.side, w + ' no sideways scroll on the home');
  await page.click('[data-sh-who="ev1"]'); await page.waitForTimeout(800);
  const who = await page.evaluate(() => ({ h2: (document.querySelector('#app h2') || {}).textContent, items: document.querySelectorAll('#shWho .sh-fl li').length, mine: !!document.querySelector('#shWho .sh-myteam'), plus: /Member, Sample \+2/.test(document.getElementById('shWho') ? document.getElementById('shWho').innerText.replace(/\s+/g, ' ') : ''), side: document.documentElement.scrollWidth <= innerWidth, msgs: window.__msgs.slice() }));
  ok(who.h2 === "Who's playing" && who.items === 2 && who.mine && who.plus && who.side, w + " 1: Who's playing screen lists the field with my team (" + who.items + ')');
  await page.evaluate(() => { window.__views = []; addEventListener('message', e => { if (e.data && e.data.type === 'view') window.__views.push(e.data.view + '|' + e.data.arg); }); });
  await page.evaluate(() => go('shWho', 'ev2')); await page.waitForTimeout(600);
  const v = await page.evaluate(() => window.__views);
  ok(v.includes('shWho|ev2'), w + ' 1: the screen is kept in the address (survives a refresh): ' + v.join(','));
  await page.evaluate(() => go('shScores')); await page.waitForTimeout(1000);
  const ex = await page.evaluate(() => ({ h2: (document.querySelector('#app h2') || {}).textContent, big: !!document.getElementById('shBig'), t: document.getElementById('app').innerText }));
  ok(ex.h2 === 'My MGA Tournament Scores' && !ex.big && !/score average/i.test(ex.t), w + ' 4 (Kevin, Dec 15 2026): My MGA Tournament Scores, no math box on top, no "Score Average"');
  await page.evaluate(() => go('player', 'm1')); await page.waitForTimeout(1000);
  const pr = await page.evaluate(() => ({ card: !!document.getElementById('shPaidR'), red: document.querySelectorAll('#shPaidR .sh-pr.red').length, rows: document.querySelectorAll('#shPaidR .sh-pr').length, bg: (() => { const r = document.querySelector('#shPaidR .sh-pr.red'); return r ? getComputedStyle(r).backgroundColor : ''; })() }));
  ok(pr.card && pr.rows === 4 && pr.red === 2 && /rgb\(251, 227, 224\)/.test(pr.bg), w + ' 7: the paid / owed list on My Results, 2 red rows');
  ok(!errs.length, w + ' no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
