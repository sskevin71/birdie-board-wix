// TEMP (Dec 16 2026, landscape cards): renders the MGA Admin Scorecards print for each layout on letter and legal paper
// with the sample data in board-mocks.js: a PNG of each preview sheet and a PDF of each print (the app's own Print, with
// window.print stubbed). Not part of the site.
import { open } from '../local/harness.mjs';
import fs from 'fs'; import path from 'path';
const [,, html, out] = process.argv; fs.mkdirSync(out, { recursive: true });
const mocks = path.resolve('tests/local/board-mocks.js');
const lays = ['individual', 'scramble', 'bestball', 'stableford', 'wolf', 'games', 'pinehurst'];
const log = [];
for (const [paper, preset] of [['letter', '0'], ['legal', '1']]) {
  for (const L of lays) {
    const { browser, page, errs } = await open(html, mocks, 1280);
    await page.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    await page.evaluate(() => go('cards')); await page.waitForTimeout(1500);
    await page.evaluate(paper => { S.cd.cards.forEach((c, i) => { if (paper === 'letter') { c.start = 'Tee time 08:' + (10 + i * 10); c.key = 'T' + i; c.startHole = '1'; c.teeTime = '08:' + (10 + i * 10); } else { c.start = 'Starting hole ' + (15 + i) + 'A'; c.key = (15 + i) + 'A'; c.startHole = (15 + i) + 'A'; c.teeTime = ''; } c.team = 'Team ' + (27 - i * 8); }); if (S.cd.event) { S.cd.event.startTime = '08:30'; S.cd.event.startType = paper === 'legal' ? 'Shotgun' : 'Tee times'; } S.cd.logoUrl = ''; S.cd.event.round = 1; S.cd.event.courseName = 'Sterling Country Club'; S.cd.event.teamSize = 3; S.cd.event.minDrives = { count: 4, per: 18 }; S.cd.cards.forEach((c, i) => { c.label = 'Team ' + (27 - i * 8); (c.tees || []).forEach(t => { t.rating = t.title === 'Gold' ? 68.9 : 71.8; t.slope = t.title === 'Gold' ? 117 : 122; }); }); }, paper);
    await page.evaluate(p => { const s = document.querySelector('#c_pre'); s.value = p; s.dispatchEvent(new Event('change')); }, preset);
    // One team a card (Kevin, Dec 17), as the server now sends them: split the sample groups by each format's team size.
    await page.evaluate(L => { const size = { individual: 1, scramble: 3, bestball: 2, stableford: 1, pinehurst: 2 }[L]; if (!size) return;
      const out = []; S.cd.cards.forEach(c => { for (let j = 0; j + size <= c.players.length; j += size) out.push(Object.assign({}, c, { key: c.key + '~' + j, players: c.players.slice(j, j + size) })); });
      out.forEach((c, k) => { c.team = size > 1 ? 'Team ' + (k + 1) : ''; c.label = 'Hole ' + c.key; c.teams = size > 1 ? [{ value: 9, text: '' }] : []; });
      S.cd.cards = out; S.cd.event.teamSize = size; }, L);
    if (L === 'pinehurst') { await page.evaluate(() => { S.cd.event.format = '2-man Modified Pinehurst'; S.cd.event.title = '2-man Modified Pinehurst'; S.cd.event.minDrives = null; const s = document.querySelector('#c_lay'); s.value = 'auto'; s.dispatchEvent(new Event('change')); }); } else
    await page.evaluate(L => { const s = document.querySelector('#c_lay'); s.value = L; s.dispatchEvent(new Event('change')); }, L);
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => ({ sum: document.querySelector('#c_sum').textContent, fit: document.querySelector('#c_fit').textContent, cx: document.querySelectorAll('#c_prev .bbs-cx-bar,#c_prev .bbs-cx-find').length, qr: document.querySelectorAll('#c_prev .sc-q.side').length }));
    log.push([paper, L, info.sum, info.fit, 'list bars in preview: ' + info.cx, 'side QR strips: ' + info.qr].join(' | '));
    const el = await page.$('#c_prev .sheet'); await el.screenshot({ path: path.join(out, `${paper}-${L}.png`) });
    await page.evaluate(() => printCards()); await page.waitForTimeout(400);
    // The app's beforeprint handler (bbs-printfix) adds this class when the browser really prints; page.pdf fires no beforeprint.
    await page.evaluate(() => document.body.classList.add('bbs-pa'));
    // page.pdf would fire the app's beforeprint handler, which (with window.print stubbed) treats this as a screen
    // print and copies the screen into the print area. So the print area is taken as printCards() left it.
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
