// B121 (run 2236 Dec 6 2026), block bbs-pe3-css (tests/local/pe-a11y.html, put in by pe-apply.mjs): in the six event apps at
// 390 px the tab labels, the header line, counter chips, 'Sample …' badges and home tiles are 16 px or more.
//   node tests/local/pe-a11y.mjs        (about 90 s)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
for (const a of ['trip', 'groups', 'willett', 'ryder', 'santa', 'mg']) {
  const m = fs.readFileSync(`src/public/${a}App.js`, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
  const file = path.join(os.tmpdir(), 'pt-' + a + '.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
  const { browser, page } = await open(file, path.join(here, 'pe-mocks.js'), 390); await page.waitForTimeout(2500);
  const meas = () => page.evaluate(() => { const t = [...document.querySelectorAll('[role=tab]')].filter(e => e.offsetHeight); const list = t[0] && t[0].parentElement;
    const small = [...document.querySelectorAll('body *')].filter(e => e.offsetHeight && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1) && parseFloat(getComputedStyle(e).fontSize) < 15.5).map(e => getComputedStyle(e).fontSize + ' ' + e.tagName + '.' + (e.className||'') + ' "' + e.textContent.trim().slice(0, 25) + '"');
    return { n: t.length, list: list ? Math.round(list.getBoundingClientRect().height) : 0, labels: t.map(x => x.textContent.trim()).join('|'), small: [...new Set(small)].slice(0, 12) }; });
  const r = await meas();
  const sz = await page.evaluate(() => { const f = (sel) => [...document.querySelectorAll(sel)].filter(e => e.offsetHeight).map(e => parseFloat(getComputedStyle(e).fontSize));
    return { tabs: f('[role=tab]>span'), head: f('[class$="-top"] h1 small'), n: f('.pe1-tb .n'), sample: f('[class$="-sample"]'), tiles: f('[data-pe2]>[class$="-tiles"]>button small') }; });
  for (const k of Object.keys(sz)) ok(sz[k].every(x => x >= 16), a + ' ' + k + ' 16 px or more ' + JSON.stringify([...new Set(sz[k])]));
  ok(sz.tabs.length === r.n && r.n >= 8, a + ' tab labels ' + r.n);
  ok(await page.evaluate(() => document.querySelector('[class$="-tabs"]').scrollWidth <= document.querySelector('[class$="-tabs"]').clientWidth + 1), a + ' tabs do not scroll sideways');
  console.log('  still under 16 px on Home:', r.small.join(' | ') || 'none');
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
