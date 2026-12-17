// TEMP (Dec 16 2026, landscape cards): renders the MGA Admin Scorecards print for each layout on letter and legal paper
// with the sample data in board-mocks.js, as PNGs and one PDF per paper. Not part of the site.
import { open } from '../local/harness.mjs';
import fs from 'fs'; import path from 'path';
const [,, html, out] = process.argv; fs.mkdirSync(out, { recursive: true });
const mocks = path.resolve('tests/local/board-mocks.js');
const lays = ['individual', 'scramble', 'bestball', 'stableford', 'wolf', 'games'];
for (const [paper, preset] of [['letter', '0'], ['legal', '1']]) {
  const { browser, page, errs } = await open(html, mocks, 1280);
  await page.evaluate(() => go('cards')); await page.waitForTimeout(1500);
  await page.evaluate(p => { const s = document.querySelector('#c_pre'); s.value = p; s.dispatchEvent(new Event('change')); }, preset);
  await page.waitForTimeout(400);
  const sheets = [];
  for (const L of lays) {
    await page.evaluate(L => { const s = document.querySelector('#c_lay'); s.value = L; s.dispatchEvent(new Event('change')); const d = (S.cd && S.cd.event) || {}; }, L);
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => ({ sum: document.querySelector('#c_sum').textContent, fit: document.querySelector('#c_fit').textContent }));
    console.log(paper, L, info.sum, '|', info.fit);
    const el = await page.$('#c_prev .sheet'); await el.screenshot({ path: path.join(out, `${paper}-${L}.png`) });
    sheets.push(await page.evaluate(() => { const o = cardOpts(); const r = sheetsHtml(o); const f = r.fit; return { html: r.html.split('</div><div class="sheet"')[0] + (r.html.includes('</div><div class="sheet"') ? '</div>' : ''), w: f.pageW, h: f.pageH }; }));
  }
  // one PDF per paper: each layout's first sheet as a page, through the app's own print area and print rules
  await page.evaluate(sh => { let a = document.getElementById('printArea'); if (!a) { a = document.createElement('div'); a.id = 'printArea'; document.body.appendChild(a); }
    a.innerHTML = sh.map(s => s.html).join(''); let ps = document.getElementById('pageSize'); if (!ps) { ps = document.createElement('style'); ps.id = 'pageSize'; document.head.appendChild(ps); }
    ps.textContent = '@page{size:' + sh[0].w + 'in ' + sh[0].h + 'in;margin:0}'; }, sheets);
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: path.join(out, `${paper}.pdf`), width: sheets[0].w + 'in', height: sheets[0].h + 'in', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  console.log(paper, 'page errors:', errs.length ? errs.join(' | ') : 'none');
  await browser.close();
}
