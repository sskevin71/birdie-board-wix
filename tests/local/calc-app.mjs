// B117: the charity fundraising calculator (src/public/calcApp.js). node tests/local/calc-app.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, '../../src/public/calcApp.js'), 'utf8');
const html = JSON.parse(src.split('export const CALC_HTML = ')[1].trim().replace(/;$/, ''));
const f = path.join(os.tmpdir(), 'calc-app.html'); fs.writeFileSync(f, html);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
ok(html === fs.readFileSync(path.join(here, 'calc-app.html'), 'utf8'), 'calcApp.js matches calc-app.html');
ok(!/birdie board solutions[^<]{0,40}\$|technology fee/i.test(html), 'no Birdie Board Solutions price or fee');
const b = await chromium.launch();
for (const w of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: w === 390 ? 844 : 800 } }); await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + f); await p.waitForTimeout(300);
  let r = await p.evaluate(() => Object.assign({ t: document.getElementById('o_net').textContent }, window.__calc));
  // example: 72 x 150 + 5000 + 72 x 20 = 17,240; costs 72 x 60 + 72 x 25 + 1500 = 7,620; net 9,620
  ok(r.gross === 17240 && r.costs === 7620 && r.net === 9620 && r.t === '$9,620', w + ' example numbers: raised $17,240, costs $7,620, to the charity $9,620');
  await p.fill('#n_players', '100'); await p.dispatchEvent('#n_players', 'change'); await p.waitForTimeout(100);
  r = await p.evaluate(() => ({ c: window.__calc, slider: document.getElementById('r_players').value }));
  ok(r.c.gross === 100 * 150 + 5000 + 100 * 20 && r.c.net === r.c.gross - (100 * 85 + 1500) && r.slider === '100', w + ' typing 100 players moves the slider and the totals ' + r.c.net);
  await p.evaluate(() => { const s = document.getElementById('r_sponsors'); s.value = '0'; s.dispatchEvent(new Event('input')); });
  await p.evaluate(() => { const s = document.getElementById('r_fee'); s.value = '50'; s.dispatchEvent(new Event('input')); });
  r = await p.evaluate(() => ({ c: window.__calc, neg: document.getElementById('netBox').classList.contains('neg'), t: document.getElementById('o_net').textContent }));
  ok(r.c.net === 100 * 50 + 100 * 20 - (100 * 85 + 1500) && r.neg && r.t.startsWith('−$'), w + ' a loss shows red with a minus: ' + r.t);
  await p.click('#reset'); r = await p.evaluate(() => window.__calc.net); ok(r === 9620, w + ' Example numbers puts them back');
  const sent = await p.evaluate(() => new Promise(res => { window.parent.postMessage = (m) => res(m); document.getElementById('send').click(); setTimeout(() => res(null), 1500); }));
  ok(sent && sent.type === 'calc-send' && /to the charity \$9,620/.test(sent.text), w + ' Send me this hands the numbers to the page (nothing emailed)');
  const m = await p.evaluate(() => ({ side: document.documentElement.scrollWidth <= innerWidth + 1, h: document.documentElement.scrollHeight / innerHeight,
    small: [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15).length,
    taps: [...document.querySelectorAll('button,input')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).length }));
  ok(m.side && m.small === 0 && m.taps === 0, w + ' no sideways scroll, text 15 px or more, every control 44 px tall (' + m.h.toFixed(2) + ' screens)');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await ctx.close();
}
await b.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
