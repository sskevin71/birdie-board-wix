// B125 piece 4h part 2: the client home app (clientApp HOME_HTML, /signature-brand-strategies) in Spanish and French
// (block lang: lang-engine.html + ho-lang-words.html, put in with cl-lang-apply.mjs HOME_HTML).   node tests/local/ho-lang.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), mocks = path.join(here, 'cl-mocks.js');
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const line = fs.readFileSync(path.join(here, '../../src/public/clientApp.js'), 'utf8').split('\n').find(l => l.startsWith('export const HOME_HTML = "'));
const file = path.join(os.tmpdir(), 'ho-lang.html'); fs.writeFileSync(file, JSON.parse(line.match(/^export const \w+ = (".*");\s*$/)[1]));
const look = (page) => page.evaluate(() => { const b = document.getElementById('bbsLangBtn'), top = document.querySelector('.top'), vis = e => !!e && !!e.offsetHeight;
  return { code: b ? b.querySelector('b').textContent : '', inTop: !!(b && b.parentElement === top.querySelector('.in')), top: top.getBoundingClientRect().height, about: !!document.querySelector('.ho1-about'),
    rm: (document.querySelector('.ho1-rm') || {}).textContent || '', ev: [...document.querySelectorAll('.evcard')].filter(vis).length, body: document.body.innerText.replace(/\s+/g, ' '),
    h: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), side: document.documentElement.scrollWidth > innerWidth + 1, err: window.__blErr || window.__ho1err || '' }; });
const quiet = (page) => page.evaluate(() => new Promise(r => { let n = 0; const o = new MutationObserver(ms => { ms.forEach(x => { if (x.type !== 'attributes') n++; }); }); o.observe(document.body, { childList: true, characterData: true, subtree: true }); setTimeout(() => { o.disconnect(); r(n); }, 3000); }));
for (const w of [390, 1280]) {
  for (const who of ['homeVisitor', 'home']) {
    const { browser, page, errs } = await openClient(file, mocks, who, w); await page.waitForTimeout(2200);
    let r = await look(page); const en = r;
    ok(r.code === 'EN' && r.inTop && r.about && r.rm === 'Read more', w + ' ' + who + ' English: 🌐 EN in the top bar (' + r.top + ' px), About card compact');
    await page.selectOption('#bbsLangBtn select', 'es'); await page.waitForTimeout(700); r = await look(page);
    ok(/Quiénes somos/.test(r.body) && r.rm === 'Leer más' && /Contacto/.test(r.body) && /Eventos/.test(r.body) && /mié 10 mar 2027/.test(r.body) && /Sample Brand Company/.test(r.body) && /We are a made-up company/.test(r.body), w + ' ' + who + ' Español: headings, dates; the company words as entered');
    ok(r.about && r.top <= en.top + 2 && !r.side && r.h <= Math.max(1.5, en.h + 0.08) && !r.err, w + ' ' + who + ' Español: About still compact (reads English), top bar ' + r.top + ' px, ' + r.h + ' screens (English ' + en.h + ')');
    ok(await quiet(page) === 0, w + ' ' + who + ' no text keeps changing after the language change (no loop)');
    await page.click('.ho1-rm'); await page.waitForTimeout(300); r = await look(page); ok(r.rm === 'Ver menos' && await quiet(page) === 0, w + ' ' + who + ' Leer más opens About, reads Ver menos, no loop');
    const more = page.locator('text=/Ver los \\d+ eventos/');
    if (await more.count()) { await more.first().click(); await page.waitForTimeout(300); r = await look(page); ok(/Ver menos eventos/.test(r.body) && r.ev > 5 && await quiet(page) === 0, w + ' ' + who + ' Ver los N eventos shows all (' + r.ev + '), no loop'); }
    await page.selectOption('#bbsLangBtn select', 'fr'); await page.waitForTimeout(700); r = await look(page); ok(/À propos/.test(r.body) && /Événements/.test(r.body), w + ' ' + who + ' Français');
    await page.selectOption('#bbsLangBtn select', 'en'); await page.waitForTimeout(700); r = await look(page);
    ok(r.code === 'EN' && /About/.test(r.body) && !/À propos|Événements|Quiénes/.test(r.body), w + ' ' + who + ' English again' + (/À propos|Événements|Quiénes/.test(r.body) ? ' LEFT: ' + (r.body.match(/.{0,60}(À propos|Événements|Quiénes).{0,60}/) || [])[0] : ''));
    ok(!errs.length, w + ' ' + who + ' no page errors ' + errs.join(' | ')); await browser.close();
  }
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
