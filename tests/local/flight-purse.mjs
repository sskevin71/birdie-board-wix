// Checks prize money per flight (Kevin, Dec 5 2026): players in the flight x the entry fee, half to gross and half to net,
// each split 65% 1st / 35% 2nd (results.js prizeFromPot), the rules-sheet line (tournamentSheet.js purseLine) and the
// /board event form's split box. usage: node tests/local/flight-purse.mjs <board.html>
import { purseLine, competitionLines } from '../../src/backend/tournamentSheet.js';
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
// results.js imports 'backend/handicaps' (a Wix path): load a copy with that path pointed at the file.
const resSrc = fs.readFileSync(path.join(here, '../../src/backend/results.js'), 'utf8').replace(/from 'backend\/(\w+)'/g, (m, f) => "from '" + path.join(here, '../../src/backend/' + f + '.js') + "'");
fs.writeFileSync('/tmp/fp-results.mjs', resSrc);
const { prizeFromPot } = await import('/tmp/fp-results.mjs');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const ev = { entryFee: 50, details: { grossPrizes: true, netPrizes: true } };
let p = prizeFromPot(ev, 10);
ok(p.pot === 500 && JSON.stringify(p.gross) === '[162.5,87.5]' && JSON.stringify(p.net) === '[162.5,87.5]', '10 players x $50 = $500: $250 gross and $250 net, each 65/35 ($162.50 / $87.50)');
p = prizeFromPot(ev, 12); ok(JSON.stringify(p.gross) === '[195,105]', '12 players: $300 a side, $195 / $105');
p = prizeFromPot(ev, 11); ok(JSON.stringify(p.net) === '[178.75,96.25]', '11 players: $275 a side, $178.75 / $96.25');
p = prizeFromPot({ entryFee: 50, details: { grossPrizes: true, netPrizes: false } }, 10); ok(JSON.stringify(p.gross) === '[325,175]' && !p.net.length, 'gross only: the whole $500 to gross');
ok(prizeFromPot({ entryFee: 0, details: {} }, 10) === null && prizeFromPot({ details: {} }, 10) === null, 'no entry fee: the club prize table is used');
ok(JSON.stringify(prizeFromPot({ entryFee: 40, details: { payoutSplit: [60, 40] } }, 10).gross) === '[120,80]', "the event's own split is used when set");
ok(purseLine({}, { entryFee: 50 }) === 'Prize money in each flight is the entry fees of that flight (players x $50), half to gross and half to net, each paid 65% to 1st and 35% to 2nd.', 'sheet line');
ok(purseLine({}, {}) === '' && competitionLines({ entryFee: 50 }, { grossPrizes: true, netPrizes: true, moneyPlaces: 2, flighted: true }).some(l => /players x \$50/.test(l)), 'no line without a fee; competition lines carry it');
const bm = '/tmp/fp-board-mocks.js';
fs.writeFileSync(bm, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__saves = []; var _bse = MOCK.boardSaveEvent; MOCK.boardSaveEvent = function (ev) { window.__saves.push(JSON.parse(JSON.stringify(ev))); return _bse(ev); };`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], bm, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2000); await page.evaluate(() => go('events', 'ev2')); await page.waitForTimeout(2200);
  ok(await page.evaluate(() => !document.getElementById('d_flightPurse') && document.getElementById('d_payoutSplit').value === '65/35' && /players in the flight × the entry fee/.test(document.getElementById('app').textContent)), w + ' event form: no amount to type, split 65/35 and the rule in words');
  await page.evaluate(() => { document.getElementById('d_payoutSplit').value = '60/30'; saveEvent('ev2'); }); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => /add up to 100/.test(document.getElementById('msg').textContent) && !window.__saves.length), w + ' a split that is not 100 is refused');
  await page.evaluate(() => { document.getElementById('d_payoutSplit').value = '65/35'; saveEvent('ev2'); }); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => (window.__saves.slice(-1)[0] || {}).details || {});
  ok(JSON.stringify(s.payoutSplit) === '[65,35]', w + ' Save keeps 65/35');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
