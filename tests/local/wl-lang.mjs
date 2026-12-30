// B125 piece 4d: Willett 2-Man (willettApp) player screens in Spanish and French (block lang: lang-engine.html +
// pe-lang-words.html, put in with lang-apply.mjs). Messages / Setup stay English.  node tests/local/wl-lang.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const m = fs.readFileSync(path.join(here, '../../src/public/willettApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'wl-lang.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const mocks = fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8');
const mk = (pre) => { const f = path.join(os.tmpdir(), 'wl-lang-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, pre + '\n' + mocks); return f; };
const look = (page) => page.evaluate(() => { const mn = document.querySelector('[class$="-main"]'); const b = document.getElementById('bbsLangBtn'); const top = document.querySelector('[class$="-top"]');
  return { code: b ? b.querySelector('b').textContent : '', inTop: !!(b && b.parentElement === top), tabs: [...document.querySelectorAll('[role=tab]')].filter(t => t.offsetHeight).map(t => t.textContent.trim()),
    main: mn ? mn.textContent.replace(/\s+/g, ' ') : '', side: document.documentElement.scrollWidth > innerWidth + 1, top: top.getBoundingClientRect().height,
    h1: top.querySelector('h1').getBoundingClientRect().width, h: mn ? +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2) : 0, err: window.__blErr || '' }; });
const tab = async (page, re) => { await page.evaluate((s) => { const r = new RegExp(s); const t = [...document.querySelectorAll('[role=tab]')].find(x => x.offsetHeight && r.test(x.textContent.trim())); t && t.click(); }, re); await page.waitForTimeout(900); };
const PLAYER = ['Home|Inicio|Accueil', 'Teams|Equipos|Équipes', 'Bracket|Cuadro|Tableau', 'Horse race'];
for (const w of [390, 1280]) {
  let { browser, page, errs } = await open(file, mk(''), w); await page.waitForTimeout(2500);
  let r = await look(page); const en = { top: r.top }, enH = {};
  ok(r.code === 'EN' && r.inTop && r.tabs[0] === 'Home' && r.h1 > 120, w + ' English: 🌐 EN in the top bar, title ' + Math.round(r.h1) + ' px wide');
  for (const t of PLAYER) { await tab(page, '^(' + t + ')$'); enH[t] = (await look(page)).h; }
  await tab(page, '^Home$'); await page.selectOption('#bbsLangBtn select', 'es'); await page.waitForTimeout(700); r = await look(page);
  ok(JSON.stringify(r.tabs) === JSON.stringify(['Inicio', 'Equipos', 'Desafíos', 'Sorteo en vivo', 'Cuadro', 'Horse race', 'Dinero', 'Messages', 'Setup']) && r.top <= en.top + 2, w + ' Español tabs ' + JSON.stringify(r.tabs) + ' top ' + r.top);
  ok(/Ronda 1: partidos en juego/.test(r.main) && /Sorteo de la ronda 2/.test(r.main) && /10 de 14 resultados · fecha límite por fijar\./.test(r.main) && /Michael Willett/.test(r.main), w + ' Inicio in Spanish, names as entered');
  await tab(page, '^Cuadro$'); r = await look(page);
  ok(/Ronda 1 · 10\/14 resultados/.test(r.main) && /R1 · Partido 1/.test(r.main) && /Partido 11/.test(r.main), w + ' Cuadro: rounds and matches in Spanish ' + r.main.slice(0, 200));
  for (const t of PLAYER) { await tab(page, '^(' + t + ')$'); r = await look(page);
    ok(!r.side && r.h <= Math.max(1.6, enH[t] + 0.1) && !r.err, w + ' Español ' + t.split('|').pop() + ': ' + r.h + ' screens (English ' + enH[t] + ')'); } // 0.08 until Dec 29 2026: tab words are no longer broken in two, so the longer Spanish words can take a third row
  await page.selectOption('#bbsLangBtn select', 'fr'); await page.waitForTimeout(700); await tab(page, '^Tableau$'); r = await look(page);
  ok(r.code === 'FR' && /Tour 1 · 10\/14 résultats/.test(r.main) && /T1 · Match 1/.test(r.main), w + ' Français: Tableau');
  await page.selectOption('#bbsLangBtn select', 'en'); await page.waitForTimeout(700); r = await look(page);
  ok(r.code === 'EN' && r.tabs[0] === 'Home' && /Round 1 · 10\/14 results/.test(r.main) && /R1 · Match 1/.test(r.main) && !/Tour 1|Tableau/.test(r.main + r.tabs.join()), w + ' English again: every word back');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
