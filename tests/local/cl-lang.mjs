// B125 piece 4h: client pages (clientApp APP_HTML) player words in Spanish and French (block lang: lang-engine.html +
// cl-lang-words.html, put in with cl-lang-apply.mjs APP_HTML; the word compares made English by cl-lang-patch.mjs).
//   node tests/local/cl-lang.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), mocks = path.join(here, 'cl-mocks.js');
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const line = fs.readFileSync(path.join(here, '../../src/public/clientApp.js'), 'utf8').split('\n').find(l => l.startsWith('export const APP_HTML = "'));
const file = path.join(os.tmpdir(), 'cl-lang.html'); fs.writeFileSync(file, JSON.parse(line.match(/^export const \w+ = (".*");\s*$/)[1]));
const look = (page) => page.evaluate(() => { const m = document.getElementById('main'), b = document.getElementById('bbsLangBtn'), bar = document.getElementById('mbtn').parentElement;
  return { code: b ? b.querySelector('b').textContent : '', inBar: !!(b && b.parentElement === bar), right: b ? Math.round(bar.getBoundingClientRect().right - b.getBoundingClientRect().right) : -1, bar: bar.getBoundingClientRect().height,
    cur: document.getElementById('cur').textContent, tiles: [...m.querySelectorAll('.tiles .tile')].map(t => (t.querySelector('.tl') || t).textContent.trim()), main: m.textContent.replace(/\s+/g, ' '),
    h: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), side: document.documentElement.scrollWidth > innerWidth + 1, err: window.__blErr || '' }; });
