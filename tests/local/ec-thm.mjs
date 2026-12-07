// Checks bbs-thmec (Kevin, Dec 7 2026): My Event Center's printed flight sheet and pairings add a 'Team handicaps' block on a
// team event (print data `teams`), one line a team; no teams = as before. usage: node tests/local/ec-thm.mjs <ec.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const SHEET = { title: "2026 MGA Santa's Revenge", date: null, printedAt: '12/12/2026, 7:00 AM', count: 6,
  flights: [{ label: 'Flight 1', players: ['Al Able', 'Bo Baker', 'Cy Cole'] }], groups: [{ label: '1', display: 'Tee #1', teeTime: '9:00 AM', flight: '', players: ['Al Able', 'Bo Baker', 'Cy Cole'] }],
  hcps: { 'Al Able': '10', 'Bo Baker': '18', 'Cy Cole': '24' }, froms: {},
  teams: [{ names: ['Al Able', 'Bo Baker', 'Cy Cole'], value: 13, text: '25% of team total 52 = 13' }, { names: ['Di Dunn', 'Guest Ed'], value: null, text: 'needs a handicap' }] };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  await page.waitForTimeout(800);
  await page.evaluate(() => { window.print = () => {}; });
  for (const kind of ['flights', 'pairings']) {
    await page.evaluate(([k, s]) => window.printSheet(k, s), [kind, SHEET]); await page.waitForTimeout(400);
    const s = await page.evaluate(() => { const pa = document.getElementById('printArea'); const fl = [...pa.querySelectorAll('.bbsph .fl')]; const t = fl.find(f => /Team handicaps/.test((f.querySelector('h2') || {}).textContent || '')); return { n: fl.length, rows: t ? [...t.querySelectorAll('div.r span')].map(x => x.textContent) : [] }; });
    ok(s.n === 2 && s.rows[0] === 'Al Able / Bo Baker / Cy Cole — team handicap 13 (25% of team total 52 = 13)' && s.rows[1] === 'Di Dunn / Guest Ed — team needs a handicap', w + ' ' + kind + ': Team handicaps block ' + JSON.stringify(s));
  }
  await page.evaluate(([k, s]) => { const x = Object.assign({}, s); delete x.teams; window.printSheet(k, x); }, ['flights', SHEET]); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelectorAll('#printArea .bbsph .fl').length === 1), w + ' no teams: prints as before');
  ok(!errs.length, w + ' no page errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
