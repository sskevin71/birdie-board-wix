// Checks the bbs-ef1 block: the /board event form (Events → an event) is bars that open one at a time, and Save still reads every field.
// usage: node tests/local/board-event-form.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const T = ms => page.waitForTimeout(ms);
  await page.evaluate(() => { window.__sent = []; addEventListener('message', e => { const m = e.data || {}; if (m.bb && m.type === 'call' && m.fn === 'boardSaveEvent') window.__sent.push(m.args); }); go('events', 'ev2'); }); await T(2500);
  const h = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  ok(h <= 3.6, w + ' form is ' + h.toFixed(2) + ' screens (was 6.8 at 390)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#app input,#app select')].filter(i => i.offsetParent).every(i => i.getBoundingClientRect().right <= innerWidth)), w + ' no sideways scroll, no field off the screen');
  ok(await page.evaluate(() => { const o = [...document.querySelectorAll('#app > .ef1-c.ef1-open')]; return o.length === 1 && /^Basics/.test(o[0].firstElementChild.textContent) && !!document.getElementById('f_title').offsetParent && !document.getElementById('d_formatNotes').offsetParent; }), w + ' Basics is open, the other titled cards are shut bars');
  await page.evaluate(() => [...document.querySelectorAll('#app > .ef1-c > .ef1-h')].find(x => /^Format/.test(x.textContent)).click()); await T(200);
  ok(await page.evaluate(() => !!document.getElementById('d_formatNotes').offsetParent && !document.getElementById('f_title').offsetParent && document.querySelectorAll('#app > .ef1-c.ef1-open').length === 1), w + ' tapping Format & prizes opens it and shuts Basics');
  await page.evaluate(() => { document.getElementById('f_title').value = 'Changed Name'; document.getElementById('d_formatNotes').value = 'note A'; [...document.querySelectorAll('#app .ef1-act > button')].find(b => /^Save/.test(b.textContent.trim())).click(); }); await T(1200);
  const sent = await page.evaluate(() => JSON.stringify(window.__sent[0] || null));
  ok(/Changed Name/.test(sent) && /note A/.test(sent) && /2027-03-10/.test(sent), w + ' Save sends fields from a shut card and an open card');
  ok(await page.evaluate(() => window.__unknown.filter(x => x === 'boardSaveEvent').length === 0), w + ' (sample save answered)');
  await T(1500);
  ok(await page.evaluate(() => window.__calls.length) < 90, w + ' no redraw loop');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board event form');
process.exit(bad ? 1 : 0);
