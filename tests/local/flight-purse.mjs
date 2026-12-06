// Checks prize money as an amount per flight, split 65/35 (Kevin, Dec 5 2026): results.js prizeFromPurse, the rules-sheet
// line (tournamentSheet.js purseLine) and the /board event form fields. usage: node tests/local/flight-purse.mjs <board.html>
import { purseLine, competitionLines } from '../../src/backend/tournamentSheet.js';
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
// results.js imports 'backend/handicaps' (a Wix path): load a copy with that path pointed at the file.
const resSrc = fs.readFileSync(path.join(here, '../../src/backend/results.js'), 'utf8').replace(/from 'backend\/(\w+)'/g, (m, f) => "from '" + path.join(here, '../../src/backend/' + f + '.js') + "'");
fs.writeFileSync('/tmp/fp-results.mjs', resSrc);
const { prizeFromPurse } = await import('/tmp/fp-results.mjs');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
ok(prizeFromPurse({}) === null && prizeFromPurse({ flightPurse: 0 }) === null, 'no amount: the prize table is used');
ok(JSON.stringify(prizeFromPurse({ flightPurse: 300 })) === '{"gross":[195,105],"net":[195,105]}', '$300 a flight: 1st $195, 2nd $105, gross and net');
ok(JSON.stringify(prizeFromPurse({ flightPurse: 250, payoutSplit: [65, 35] })) === '{"gross":[162.5,87.5],"net":[162.5,87.5]}', 'cents kept ($250: $162.50 / $87.50)');
ok(purseLine({ flightPurse: 300, payoutSplit: [65, 35] }) === 'Prize money is $300 per flight for gross and $300 per flight for net, paid 65% to 1st and 35% to 2nd.', 'sheet line with an amount');
ok(purseLine({ payoutSplit: [65, 35] }) === 'Prize money in each flight is paid 65% to 1st and 35% to 2nd, gross and net.', 'sheet line with only the split');
ok(purseLine({}) === '' && competitionLines({}, { grossPrizes: true, netPrizes: true, moneyPlaces: 2, flighted: true, flightPurse: 300 }).some(l => /\$300 per flight/.test(l)), 'no line without either; competition lines carry it');
const bm = '/tmp/fp-board-mocks.js';
fs.writeFileSync(bm, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__saves = []; var _bse = MOCK.boardSaveEvent; MOCK.boardSaveEvent = function (ev) { window.__saves.push(JSON.parse(JSON.stringify(ev))); return _bse(ev); };`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], bm, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2000); await page.evaluate(() => go('events', 'ev2')); await page.waitForTimeout(2200);
  ok(await page.evaluate(() => !!document.getElementById('d_flightPurse') && !!document.getElementById('d_payoutSplit')), w + ' event form has Prize money per flight and Split');
  await page.evaluate(() => { document.getElementById('d_flightPurse').value = '300'; document.getElementById('d_payoutSplit').value = '60/30'; saveEvent('ev2'); }); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => /add up to 100/.test(document.getElementById('msg').textContent) && !window.__saves.length), w + ' a split that is not 100 is refused');
  await page.evaluate(() => { document.getElementById('d_payoutSplit').value = ''; saveEvent('ev2'); }); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => (window.__saves.slice(-1)[0] || {}).details || {});
  ok(s.flightPurse === 300 && JSON.stringify(s.payoutSplit) === '[65,35]', w + ' an amount with no split saves 65/35 ' + JSON.stringify([s.flightPurse, s.payoutSplit]));
  await page.evaluate(() => { S.events.find(e => e._id === 'ev2').details = Object.assign({}, S.events.find(e => e._id === 'ev2').details, { flightPurse: 300, payoutSplit: [65, 35] }); go('events', 'ev2'); }); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => document.getElementById('d_flightPurse').value === '300' && document.getElementById('d_payoutSplit').value === '65/35'), w + ' the saved amount and split show when the event opens again');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
