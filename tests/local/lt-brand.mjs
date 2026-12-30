// LT-001 (Kevin, Dec 6 2026): Le Triomphe's logo out front on /le-triomphe-club (shared client app APP_HTML) and its events.
//   node tests/local/lt-brand.mjs    prints ok / FAIL lines and PASS
// Part 1: backend/clientBrand.js answers le-triomphe from the row, or the repo default field by field. Part 2: the app with and
// without the page's bbs-brand answer, signed out and with Le Triomphe sample data, at 390 and 1280. Part 3: the served mark.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { brandFor, eventBrandFor, BRAND_DEFAULTS } from '../../src/backend/clientBrand.js';
import { LT_MARK_SVG } from '../../src/backend/ltLogo.js';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
// ---------- Part 1
const D = BRAND_DEFAULTS['le-triomphe'];
let b = await brandFor('le-triomphe', () => ({ _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club', settings: { secret: 1 } }));
ok(b && b.logoUrl === D.logoUrl && b.primaryColor === '#002B1D' && b.accentColor === '#A9A277' && b.title === 'Le Triomphe Golf & Country Club', 'row with no logo or colours: repo default ' + JSON.stringify(b));
ok(b && JSON.stringify(Object.keys(b).sort()) === '["accentColor","club","id","logoUrl","primaryColor","title"]' && b.club === true, 'only id, title, logo, two colours and the golf club mark (Dec 29 2026)');
b = await brandFor('le-triomphe', () => ({ title: 'LT Club', logoUrl: 'wix:image://v1/9c35bb_lt.png/x.png#a', primaryColor: '#112233', accentColor: 'bad' }));
ok(b && b.title === 'LT Club' && b.logoUrl === 'https://static.wixstatic.com/media/9c35bb_lt.png' && b.primaryColor === '#112233' && b.accentColor === '#A9A277', 'the row wins field by field ' + JSON.stringify(b));
b = await brandFor('le-triomphe', () => null);
ok(b && b.logoUrl === D.logoUrl && b.title === D.title, 'no row at all: repo default');
ok(/^https:\/\//.test(D.logoUrl), 'default logo is an https address');
ok(await brandFor('cox-classic', () => ({ title: 'Cox', logoUrl: 'https://x/y.png' })) === null && await brandFor('unknown', () => null) === null, 'Cox and unknown ids still null');
b = await eventBrandFor('cfb-2027', () => ({ organizationId: 'le-triomphe' }), () => ({}));
ok(b && b.logoUrl === D.logoUrl, 'a Le Triomphe event on /scorecards gets the brand');
// ---------- Part 3
ok(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/.test(LT_MARK_SVG) && /#A9A277/.test(LT_MARK_SVG) && /#002B1D/.test(LT_MARK_SVG) && !/<script/i.test(LT_MARK_SVG), 'mark: standalone svg, gold and green, no script');
// ---------- Part 2
const line = fs.readFileSync(path.join(here, '../../src/public/clientApp.js'), 'utf8').split('\n').find(l => l.startsWith('export const APP_HTML = "'));
const hf = path.join(os.tmpdir(), 'lt-brand-app.html'); fs.writeFileSync(hf, JSON.parse(line.match(/^export const \w+ = (".*");\s*$/)[1]));
const svgFile = path.join(os.tmpdir(), 'lt-mark.svg'); fs.writeFileSync(svgFile, LT_MARK_SVG);
const st = (page) => page.evaluate(() => { const vis = e => !!(e && e.offsetHeight > 0 && getComputedStyle(e).display !== 'none'); const cb = document.getElementById('bbsCB'), im = cb && cb.querySelector('img'), ft = document.getElementById('bbsCBfoot');
  return { cb: vis(cb), imgH: im ? im.offsetHeight : 0, imgW: im ? im.naturalWidth : 0, bg: cb ? getComputedStyle(cb).backgroundColor : '', foot: ft ? ft.textContent : '', badge: vis(document.getElementById('badge')), t1: vis(document.getElementById('t1')), t2: (document.getElementById('t2') || {}).textContent, title: document.title, side: document.documentElement.scrollWidth > innerWidth + 1 }; });
for (const w of [390, 1280]) {
  for (const which of ['letriomphe', 'trip']) {
    const { browser, page, errs } = await openClient(hf, path.join(here, 'cl-mocks.js'), which, w);
    await page.route(D.logoUrl, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: LT_MARK_SVG }));
    await page.waitForTimeout(800);
    let s = await st(page);
    ok(!s.cb && !s.foot && s.badge, w + ' ' + which + ': nothing changes without the page\'s brand (Cox, Barnett, Willett) ' + JSON.stringify(s));
    ok(await page.evaluate(() => window.__msgs.includes('bbs-brandq')), w + ' ' + which + ': the app asks the page for the brand');
    if (which === 'letriomphe') {
      await page.evaluate(b => postMessage({ type: 'bbs-brand', brand: b }, '*'), D); await page.waitForTimeout(1600);
      s = await st(page);
      // Kevin, Dec 29 2026: one club bar (block bbs-clubbar), logo at the left, in place of the separate logo banner. Details: club-top.mjs
      const g = await page.evaluate(() => { const i = document.querySelector('.top .clb-logo img'), t = document.querySelector('.top'); return i && { h: i.parentNode.offsetHeight, w: i.naturalWidth, bg: getComputedStyle(t).backgroundColor }; });
      ok(!s.cb && g && g.h >= 60 && g.w > 0 && g.bg === 'rgb(0, 43, 29)', w + ' LT: the club mark leads in one bar on Le Triomphe green ' + JSON.stringify(g));
      ok(!s.badge && !s.t1 && /Country Club/.test(s.t2 || ''), w + ' LT: the LT badge and the "· Birdie Board Solutions" line step aside; the title stays ' + JSON.stringify([s.badge, s.t1, s.t2]));
      ok(s.foot === 'Powered by Birdie Board Solutions' && s.title === 'Le Triomphe Golf & Country Club' && !s.side, w + ' LT: Powered by line, tab title, no sideways scroll');
      if (w === 390) await page.screenshot({ path: path.join(os.tmpdir(), 'lt-brand-390.png') });
    }
    ok(!errs.length, w + ' ' + which + ': no page errors ' + errs.slice(0, 2).join(' | '));
    await browser.close();
  }
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
