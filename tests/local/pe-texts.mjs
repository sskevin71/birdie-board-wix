// B125 piece 4c helper: lists the visible text of one of the six event apps, tab by tab (sample store pe-mocks.js).
//   node tests/local/pe-texts.mjs src/public/groupsApp.js [lang] [width]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const app = process.argv[2], lang = process.argv[3], w = +(process.argv[4] || 390);
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'pt-' + path.basename(app) + '.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const f = path.join(os.tmpdir(), 'pt-mocks.js'); fs.writeFileSync(f, (lang ? 'try{localStorage.setItem("bbsLang","' + lang + '")}catch(e){}\n' : '') + fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8'));
const { browser, page, errs } = await open(file, f, w); await page.waitForTimeout(2500);
const grab = () => page.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.trim(); const p = n.parentElement; if (t && p && !p.closest('script,style') && p.offsetParent !== null) out.push(t); }
  document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => { if (e.offsetParent === null) return; ['placeholder', 'aria-label', 'title'].forEach(a => e.getAttribute(a) && out.push('@' + a + ': ' + e.getAttribute(a))); }); return out; });
const tabs = await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].filter(t => t.offsetHeight).map(t => t.textContent.trim()));
console.log('TABS', JSON.stringify(tabs));
for (const t of [null, ...tabs]) {
  if (t) { try { await page.click('[role=tab]:has-text("' + t.replace(/"/g, '') + '")', { timeout: 3000 }); } catch (e) { console.log('NOCLICK', t); continue; } await page.waitForTimeout(800); }
  console.log('=== TAB', t || '(first)');
  const seen = new Set(await grab());
  for (const d of await page.$$('details:not([open])>summary')) { try { if (await d.isVisible()) { await d.click(); await page.waitForTimeout(60); } } catch (e) {} }
  for (const s of await grab()) seen.add(s);
  console.log([...seen].join('\n'));
}
console.log('ERRS', errs.join(' | ')); await browser.close();
