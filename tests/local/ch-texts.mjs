// B125 piece 4 helper: lists the visible text of the charity event page's visitor screens (sample data ch-mocks.js).
//   node tests/local/ch-texts.mjs [lang]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-tx.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample"}'));
const mocks = fs.readFileSync(path.join(here, 'ch-mocks.js'), 'utf8');
const f = path.join(os.tmpdir(), 'ch-tx.js'); fs.writeFileSync(f, (process.argv[2] ? 'try{localStorage.setItem("bbsLang","' + process.argv[2] + '")}catch(e){}' : '') + 'window.__CHV={public:1,pkg:1,raised:12345};\n' + mocks);
const { browser, page, errs } = await open(file, f, 390); await page.waitForTimeout(1300);
const texts = new Set();
console.log('HEAD', await page.evaluate(() => { const h = document.querySelector('header, .ch-head, .ch-top'); return h ? h.outerHTML.slice(0, 900) : document.body.firstElementChild.outerHTML.slice(0, 600); }));
const grab = () => page.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.trim(); if (t && n.parentElement && n.parentElement.closest('script,style') == null) out.push(t); }
  document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => ['placeholder', 'aria-label', 'title'].forEach(a => e.getAttribute(a) && out.push('@' + a + ': ' + e.getAttribute(a)))); return out; });
const tabs = await page.evaluate(() => [...document.querySelectorAll("[role=tab]")].filter(t => t.offsetHeight).map(t => t.textContent.trim()));
console.log('TABS', JSON.stringify(tabs));
for (const t of [null, ...tabs]) { if (t) { await page.click('[role=tab]:has-text("' + t.replace(/"/g, '') + '")'); await page.waitForTimeout(700); }
  for (const s of await grab()) texts.add(s);
  for (const d of await page.$$('details:not([open])>summary')) { try { await d.click(); await page.waitForTimeout(80); } catch (e) {} }
  for (const s of await grab()) texts.add(s); }
console.log([...texts].join('\n')); console.log('ERRS', errs.join(' | ')); await browser.close();
