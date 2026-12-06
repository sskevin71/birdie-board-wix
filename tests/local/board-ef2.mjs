// B128 (Dec 6 2026, run 1036): /board event form: the folded saved-settings cards (details.bb-fold) sit behind one
// "⚙️ Saved settings" bar; tapping it shows them; Save still sends their fields. usage: node tests/local/board-ef2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = ms => new Promise(r => setTimeout(r, ms));
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => { window.__sent = []; addEventListener('message', e => { const m = e.data || {}; if (m.bb && m.type === 'call' && m.fn === 'boardSaveEvent') window.__sent.push(m.args); }); go('events', 'ev0'); }); await T(3000);
  const s = await page.evaluate(() => { const a = document.getElementById('app'), bar = a.querySelector(':scope > button.ef2-bar');
    const fs = [...a.children].filter(x => x.matches('details.bb-fold'));
    return { bar: !!bar, txt: bar ? bar.textContent : '', h: bar ? bar.offsetHeight : 0, n: fs.length, hid: fs.filter(d => !d.offsetHeight).length, first: bar && bar.nextElementSibling === fs[0],
      scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.bar && s.first && /Saved settings · Tees/.test(s.txt) && /Skins/.test(s.txt), w + ' one bar before the folded cards: ' + s.txt.slice(0, 80));
  ok(s.n >= 2 && s.hid === s.n, w + ' the ' + s.n + ' folded cards are hidden');
  ok(s.h >= 44 && s.h <= 60, w + ' bar ' + s.h + ' px');
  if (w < 560) ok(s.scr <= 2.35, '390 event form ' + s.scr.toFixed(2) + ' screens (was 2.58)'); else ok(s.scr <= 2.05, '1280 event form ' + s.scr.toFixed(2) + ' screens (was 2.23)');
  await page.click('#app > button.ef2-bar'); await T(300);
  const o = await page.evaluate(() => { const fs = [...document.getElementById('app').children].filter(x => x.matches('details.bb-fold')); return { shown: fs.filter(d => d.offsetHeight > 0).length, n: fs.length, exp: document.querySelector('#app > button.ef2-bar').getAttribute('aria-expanded') }; });
  ok(o.shown === o.n && o.exp === 'true', w + ' tap shows all ' + o.n + ' cards');
  // open a card, change a field inside it, then shut the bar and Save: the field is still sent
  const fid = await page.evaluate(() => { const fs = [...document.getElementById('app').children].filter(x => x.matches('details.bb-fold')); const d = fs[fs.length - 1]; d.open = true;
    const i = [...d.querySelectorAll('input[id]')].find(x => x.type === 'text' || x.type === 'number' || !x.type); if (!i) return ''; i.value = i.type === 'number' ? '17' : 'zz-ef2'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return i.id + '=' + i.value; });
  await page.click('#app > button.ef2-bar'); await T(300);
  ok(await page.evaluate(() => [...document.getElementById('app').children].filter(x => x.matches('details.bb-fold')).every(d => !d.offsetHeight && !d.open)), w + ' tap again hides them');
  await page.evaluate(() => [...document.querySelectorAll('#app .ef1-act > button')].find(b => /^Save/.test(b.textContent.trim())).click()); await T(1500);
  const sent = await page.evaluate(() => JSON.stringify(window.__sent[0] || null));
  ok(sent && sent !== 'null', w + ' Save sent the event');
  if (fid) ok(sent.includes(fid.split('=')[1]), w + ' Save sends a field from a hidden card (' + fid + ')');
  // a card a script opens shows the group
  await page.evaluate(() => go('events', 'ev0')); await T(2500);
  await page.evaluate(() => { const d = [...document.getElementById('app').children].find(x => x.matches('details.bb-fold')); d.open = true; }); await T(400);
  ok(await page.evaluate(() => [...document.getElementById('app').children].filter(x => x.matches('details.bb-fold')).every(d => d.offsetHeight > 0)), w + ' a card opened by a script shows them all');
  await page.evaluate(() => go('events')); await T(1500);
  ok(await page.evaluate(() => !document.querySelector('#app > button.ef2-bar')), w + ' no bar on the Events list');
  ok(await page.evaluate(() => window.__calls.length) < 120, w + ' no redraw loop');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
