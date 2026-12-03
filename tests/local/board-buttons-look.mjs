// Lists every visible button / .btn / tile on each /board tab with its fill, border and text colour (sample data).
// usage: node tests/local/board-buttons-look.mjs <board.html> [width] [shot dir]
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const w = +(process.argv[3] || 390), shots = process.argv[4];
const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
const tabsList = await page.evaluate(() => TABS.map(t => t[0]));
for (const t of tabsList) {
  await page.evaluate(k => { try { go(k) } catch (e) { } }, t); await page.waitForTimeout(900);
  if (shots) await page.screenshot({ path: path.join(shots, `${t}-${w}.png`), fullPage: true });
  const rows = await page.evaluate(() => {
    const out = {};
    for (const b of document.querySelectorAll('button,.btn,a.btn,input[type=button],input[type=submit],summary,[role=button]')) {
      if (!b.offsetParent) continue; const cs = getComputedStyle(b);
      const sig = [b.tagName.toLowerCase() + (b.className && typeof b.className === 'string' ? '.' + b.className.trim().split(/\s+/).join('.') : ''), 'bg ' + cs.backgroundColor + (cs.backgroundImage !== 'none' ? ' +img' : ''), 'bd ' + cs.borderTopWidth + ' ' + cs.borderTopColor, 'c ' + cs.color, 'r ' + cs.borderTopLeftRadius, 'in ' + (b.closest('#tabs') ? 'tabs' : b.closest('#app') ? 'app' : (b.parentElement.id || b.parentElement.className || 'body'))].join(' | ');
      (out[sig] = out[sig] || []).push((b.textContent || b.value || b.getAttribute('aria-label') || '').trim().slice(0, 24));
    }
    return out;
  });
  console.log('== ' + t + ' (' + w + ')');
  for (const k in rows) console.log('  ' + rows[k].length + 'x ' + k + '  e.g. ' + rows[k].slice(0, 3).join(' / '));
}
console.log('unknown calls:', [...new Set(await page.evaluate(() => window.__unknown))].join(' '));
console.log('errors:', errs.filter(e => !/no mock/.test(e)).slice(0, 5).join(' | '));
await browser.close();
