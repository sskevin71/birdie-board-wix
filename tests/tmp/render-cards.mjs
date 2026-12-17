// TEMP (Dec 16 2026, landscape cards): renders the MGA Admin Scorecards print for each layout on letter and legal paper
// with the sample data in board-mocks.js: a PNG of each preview sheet and a PDF of each print (the app's own Print, with
// window.print stubbed). Not part of the site.
import { open } from '../local/harness.mjs';
import fs from 'fs'; import path from 'path';
const [,, html, out] = process.argv; fs.mkdirSync(out, { recursive: true });
const mocks = path.resolve('tests/local/board-mocks.js');
const lays = ['individual', 'scramble', 'bestball', 'stableford', 'wolf', 'games'];
const log = [];
for (const [paper, preset] of [['letter', '0'], ['legal', '1']]) {
  for (const L of lays) {
    const { browser, page, errs } = await open(html, mocks, 1280);
    await page.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    await page.evaluate(() => go('cards')); await page.waitForTimeout(1500);
    await page.evaluate(() => { S.cd.cards.forEach((c, i) => { c.start = 'Starting hole ' + (i + 1) + 'A'; c.key = (i + 1) + 'A'; }); S.cd.logoUrl = ''; });
    await page.evaluate(p => { const s = document.querySelector('#c_pre'); s.value = p; s.dispatchEvent(new Event('change')); }, preset);
    await page.evaluate(L => { const s = document.querySelector('#c_lay'); s.value = L; s.dispatchEvent(new Event('change')); }, L);
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => ({ sum: document.querySelector('#c_sum').textContent, fit: document.querySelector('#c_fit').textContent, cx: document.querySelectorAll('#c_prev .bbs-cx-bar,#c_prev .bbs-cx-find').length, qr: document.querySelectorAll('#c_prev .sc-q.side').length }));
    log.push([paper, L, info.sum, info.fit, 'list bars in preview: ' + info.cx, 'side QR strips: ' + info.qr].join(' | '));
    const el = await page.$('#c_prev .sheet'); await el.screenshot({ path: path.join(out, `${paper}-${L}.png`) });
    await page.evaluate(() => printCards()); await page.waitForTimeout(400);
    // The app's beforeprint handler (bbs-printfix) adds this class when the browser really prints; page.pdf fires no beforeprint.
    await page.evaluate(() => document.body.classList.add('bbs-pa'));
    await page.emulateMedia({ media: 'print' });
    // Debug: what the print rules show on this page.
    log.push(paper + ' ' + L + ' print view: ' + await page.evaluate(() => [].map.call(document.body.children, e => (e.id || e.tagName) + '=' + getComputedStyle(e).display).join(', ') + ' | body class: ' + document.body.className));
    await page.pdf({ path: path.join(out, `${paper}-${L}-page.pdf`), preferCSSPageSize: true, printBackground: true });
    // The print as a clean page: the page's styles plus the print area only (canvases kept as pictures).
    const doc = await page.evaluate(() => {
      const a = document.getElementById('printArea').cloneNode(true);
      const src = document.getElementById('printArea').querySelectorAll('canvas'), dst = a.querySelectorAll('canvas');
      src.forEach((c, i) => { const im = document.createElement('img'); im.src = c.toDataURL(); im.style.cssText = c.style.cssText; im.width = c.width; im.height = c.height; dst[i].replaceWith(im); });
      const st = [].map.call(document.querySelectorAll('style'), s => s.outerHTML).join('');
      return '<!doctype html><html><head><meta charset="utf-8">' + st + '</head><body class="bbs-pa">' + a.outerHTML + '</body></html>';
    });
    const p2 = await browser.newPage(); await p2.setContent(doc); await p2.waitForTimeout(300);
    await p2.pdf({ path: path.join(out, `${paper}-${L}.pdf`), preferCSSPageSize: true, printBackground: true });
    await p2.close();
    log.push(paper + ' ' + L + ' printed: ' + (await page.evaluate(() => window.__printed || 0)) + ', page errors: ' + (errs.length ? errs.join(' | ') : 'none'));
    await browser.close();
  }
}
fs.writeFileSync(path.join(out, 'render-log.txt'), log.join('\n') + '\n');
console.log(log.join('\n'));
