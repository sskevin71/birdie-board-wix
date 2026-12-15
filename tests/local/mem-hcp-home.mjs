// S-014 (Dec 9 2026): the math box left the home; it stays first on Explain My Handicap. Was: checks the handicap math on the Sterling MGA home (bbs-sterhome, Kevin Dec 8 2026 for Kurt Lilley): under My Handicap, before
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
  /* S-014 (Kevin, Dec 9 2026, Kurt's request): the math box is OFF the home page; Explain My Handicap keeps the working. */
  await page.waitForSelector('#shHcp #shScoresBtn', { timeout: 10000 }); await page.waitForTimeout(500);
  const r = await page.evaluate(() => ({ box: !!document.querySelector('#shHome #shBig, #shHome .sh-big'), btn: document.getElementById('shScoresBtn').innerText.replace(/\s+/g, ' '), side: document.documentElement.scrollWidth <= innerWidth }));
  ok(!r.box && /My MGA Tournament Scores/.test(r.btn) && !/Explain/.test(r.btn), w + ' home: no math box; Kevin Dec 15 2026: the button is "My MGA Tournament Scores" — ' + r.btn);
  await page.click('#shScoresBtn'); await page.waitForTimeout(1000);
  /* Kevin, Dec 15 2026: the screen is "My MGA Tournament Scores"; the math box on top is gone and My scores is at the top. */
  const s = await page.evaluate(() => { const h = document.querySelector('#app h2'), sw = document.querySelector('.sh-sw'), l = document.getElementById('shList');
    return { h2: (h || {}).textContent, big: !!document.querySelector('#shBig, .sh-big'), top: !!(h && sw && l && h.nextElementSibling === sw && (sw.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING)), side: document.documentElement.scrollWidth <= innerWidth }; });
  ok(s.h2 === 'My MGA Tournament Scores' && !s.big && s.top, w + ' My MGA Tournament Scores: no math box on top; My scores / Everyone right under the title, the list next');
  ok(r.side && s.side && !errs.length, w + ' no sideways scroll, no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
