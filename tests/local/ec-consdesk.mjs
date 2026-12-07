// SBS-004 step 3 (Dec 7 2026): My Event Center tile "<consultancy> desk" (block bbs-consdesk) for a consultant only.
// usage: node tests/local/ec-consdesk.mjs <ec.html made by codec2.mjs dec src/public/eventCenterApp.js EVENT_CENTER_HTML>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const DESK = { id: 'signature-brand-strategies', title: 'Sample Brand Company', logoUrl: '', path: '/signature-brand-strategies' };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  await page.waitForTimeout(1200);
  ok(!(await page.$('#bbsCdT')), w + ' no consDesk: no desk tile');
  const post = (extra) => page.evaluate((x) => postMessage({ bb: 1, type: 'data', ok: true, data: Object.assign({}, window.__HOME, x) }, '*'), extra);
  await post({ consDesk: DESK }); await page.waitForTimeout(900);
  const s = await page.evaluate(() => { const t = document.getElementById('bbsCdT'); if (!t) return null; const r = t.getBoundingClientRect(), h = document.querySelector('header').getBoundingClientRect();
    return { txt: t.textContent, top: r.top >= h.bottom - 2, h: r.height, side: document.documentElement.scrollWidth <= innerWidth, size: parseFloat(getComputedStyle(t).fontSize) }; });
  ok(s && /Sample Brand Company desk/.test(s.txt) && s.top, w + ' consultant: desk tile at the top under the header (' + (s && s.txt) + ')');
  ok(s && s.h >= 44 && s.side, w + ' consultant: tile 44 px or more, no sideways scroll');
  await page.evaluate(() => { window.__sent = []; const o = window.parent.postMessage; addEventListener('message', e => { if ((e.data || {}).type === 'goPath') window.__sent.push(e.data.path); }); });
  await page.click('#bbsCdT'); await page.waitForTimeout(300);
  ok((await page.evaluate(() => window.__sent)).includes('/signature-brand-strategies'), w + ' consultant: tap sends goPath /signature-brand-strategies');
  await post({ consDesk: DESK, ownerInfo: { build: 'x' } }); await page.waitForTimeout(900);
  ok(!(await page.$('#bbsCdT')), w + ' owner: no desk tile (owner screens unchanged)');
  await post({ consDesk: DESK, viewAs: { name: 'X' } }); await page.waitForTimeout(900);
  ok(!(await page.$('#bbsCdT')), w + ' viewing as: no desk tile');
  await post({ consDesk: null }); await page.waitForTimeout(900);
  ok(!(await page.$('#bbsCdT')), w + ' not a consultant: no desk tile');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
