// Checks the handicap math on the Sterling MGA home (bbs-sterhome, Kevin Dec 8 2026 for Kurt Lilley): under My Handicap, before
// any click, the scores that count, their average minus par, the Course Handicap and "You play to" the lower one, in big bold
// type; the button is "Explain My Handicap" and its screen opens with the same math above the list of scores.
// usage: node tests/local/mem-hcp-home.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const MATH = `{ handicap: 17, par: 72, average: 88.5, same: true, shown: 16, head: 'Your MGA Competition Handicap: 16 (White tees)',
  onFile: { own: 17, comp: 17, ch: 16, play: 16, adjustment: 0, tee: 'White' },
  last: [{ eventId: 'fc', event: 'Fall Classic', day: 1, days: 1, date: iso(-72), score: 89, counts: true }, { eventId: 'm', event: 'MGA Masters', day: 1, days: 2, date: iso(-240), score: 88, counts: true },
    { eventId: 'm', event: 'MGA Masters', day: 2, days: 2, date: iso(-239), score: 94, counts: false }, { eventId: 'sp', event: "St. Patrick's Day Classic", day: 1, days: 1, date: iso(-270), score: 92, counts: false },
    { eventId: 'rb', event: 'Rust Buster', day: 1, days: 1, date: iso(-298), score: 90, counts: false }], lines: ['x'], missing: [] }`;
const f = '/tmp/mem-hcp-home-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
DASH.org.title = 'Sterling Sample MGA'; MOCK.myLinks = { board: true };
MOCK.myHandicapMath = function () { return ${MATH}; };
MOCK.tournamentScores = function (y) { return { season: y, since: iso(-365), myId: 'm1', rows: [{ eventId: 'fc', event: 'Fall Classic', date: iso(-72), memberId: 'm1', gross: 89, net: 76, mine: true }],
  events: [{ eventId: 'fc', event: 'Fall Classic', date: iso(-72) }], math: ${MATH} }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shHcp #shBig h4', { timeout: 10000 }); await page.waitForTimeout(500);
  const r = await page.evaluate(() => { const b = document.querySelector('#shHcp #shBig'), btn = document.getElementById('shScoresBtn');
    return { t: b.innerText.replace(/\s+/g, ' '), beforeBtn: !!(b.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING), btn: btn.innerText.replace(/\s+/g, ' '),
      big: parseFloat(getComputedStyle(b.querySelector('.sh-st b')).fontSize), win: parseFloat(getComputedStyle(b.querySelector('.sh-win b')).fontSize), side: document.documentElement.scrollWidth <= innerWidth }; });
  ok(/How you got your MGA Competition Handicap/.test(r.t), w + ' home: math box under My Handicap — ' + r.t.slice(0, 400));
  ok(/best 2 of your last 5 MGA scores.*Fall Classic.*MGA Masters Day 1.*89 \+ 88/.test(r.t), w + ' home: the two scores that count');
  ok(/Average 177 ÷ 2 = 88\.5/.test(r.t) && /Minus par 88\.5 − 72 = 16\.5/.test(r.t) && /Your score average 16\.5 rounded 17/.test(r.t), w + ' home: average, minus par, rounding');
  ok(/Course Handicap White tees 16/.test(r.t) && /MGA Competition Handicap the lower of 16 and 17 16$/.test(r.t), w + ' home: Course Handicap and "MGA Competition Handicap 16"');
  ok(r.beforeBtn && /Explain My Handicap/.test(r.btn), w + ' home: math sits before the "Explain My Handicap" button — ' + r.btn);
  ok(r.big >= 24 && r.win >= 34, w + ' home: big type (' + r.big + 'px, ' + r.win + 'px)');
  await page.click('#shScoresBtn'); await page.waitForTimeout(1000);
  const s = await page.evaluate(() => { const b = document.getElementById('shBig'), l = document.getElementById('shList');
    return { h2: (document.querySelector('#app h2') || {}).textContent, first: !!(b && l && (b.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING)), t: b ? b.innerText.replace(/\s+/g, ' ') : '', side: document.documentElement.scrollWidth <= innerWidth }; });
  ok(s.h2 === 'Explain My Handicap' && s.first && /MGA Competition Handicap the lower of 16 and 17 16/.test(s.t), w + ' Explain My Handicap: same math first, scores under it');
  ok(r.side && s.side && !errs.length, w + ' no sideways scroll, no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
