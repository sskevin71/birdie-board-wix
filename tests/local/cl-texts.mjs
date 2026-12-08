// B125 piece 4h helper: lists the visible words of the client page app (clientApp.js APP_HTML) tab by tab with sample
// data (cl-mocks.js).   node tests/local/cl-texts.mjs <client.html> <trip|tripPlayer|willett|letriomphe> [lang] [width]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const [,, html, which, lang, wd] = process.argv; const w = +(wd || 390);
const f = path.join(os.tmpdir(), 'clt-mocks.js'); fs.writeFileSync(f, (lang ? 'try{localStorage.setItem("bbsLang","' + lang + '")}catch(e){}\n' : '') + fs.readFileSync(path.join(here, 'cl-mocks.js'), 'utf8'));
const { browser, page, errs } = await openClient(html, f, which, w); await page.waitForTimeout(1500);
const grab = () => page.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.trim(); const p = n.parentElement; if (t && p && !p.closest('script,style') && p.offsetParent !== null) out.push(t); }
  document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => { if (e.offsetParent === null) return; ['placeholder', 'aria-label', 'title'].forEach(a => e.getAttribute(a) && out.push('@' + a + ': ' + e.getAttribute(a))); }); return out; });
const keys = await page.evaluate(() => [...document.querySelectorAll('#gmenu [data-go]')].map(b => b.getAttribute('data-go')));
console.log('TABS', JSON.stringify(keys));
const all = new Set();
for (const k of [null, ...keys]) {
  if (k) { await page.evaluate(k => document.querySelector('#gmenu [data-go="' + k + '"]').click(), k); await page.waitForTimeout(800); }
  const seen = new Set(await grab());
  for (const d of await page.$$('#main .card.cc1-fold.cc1-shut > h3, #main details:not([open])>summary')) { try { if (await d.isVisible()) { await d.click(); await page.waitForTimeout(80); for (const s of await grab()) seen.add(s); } } catch (e) {} }
  console.log('=== TAB', k || '(first)'); for (const s of seen) if (!all.has(s)) { all.add(s); console.log(s); }
}
console.log('ERRS', errs.join(' | ')); await browser.close();
