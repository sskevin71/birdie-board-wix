// B127 bbs-pub on My Event Center: 'Public listing' bar on an event for its admins, private by default; the button saves
// groupSaveEvent({publicListing}). usage: node tests/local/ec-pub.mjs <ec.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  page.setDefaultTimeout(8000);
  await page.waitForTimeout(900);
  for (const g of ['game-one', 'charity-one']) {
    await page.evaluate(() => window.go('home')); await page.waitForTimeout(700);
    await page.click('#bbsGroups [data-o="' + g + '"]'); await page.waitForTimeout(1500);
    const t = await page.evaluate(() => { const c = document.getElementById('bbsPUB'); return c ? c.textContent : ''; });
    ok(/Public listing/.test(t) && /Private/.test(t), w + ' ' + g + ': Public listing bar, Private by default');
    ok(await page.evaluate(() => !document.querySelector('#bbsPUB details').open), w + ' ' + g + ': bar starts shut');
    await page.click('#bbsPUB summary'); await page.waitForTimeout(300);
    const inner = await page.evaluate(() => document.querySelector('#bbsPUB .pubin').textContent);
    ok(/Never public: players, scores/.test(inner) && /How to register/.test(inner), w + ' ' + g + ': says what shows and what never does');
    await page.click('#pubGo'); await page.waitForTimeout(900);
    const sv = await page.evaluate(() => window.__saved);
    ok(sv && sv[0] === g && sv[2] && sv[2].publicListing === true && Object.keys(sv[2]).length === 1, w + ' ' + g + ': Make my event public saves publicListing true only');
    ok(await page.evaluate(() => /Public now/.test(document.getElementById('bbsPUB').textContent) && /Make it private/.test(document.getElementById('bbsPUB').textContent)), w + ' ' + g + ': shows Public and Make it private');
    await page.click('#pubGo'); await page.waitForTimeout(900);
    ok(await page.evaluate(() => window.__saved[2].publicListing === false), w + ' ' + g + ': Make it private saves false');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    ok(sw, w + ' ' + g + ': no sideways scroll');
    const small = await page.evaluate(() => [...document.querySelectorAll('#bbsPUB button, #bbsPUB summary')].filter(b => b.getBoundingClientRect().height < 44).length);
    ok(small === 0, w + ' ' + g + ': taps 44 px or more');
  }
  ok(errs.length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
