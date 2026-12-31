// Checks the bbs-golive2 block (Kevin, Dec 5 2026): on My Event Center, Add a golf event and Edit event have
// Status starting at open on Add a golf event, and "Save and make active" on Edit event while Status is draft. usage: node tests/local/ec-golive.mjs <ec.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  page.setDefaultTimeout(8000);
  await page.waitForTimeout(900);
  await page.click('#bbsQk [data-q="add"]'); await page.waitForTimeout(1200);
  const s0 = await page.evaluate(() => document.getElementById('aeS').value);
  ok(s0 === 'open', w + ' Add form: Status starts at open (' + s0 + ')');
  await page.selectOption('#aeG', 'trip-one'); await page.waitForTimeout(100); await page.selectOption('#aeK', 'guys'); await page.fill('#aeT', 'Sample Live Event');
  await page.click('#aeSave'); await page.waitForTimeout(900);
  const a = await page.evaluate(() => window.__added);
  ok(a && a[0] === 'trip-one' && a[1].title === 'Sample Live Event' && a[1].status === 'open', w + ' Add event adds it with status open (' + JSON.stringify(a && a[1].status) + ')');
  await page.evaluate(() => window.go('home')); await page.waitForTimeout(700);
  await page.click('#bbsGroups [data-o="trip-one"]'); await page.waitForTimeout(1300);
  await page.click('#bbsTabs button[data-tb="event"]'); await page.waitForTimeout(400);
  await page.click('#gvEdit'); await page.waitForTimeout(2500);
  await page.selectOption('#eS', 'draft'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !!document.getElementById('gl2E') && /Draft/.test(document.getElementById('gl2EN').textContent)), w + ' Edit event: a draft shows Save and make active');
  await page.click('#gl2E'); await page.waitForTimeout(900);
  const sv = await page.evaluate(() => window.__saved);
  ok(sv && sv[2] && sv[2].status === 'open', w + ' Save and make active saves status open');
  ok(errs.length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
