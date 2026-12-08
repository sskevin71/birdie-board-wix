// B125 piece 4b helper: lists the visible words of the /scorecards app (captureApp), screen by screen (sample data cap-mocks.js).
//   node tests/local/sc-texts.mjs [lang] [width] [admin 0|1]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const lang = process.argv[2] && process.argv[2] !== 'en' ? process.argv[2] : '', w = +(process.argv[3] || 390), admin = process.argv[4] === '1' ? 1 : 0;
const m = fs.readFileSync(path.join(here, '../../src/public/captureApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'sc-texts.html'); fs.writeFileSync(file, JSON.parse(m[1]));
const f = path.join(os.tmpdir(), 'sc-texts-mocks.js');
fs.writeFileSync(f, (lang ? 'try{localStorage.setItem("bbsLang","' + lang + '")}catch(e){}\n' : '') + 'window.__CAPV=window.__CAPV||' + JSON.stringify({ admin }) + ';\n' + fs.readFileSync(path.join(here, 'cap-mocks.js'), 'utf8'));
const grab = (page) => page.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.trim(); const p = n.parentElement; if (t && p && !p.closest('script,style') && p.offsetParent !== null) out.push(t); }
  document.querySelectorAll('[placeholder],[aria-label],[title],[data-sc1]').forEach(e => { if (e.offsetParent === null) return; ['placeholder', 'aria-label', 'title', 'data-sc1'].forEach(a => e.getAttribute(a) && out.push('@' + a + ': ' + e.getAttribute(a))); }); return out; });
const seen = new Set(); const dump = async (page, name) => { const now = (await grab(page)).filter(s => !seen.has(s)); now.forEach(s => seen.add(s)); console.log('=== ' + name + '\n' + now.join('\n')); };
const { browser, page, errs } = await open(file, f, w); await page.waitForTimeout(2600);
await dump(page, 'Scorecards');
await page.click('.sc1-g >> nth=1 >> h3'); await page.waitForTimeout(1500); await dump(page, 'A group open');
await page.click('.sc1-g:not(.sc1-shut) [data-type]'); await page.waitForTimeout(900); await dump(page, 'Check the scores');
try { await page.click('.sc1-keyb'); await page.waitForTimeout(200); await dump(page, 'Colour key'); await page.click('.sc1-keyb'); } catch (e) {}
await page.click('.sc1-g:not(.sc1-shut) [data-cap][data-p]').catch(() => {}); await page.waitForTimeout(900); await dump(page, 'Capture card');
await page.click('#tLive'); await page.waitForTimeout(900); await dump(page, 'Live board');
await page.click('#tHoles').catch(() => {}); await page.waitForTimeout(1500); await dump(page, 'Hole by hole: pick');
await page.click('#bbsHH .sc1-acc >> nth=0 >> h3').catch(() => {}); await page.click('#bbsHH .sc1-acc >> nth=1 >> h3').catch(() => {}); await page.waitForTimeout(300); await dump(page, 'Hole by hole: bars');
await page.fill('#bbsHH .sc1-hc .sc1-bar input', 'hole 8b').catch(() => {}); await page.waitForTimeout(300);
await page.click('#bbsHH .hhg[data-g]:not(.sc1-hid)').catch(() => {}); await page.waitForTimeout(1200); await dump(page, 'Hole by hole: scoring');
for (const b of await page.$$('#bbsHH details:not([open])>summary')) { try { await b.click(); } catch (e) {} } await page.waitForTimeout(200); await dump(page, 'Hole by hole: scoring, details open');
await page.click('#hhNext').catch(() => {}); await page.waitForTimeout(600); await dump(page, 'Hole by hole: next hole');
await browser.close();
for (const v of [{ out: 1 }, { ev: '' }]) {
  const o = await open(file, f, w); await o.page.addInitScript('window.__CAPV=' + JSON.stringify(v)); await o.page.reload(); await o.page.waitForTimeout(2600);
  await dump(o.page, JSON.stringify(v)); errs.push(...o.errs); await o.browser.close();
}
console.log('ERRS', errs.join(' | '));
