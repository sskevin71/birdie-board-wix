// Checks P4 item 15 on the Sterling MGA home (bbs-sterhome, My Season): Hole-in-One pot as cash collected, paid through, owed.
// S-015 (Dec 9 2026): the home's My Season is a short banner; these lines were on My Results (go('player', my id), #shSeasonR).
// Dec 16 2026 (Kurt Lilley's marked-up photo, via Kevin: "remove that section"): My Results no longer has them; the Hole in One
// Club is on the home's My Season box (mem-season-kurt.mjs). This checks they are gone and the home section still shows.
// usage: node tests/local/mem-hio.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const base = { h1On: true, h1Fee: 5, pot: 300, potCash: 120, potMembers: 24, inClub: false, lines: [], eventsCharged: 0, eventsPaid: 0, owed: 0, note: 'n', payment: 'p' };
const cases = [
  ['before Jan 9', { ...base, year: { season: '2027', fee: 5, yearFee: 60, events: 12, paid: 0, paidThrough: null, owed: 0, first: { title: '2-Man Modified Pinehurst', startDate: '2027-01-09T12:00:00Z' } } }, /\$5(\.00)? a tournament · \$60(\.00)? for 2027 · starts Jan 9/, null],
  ['paid ahead', { ...base, year: { season: '2027', fee: 5, yearFee: 60, events: 12, paid: 4, paidThrough: { title: 'MGA Masters', startDate: '2027-04-10T12:00:00Z' }, owed: 5, first: { title: 'x', startDate: '2027-01-09T12:00:00Z' } } }, /✅ Paid through MGA Masters/, /Hole-in-One I owe\$5/],
  // S-009 (Kurt Lilley, Dec 7 2026)
  ['S-009 Kurt example', { ...base, inClub: true, year: { season: '2027', fee: 5, yearFee: 60, events: 12, paid: 3, next: 5, behind: 1, balance: 10, owed: 5, first: { title: 'x', startDate: '2027-01-09T12:00:00Z' } } }, /My Hole-in-One ClubEligible tournament # 5 of 12 · Paid - 3 · Behind - 1 · Balance to continue participation - \$10(\.00)?$/, null],
  ['S-009 paid up', { ...base, inClub: true, year: { season: '2027', fee: 5, yearFee: 60, events: 12, paid: 5, next: 5, behind: 0, balance: 0, owed: 0, first: { title: 'x', startDate: '2027-01-09T12:00:00Z' } } }, /Eligible tournament # 5 of 12 · Paid - 5 · Behind - 0 · Balance to continue participation - \$0(\.00)? · you're paid up/, null],
  ['S-009 not in the club', { ...base, year: { season: '2027', fee: 5, yearFee: 60, events: 12, paid: 0, next: 1, behind: 0, balance: 5, owed: 0, first: { title: '2-Man Modified Pinehurst', startDate: '2027-01-09T12:00:00Z' } } }, /Not in yet \(tick it at Sign Up\) · \$5(\.00)? a tournament/, null],
  ['old shape (no year)', { ...base }, /Not in yet \(tick it at Sign Up\)/, null],
];
for (const [name, cm, want, owe] of cases) {
  const f = '/tmp/mem-hio-mocks.js';
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `\nDASH.org.title = 'Sterling Sample MGA';\nMOCK.clubMoneyMine = ${JSON.stringify(cm)};\n`);
  const { browser, page, errs } = await open(process.argv[2], f, 390); page.setDefaultTimeout(8000);
  await page.waitForSelector('#shHome #shSeason', { timeout: 10000 }).catch(() => null); await page.waitForTimeout(1200);
  const home = await page.evaluate(() => (document.getElementById('shSeason') || {}).textContent || '');
  ok(/Hole in One Club/.test(home), name + ': home My Season has the Hole in One Club section');
  await page.evaluate(() => go('player', 'm1')); await page.waitForSelector('#shPaidR', { timeout: 8000 }).catch(() => null); await page.waitForTimeout(800);
  const r = await page.evaluate(() => { const c = document.getElementById('shPaidR'); return { gone: !document.getElementById('shSeasonR') && !document.getElementById('shOweR') && !(c && c.querySelector('.sh-tot')), t: c ? c.textContent : '' }; });
  ok(r.gone && !/Hole-in-One pot|My Hole-in-One Club/.test(r.t), name + ': My Results has no summary, pot or Hole-in-One Club line');
  ok(!errs.length, name + ': no page errors ' + JSON.stringify(errs).slice(0, 150));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
