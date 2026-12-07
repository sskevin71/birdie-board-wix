// Checks My MGA Tournament Scores (bbs-sterhome, Kevin Dec 7 2026): an event he played with no stroke score (Ryder Cup) is
// "played", never "did not play"; a 2-day event is Day 1 and Day 2; the scores that count are marked; the math (best 2 of the
// last 5, or the one) sits under the list. usage: node tests/local/mem-scores-math.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/mem-scores-math-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
DASH.org.title = 'Sterling Sample MGA'; MOCK.myLinks = { board: true };
MOCK.tournamentScores = function (y) { return { season: y, since: iso(-365), myId: 'm1', rows: [
  { eventId: 'fc', event: 'Fall Classic', date: iso(-72), memberId: 'm1', gross: 89, net: 76, mine: true },
  { eventId: 'cc', event: 'SCC Club Championship', date: iso(-86), memberId: 'm1', gross: null, net: null, noScore: true, mine: true },
  { eventId: 'rc', event: 'Sterling MGA Ryder Cup', date: iso(-121), memberId: 'm1', gross: null, net: null, noScore: true, mine: true },
  { eventId: 'm', event: 'MGA Masters', date: iso(-239), day: 2, days: 2, memberId: 'm1', gross: 98, net: 84, used: 88, total: 186, mine: true },
  { eventId: 'm', event: 'MGA Masters', date: iso(-240), day: 1, days: 2, memberId: 'm1', gross: 88, net: 74, used: 94, total: 186, mine: true },
  { eventId: 'm', event: 'MGA Masters', date: iso(-239), day: 2, days: 2, memberId: 'o1', name: 'Other Player', gross: 80, net: 70, mine: false } ],
  events: [{ eventId: 'fc', event: 'Fall Classic', date: iso(-72) }, { eventId: 'cc', event: 'SCC Club Championship', date: iso(-86) }, { eventId: 'rc', event: 'Sterling MGA Ryder Cup', date: iso(-121) }, { eventId: 'm', event: 'MGA Masters', date: iso(-239) }, { eventId: 'x', event: 'Missed Event', date: iso(-150) }],
  math: { handicap: 16, par: 72, head: 'Your MGA Tournament Handicap: 16 (White tees)', last: [{ eventId: 'fc', event: 'Fall Classic', day: 1, days: 1, date: iso(-72), score: 88, counts: true }, { eventId: 'vc', event: 'Veterans Classic', day: 1, days: 1, date: iso(-23), score: 93, how: 'net double bogey', counts: false }, { eventId: 'm', event: 'MGA Masters', day: 2, days: 2, date: iso(-239), score: 88, counts: true }, { eventId: 'm', event: 'MGA Masters', day: 1, days: 2, date: iso(-240), score: 94, counts: false }],
    lines: ['Your last 5 eligible scores are listed; the best 2 count.', 'Best 2: 88 + 88 = 176. Average 176 ÷ 2 = 88.', '88 − par 72 = 16. Score average: 16.', 'MGA Tournament Handicap = the lower of your Course Handicap 18 and your score average 16 = 16.'], missing: [{ eventId: 'tt', event: 'Veterans Classic', day: 1, days: 1, date: iso(-23), gross: 95 }] } }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shScoresBtn', { timeout: 10000 }); await page.waitForTimeout(800);
  await page.click('#shScoresBtn'); await page.waitForTimeout(1200);
  const r = await page.evaluate(() => ({ rows: [...document.querySelectorAll('#shList .sh-row')].map(x => x.innerText.replace(/\s+/g, ' ')), sub: (document.querySelector('#app h2 + p') || {}).textContent || '', math: (document.getElementById('shMath') || {}).innerText || '', after: !!document.querySelector('#shList + #shMath, #shList ~ #shMath'), side: document.documentElement.scrollWidth <= innerWidth }));
  const row = (re) => r.rows.find(x => re.test(x)) || '';
  ok(/played · no stroke score on file/.test(row(/Ryder Cup/)) && !/did not play/.test(row(/Ryder Cup/)), w + ' Ryder Cup: played, not "did not play" — ' + row(/Ryder Cup/));
  ok(/played · no stroke score on file/.test(row(/Club Championship/)), w + ' Club Championship: played — ' + row(/Club Championship/));
  ok(/did not play/.test(row(/Missed Event/)), w + ' an event he missed still says did not play');
  ok(/MGA Masters · Day 1.*Gross 88.*Handicap score 94/.test(row(/Day 1/)) && !/counts/.test(row(/Day 1/)), w + ' Masters Day 1 on its own line — ' + row(/Day 1/));
  ok(/MGA Masters · Day 2.*Gross 98.*Handicap score 88.*✓ counts/.test(row(/Day 2/)), w + ' Masters Day 2 on its own line, marked as counting — ' + row(/Day 2/));
  ok(/✓ counts/.test(row(/Fall Classic/)) && r.rows.filter(x => /✓ counts/.test(x)).length === 2, w + ' the two scores that count are marked');
  ok(/4 of 5 MGA events played/.test(r.sub), w + ' "4 of 5 MGA events played" (Ryder Cup and Club Championship count as played) — ' + r.sub);
  ok(r.after && /How your MGA Tournament Handicap is worked out/.test(r.math) && /Best 2: 88 \+ 88 = 176\. Average 176 ÷ 2 = 88\./.test(r.math) && /Score average: 16/.test(r.math) && /the lower of your Course Handicap 18 and your score average 16 = 16/.test(r.math), w + ' the math under the list');
  ok(/^How your MGA Tournament Handicap is worked out\s*Your MGA Tournament Handicap: 16 \(White tees\)/.test(r.math), w + ' S-007: the number on file (same as the home tile) heads the math');
  ok(/Veterans Classic\s*93 \(site\)/.test(r.math), w + ' a round scored on this site is marked (site) ' + r.math.slice(0, 300));
  ok(/Not counted yet, no handicap score on file: Veterans Classic/.test(r.math), w + ' a round with no handicap score on file is named');
  await page.click('[data-sh-mode="all"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !document.getElementById('shMath') && /Other Player/.test(document.getElementById('shList').innerText) && /MGA Masters · Day 2/.test(document.getElementById('shList').innerText)), w + ' Everyone: no math card; 2-day lines show the day');
  ok(r.side && !errs.length, w + ' no sideways scroll, no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
