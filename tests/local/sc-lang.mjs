// B125 piece 4b (run 1436 Dec 8 2026): /scorecards (captureApp) in Spanish and French (block lang: lang-engine.html +
// sc-lang-words.html, put in with lang-apply.mjs; the app's own word compares read English: sc-lang-patch.mjs, sc-body.html).
// Checks: the button, words, labels drawn from data-sc1, no endless redraw after a language change, Find, Post and a hole save
// still work in Spanish, heights, signed out and Play a round, English puts every word back.   node tests/local/sc-lang.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const m = fs.readFileSync(path.join(here, '../../src/public/captureApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'sc-lang.html'); fs.writeFileSync(file, JSON.parse(m[1]));
const mocks = path.join(here, 'cap-mocks.js');
const start = async (w, v) => { const o = await open(file, mocks, w); if (v) { await o.page.addInitScript('window.__CAPV=' + JSON.stringify(v)); await o.page.reload(); } await o.page.waitForTimeout(2600); return o; };
const look = (page) => page.evaluate(() => { const b = document.getElementById('bbsLangBtn'), top = document.querySelector('body > .top'), mn = document.getElementById('main') || document.body;
  return { code: b ? b.querySelector('b').textContent : '', inTop: !!(b && b.parentElement === top), top: top ? top.getBoundingClientRect().height : 0,
    tabs: [...document.querySelectorAll('#tabs button')].filter(t => t.offsetHeight).map(t => t.textContent.trim()), main: document.body.innerText.replace(/\s+/g, ' '),
    labs: [...document.querySelectorAll('[data-sc1]')].filter(e => e.offsetHeight).map(e => e.getAttribute('data-sc1')),
    s: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), side: document.documentElement.scrollWidth > innerWidth + 1, err: window.__blErr || window.__sc1err || '' }; });
