// B125 piece 4: the charity event page in Spanish and French for visitors (block lang: tests/local/lang-engine.html +
// ch-lang-words.html, put in with lang-apply.mjs). Organizers stay English with no button.  node tests/local/ch-lang.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-lang.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample"}'));
const mocks = fs.readFileSync(path.join(here, 'ch-mocks.js'), 'utf8');
const mk = (pre) => { const f = path.join(os.tmpdir(), 'ch-lang-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, pre + '\n' + mocks); return f; };
const look = (page) => page.evaluate(() => ({ btn: !!document.getElementById('bbsLangBtn'), code: (document.querySelector('#bbsLangBtn b') || {}).textContent || '', lang: document.documentElement.lang,
  top: (document.querySelector('.ch-top small') || {}).textContent || '', main: document.querySelector('.ch-main') ? document.querySelector('.ch-main').textContent.replace(/\s+/g, ' ') : '',
  tabs: [...document.querySelectorAll('[role=tab]')].filter(t => t.offsetHeight).map(t => t.textContent.trim()), side: document.documentElement.scrollWidth > innerWidth + 1,
  h: (() => { const mn = document.querySelector('.ch-main'); return +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2); })(), err: window.__blErr || '' }));
const V = 'window.__CHV={public:1,pkg:1,raised:12345};';
for (const w of [390, 1280]) {
  // English visitor: the button shows EN, nothing changed
  let { browser, page, errs } = await open(file, mk(V), w); await page.waitForTimeout(1500);
  let r = await look(page); const enH = r.h;
  ok(r.btn && r.code === 'EN' && /Sat, Apr 10, 2027/.test(r.top) && /Our sponsors/.test(r.main) && JSON.stringify(r.tabs) === '["Event home"]', w + ' English visitor: 🌐 EN button, page as before ' + JSON.stringify(r.tabs));
  // choose Español: words change in place, remembered
  await page.selectOption('#bbsLangBtn select', 'es'); await page.waitForTimeout(600);
  r = await look(page);
  ok(r.code === 'ES' && r.lang === 'es' && r.top.startsWith('sáb 10 abr 2027') && /Scramble de 4 jugadores/.test(r.top), w + ' Español: date and format ' + r.top);
  ok(/Nuestros patrocinadores/.test(r.main) && /recaudados de la meta de \$40,000/.test(r.main) && /\$12,345/.test(r.main) && /Paquetes de patrocinio/.test(r.main) && /Agotado/.test(r.main) && /Queda 1/.test(r.main) && /Quedan 3/.test(r.main) && /A beneficio de Sample Youth Fund/.test(r.main), w + ' Español: home lines, money and names as entered ' + r.main.slice(0, 600));
  ok(/Sample Sponsor 1/.test(r.main) && /Title/.test(r.main), w + ' sponsor names and level names kept');
  ok(JSON.stringify(r.tabs) === '["Inicio del evento"]', w + ' visitors still have no Sponsors tab ' + JSON.stringify(r.tabs));
  ok(await page.evaluate(() => { try { return localStorage.getItem('bbsLang'); } catch (e) { return 'x'; } }) === 'es', w + ' choice kept on the device (bbsLang)');
  ok(!r.side && r.h <= Math.max(1.5, enH + 0.06), w + ' Español fits: ' + r.h + ' screens (English ' + enH + ')');
  await page.click('.ch-main [data-more], .ch-main button:has-text("Ver los")').catch(() => {}); await page.waitForTimeout(500);
  r = await look(page); ok(!/Show all|Show fewer/.test(r.main) && !r.err, w + ' after Show all: still Spanish ' + (r.err || ''));
  // Français
  await page.selectOption('#bbsLangBtn select', 'fr'); await page.waitForTimeout(600); r = await look(page);
  ok(r.code === 'FR' && r.top.startsWith('sam. 10 avr. 2027') && /Nos sponsors/.test(r.main) && /collectés sur un objectif de \$40,000/.test(r.main) && /Au profit de/.test(r.main) && !/Nuestros/.test(r.main), w + ' Français: ' + r.top);
  // back to English: every word put back
  await page.selectOption('#bbsLangBtn select', 'en'); await page.waitForTimeout(600); r = await look(page);
  ok(r.code === 'EN' && /Sat, Apr 10, 2027/.test(r.top) && /Our sponsors/.test(r.main) && /raised of the \$40,000 goal/.test(r.main) && !/Nos sponsors|Complet/.test(r.main), w + ' English again: every word back');
  ok(!errs.length, w + ' visitor no page errors ' + errs.join(' | ')); await browser.close();
  // a visit with the choice already on the device opens in that language
  ({ browser, page, errs } = await open(file, mk('try{localStorage.setItem("bbsLang","fr")}catch(e){}' + V), w)); await page.waitForTimeout(1600); r = await look(page);
  ok(r.code === 'FR' && /Nos sponsors/.test(r.main) && r.top.startsWith('sam.'), w + ' remembered French opens in French');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | ')); await browser.close();
  // organizer with Spanish on the device: English, no button
  ({ browser, page, errs } = await open(file, mk('try{localStorage.setItem("bbsLang","es")}catch(e){}'), w)); await page.waitForTimeout(1600); r = await look(page);
  ok(!r.btn && /Sat, Apr 10, 2027/.test(r.top) && !/Nuestros|Patrocinadores/.test(r.main + r.tabs.join()), w + ' organizer: English, no language button ' + r.tabs.slice(0, 4).join(','));
  ok(!errs.length, w + ' organizer no page errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
