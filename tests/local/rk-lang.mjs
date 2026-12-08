// B125 piece 4g: Bill Henry's Weekend Rack (rackApp) player screens in Spanish and French (block lang: lang-engine.html +
// rk-lang-words.html, put in with lang-apply.mjs). Golfers & numbers / Setup stay English.  node tests/local/rk-lang.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const m = fs.readFileSync(path.join(here, '../../src/public/rackApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'rk-lang.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const look = (page) => page.evaluate(() => { const mn = document.querySelector('.rk-main'); const b = document.getElementById('bbsLangBtn'); const top = document.querySelector('.rk-top');
  return { code: b ? b.querySelector('b').textContent : '', inTop: !!(b && b.parentElement === top), tabs: [...document.querySelectorAll('[role=tab]')].filter(t => t.offsetHeight).map(t => t.textContent.trim()),
    main: mn.textContent.replace(/\s+/g, ' '), side: document.documentElement.scrollWidth > innerWidth + 1, top: top.getBoundingClientRect().height,
    h: +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2), err: window.__blErr || window.__rk1err || '' }; });
const tab = async (page, i) => { await page.locator('[role=tab]').nth(i).click(); await page.waitForTimeout(800); };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(file, path.join(here, 'rk-mocks.js'), w); await page.waitForTimeout(2500);
  let r = await look(page); const enTop = r.top, enH = [];
  ok(r.code === 'EN' && r.inTop && r.tabs[0] === 'This weekend', w + ' English: 🌐 EN in the top bar');
  for (let i = 0; i < 5; i++) { await tab(page, i); enH[i] = (await look(page)).h; }
  await tab(page, 0); await page.selectOption('#bbsLangBtn select', 'es'); await page.waitForTimeout(700); r = await look(page);
  ok(JSON.stringify(r.tabs) === JSON.stringify(['Este fin de semana', 'Quién juega', 'Grupos', 'Tarjetas', 'Resultados y premios', 'Golfistas y números', 'Setup']) && r.top <= enTop + 2, w + ' Español tabs ' + JSON.stringify(r.tabs) + ' top ' + r.top);
  ok(/sábado 12 dic/.test(r.main) && /juegan · 4 grupos · salidas de 10:00 AM a 11:03 AM/.test(r.main) && /Alex Archer/.test(r.main), w + ' Este fin de semana: day, line in Spanish, names as entered');
  await tab(page, 1); r = await look(page);
  ok(/Quién juega — sábado 12 dic/.test(r.main) && /20 juegan/.test(r.main), w + ' Quién juega: heading with the date');
  await tab(page, 4); r = await look(page);
  ok(/Resultados y premios — sábado 12 dic/.test(r.main) && /Juegos por equipos/.test(r.main), w + ' Resultados y premios');
  for (let i = 0; i < 5; i++) { await tab(page, i); r = await look(page); ok(!r.side && r.h <= Math.max(1.5, enH[i] + 0.08) && !r.err, w + ' Español tab ' + i + ': ' + r.h + ' screens (English ' + enH[i] + ')'); }
  await tab(page, 0); const day = await page.evaluate(() => { const g = document.querySelector('[aria-label="Qué día"]'); const b = g && [...g.querySelectorAll('button')].find(x => /domingo/.test(x.textContent)); if (!b) return ''; b.click(); return b.textContent.trim(); });
  await page.waitForTimeout(900); r = await look(page); ok(day === 'domingo 13 dic' && /domingo 13 dic/.test(r.main) && !r.err, w + ' picking Sunday still works in Spanish (' + day + ')');
  await page.selectOption('#bbsLangBtn select', 'fr'); await page.waitForTimeout(700); await tab(page, 1); r = await look(page);
  ok(r.code === 'FR' && /Qui joue — /.test(r.main) && /dimanche 13 déc\.|samedi 12 déc\./.test(r.main), w + ' Français: Qui joue');
  await tab(page, 6); r = await look(page); ok(/Mr\. Bill changes these any time/.test(r.main), w + ' Setup stays English');
  await page.selectOption('#bbsLangBtn select', 'en'); await page.waitForTimeout(700); await tab(page, 1); r = await look(page);
  ok(r.code === 'EN' && r.tabs[0] === 'This weekend' && /Who's in — (Saturday, Dec 12|Sunday, Dec 13)/.test(r.main) && !/samedi|dimanche|Qui joue/.test(r.main + r.tabs.join()), w + ' English again: every word back');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