// after a language change no text keeps being rewritten (the app writing English back and the button translating again).
// Class attributes the compact block sets again every 1.5 s (same value, English too) are not counted.
const settles = (page) => page.evaluate(() => new Promise(res => { let n = 0; const o = new MutationObserver(l => { n += l.length; }); setTimeout(() => { o.observe(document.body, { childList: true, subtree: true, characterData: true }); setTimeout(() => { o.disconnect(); res(n); }, 3000); }, 1200); }));
const lang = async (page, l) => { await page.selectOption('#bbsLangBtn select', l); await page.waitForTimeout(700); };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await start(w);
  let r = await look(page); const en = { top: r.top, cards: r.s };
  ok(r.code === 'EN' && r.inTop && r.tabs[0] === '📷 Scorecards' && r.labs.includes('4 of 4 in'), w + ' English: 🌐 EN in the event header ' + JSON.stringify(r.labs.slice(0, 2)));
  await lang(page, 'es'); r = await look(page);
  ok(JSON.stringify(r.tabs) === JSON.stringify(['📷 Tarjetas', '🏆 Marcador en vivo', '📺 TV del club', '⛳ Hoyo por hoyo']) && r.top <= en.top + 2, w + ' Español tabs ' + JSON.stringify(r.tabs) + ' top ' + r.top + ' (English ' + en.top + ')');
  ok(/Hoyo 1A · salida simultánea 8:30 AM/.test(r.main) && /Ver los 14 grupos/.test(r.main) && /Sample Fall Classic/.test(r.main) && r.labs.includes('4 de 4 entregadas'), w + ' Tarjetas: groups, Show all and the drawn label in Spanish, event name as entered');
  let mu = await settles(page); ok(mu < 10, w + ' Español settles: ' + mu + ' changes in 3 s');
  ok(!r.side && r.s <= Math.max(1.5, en.cards + 0.08) && !r.err, w + ' Tarjetas ' + r.s + ' screens (English ' + en.cards + ') ' + r.err);
  await page.fill('#sc1Bar input', 'hole 4b'); await page.waitForTimeout(400);
  let n = await page.evaluate(() => [...document.querySelectorAll('.sc1-g')].filter(x => x.offsetHeight).length); ok(n === 1, w + ' Find "hole 4b" (English words) still finds the group: ' + n);
  await page.fill('#sc1Bar input', 'hoyo 4b'); await page.waitForTimeout(400);
  n = await page.evaluate(() => [...document.querySelectorAll('.sc1-g')].filter(x => x.offsetHeight).length); ok(n === 1, w + ' Find "hoyo 4b" (shown words) finds it too: ' + n);
  await page.click('.sc1-g:not(.sc1-hid) h3'); await page.waitForTimeout(1500); await page.fill('#sc1Bar input', '').catch(() => {}); await page.waitForTimeout(300);
  r = await look(page); ok(/Gross \+\d · Neto [+-]\d+/.test(r.main) && /Escribir resultados/.test(r.main), w + ' a group open: Gross / Neto and the buttons in Spanish');
  await page.click('.sc1-g:not(.sc1-shut) [data-type]'); await page.waitForTimeout(900);
  r = await look(page); ok(/Revise los resultados/.test(r.main) && r.labs.some(l => /^Total \d+/.test(l)) && /Está bien — publicar resultados/.test(r.main), w + ' Revise los resultados ' + JSON.stringify(r.labs.slice(0, 2)));
  mu = await settles(page); ok(mu < 10, w + ' Check the scores settles in Spanish: ' + mu + ' changes in 3 s');
  const box = page.locator('.sc1-p:not(.sc1-shut) .cell input').first(); await box.click(); await box.fill('9'); await page.locator('.sc1-p:not(.sc1-shut) .cell input').nth(1).click(); await page.waitForTimeout(500);
  await page.click('#post'); await page.waitForTimeout(1200);
  r = await page.evaluate(() => { const s = window.__saved; return s && { key: s.key, rows: s.rows.length, first: s.rows[0].holes[0] }; });
  ok(r && r.key === 'Hole 4B' && r.rows === 4 && r.first === 9, w + ' Post in Spanish sends the four cards with the typed 9 ' + JSON.stringify(r));
  await page.click('#tLive'); await page.waitForTimeout(900); r = await look(page);
  ok(/Marcador en vivo/.test(r.main) && /Se actualiza cada 20 segundos/.test(r.main) && /Jugador Gross Neto Hoyo/.test(r.main) && /Ver los 56 jugadores/.test(r.main), w + ' Marcador en vivo');
  mu = await settles(page); ok(mu < 10, w + ' Live board settles in Spanish: ' + mu + ' changes in 3 s');
  await page.click('#tHoles'); await page.waitForTimeout(1500); r = await look(page);
  ok(/Elija su grupo/.test(r.main) && /Empezar a anotar \(4\)/.test(r.main) && r.labs.includes('4 marcados') && r.labs.includes('36 jugadores'), w + ' Hoyo por hoyo: pick ' + JSON.stringify(r.labs));
  await page.fill('#bbsHH .sc1-hc .sc1-bar input', 'hole 8b'); await page.waitForTimeout(300);
  await page.click('#bbsHH .hhg[data-g]:not(.sc1-hid)'); await page.waitForTimeout(1200); r = await look(page);
  ok(/Hoyo 12/.test(r.main) && /Hándicap del hoyo 4/.test(r.main) && /hándicap de juego \d+/.test(r.main) && /Guardar e ir al hoyo 13/.test(r.main), w + ' scoring hole 12 in Spanish');
  mu = await settles(page); ok(mu < 10, w + ' scoring screen settles in Spanish: ' + mu + ' changes in 3 s');
  const before = await page.evaluate(() => (window.__holes || []).length);
  ok(await page.locator('#bbsHH [aria-label^="Uno más para"]').count() >= 4, w + ' the + buttons are named in Spanish for screen readers');
  await page.click('#hhAll'); await page.waitForTimeout(400);
  await page.click('#hhSave'); await page.waitForTimeout(1200);
  r = await page.evaluate(() => { const h = window.__holes || []; const l = h[h.length - 1]; return { n: h.length, hole: l && l.hole, main: document.body.innerText.replace(/\s+/g, ' ') }; });
  ok(r.n > before && r.hole === 12 && /Hoyo 1[3-8]/.test(r.main) && !/Hole 1[3-8]/.test(r.main), w + ' a hole score saves in Spanish and the next hole opens in Spanish ' + JSON.stringify({ n: r.n, hole: r.hole }));
  ok(!(await look(page)).err, w + ' no engine or block error');
  await page.evaluate(() => { const x = document.getElementById('hhX'); if (x) x.click(); }); await page.waitForTimeout(900);
  await lang(page, 'fr'); await page.evaluate(() => document.getElementById('tLive').click()); await page.waitForTimeout(900); r = await look(page);
  ok(r.code === 'FR' && /Tableau en direct/.test(r.main) && /Joueur Brut Net Trou/.test(r.main), w + ' Français: Tableau en direct');
  mu = await settles(page); ok(mu < 10, w + ' Français settles: ' + mu + ' changes in 3 s');
  await lang(page, 'en'); await page.evaluate(() => document.getElementById('tCards').click()); await page.waitForTimeout(1200); r = await look(page);
  ok(r.code === 'EN' && r.tabs[0] === '📷 Scorecards' && /Hole 1A · 8:30 AM shotgun/.test(r.main) && r.labs.includes('4 of 4 in') && !/Tarjetas|Trou|Hoyo|Joueur|Voir les/.test(r.main + r.tabs.join() + r.labs.join()), w + ' English again: every word and label back');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | ')); await browser.close();
}
for (const v of [{ out: 1 }, { ev: '' }]) { // signed out (live board) and Play a round, remembered Spanish
  const o = await open(file, mocks, 390); await o.page.addInitScript('window.__CAPV=' + JSON.stringify(v) + ';try{localStorage.setItem("bbsLang","es")}catch(e){}'); await o.page.reload(); await o.page.waitForTimeout(2800);
  const r = await look(o.page);
  ok(r.code === 'ES' && (v.out ? /Inicie sesión para publicar su tarjeta/.test(r.main) : /Jugar una vuelta/.test(r.main) && /Empezar una vuelta nueva/.test(r.main)) && !r.err && !o.errs.length && r.s <= 1.5, JSON.stringify(v) + ' in Spanish ' + r.s + ' ' + r.main.slice(0, 90));
  await o.browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
