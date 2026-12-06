// SBS-002 (Dec 6 2026): the Contact box on the SBS home's Edit my page is multi-line, and a two-line contact survives
// save, reload and a second save. HOME_HTML in src/public/clientApp.js; sample data `home` in cl-mocks.js.
//   node tests/local/ho-contact.mjs      prints PASS or FAIL lines (about 15 s)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const line = fs.readFileSync(path.join(here, '../../src/public/clientApp.js'), 'utf8').split('\n').find(l => l.startsWith('export const HOME_HTML = "'));
const file = path.join(os.tmpdir(), 'ho-contact.html'); fs.writeFileSync(file, JSON.parse(line.match(/^export const \w+ = (".*");\s*$/)[1]));
let bad = 0, n = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } };
const TWO = 'Call 555-0100\nhello@example.invalid';
for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(file, path.join(here, 'cl-mocks.js'), 'home', w); await page.waitForTimeout(1500);
  await page.click('[data-go=edit]'); await page.waitForTimeout(400);
  let r = await page.evaluate(() => { const t = document.getElementById('f-contactLine'); return { tag: t && t.tagName, rows: t && t.rows, max: t && t.maxLength, h: t && t.offsetHeight }; });
  ok(r.tag === 'TEXTAREA' && r.rows === 3 && r.max === 300 && r.h >= 60, w + ' Contact is a multi-line box ' + JSON.stringify(r));
  await page.fill('#f-contactLine', TWO); await page.click('#save'); await page.waitForTimeout(600);
  r = await page.evaluate(() => { const s = window.__saves[window.__saves.length - 1]; const c = [...document.querySelectorAll('#main .card')].find(x => /Contact/.test((x.querySelector('h2') || {}).textContent || '')); return { patch: s && s.patch, html: c ? c.querySelector('p').innerHTML : '' }; });
  ok(r.patch && r.patch.contactLine === 'Call 555-0100\nhello@example.invalid' && Object.keys(r.patch).length === 1, w + ' Save sends the two-line contact only ' + JSON.stringify(r.patch));
  ok(/Call 555-0100<br>hello@example\.invalid/.test(r.html), w + ' Home shows the contact on two lines ' + r.html);
  // open Edit again (what a reload shows from the saved data): both lines in the box; a second save of another field leaves it alone
  await page.click('[data-go=edit]'); await page.waitForTimeout(400);
  ok(await page.inputValue('#f-contactLine') === TWO, w + ' Edit again: both lines in the box');
  await page.fill('#f-tagline', 'Another tagline'); await page.click('#save'); await page.waitForTimeout(600);
  r = await page.evaluate(() => window.__saves[window.__saves.length - 1].patch);
  ok(JSON.stringify(r) === '{"tagline":"Another tagline"}', w + ' second save sends only the tagline ' + JSON.stringify(r));
  // (the harness answers each save from the original sample data, so the box after the second save is not checked here;
  //  the backend keeps line breaks: clientHomeSave only turns \r\n into \n and trims)
  ok(!errs.length, w + ' page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? `FAIL ${bad} of ${n}` : `PASS all ${n}`);
process.exit(bad ? 1 : 0);
