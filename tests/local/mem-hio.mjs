// Checks P4 item 15 on the Sterling MGA home (bbs-sterhome, My Season): Hole-in-One pot as cash collected, paid through, owed.
// usage: node tests/local/mem-hio.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const base = { h1On: true, h1Fee: 5, pot: 300, potCash: 120, potMembers: 24, inClub: false, lines: [], eventsCharged: 0, eventsPaid: 0, owed: 0, note: 'n', payment: 'p' };
const cases = [
  ['before Jan 9', { ...base, year: { season: '2027', fee: 5, yearFee: 60, events: 12, paid: 0, paidThrough: null, owed: 0, first: { title: '2-Man Modified Pinehurst', startDate: '2027-01-09T12:00:00Z' } } }, /\$5(\.00)? a tournament · \$60(\.00)? for 2027 · starts Jan 9/, null],
  ['paid ahead', { ...base, year: { season: '2027', fee: 5, yearFee: 60, events: 12, paid: 4, paidThrough: { title: 'MGA Masters', startDate: '2027-04-10T12:00:00Z' }, owed: 5, first: { title: 'x', startDate: '2027-01-09T12:00:00Z' } } }, /✅ Paid through MGA Masters/, /Hole-in-One I owe\$5/],
  ['old shape (no year)', { ...base }, /Not in yet \(tick it at Sign Up\)/, null],
];
for (const [name, cm, want, owe] of cases) {
  const f = '/tmp/mem-hio-mocks.js';
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `\nDASH.org.title = 'Sterling Sample MGA';\nMOCK.clubMoneyMine = ${JSON.stringify(cm)};\n`);
  const { browser, page, errs } = await open(process.argv[2], f, 390); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shHome #shSeason', { timeout: 10000 }).catch(() => null); await page.waitForTimeout(1800);
  const t = await page.evaluate(() => (document.getElementById('shSeason') || {}).textContent || '');
  ok(want.test(t), name + ': ' + t.slice(t.indexOf('Hole'), t.indexOf('Hole') + 140));
  ok(cm.year ? /Hole-in-One pot\$120/.test(t) : /Hole-in-One pot\$300/.test(t), name + ': pot ' + (cm.year ? 'is the cash collected' : 'as before'));
  ok(owe ? owe.test(t) : !/I owe/.test(t), name + ': owed line ' + (owe ? 'shown' : 'not shown'));
  ok(!errs.length, name + ': no page errors ' + JSON.stringify(errs).slice(0, 150));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
