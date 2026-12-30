// Two-day events (Kevin, Dec 16 2026: "Fix it"). The 2026 Masters rebuilt with the site's scoring kept only one day, so no
// 36-hole total was right. Checks: src/backend/results.js scoringDays / combineDayScores add every day up and leave a total
// blank while a day is missing; the /board Scores screen shows a Gross box for each day and saves each day as its own day.
// usage: node tests/local/two-day-scoring.mjs [board.html]
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'td-'));
fs.copyFileSync(path.join(here, '../../src/backend/handicaps.js'), path.join(dir, 'handicaps.js'));
fs.writeFileSync(path.join(dir, 'results.js'), fs.readFileSync(path.join(here, '../../src/backend/results.js'), 'utf8').replace("from 'backend/handicaps'", "from './handicaps.js'"));
const R = await import(path.join(dir, 'results.js'));

ok(R.scoringDays({ format: 'Individual stroke play (2 days)', startDate: '2027-04-10T12:00:00Z', endDate: '2027-04-11T12:00:00Z' }) === 2, 'MGA Masters counts 2 days');
ok(R.scoringDays({ format: 'Member-Member (2 days)' }) === 2, 'Member-Member counts 2 days from its format');
ok(R.scoringDays({ format: 'Modified Pinehurst', startDate: '2027-01-09T12:00:00Z' }) === 1, 'a one-day event counts 1 day');
ok(R.scoringDays({ format: 'Stroke play', startDate: '2027-09-11T12:00:00Z', endDate: '2027-09-12T12:00:00Z' }) === 99, 'start and end dates count the days');
ok(R.scoringDays({ format: 'Stroke play', details: { days: 3 } }) === 3, "the event's own day count wins");

const both = R.combineDayScores([{ day: 2, gross: 78, net: 68, handicapUsed: 10 }, { day: 1, gross: 80, net: 70, handicapUsed: 10, holes: [4] }], 2);
ok(both.gross === 158 && both.net === 138 && both.handicapUsed === 20 && both.missing.length === 0, 'both days add up: 80 + 78 = 158 gross, 70 + 68 = 138 net');
const one = R.combineDayScores([{ day: 1, gross: 80, net: 70, handicapUsed: 10 }], 2);
ok(one.gross === null && one.net === null && one.missing.join() === '2', 'day 2 not in yet: the total stays blank and day 2 is named');
ok(R.combineDayScores([], 2) === null, 'no score on either day is no score');
ok(R.combineDayScores([{ day: 1, gross: 72, net: 70 }], 1).gross === 72, 'a one-day event keeps its one score');

// A flight of three over two days: day 1 alone would put Able first; the 36-hole totals put Baker first.
const rows = { a: [[70, 62], [84, 76]], b: [[74, 66], [72, 64]], c: [[76, 68], [79, 71]] };
const units = Object.keys(rows).map(k => { const c = R.combineDayScores(rows[k].map((d, i) => ({ day: i + 1, gross: d[0], net: d[1], handicapUsed: 8 })), 2); return { id: k, name: k, status: 'played', gross: c.gross, net: c.net, handicap: c.handicapUsed }; });
const res = R.computeFlightResults(units, { pointsTable: [20, 14, 10, 6], prize: { gross: [100, 50], net: [100, 50] }, tieRule: 'playoff', participation: 4, countsForPOY: true, grossMoneyPlaces: 2, netMoneyPlaces: 2, finishPoints: true });
const first = res.rows.find(r => r.placeKind === 'Gross' && r.place === 1);
ok(first && first.unitId === 'b' && first.gross === 146, 'gross winner is the 36-hole leader (146), not the day 1 leader');

if (process.argv[2]) {
  const { open } = await import('./harness.mjs');
  for (const w of [390, 1280]) {
    const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w); page.setDefaultTimeout(8000);
    await page.evaluate(() => {
      const base = call; window.__saved = null;
      const two = [{ entryId: 'e1', flight: 1, names: ['Able, Art'], handicap: 8, status: 'entered', gross: 152, net: 136, nDays: 2, days: [{ day: 1, gross: 76, net: 68 }, { day: 2, gross: 76, net: 68 }] },
        { entryId: 'e2', flight: 1, names: ['Baker, Bo'], handicap: 10, status: 'entered', gross: null, net: null, nDays: 2, days: [{ day: 1, gross: 80, net: 70 }, { day: 2, gross: null, net: null }] }];
      const f = async function (fn, ev, rows) { if (fn === 'boardScores') return two; if (fn === 'boardSaveScores') { window.__saved = rows; return { saved: rows.length }; } if (fn === 'boardPublishResults') throw new Error('Day 2 scores are not in yet for 1 player or team: Baker.'); return base.apply(this, arguments); };
      for (const k in base) f[k] = base[k];
      call = f; window.call = f;
    });
    await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
    const t = await page.evaluate(() => { const ins = [...document.querySelectorAll('#app input[data-g]')]; const th = [...document.querySelectorAll('#app th')].map(x => x.textContent.trim());
      return { n: ins.length, days: ins.map(i => i.dataset.day).join(','), head: th.join('|'), note: !!document.querySelector('#app .sc-days'), wide: document.documentElement.scrollWidth - window.innerWidth }; });
    ok(t.n === 4 && t.days === '1,2,1,2', `${w}px: a Day 1 and a Day 2 Gross box for each player (${t.days})`);
    ok(/Day 1\|Day 2\|Total\|Net/.test(t.head), `${w}px: columns Day 1, Day 2, Total, Net`);
    ok(t.note, `${w}px: the screen says it is a 2-day event`);
    ok(t.wide <= 1, `${w}px: the page fits the screen (${t.wide}px over)`);
    await page.evaluate(() => { const i = document.querySelector('#app input[data-g="e2"][data-day="2"]'); i.value = '77'; });
    await page.evaluate(() => saveScores()); await page.waitForTimeout(500);
    const s = await page.evaluate(() => window.__saved);
    ok(Array.isArray(s) && s.some(r => r.entryId === 'e2' && r.day === 2 && r.gross === 77) && s.some(r => r.entryId === 'e1' && r.day === 1 && r.gross === 76), `${w}px: Save scores sends each day as its own day`);
    const after = await page.evaluate(() => ({ msg: (document.getElementById('msg') || {}).textContent || '', total: [...document.querySelectorAll('#app tr')].some(r => /152/.test(r.textContent)) }));
    ok(/18? ?scores saved|4 scores saved/.test(after.msg) && after.total, `${w}px: after Save the screen reloads with the totals (${after.msg.trim()})`);
    await page.evaluate(() => { window.bbConfirm = async () => true; });
    await page.evaluate(() => publishNow()); await page.waitForTimeout(600);
    const pm = await page.evaluate(() => (document.getElementById('msg') || {}).textContent || '');
    ok(/Not published: Day 2 scores are not in yet/.test(pm), `${w}px: a refused publish says why on the screen (${pm.trim().slice(0, 60)})`);
    ok(!errs.length, `${w}px: no page errors ${errs.slice(0, 2).join(' | ')}`);
    await browser.close();
  }
}
console.log(bad ? bad + ' FAIL' : 'all pass'); process.exit(bad ? 1 : 0);
