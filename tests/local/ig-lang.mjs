// B125 piece 4c: Group Game Day (groupsApp) player screens in Spanish and French (block lang: lang-engine.html +
// pe-lang-words.html, put in with lang-apply.mjs). Organizer tabs (Messages, Setup) stay English.  node tests/local/ig-lang.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const m = fs.readFileSync(path.join(here, '../../src/public/groupsApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ig-lang.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const mocks = fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8');
const mk = (pre) => { const f = path.join(os.tmpdir(), 'ig-lang-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, pre + '\n' + mocks); return f; };
const look = (page) => page.evaluate(() => { const mn = document.querySelector('[class$="-main"]'); const b = document.getElementById('bbsLangBtn');
  return { btn: !!b, code: b ? b.querySelector('b').textContent : '', inTop: !!(b && b.parentElement.matches('[class$="-top"]')), lang: document.documentElement.lang,
    tabs: [...document.querySelectorAll('[role=tab]')].filter(t => t.offsetHeight).map(t => t.textContent.trim()), main: mn ? mn.textContent.replace(/\s+/g, ' ') : '',
    side: document.documentElement.scrollWidth > innerWidth + 1, top: document.querySelector('[class$="-top"]').getBoundingClientRect().height,
    h: mn ? +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2) : 0, err: window.__blErr || '' }; });
const tab = async (page, re) => { await page.evaluate((s) => { const r = new RegExp(s); const t = [...document.querySelectorAll('[role=tab]')].find(x => x.offsetHeight && r.test(x.textContent.trim())); t && t.click(); }, re); await page.waitForTimeout(900); };
const PLAYER = [['Home|Inicio|Accueil'], ["Who's playing|Quién juega|Qui joue"], ['Groups & tee times|Grupos y salidas|Groupes et départs'], ['Scorecard|Tarjeta|Carte de score'], ['Live board|Marcador en vivo|Tableau en direct'], ['Results & money|Resultados y premios|Résultats et gains']];
for (const w of [390, 1280]) {
  let { browser, page, errs } = await open(file, mk(''), w); await page.waitForTimeout(2500);
  let r = await look(page); const enTop = r.top; const enH = {};
  ok(r.btn && r.code === 'EN' && r.inTop && r.tabs[0] === 'Home' && r.tabs.includes('Live board'), w + ' English: 🌐 EN in the top bar, tabs as before ' + JSON.stringify(r.tabs));
  for (const [t] of PLAYER) { await tab(page, '^(' + t + ')$'); enH[t] = (await look(page)).h; }
  await tab(page, '^Home$');
  await page.selectOption('#bbsLangBtn select', 'es'); await page.waitForTimeout(700); r = await look(page);
  ok(r.code === 'ES' && r.lang === 'es' && JSON.stringify(r.tabs) === JSON.stringify(['Inicio', 'Quién juega', 'Grupos y salidas', 'Tarjeta', 'Marcador en vivo', 'Resultados y premios', 'Messages', 'Setup']), w + ' Español: player tabs translated, Messages / Setup stay English ' + JSON.stringify(r.tabs));
  ok(r.top <= enTop + 2, w + ' top bar height kept (' + enTop + ' -> ' + r.top + ')');
  await tab(page, '^Tarjeta$'); r = await look(page);
  ok(/Primeros nueve/.test(r.main) && /Segundos nueve/.test(r.main) && /Total: 84 gross \(\+12\) · 78 neto \(\+6\)/.test(r.main) && /Guardar \(ejemplo: no se guarda\)/.test(r.main) && /Alex Archer · juega con 6/.test(r.main), w + ' Tarjeta: card words in Spanish, names and numbers as entered ' + r.main.slice(0, 300));
  await tab(page, '^Marcador en vivo$'); r = await look(page);
  ok(/Al par \(gana el más bajo\)/.test(r.main) && /18 golfistas/.test(r.main) && /Ver los 18/.test(r.main) && /Fuera del marcador: Lou Foster/.test(r.main) && /Ted Crane/.test(r.main), w + ' Marcador en vivo: board words in Spanish ' + r.main.slice(0, 300));
  await tab(page, '^Resultados y premios$'); r = await look(page);
  ok(/Una categoría · 20 jugadores/.test(r.main) && /Pot \$380/.test(r.main) && /ganó el desempate por tarjeta/.test(r.main), w + ' Resultados: flight line and card-off in Spanish, money as entered');
  for (const [t] of PLAYER) { await tab(page, '^(' + t + ')$'); r = await look(page); const en = enH[t];
    ok(!r.side && r.h <= Math.max(1.5, en + 0.08) && !r.err, w + ' Español ' + t.split('|')[1] + ': ' + r.h + ' screens (English ' + en + ')' + (r.side ? ' SIDEWAYS' : '') + (r.err ? ' ' + r.err : '')); }
  await tab(page, '^Setup$'); r = await look(page); ok(!/Herramientas de organizador/.test(r.main) && r.code === 'ES', w + ' Setup still opens, button still there');
  ok(await page.evaluate(() => { try { return localStorage.getItem('bbsLang'); } catch (e) { return 'x'; } }) === 'es', w + ' choice kept on the device (bbsLang)');
  await tab(page, '^Tarjeta$');
  await page.selectOption('#bbsLangBtn select', 'fr'); await page.waitForTimeout(700); r = await look(page);
  ok(r.code === 'FR' && r.tabs.includes('Carte de score') && /Aller/.test(r.main) && /Retour/.test(r.main) && /Total : 84 brut/.test(r.main) && !/Primeros/.test(r.main), w + ' Français: ' + r.tabs.slice(0, 4).join(','));
  await page.selectOption('#bbsLangBtn select', 'en'); await page.waitForTimeout(700); r = await look(page);
  ok(r.code === 'EN' && r.tabs[0] === 'Home' && /Front nine/.test(r.main) && /Total: 84 gross \(\+12\) · 78 net \(\+6\)/.test(r.main) && !/Aller|Carte de score/.test(r.main + r.tabs.join()), w + ' English again: every word back');
  ok(await page.evaluate(() => document.querySelector('[class$="-x"]').getAttribute('aria-label')) === 'Close and go back', w + ' ✕ aria-label back to English');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | ')); await browser.close();
  ({ browser, page, errs } = await open(file, mk('try{localStorage.setItem("bbsLang","fr")}catch(e){}'), w)); await page.waitForTimeout(2500); r = await look(page);
  ok(r.code === 'FR' && r.tabs[0] === 'Accueil', w + ' remembered French opens in French');
  await tab(page, '^Tableau en direct$'); r = await look(page); ok(/Tout voir \(18\)/.test(r.main) && /18 golfeurs/.test(r.main), w + ' French live board');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
