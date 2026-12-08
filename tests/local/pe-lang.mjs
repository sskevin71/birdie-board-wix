// B125 piece 4e: Santa's Revenge, Ryder Cup and Member-Guest player screens in Spanish and French (block lang:
// lang-engine.html + pe-lang-words.html, put in with lang-apply.mjs).  node tests/local/pe-lang.mjs [santa|ryder|mg]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const APPS = {
  santa: { es: ['Inicio', 'Equipos', 'Clasificación', 'Resultados y premios', 'POY points', 'Tarjeta', 'Drafts', 'Setup'], lines: { Equipos: /Categoría 1 · 10 equipos/, Clasificación: /Neto al par después/ } },
  ryder: { es: ['Inicio', 'Jugadores', 'Draft', 'Emparejamientos', 'Marcador en vivo', 'Tarjeta', 'Resultados y premios', 'Messages', 'Setup'], lines: { Emparejamientos: /Guardar partido|Primeros 9: Blue 3 & 2 · Segundos 9: Red 2 up/, Jugadores: /48 de 48 jugadores/ } },
  mg: { es: ['Inicio', 'Equipos', 'Categorías', 'Practice', 'Marcador', 'Tarjeta', 'Horse race', 'Resultados y premios', 'Messages', 'Setup'], lines: { Equipos: /Socio 6 · Invitado 6 · Equipo 12/, Categorías: /Primera categoría/ } }
};
const PLAYER_ES = ['Inicio', 'Equipos', 'Jugadores', 'Emparejamientos', 'Categorías', 'Clasificación', 'Marcador en vivo', 'Marcador', 'Tarjeta', 'Resultados y premios'];
const mocks = fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8');
const mk = (pre) => { const f = path.join(os.tmpdir(), 'pel-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, pre + '\n' + mocks); return f; };
const look = (page) => page.evaluate(() => { const mn = document.querySelector('[class$="-main"]'); const b = document.getElementById('bbsLangBtn'); const top = document.querySelector('[class$="-top"]');
  return { code: b ? b.querySelector('b').textContent : '', inTop: !!(b && b.parentElement === top), tabs: [...document.querySelectorAll('[role=tab]')].filter(t => t.offsetHeight).map(t => t.textContent.trim()),
    main: mn ? mn.textContent.replace(/\s+/g, ' ') : '', side: document.documentElement.scrollWidth > innerWidth + 1, top: top.getBoundingClientRect().height,
    h: mn ? +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2) : 0, err: window.__blErr || '' }; });
const tabAt = async (page, i) => { await page.evaluate((i) => { const t = [...document.querySelectorAll('[role=tab]')].filter(x => x.offsetHeight)[i]; t && t.click(); }, i); await page.waitForTimeout(900); };
for (const a of (process.argv[2] ? [process.argv[2]] : Object.keys(APPS))) {
  const A = APPS[a];
  const m = fs.readFileSync(path.join(here, '../../src/public/' + a + 'App.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
  const file = path.join(os.tmpdir(), 'pel-' + a + '.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
  for (const w of [390, 1280]) {
    let { browser, page, errs } = await open(file, mk(''), w); await page.waitForTimeout(2500);
    let r = await look(page); const enTabs = r.tabs, enTop = r.top, enH = [];
    ok(r.code === 'EN' && r.inTop && r.tabs[0] === 'Home', a + ' ' + w + ' English: 🌐 EN in the top bar ' + JSON.stringify(r.tabs));
    for (let i = 0; i < enTabs.length; i++) { await tabAt(page, i); enH[i] = (await look(page)).h; }
    await tabAt(page, 0); await page.selectOption('#bbsLangBtn select', 'es'); await page.waitForTimeout(700); r = await look(page);
    ok(JSON.stringify(r.tabs) === JSON.stringify(A.es) && r.top <= enTop + 2, a + ' ' + w + ' Español tabs ' + JSON.stringify(r.tabs) + ' top ' + enTop + '->' + r.top);
    for (let i = 0; i < A.es.length; i++) { if (!PLAYER_ES.includes(A.es[i])) continue; await tabAt(page, i); r = await look(page);
      ok(!r.side && r.h <= Math.max(1.6, enH[i] + 0.08) && !r.err, a + ' ' + w + ' ' + A.es[i] + ': ' + r.h + ' screens (English ' + enH[i] + ')');
      if (A.lines[A.es[i]]) ok(A.lines[A.es[i]].test(r.main), r.main.slice(0, 0) + a + ' ' + w + ' ' + A.es[i] + ' words ' + A.lines[A.es[i]] + (A.lines[A.es[i]].test(r.main) ? '' : ' GOT ' + (r.main.match(/.{0,40}(Primeros|Front).{0,80}/) || [''])[0]));
      if (A.es[i] === 'Tarjeta') { const inp = await page.$('[class$="-main"] input[inputmode], [class$="-main"] input[type=number], [class$="-main"] input[type=tel]');
        if (inp) { await inp.fill('4'); await inp.dispatchEvent('input'); await page.waitForTimeout(500); ok((await inp.inputValue()) === '4' && !(await look(page)).err, a + ' ' + w + ' Tarjeta: a score box still takes a score in Spanish'); } } }
    await page.selectOption('#bbsLangBtn select', 'fr'); await page.waitForTimeout(700); r = await look(page);
    ok(r.code === 'FR' && r.tabs[0] === 'Accueil' && r.tabs.includes('Carte de score'), a + ' ' + w + ' Français ' + r.tabs.slice(0, 4).join(','));
    await page.selectOption('#bbsLangBtn select', 'en'); await page.waitForTimeout(700); r = await look(page);
    ok(r.code === 'EN' && JSON.stringify(r.tabs) === JSON.stringify(enTabs) && !/Equipo|Équipe|Jugadores|Categoría/.test(r.main), a + ' ' + w + ' English again: every word back');
    ok(!errs.length, a + ' ' + w + ' no page errors ' + errs.join(' | ')); await browser.close();
  }
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
