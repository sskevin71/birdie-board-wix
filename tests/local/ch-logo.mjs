// Charity event page (/hfd-golf-classic), block bbs-chlogo: the client's logo really shows in the event's top bar, the close button and
// every tab stay on the screen at every width, and without a logo (or a broken one) the initials stay.
//   node tests/local/ch-logo.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-logo-app.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample"}'));
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#063"/></svg>';
let bad = 0; const ok = (c, msg) => { console.log(c ? 'PASS' : 'FAIL', msg); if (!c) bad++; };
await Promise.all([360, 390, 768, 1280].map(async (w) => {
  const { browser, page, errs } = await open(file, path.join(here, 'ch-mocks.js'), w);
  await page.route('https://logo.test/**', r => /bad/.test(r.request().url()) ? r.abort() : r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG }));
  await page.evaluate(() => { const h = document.querySelector('.ch-top h1'); h.firstChild.textContent = '2027 Houston Firefighters Charity Golf Classic (21st annual)'; });
  ok(await page.evaluate(() => document.querySelector('.ch-mark').textContent.trim().length > 0), w + ' no brand: the initials stay');
  const brand = (u) => page.evaluate((u) => postMessage({ type: 'bbs-brand', brand: { title: 'Sample Strategies', logoUrl: u, primaryColor: '#0b2b1c', accentColor: '#c49a4a' } }, '*'), u);
  const look = () => page.evaluate(() => { const seen = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.width > 20 && r.left >= 0 && r.right <= innerWidth && !!t && (e === t || e.contains(t) || t.contains(e)); };
    const i = document.querySelector('.ch-mark img'); return { logo: seen(i), h: i ? Math.round(i.getBoundingClientRect().height) : 0, close: seen(document.querySelector('.ch-x')), tabs: [...document.querySelectorAll('[role=tab]')].every(seen), side: document.documentElement.scrollWidth > innerWidth + 1, h1: document.querySelector('.ch-top h1').getBoundingClientRect().right <= document.querySelector('.ch-x').getBoundingClientRect().left + 1 }; });
  await brand('https://logo.test/a.svg'); await page.waitForTimeout(1200); let s = await look();
  ok(s.logo && s.h >= 48 && s.close && s.tabs && !s.side && s.h1, w + ' logo, close button and every tab on the screen ' + JSON.stringify(s));
  ok(await page.evaluate(() => [...document.querySelectorAll('.ch-stat b')].every(b => b.scrollWidth <= b.clientWidth + 1)), w + ' totals are not cut off');
  await page.locator('[role=tab]').nth(2).click(); await page.waitForTimeout(700); s = await look();
  ok(s.logo && s.close, w + ' the logo stays after changing tabs');
  ok(!errs.length, w + ' no page errors ' + errs.join('; ')); await browser.close();
  if (w === 390) { const b = await open(file, path.join(here, 'ch-mocks.js'), w); await b.page.route('https://logo.test/**', r => r.abort());
    await b.page.evaluate(() => postMessage({ type: 'bbs-brand', brand: { title: 'Sample', logoUrl: 'https://logo.test/bad.svg' } }, '*')); await b.page.waitForTimeout(1200);
    ok(await b.page.evaluate(() => { const k = document.querySelector('.ch-mark'); return !k.querySelector('img') && k.textContent.trim().length > 0; }), 'a logo that cannot load: the initials come back'); await b.browser.close(); }
}));
console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
