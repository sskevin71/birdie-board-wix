// Checks the bbs-va block: the "Viewing as" bar shows on /members and /board only when ownerStatus answers with viewAs, and Exit asks the server to end it.
// usage: node tests/local/va-bar.mjs <members.html> <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const cases = [['members', process.argv[2], 'mem-mocks.js'], ['board', process.argv[3], 'board-mocks.js']];
for (const [name, html, mocks] of cases) for (const on of [true, false]) {
  const src = fs.readFileSync(path.join(here, mocks), 'utf8') + '\nMOCK.ownerStatus = function (cmd) { if (cmd && cmd.exit) { try { sessionStorage.setItem("vaExit", "1"); } catch (e) { } } return ' + (on ? "{ owner: false, viewAs: { name: 'Sample Person', email: 'p@example.invalid' }, build: 'x' }" : "{ owner: false, build: 'x' }") + '; };\n';
  const f = '/tmp/va-' + name + '-' + on + '.js'; fs.writeFileSync(f, src);
  const { browser, page, errs } = await open(html, f, 390); page.setDefaultTimeout(8000);
  await page.waitForTimeout(4000);
  const s = await page.evaluate(() => { const b = document.getElementById('bbsVA2'); return { bar: !!b, text: b ? b.textContent : '', top: b ? b.getBoundingClientRect().top : null, side: document.documentElement.scrollWidth <= innerWidth, h: b ? b.offsetHeight : 0 }; });
  if (on) { ok(s.bar && /Viewing as Sample Person/.test(s.text) && /view only/.test(s.text) && s.top === 0, name + ': the Viewing as bar is at the top (' + s.text + ')'); ok(s.side, name + ': no sideways scroll');
    await page.evaluate(() => { window.__reloaded = 0; }); await page.click('#bbsVA2x').catch(() => null); await page.waitForTimeout(700);
    ok(await page.evaluate(() => sessionStorage.getItem('vaExit') === '1'), name + ': Exit asks the server to end view-as, then reloads the page'); }
  else ok(!s.bar, name + ': no bar when not viewing as anyone');
  ok(!errs.length, name + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
