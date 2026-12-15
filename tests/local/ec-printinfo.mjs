// Checks Kevin's Dec 15 2026 print-outs: My Event Center's pairings and flight sheet keep the site's look (large type,
// shaded rows) and show each player's team, tee and tee time beside the name; pages are laid out one by one, each
// with its own footer and page number, and no row runs under a footer. usage: node tests/local/ec-printinfo.mjs <ec.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const tees = ['1A', '1B', '2A', '2B', '3A', '4A', '5A', '6A', '7A', '8A', '9A', '10A', '11A', '12A', '13A', '14A', '15A', '16A', '17A', '18A'];
const teamOf = {}; let tn = 0;
const groups = tees.map(t => { const ps = []; const k = t === '1B' ? 1 : 2; for (let j = 0; j < k; j++) { tn++; for (let p = 0; p < 3; p++) { const n = 'Player ' + t + '-' + tn + '-' + p; ps.push(n); teamOf[n] = 'Team ' + tn; } } return { label: t, display: 'Tee #' + t, teeTime: '9:00 AM', flight: '', players: ps }; });
const all = groups.flatMap(g => g.players);
const flights = [1, 2, 3].map(f => ({ label: 'Flight ' + f, players: all.slice((f - 1) * 39, f * 39) }));
const SHEET = { title: "2026 MGA Santa's Revenge", printedAt: '12/15/2026, 8:45 AM', sub1: 'Sterling Country Club', sub2: 'Round 1 - December 12, 2026', groups, flights, hcps: {}, froms: {}, teamOf };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  await page.waitForTimeout(800);
  await page.evaluate(() => { window.print = () => {}; window.open = () => null; });
  for (const kind of ['pairings', 'flights']) {
    await page.evaluate(([k, s]) => window.printSheet(k, s), [kind, SHEET]); await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const pa = document.getElementById('printArea'); const pg = [...pa.querySelectorAll('.bbsph .pg')];
      return { pages: pg.length, foot: pg.map(p => (p.querySelector('.foot span:last-child') || {}).textContent),
        under: pg.some(p => { const ft = p.querySelector('.foot').getBoundingClientRect().top; return [...p.querySelectorAll('div.r')].some(x => x.getBoundingClientRect().bottom > ft + 0.5); }),
        rows: pa.querySelectorAll('div.r').length, first: (pa.querySelector('div.r') || {}).textContent, h1: pa.querySelectorAll('h1').length,
        cont: [...pa.querySelectorAll('.fl h2')].filter(h => / continued$/.test(h.textContent)).length, shade: !!pa.querySelector('div.r.alt') }; });
    ok(r.rows === 117 && r.first === 'Player 1A-1-0 Team 1 · Tee 1A · 9:00 am', w + ' ' + kind + ': every name with its team, tee and tee time ' + JSON.stringify(r.first));
    ok(r.pages >= 2 && r.foot.every((f, i) => f === 'Page ' + (i + 1)), w + ' ' + kind + ': ' + r.pages + ' pages, each footer has its own page number ' + JSON.stringify(r.foot));
    ok(!r.under && r.h1 === 1 && r.shade, w + ' ' + kind + ': no row under a footer, title once, shaded rows');
    if (kind === 'flights') ok(r.cont >= 1, w + ' flights: a flight that runs on repeats its heading ("continued")');
    else ok(r.cont === 0, w + ' pairings: tee groups stay whole');
  }
  // a guest's name carries " (guest)"; a name the data does not place prints nothing extra
  const s2 = JSON.parse(JSON.stringify(SHEET)); s2.groups[0].players[0] += ' (guest)'; s2.flights = [{ label: 'Flight 1', players: [s2.groups[0].players[0], 'Nobody Known'] }];
  await page.evaluate(([k, s]) => window.printSheet(k, s), ['flights', s2]); await page.waitForTimeout(400);
  const t = await page.evaluate(() => [...document.querySelectorAll('#printArea div.r')].map(x => x.textContent));
  ok(t[0] === 'Player 1A-1-0 (guest) Team 1 · Tee 1A · 9:00 am' && t[1] === 'Nobody Known', w + ' guest and unplaced names ' + JSON.stringify(t));
  ok(!errs.length, w + ' no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
