// Checks the client page app's bbs-cc1 block (compact Home, one card at a time, 6 rows + Show all, one-line matches)
// with sample data. usage: node tests/local/cl-compact.mjs <client.html made by codec2.mjs dec src/public/clientApp.js APP_HTML>
import { openClient } from './client-harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), mocks = path.join(here, 'cl-mocks.js');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const vh = w < 700 ? 844 : 800, phone = w < 700;
  const mk = async which => { const o = await openClient(process.argv[2], mocks, which, w); o.go = async k => { await o.page.evaluate(k => document.querySelector('#gmenu [data-go="' + k + '"]').click(), k); await o.page.waitForTimeout(900); };
    o.st = () => o.page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, m = document.getElementById('main'), q = s => [...m.querySelectorAll(s)];
      return { h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth, rows: q('table tr').filter(r => vis(r) && !r.querySelector('th')).length, bars: q('.cc1-bar button').filter(vis).map(b => b.textContent).join('|'), find: q('.cc1-bar input').filter(vis).length,
        open: q('.card.cc1-fold:not(.cc1-shut)').map(c => c.querySelector('h3').textContent.trim()).join('|'), shut: q('.card.cc1-fold.cc1-shut').length, low: q('.cc1-bar button, .cc1-bar input, .cc1-ms, .cc1-more, .card.cc1-fold > h3').filter(e => vis(e) && e.offsetHeight < 44).length }; });
    return o; };
  // a golf trip, organizer signed in
  let o = await mk('trip'), s = await o.st();
  const hm = await o.page.evaluate(() => { const m = document.getElementById('main'), t = [...m.querySelectorAll('.tiles .tile')], vis = e => !!e && !!e.offsetParent; return { n: t.length, perRow: t.filter(x => x.offsetTop === t[0].offsetTop).length, counts: t.map(x => x.getAttribute('data-go') + (x.querySelector('.cc1-n') ? x.querySelector('.cc1-n').textContent : '')).join(','), label: t[1].getAttribute('aria-label'), bl: t.filter(x => vis(x.querySelector('.bl'))).length, kv: [...m.querySelectorAll('.cc1-kv .kv > *')].filter(vis).length, clip: t.filter(x => x.scrollWidth > x.clientWidth + 1).length }; });
  ok(hm.n === 7 && (phone ? hm.perRow === 3 : hm.perRow >= 5) && hm.counts === 'schedule,players24,rooms,games,places5,money,open4' && !hm.bl && !hm.clip && /^Players \(24\): /.test(hm.label), w + ' trip Home: ' + hm.perRow + ' icon tiles across with counts (' + hm.counts + ')');
  ok(hm.kv === 4 && s.shut === 2 && !s.open, w + ' trip Home: the details card shows two lines; Contests and Messages center are shut bars');
  ok(s.h <= vh * 1.1 && s.side && !s.low, w + ' trip Home is ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '1.92' : '1.50') + ')');
  await o.page.click('.cc1-more'); await o.page.waitForTimeout(200);
  ok(await o.page.evaluate(() => [...document.querySelectorAll('.cc1-kv .kv > *')].filter(e => e.offsetParent).length) >= 12, w + ' More details shows every line');
  await o.page.click('#bbsCCt > h3'); await o.page.waitForTimeout(300); s = await o.st(); ok(/Contests/.test(s.open) && s.shut === 1, w + ' tapping Contests opens it');
  await o.page.click('#bbsTMsg > h3'); await o.page.waitForTimeout(300); s = await o.st(); ok(/Messages center/.test(s.open) && s.shut === 1 && await o.page.evaluate(() => !!document.querySelector('#bbsTMsg button') && !!document.querySelector('#bbsTMsg button').offsetParent), w + ' tapping Messages center opens it and shuts Contests');
  await o.go('players'); s = await o.st();
  ok(s.rows === 6 && /Show all 24/.test(s.bars) && s.find === 1 && s.h <= vh * 1.1, w + ' Players: 6 rows, "Show all 24" and Find; ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '1.55' : '1.67') + ')');
  await o.page.fill('.cc1-bar input', 'player 17'); await o.page.waitForTimeout(200); s = await o.st(); ok(s.rows === 1 && /Clear search/.test(s.bars), w + ' Find shows the one match');
  await o.page.click('.cc1-bar button'); await o.page.waitForTimeout(200); s = await o.st(); ok(s.rows === 6, w + ' Clear search goes back to 6');
  await o.page.click('.cc1-bar button'); await o.page.waitForTimeout(200); s = await o.st(); ok(s.rows === 24 && /Show fewer/.test(s.bars), w + ' Show all shows 24');
  await o.go('money'); s = await o.st(); ok(s.rows === 6 && s.h <= vh * 1.2 && s.side, w + ' Money: 6 rows; ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '2.22' : '2.23') + ')');
  await o.page.click('.cc1-bar button'); await o.page.waitForTimeout(200);
  if (phone) { // on a phone each money row is name + what is left; tap it for Owes, Paid and Notes
    const r0 = await o.page.evaluate(() => { const r = document.querySelectorAll('tr.cc1-pr')[20], vis = e => !!e && !!e.offsetParent; return { h: r.offsetHeight, paid: vis(r.querySelector('[data-tpaid]')), left: vis(r.querySelector('.pill')) }; });
    await o.page.click('tr.cc1-pr[data-cc1r="0:20"] td.cc1-pn'); await o.page.waitForTimeout(200);
    const r1 = await o.page.evaluate(() => { const r = document.querySelectorAll('tr.cc1-pr')[20]; return { paid: !!r.querySelector('[data-tpaid]').offsetParent, exp: r.getAttribute('aria-expanded'), lab: getComputedStyle(r.querySelector('td.cc1-px'), '::before').content }; });
    ok(r0.h <= 60 && !r0.paid && r0.left && r1.paid && r1.exp === 'true' && /Owes/.test(r1.lab), w + ' a money row is ' + r0.h + ' px (name and what is left); a tap shows Owes, Paid and Notes with their headings');
  }
  await o.page.fill('[data-tpaid="m20"]', '450'); await o.page.dispatchEvent('[data-tpaid="m20"]', 'change'); await o.page.waitForTimeout(700); s = await o.st();
  const sv = await o.page.evaluate(() => window.__saves[0]);
  ok(sv && sv.collection === 'TripMembers' && sv.id === 'm20' && sv.patch.paid === 450 && s.rows === 24, w + ' a Paid amount in row 21 still saves, and the list stays on Show all after the redraw');
  await o.go('rooms'); s = await o.st(); const rm = await o.page.evaluate(() => [...document.querySelectorAll('#bbsRooms .bbsrm-r')].filter(e => e.offsetParent).length);
  ok(rm === 6 && /Show all 12 rooms/.test(s.bars) && s.h <= vh * 1.6 && s.side, w + ' Rooms: 6 room cards and "Show all 12 rooms"; ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '2.36' : '1.41') + ')');
  ok(!o.errs.length, w + ' trip: no page errors ' + o.errs.join(';')); await o.browser.close();
  // the same trip as a player: no money tile, no admin cards
  o = await mk('tripPlayer'); ok(await o.page.evaluate(() => [...document.querySelectorAll('#main .tiles .tile')].map(t => t.getAttribute('data-go')).join(',')) === 'schedule,players,rooms,games,places', w + ' a player sees five tiles (no Money, no Open Items)'); await o.browser.close();
  // a 2-man match play event
  o = await mk('willett'); s = await o.st(); ok(s.h <= vh * 1.1 && s.side, w + ' 2-Man Home is ' + (s.h / vh).toFixed(2) + ' screens');
  await o.go('bracket'); s = await o.st();
  const br = await o.page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, ms = [...document.querySelectorAll('.cc1-ms')]; return { n: ms.filter(vis).length, all: ms.length, first: ms[0].textContent.replace(/\s+/g, ' '), body: [...document.querySelectorAll('.cc1-mb')].filter(vis).length, h: ms[0].offsetHeight }; });
  ok(br.n === 8 && br.all === 12 && !br.body && /Round 1/.test(s.open) && s.shut === 1 && /1Sample Team 1 ✔ v Sample Team 2\s*2 & 1/.test(br.first), w + ' Matches: Round 1 open with 8 one-line matches (' + br.h + ' px each), Round 2 a shut bar: ' + br.first);
  ok(s.h <= vh * 1.2 && s.side && !s.low, w + ' Matches: ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '4.23' : '2.36') + ')');
  await o.page.click('.cc1-m:nth-of-type(4) .cc1-ms'); await o.page.waitForTimeout(250);
  await o.page.click('.cc1-m.cc1-mo [data-win]'); await o.page.waitForTimeout(800);
  const w2 = await o.page.evaluate(() => ({ sv: window.__saves[0], row: document.querySelectorAll('.cc1-ms')[3].textContent.replace(/\s+/g, ' '), open: document.querySelectorAll('.cc1-m.cc1-mo').length }));
  ok(w2.sv && w2.sv.collection === 'WillettMatches' && w2.sv.id === 'x3' && w2.sv.patch.winnerTeamId === 't6' && /Sample Team 7 ✔/.test(w2.row) && w2.open === 1, w + ' a match opens to its "won" buttons; the save goes out and the line shows the winner');
  await o.page.click('.card.cc1-fold.cc1-shut > h3'); await o.page.waitForTimeout(300); s = await o.st(); ok(/Round 2/.test(s.open) && s.shut === 1, w + ' tapping Round 2 opens it and shuts Round 1');
  await o.go('money'); s = await o.st(); ok(s.rows === 6 && /Show all 32/.test(s.bars) && s.h <= vh * 1.2, w + ' 2-Man Money: 6 rows; ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '2.73' : '2.64') + ')');
  await o.go('teams'); s = await o.st(); ok(s.rows === 6 && s.h <= vh * 1.2, w + ' Teams: 6 rows; ' + (s.h / vh).toFixed(2) + ' screens');
  ok(!o.errs.length, w + ' 2-Man: no page errors ' + o.errs.join(';')); await o.browser.close();
  // a club with a calendar, leaderboards and questions
  o = await mk('letriomphe'); s = await o.st(); ok(s.h <= vh * 1.1 && s.shut === 1, w + ' club Home is ' + (s.h / vh).toFixed(2) + ' screens; Featured is a bar');
  await o.go('calendar'); s = await o.st(); ok(s.rows === 6 && /Show all 14/.test(s.bars) && s.h <= vh * 1.3, w + ' Club Calendar: 6 rows; ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '1.92' : '1.29') + ')');
  await o.go('results'); s = await o.st(); ok(/2026 Sample Four Ball · Championship/.test(s.open) && s.shut === 2 && s.h <= vh * 1.75, w + ' Leaderboards: one flight open, two shut; ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '3.74' : '1.99') + ')');
  if (phone) { const lr = await o.page.evaluate(() => { const r = [...document.querySelectorAll('tr.cc1-pr')].filter(x => x.offsetParent), c = r[0], vis = e => !!e && !!e.offsetParent; return { n: r.length, h: c.offsetHeight, badge: getComputedStyle(c.querySelector('.cc1-pb')).backgroundColor === 'rgba(0, 0, 0, 0)' ? 'no colour' : c.querySelector('.cc1-pb').textContent, name: vis(c.querySelector('.cc1-pn')), total: c.querySelector('.cc1-pk').textContent, r1: vis(c.querySelector('.cc1-px')), wide: [...document.querySelectorAll('#main .wrap')].some(x => x.scrollWidth > x.clientWidth + 1) }; });
    ok(lr.n === 8 && lr.badge === '1' && lr.name && lr.total === '125' && !lr.r1 && !lr.wide && lr.h <= 80, w + ' a leaderboard row is place badge, team and total (' + lr.h + ' px); nothing scrolls sideways inside the card');
    ok(s.h <= vh * 1.3, w + ' Leaderboards on a phone: ' + (s.h / vh).toFixed(2) + ' screens'); }
  await o.page.click('[data-ry="2025"]'); await o.page.waitForTimeout(600); s = await o.st(); ok(/2025 Sample Four Ball · Championship/.test(s.open) && s.shut === 2, w + ' the 2025 button keeps the same look');
  await o.go('questions'); s = await o.st(); ok(s.shut === 5 && s.h <= vh * 1.2, w + ' Questions: one open, five shut; ' + (s.h / vh).toFixed(2) + ' screens (was ' + (phone ? '1.89' : '1.96') + ')');
  await o.page.click('.card.cc1-fold[data-cc1i="3"] > h3'); await o.page.waitForTimeout(300); await o.page.fill('[data-qa="q4"]', 'Sample answer four'); await o.page.click('[data-qsave="q4"]'); await o.page.waitForTimeout(800);
  const q = await o.page.evaluate(() => ({ sv: window.__saves[0], open: [...document.querySelectorAll('.card.cc1-fold:not(.cc1-shut) h3')].map(h => h.textContent).join('|') }));
  ok(q.sv && q.sv.id === 'q4' && q.sv.patch.answer === 'Sample answer four' && /4\. Sample question 4/.test(q.open), w + ' an answer still saves and its card stays open after the redraw');
  ok(!o.errs.length, w + ' club: no page errors ' + o.errs.join(';')); await o.browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