const go = async (page, k) => { await page.evaluate(k => document.querySelector('#gmenu [data-go="' + k + '"]').click(), k); await page.waitForTimeout(900); };
const lang = async (page, l) => { await page.selectOption('#bbsLangBtn select', l); await page.waitForTimeout(700); };
const quiet = (page) => page.evaluate(() => new Promise(r => { let n = 0; const o = new MutationObserver(ms => { ms.forEach(x => { if (x.type !== 'attributes') n++; }); }); o.observe(document.body, { childList: true, characterData: true, subtree: true }); setTimeout(() => { o.disconnect(); r(n); }, 3000); }));
for (const w of [390, 1280]) {
  // a golf trip, as a player
  let { browser, page, errs } = await openClient(file, mocks, 'tripPlayer', w); await page.waitForTimeout(1200);
  let r = await look(page); const enBar = r.bar, enH = {};
  ok(r.code === 'EN' && r.inBar && r.right <= 24 && r.cur === 'Home', w + ' English: 🌐 EN at the right of the menu bar (' + r.right + ' px in), bar ' + r.bar + ' px');
  for (const k of ['schedule', 'players', 'rooms', 'games', 'places', 'home']) { await go(page, k); enH[k] = (await look(page)).h; }
  await lang(page, 'es'); r = await look(page);
  ok(r.cur === 'Inicio' && JSON.stringify(r.tiles) === JSON.stringify(['Días de golf', 'Jugadores', 'Habitaciones', 'Juegos', 'Lugares']) && r.bar <= enBar + 2, w + ' Español: Inicio and tiles ' + JSON.stringify(r.tiles));
  ok(/Fechas/.test(r.main) && /22–25 abr 2027/.test(r.main) && /Concursos/.test(r.main) && /Hoyo 7/.test(r.main) && /Sample Sponsor/.test(r.main), w + ' Inicio: dates, Concursos card (the Home check reads English), names as entered');
  ok(await quiet(page) === 0, w + ' no text keeps changing after the language change (no loop)');
  await page.click('.cc1-more'); await page.waitForTimeout(300); r = await look(page); ok(/Menos detalles/.test(r.main) && await quiet(page) === 0, w + ' Más detalles opens, button reads Menos detalles, no loop');
  await page.evaluate(() => { window.__msgs.length = 0; }); await go(page, 'players'); r = await look(page);
  const sent = await page.evaluate(() => window.__msgs.slice());
  ok(r.cur === 'Jugadores' && /Jugadores \(24\)/.test(r.main) && /Habitación 101/.test(r.main) && /4 días/.test(r.main) && /Ver los 24/.test(r.main) && sent.includes('bbs-view'), w + ' Jugadores: list in Spanish, the page is told the screen (' + sent.join(',') + ')');
  await page.click('.cc1-bar button'); await page.waitForTimeout(300); r = await look(page); ok(/Ver menos/.test(r.main) && (await quiet(page)) === 0, w + ' Ver los 24 shows all, reads Ver menos, no loop');
  await go(page, 'rooms'); r = await look(page); ok(r.cur === 'Habitaciones' && /Habitación 101 · Planta 1/.test(r.main) && /Aún sin habitación \(2\)/.test(r.main) && /2 Queen Beds/.test(r.main), w + ' Habitaciones: rooms in Spanish (the Rooms check reads English), beds as entered');
  await go(page, 'players'); await page.click('.cc1-bar button'); await page.waitForTimeout(300); // Ver menos: back to 6 rows
  for (const k of ['schedule', 'players', 'rooms', 'games', 'places', 'home']) { await go(page, k); r = await look(page); ok(!r.side && r.h <= Math.max(1.5, enH[k] + 0.08) && !r.err, w + ' Español ' + k + ': ' + r.h + ' screens (English ' + enH[k] + ')'); }
  await lang(page, 'fr'); await go(page, 'games'); r = await look(page);
  ok(r.code === 'FR' && r.cur === 'Jeux' && /Jeu par équipes/.test(r.main) && /1e \$400 · 2e \$200 · 3e \$100/.test(r.main), w + ' Français: Jeux');
  await lang(page, 'en'); await go(page, 'home'); r = await look(page);
  ok(r.code === 'EN' && r.cur === 'Home' && JSON.stringify(r.tiles) === JSON.stringify(['Golf Days', 'Players', 'Rooms', 'Games', 'Places']) && /Contests/.test(r.main) && !/Jeux|Joueurs|Concours|Fechas/.test(r.main), w + ' English again: every word back');
  ok(!errs.length, w + ' trip: no page errors ' + errs.join(' | ')); await browser.close();
  // a 2-Man classic, in French from the start (choice kept on the device)
  const f2 = path.join(os.tmpdir(), 'cl-lang-mocks.js'); fs.writeFileSync(f2, 'try{localStorage.setItem("bbsLang","fr")}catch(e){}\n' + fs.readFileSync(mocks, 'utf8'));
  ({ browser, page, errs } = await openClient(file, f2, 'willett', w)); await page.waitForTimeout(1500); r = await look(page);
  ok(r.code === 'FR' && r.cur === 'Accueil' && r.tiles.slice(0, 4).join('|') === 'Matchs|Équipes|Règles|Horse Race', w + ' 2-Man in French from the start: ' + r.tiles.join('|'));
  await go(page, 'bracket'); r = await look(page); ok(/Tour 1/.test(r.main) && /Sample Team 1/.test(r.main), w + ' Tableau: Tour 1, team names as entered');
  await go(page, 'rules'); r = await look(page); ok(/How it’s played/.test(r.main) && /Partners within 8 strokes/.test(r.main), w + ' rules stay English');
  ok(!errs.length, w + ' 2-Man: no page errors ' + errs.join(' | ')); await browser.close();
  // Le Triomphe: club words in Spanish, event names kept, admin words English
  const f3 = path.join(os.tmpdir(), 'cl-lang-mocks3.js'); fs.writeFileSync(f3, 'try{localStorage.setItem("bbsLang","es")}catch(e){}\n' + fs.readFileSync(mocks, 'utf8'));
  ({ browser, page, errs } = await openClient(file, f3, 'letriomphe', w)); await page.waitForTimeout(1500); r = await look(page);
  ok(r.tiles.includes('Cajun Four Ball') && r.tiles.includes('Calendario del club') && r.tiles.includes('Clasificaciones') && r.tiles.includes('Admin Desk'), w + ' Le Triomphe: ' + r.tiles.join('|'));
  await go(page, 'calendar'); r = await look(page); ok(/4 eventos · 4 confirmados/.test(r.main) && /1–2 mar/.test(r.main) && /Sample Club Event 1/.test(r.main), w + ' Calendario del club');
  ok(!errs.length, w + ' Le Triomphe: no page errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
