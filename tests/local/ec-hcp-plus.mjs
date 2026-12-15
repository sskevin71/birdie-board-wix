// Birdie Board Solutions side (My Event Center), Kevin Dec 15 2026: no MGA Competition Handicap here; each tee shows the
// player's normal Course Handicap, and a plus handicap reads with a '+'. Draws ptRows() (Your handicap at <course>) for a
// made-up +2.1 player. usage: node tests/local/ec-hcp-plus.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js> [shot.png]
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), 390);
await page.waitForTimeout(1500);
const s = await page.evaluate(() => {
  const src = [...document.scripts].map(x => x.textContent).join('\n');
  const grab = n => { const i = src.indexOf('function ' + n + '('); let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) return src.slice(i, k + 1); } };
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ptRows = new Function('E', grab('ptRows') + ';return ptRows')(E);
  const pt = { course: 'Sample Golf Club', index: -2.1, tees: [{ tee: 'Blue', rating: 72.1, slope: 131, playingTo: -2 }, { tee: 'White', rating: 70.4, slope: 125, playingTo: -1, selected: true }, { tee: 'Gold', rating: 68, slope: 118, playingTo: 4 }] };
  const d = document.createElement('div'); d.id = 'ptTest'; d.style.cssText = 'padding:8px;background:#fff'; d.innerHTML = ptRows(pt); document.body.prepend(d);
  return { top: d.querySelector('.cd > div').innerText, cells: [...d.querySelectorAll('tr td:last-child')].map(x => x.innerText), hasComp: /Competition/i.test(d.innerText) };
});
ok(/GHIN Handicap Index \+2\.1/.test(s.top) && /you play to \+1 from the White tees/.test(s.top), 'index +2.1, you play to +1 from the White tees ' + JSON.stringify(s.top));
ok(s.cells.join('|') === '+2|+1|4', 'each tee shows its Course Handicap: Blue +2, White +1, Gold 4 ' + JSON.stringify(s.cells));
ok(!s.hasComp, 'no MGA Competition Handicap on the Birdie Board Solutions side');
if (process.argv[3]) await page.locator('#ptTest').screenshot({ path: process.argv[3] });
ok(!errs.length, 'no page errors ' + JSON.stringify(errs));
await browser.close();
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
