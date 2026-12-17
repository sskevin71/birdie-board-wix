// Checks the members portal bbs-more1 block (compact pairings, live board, My Account, handicap steps, Rules helper,
// Rules of Golf quick list, chat thread and election ballot) with sample data.
// usage: node tests/local/mem-more.mjs <mem.html made by codec.mjs dec src/public/membersApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'mem-mocks.js'), w);
  const vh = w < 700 ? 844 : 800, phone = w < 700;
  await page.waitForTimeout(2000);
  await page.evaluate(() => { window.__MV = { chat: 1, vote: 1, tee: 1 }; });
  const go = async (r, a) => { await page.evaluate(([r, a]) => window.go(r, a), [r, a]); await page.waitForTimeout(1300); };
  const size = () => page.evaluate(() => ({ h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth }));
  const fits = async (max, was, name) => { const s = await size(); ok(s.h <= vh * max && s.side, w + ' ' + name + ': ' + (s.h / vh).toFixed(2) + ' screens, no sideways scroll (was ' + was + ')'); };
  const small = sel => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent && (parseFloat(getComputedStyle(e).fontSize) < 16 || e.offsetHeight < 44 && !e.classList.contains('m1-b'))).length, sel);

  // pairings and flights
  await go('teetimes', 'ev1');
  const pq = () => page.evaluate(() => { const vis = e => !!e.offsetParent, g = [...document.querySelectorAll('.bbs-list .g')];
    return { all: g.length, shown: g.filter(vis).length, open: g.filter(x => vis(x) && !x.classList.contains('m1-shut')).map(x => x.querySelector('h4').getAttribute('data-m1g').replace(/\s+/g, ' ')), me: !!(document.querySelector('.bbs-list .g:not(.m1-shut) .me') || {}).offsetParent,
      qr: [...document.querySelectorAll('.bbs-pq-btn')].filter(vis).length, more: (document.querySelector('.bbs-list .m1-all') || {}).textContent || '', you: [...document.querySelectorAll('.bbs-list .m1-b')].filter(b => b.textContent === 'You').length }; });
  let s = await pq();
  ok(s.all === 24 && s.shown === 6 && s.open.length === 1 && /^Tee 2B/.test(s.open[0]) && s.me && s.you === 1, w + ' pairings: 6 groups on screen (of 24), yours among them; only your group is open (' + s.open + ')');
  ok(s.qr === 1 && s.more === 'Show all 24 groups', w + ' pairings: the open group keeps its QR button; "Show all 24 groups" under the list');
  ok(!(await small('.bbs-list h4.m1-gh, .bbs-list .m1-b, .m1-all')), w + ' pairings: lines are 44 px and 16 px');
  await fits(1.55, phone ? '8.1' : '8.5', 'pairings');
  await page.click('.bbs-list .g >> nth=0 >> h4'); await page.waitForTimeout(200); s = await pq();
  ok(s.open.length === 1 && /^Tee 1A/.test(s.open[0]), w + ' pairings: tapping a group opens it and shuts the other');
  await page.click('.bbs-list .g >> nth=0 >> h4'); await page.waitForTimeout(200); s = await pq(); ok(s.open.length === 0, w + ' pairings: tapping it again shuts it');
  await page.click('.bbs-list .m1-all'); await page.waitForTimeout(200); s = await pq(); ok(s.shown === 24 && !s.more, w + ' pairings: Show all shows the 24 groups');
  await page.fill('.bbs-pl .find', 'Player 50'); await page.waitForTimeout(300); s = await pq();
  ok(s.all === 1 && s.open.length === 1 && s.qr === 1, w + ' pairings: typing a name shows the matching group, open');
  await page.fill('.bbs-pl .find', ''); await page.click('.bbs-pl .tabs button[data-t=f]'); await page.waitForTimeout(300); s = await pq();
  ok(s.all === 4 && s.shown === 4 && s.open.length === 1 && /^Flight 1/.test(s.open[0]) && s.me, w + ' flights: four lines, your flight open');
  await page.click('.bbs-pl .tabs button[data-t=p]'); await page.waitForTimeout(300); s = await pq(); ok(s.shown === 24, w + ' pairings: back on Pairings the list is as it was left');

  // live leaderboard
  await go('live', 'ev1');
  const lq = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, f = [...document.querySelectorAll('#bbsLive .flt')];
    return { seg: [...document.querySelectorAll('.m1-seg button')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(','), shown: f.filter(vis).map(x => x.querySelector('h3').textContent).join(','),
      mine: vis(document.querySelector('.sc-card.mine')), bar: (document.querySelector('.m1-mine') || {}).textContent || '', card: !!document.querySelector('#bbsCard .sc-card'), tv: /Clubhouse TV/.test(document.getElementById('app').textContent) }; });
  s = await lq();
  ok(s.seg === 'Flight 1,Flight 2*,Flight 3,Flight 4' && s.shown === 'Flight 2', w + ' live: four flight buttons, your flight showing');
  ok(!s.mine && /Your scorecard/.test(s.bar) && /Gross 84/.test(s.bar) && /Net 72/.test(s.bar) && s.tv, w + ' live: your scorecard is one bar with gross and net (' + s.bar + ')');
  await fits(1.6, phone ? '3.7' : '3.9', 'live board'); // 1.5 -> 1.6: no text under 16px (Kevin, Dec 8 2026)
  await page.click('.m1-mine'); await page.waitForTimeout(200); s = await lq(); ok(s.mine, w + ' live: the bar opens your scorecard');
  await page.click('.m1-mine'); await page.click('.m1-seg button >> nth=2'); await page.waitForTimeout(200); s = await lq(); ok(s.shown === 'Flight 3' && !s.mine, w + ' live: tapping Flight 3 shows it alone');
  await page.click('#bbsLive .flt:not(.m1-h) button[data-card] >> nth=0'); await page.waitForTimeout(500); s = await lq();
  ok(s.card && s.shown === 'Flight 3' && /Flight 3\*/.test(s.seg), w + ' live: a name still opens that scorecard, and the flight stays when the board is drawn again');

  // my account
  await go('account');
  const aq = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent;
    return { bars: [...document.querySelectorAll('.m1-acct > .m1-sec')].map(b => b.textContent.replace(/\s+/g, ' ') + (b.getAttribute('aria-expanded') === 'true' ? '*' : '')).join('|'), vis: [...document.querySelectorAll('.m1-acct input')].filter(vis).map(i => i.id).join(','), n: document.querySelectorAll('.m1-acct input').length, save: vis([...document.querySelectorAll('.m1-acct > button.big')].pop()) }; });
  s = await aq();
  ok(/^Name & contact\*\|Address & shirt size\|Directory privacy5 of 6 on\|Email me2 of 3 on$/.test(s.bars), w + ' account: four bars, the first open, counts on the tick-box bars (' + s.bars + ')');
  ok(s.vis === 'a_firstName,a_nickname,a_email,a_cell,a_carrier,a_phone' && s.n === 26 && s.save, w + ' account: six fields showing, all 26 still on the page (20 + the Birthday day and year, Dec 5 + Spouse / +1 first, last, phone, email, Dec 8), Save in view');
  await fits(1.45, phone ? '2.5' : '2.6', 'my account');
  await page.fill('#a_nickname', 'Sammy'); await page.click('.m1-acct > .m1-sec >> nth=2'); await page.waitForTimeout(200); s = await aq();
  ok(s.vis === 'pv_spouse,pv_address,pv_street,pv_phone,pv_cell,pv_email', w + ' account: tapping Directory privacy shows its six tick boxes and shuts the first group');
  await page.uncheck('#pv_cell'); await page.waitForTimeout(200); s = await aq(); ok(/Directory privacy4 of 6 on\*/.test(s.bars), w + ' account: the count on the bar follows the tick boxes');
  await page.click('.m1-acct > button.big'); await page.waitForTimeout(600);
  const sv = await page.evaluate(() => window.__saved);
  ok(sv && sv.nickname === 'Sammy' && sv.firstName === 'Sample' && sv.zip === '00000' && sv.preferences.privacyOnline.cell === false && sv.preferences.privacyOnline.spouse === true && sv.preferences.privacyOnline.street === false && sv.preferences.email.proShop === false && sv.preferences.email.results === true, w + ' account: Save sends every field, shown or not, as before');

  // handicap steps
  await go('hcWhy');
  s = await page.evaluate(() => [...document.querySelectorAll('#app > .card > h3.m1-bar')].map(h => h.textContent.replace(/\s+/g, ' ') + (h.getAttribute('aria-expanded') === 'true' ? '*' : '')).join('|'));
  ok(/^1\. Your GHIN Handicap Index12\.4\|2\. Your Course Handicap12\|3\. Your MGA Tournament Handicap10\|4\. Your MGA Competition Handicap9\*\|From the other tees$/.test(s), w + ' handicap steps: five bars with the number on each; step 4 open (' + s + ')');
  await fits(1.3, phone ? '2.6' : '2.1', 'handicap steps');
  await page.click('#app > .card > h3.m1-bar >> nth=1'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => { const c = [...document.querySelectorAll('#app > .card')].filter(c => c.querySelector('h3.m1-bar') && !c.classList.contains('m1-shut')); return c.length === 1 && /Slope/.test(c[0].innerText); }), w + ' handicap steps: tapping step 2 opens its sum and shuts step 4');

  // rules helper
  await go('rules', 'ev2');
  s = await page.evaluate(() => ({ bars: [...document.querySelectorAll('#app > .card > h3.m1-bar')].map(h => h.textContent.replace(/\s+/g, ' ') + (h.getAttribute('aria-expanded') === 'true' ? '*' : '')).join('|'), rog: !!(document.getElementById('bbsRogBtn') || {}).offsetParent }));
  ok(/^Local rules for this event8 rules\|Nothing posted on these\|Format3\|Tees3\|Still not sure\?$/.test(s.bars) && s.rog, w + ' rules helper: five bars with counts; the quick list button is in view (' + s.bars + ')');
  await fits(1.25, phone ? '2.8' : '2.7', 'rules helper');
  await page.click('#app > .card > h3.m1-bar >> nth=0'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => [...document.querySelectorAll('details.rh-t')].filter(d => d.offsetParent).length === 8), w + ' rules helper: tapping Local rules shows the 8 rules');
  await page.click('#bbsRogBtn'); await page.waitForTimeout(900);
  const rq = () => page.evaluate(() => ({ rows: [...document.querySelectorAll('#bbsRogL details')].filter(d => d.offsetParent).length, more: (document.querySelector('#bbsRogL .m1-all') || {}).textContent || '', about: (document.querySelector('#bbsRog > .card') || {}).className }));
  s = await rq();
  ok(s.rows === 6 && /^Show all \d+ topics$/.test(s.more) && /m1-shut/.test(s.about), w + ' quick list: 6 topics and "' + s.more + '"; the About card is a shut bar');
  await fits(1.5, phone ? '4.6' : '4.5', 'quick list');
  await page.fill('#bbsRogQ', 'water'); await page.waitForTimeout(300); s = await rq(); ok(s.rows >= 1 && !s.more, w + ' quick list: a search shows every match (' + s.rows + ')');
  await page.fill('#bbsRogQ', ''); await page.waitForTimeout(300); await page.click('#bbsRogL .m1-all'); await page.waitForTimeout(200); s = await rq(); ok(s.rows > 20 && !s.more, w + ' quick list: Show all shows the ' + s.rows + ' topics');

  // chat and ballot
  await go('chat');
  s = await page.evaluate(() => { const b = document.getElementById('bubbles'), t = document.getElementById('ct').getBoundingClientRect(); return { h: b.offsetHeight, end: Math.abs(b.scrollTop + b.clientHeight - b.scrollHeight) < 3, n: b.querySelectorAll('.bub').length, box: t.bottom + scrollY }; });
  ok(s.n === 14 && s.h <= 332 && s.end && s.box < vh, w + ' chat: 14 messages scroll inside a ' + s.h + ' px box, newest in view; the box to type in is on the first screen');
  await fits(1.25, phone ? '3.2' : '2.3', 'chat');
  await go('election');
  s = await page.evaluate(() => ({ n: document.querySelectorAll('label.m1-vl').length, hs: Math.max(...[...document.querySelectorAll('label.m1-vl')].map(l => l.offsetHeight)) }));
  await page.check('.elecVote >> nth=2');
  ok(s.n === 9 && s.hs <= 84 && await page.evaluate(() => document.querySelectorAll('.elecVote:checked').length === 1), w + ' ballot: 9 short rows that still tick');
  await fits(phone ? 1.75 : 1.4, phone ? '1.9' : '1.9', 'ballot');
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
