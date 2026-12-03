// Checks the My Event Center bbs-findlist block (public Find golf events list) signed out, with 14 sample events.
// usage: node tests/local/ec-find.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-out-mocks.js'), w);
  const vh = w < 700 ? 844 : 800;
  await page.waitForTimeout(3500);
  const q = () => page.evaluate(() => { const ev = [...document.querySelectorAll('#bbsFind .ev')], vis = ev.filter(x => x.offsetParent); const bt = document.querySelector('#bbsFind .bbs-fl-btn');
    return { n: ev.length, vis: vis.length, open: vis.filter(x => x.classList.contains('bbs-fl-o')).length, tall: Math.max(...vis.filter(x => !x.classList.contains('bbs-fl-o')).map(x => x.offsetHeight)), low: Math.min(...vis.map(x => x.offsetHeight)), links: vis.filter(x => { const a = x.querySelector('a.go'); return a && a.offsetParent; }).length, btn: bt ? bt.textContent : '', font: Math.min(...vis.map(x => parseFloat(getComputedStyle(x.querySelector('.tt')).fontSize))), h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth, qk: document.body.classList.contains('bbs-qk'), login: !!document.getElementById('login') }; });
  let s = await q();
  ok(s.login && !s.qk, w + ' signed out: log-in card shows; home quick row not used');
  ok(s.n === 14 && s.vis === 5, w + ' Find list: 5 of 14 events show (' + s.vis + ')');
  ok(/Show all 14/.test(s.btn), w + ' Find list: Show all 14 button');
  ok(s.open === 0 && s.tall <= 100 && s.low >= 44 && s.links === 0 && s.font >= 16, w + ' each event is one short line, 44 px or taller, 16 px name (tallest ' + s.tall + ' px)');
  ok(s.h <= vh * 1.8, w + ' screen: ' + (s.h / vh).toFixed(1) + ' screens (was ' + (w < 700 ? '4.7' : '3.9') + ')');
  ok(s.side, w + ' no sideways scroll');
  await page.click('#bbsFind .ev >> nth=1'); await page.waitForTimeout(200); s = await q();
  ok(s.open === 1 && s.links === 1, w + ' tap an event: it opens with its sign-up link');
  await page.click('#bbsFind .ev >> nth=2'); await page.waitForTimeout(200); s = await q();
  ok(s.open === 1 && await page.evaluate(() => document.querySelectorAll('#bbsFind .ev')[2].classList.contains('bbs-fl-o')), w + ' tap another: one open at a time');
  await page.click('#bbsFind .ev >> nth=2'); await page.waitForTimeout(200); s = await q();
  ok(s.open === 0, w + ' tap it again: it shuts');
  await page.click('#bbsFind .bbs-fl-btn'); await page.waitForTimeout(200); s = await q();
  ok(s.vis === 14 && /Show first 5/.test(s.btn), w + ' Show all shows 14');
  await page.click('#bbsFind .bbs-fl-btn'); await page.waitForTimeout(200); s = await q();
  ok(s.vis === 5, w + ' Show first 5 goes back to 5');
  await page.selectOption('#bbsFind select', 'Sample Area North'); await page.waitForTimeout(300); s = await q();
  ok(s.n === 7 && s.vis === 5 && /Show all 7/.test(s.btn), w + ' pick an area: 5 of 7, Show all 7');
  await page.click('#bbsFind .seg [data-v="cal"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !!document.querySelector('#bbsFind .cal')), w + ' Calendar still draws');
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: My Event Center Find golf events list');
process.exit(bad ? 1 : 0);
