// Checks the bbs-qa4-css block (B128, Dec 13 2026, run 1235): /board Today's Send sign-up reminder and Charge list to the
// pro shop forms on a phone about 1.5 screens; and the Treasurer tab with sample budget data. Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-qa4.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const m = () => ({ sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1 });
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.waitForTimeout(2500);
  await page.evaluate(() => go('home').then(() => qDraft('reminder'))); await page.waitForTimeout(1600);
  const r = await page.evaluate(() => { const s = { sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1 };
    const p = [...document.querySelectorAll('#qa .qa1-aud>label.pick')]; const t = document.querySelector('#q_t');
    return Object.assign(s, { picks: p.length, pickH: Math.min(...p.map(x => x.getBoundingClientRect().height)), taH: t ? t.getBoundingClientRect().height : 0, btns: /Send now/.test(document.querySelector('#qa').textContent) }); });
  await page.focus('#q_t'); await page.waitForTimeout(400);
  const taFocus = await page.evaluate(() => document.querySelector('#q_t').getBoundingClientRect().height);
  await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); go('home').then(() => chargeForm()); }); await page.waitForTimeout(1600);
  const c = await page.evaluate(() => { const s = { sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1 };
    const b = [...document.querySelectorAll('#qa .card:has(#ch_t)>.row>.btn')]; return Object.assign(s, { n: b.length, tops: new Set(b.map(x => Math.round(x.getBoundingClientRect().top))).size, minH: Math.min(...b.map(x => x.getBoundingClientRect().height)), words: b.map(x => x.textContent.trim()).join(' | ') }); });
  await page.evaluate(() => { scrollTo(0, 0); go('treasurer'); }); await page.waitForTimeout(2000);
  const t = await page.evaluate(() => ({ sc: document.documentElement.scrollHeight / innerHeight, card: !!document.getElementById('bgCard'), side: document.documentElement.scrollWidth > innerWidth + 1 }));
  ok(r.picks === 2 && r.btns, w + ' reminder: both Who gets it choices and Send now there');
  ok(taFocus >= 300, w + ' reminder: message box opens to ' + Math.round(taFocus) + ' px when tapped');
  ok(/Send to the pro shop/.test(c.words) && /Open in my email/.test(c.words) && /Copy/.test(c.words), w + ' charge list: its three buttons there (' + c.words + ')');
  ok(t.card, w + ' Treasurer: Budget card there');
  if (w < 560) {
    ok(r.sc <= 1.5, w + ' Send sign-up reminder ' + r.sc.toFixed(2) + ' screens (was 1.55)');
    ok(r.pickH >= 44 && r.taH === 88, w + ' reminder: choices ' + Math.round(r.pickH) + ' px, message box ' + Math.round(r.taH) + ' px until tapped');
    ok(c.sc <= 1.5, w + ' Charge list to the pro shop ' + c.sc.toFixed(2) + ' screens (was 1.54)');
    ok(c.n === 3 && c.tops === 1 && c.minH >= 44, w + ' charge list: three buttons on one row, ' + Math.round(c.minH) + ' px tall');
    ok(t.sc <= 1.5, w + ' Treasurer with sample budget ' + t.sc.toFixed(2) + ' screens (1.70 without boardBudget sample data)');
  } else {
    ok(r.taH !== 88, w + ' computer: message box unchanged (' + Math.round(r.taH) + ' px)');
  }
  ok(!r.side && !c.side && !t.side, w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: Today message forms and Treasurer fit about 1.5 phone screens');
process.exit(bad ? 1 : 0);
