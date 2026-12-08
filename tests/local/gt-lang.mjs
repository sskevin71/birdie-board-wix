// B125 piece 4e: Golf Trip (tripApp) player screens in Spanish and French (block lang: lang-engine.html +
// pe-lang-words.html, put in with lang-apply.mjs). Messages / Setup stay English.  node tests/local/gt-lang.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const m = fs.readFileSync(path.join(here, '../../src/public/tripApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'gt-lang.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const mocks = fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8');
const mk = (pre) => { const f = path.join(os.tmpdir(), 'gt-lang-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, pre + '\n' + mocks); return f; };
const look = (page) => page.evaluate(() => { const mn = document.querySelector('[class$="-main"]'); const b = document.getElementById('bbsLangBtn'); const top = document.querySelector('[class$="-top"]');
  return { code: b ? b.querySelector('b').textContent : '', inTop: !!(b && b.parentElement === top), tabs: [...document.querySelectorAll('[role=tab]')].filter(t => t.offsetHeight).map(t => t.textContent.trim()),
    main: mn ? mn.textContent.replace(/\s+/g, ' ') : '', side: document.documentElement.scrollWidth > innerWidth + 1, top: top.getBoundingClientRect().height,
    h: mn ? +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2) : 0, err: window.__blErr || '' }; });
const tab = async (page, re) => { await page.evaluate((s) => { const r = new RegExp(s); const t = [...document.querySelectorAll('[role=tab]')].find(x => x.offsetHeight && r.test(x.textContent.trim())); t && t.click(); }, re); await page.waitForTimeout(900); };
const PLAYER = ['Home|Inicio|Accueil', 'People|Personas|Participants', 'Stay|Alojamiento|Hébergement', 'Travel|Viaje|Voyage', 'Dinners|Cenas|Dîners', 'Golf', 'Games|Juegos|Jeux', 'Money|Dinero|Argent'];
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(file, mk(''), w); await page.waitForTimeout(2500);
  let r = await look(page); const en = { top: r.top }, enH = {};
  ok(r.code === 'EN' && r.inTop && r.tabs[0] === 'Home', w + ' English: 🌐 EN in the top bar');
  for (const t of PLAYER) { await tab(page, '^(' + t + ')$'); enH[t] = (await look(page)).h; }
  await tab(page, '^Home$'); await page.selectOption('#bbsLangBtn select', 'es'); await page.waitForTimeout(700); r = await look(page);
  ok(JSON.stringify(r.tabs) === JSON.stringify(['Inicio', 'Personas', 'Alojamiento', 'Viaje', 'Cenas', 'Golf', 'Juegos', 'Dinero', 'Messages', 'Setup']) && r.top <= en.top + 2, w + ' Español tabs ' + JSON.stringify(r.tabs) + ' top ' + r.top);
  ok(/mié 21 jul – lun 26 jul · Ruidoso, NM/.test(r.main) && /miércoles 21 de julio/.test(r.main) && /faltan \d+ días/.test(r.main) && /Casas y camas/.test(r.main), w + ' Inicio: dates, range and tiles in Spanish');
  await tab(page, '^Alojamiento$'); r = await look(page);
  ok(/18 de 18 ocupadas/.test(r.main) && /Habitación 1 · Planta 1/.test(r.main) && /Abbey Lodge/.test(r.main) && /\$9,553\.93/.test(r.main), w + ' Alojamiento: beds and rooms in Spanish; house and money as entered');
  await tab(page, '^Golf$'); r = await look(page);
  ok(/Ronda 1 · jueves 22 de julio/.test(r.main) && /Rainmakers Golf Club/.test(r.main), w + ' Golf: round line in Spanish, course as entered');
  await tab(page, '^Juegos$'); r = await look(page);
  ok(/Neto: \$560 — 7 skins, \$80 cada uno/.test(r.main), w + ' Juegos: skins lines');
  for (const t of PLAYER) { await tab(page, '^(' + t + ')$'); r = await look(page);
    ok(!r.side && r.h <= Math.max(1.6, enH[t] + 0.08) && !r.err, w + ' Español ' + (t.split('|')[1] || t) + ': ' + r.h + ' screens (English ' + enH[t] + ')'); }
  await page.selectOption('#bbsLangBtn select', 'fr'); await page.waitForTimeout(700); await tab(page, '^Golf$'); r = await look(page);
  ok(r.code === 'FR' && /Tour 1 · jeudi 22 juillet/.test(r.main) && r.tabs[1] === 'Participants', w + ' Français: Golf');
  await tab(page, '^Setup$'); r = await look(page);
  ok(r.tabs.includes('Setup') && !r.err, w + ' Setup stays English');
  await page.selectOption('#bbsLangBtn select', 'en'); await page.waitForTimeout(700); await tab(page, '^Home$'); r = await look(page);
  ok(r.code === 'EN' && r.tabs[1] === 'People' && /Wed, Jul 21 – Mon, Jul 26/.test(r.main) && /Wednesday, July 21/.test(r.main) && !/juillet|julio|Accueil/.test(r.main + r.tabs.join()), w + ' English again: every word back');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
