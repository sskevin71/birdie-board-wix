// Bill Henry's Ryder Cup, signed out: a plain "Please sign in" note, not the red load error (Kevin, Dec 25 2026).
//   node tests/local/signin-note.mjs [folder for screenshots]     Needs Playwright (harness.mjs). Sample data, all made up.
// Signed out / signed in / signed in with a real loading failure / the page never answers / Sterling's own Ryder Cup; phone, tablet and
// computer; first load and refresh; every tab; the Sign in button, then the event opening after the sign-in; Spanish and French.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const { open } = await import(process.env.HARNESS || './harness.mjs');
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), OUT = process.argv[2] || '';
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sin-'));
const src = JSON.parse(fs.readFileSync(path.join(root, 'src/public/ryderApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*")(;\s*)$/)[1]);
const page0 = (name, q) => { const f = path.join(tmp, name + '.html'); fs.writeFileSync(f, src.replace('"__BBS_Q__"', JSON.stringify(q))); return f; };
const BILL = page0('bill', { cup: '', tab: '' }), MGA = page0('mga', { cup: 'mga', tab: '' });
const mocks = fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8');
const FAIL = 'Error: Unable to handle the request. Contact the site administrator or view site monitoring logs for more information.';
// The pretend sign-in is kept in window.name: a page opened from a file sometimes loses sessionStorage on reload (Dec 29 2026).
// mode: out | in | broken (signed in, loading fails) | silent (loading fails, the page never says who is signed in)
const host = mode => { const f = path.join(tmp, mode + '.js'); fs.writeFileSync(f, `${mocks}
var MODE=${JSON.stringify(mode)};if(window.name==='signedIn')MODE='in';
window.__go=0;if(MODE!=='in')['storeGet','storeList','storeCanEdit','storeIsOwner','storeMe'].forEach(function(k){MOCK[k]=function(){throw new Error(${JSON.stringify(FAIL)})}});
var HOST=function(m,post){if(m.type==='bbs-signq'&&MODE!=='silent')post({type:'bbs-signa',loggedIn:MODE!=='out'});
  if(m.type==='bbs-signgo'){window.__go++;if(!window.__cancel){window.name='signedIn';post({type:'bbs-signed'});}}};`); return f; };
const look = p => p.evaluate(() => { const vis = e => !!e && getComputedStyle(e).display !== 'none' && e.offsetParent !== null; const r = document.querySelector('body > [role=dialog]'); const c = [...document.querySelectorAll('.sin-in')].filter(vis);
  return { title: r ? r.getAttribute('aria-label') : '', red: [...document.querySelectorAll('[role=alert]')].filter(vis).map(e => e.textContent.trim()).join(' | '), notes: c.length, text: c.map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '),
    loading: [...document.querySelectorAll('p.mut')].some(e => vis(e) && /^Loading/.test(e.textContent)), btn: c[0] ? c[0].querySelector('button').getBoundingClientRect().height : 0, wide: document.documentElement.scrollWidth > innerWidth + 1, body: document.body.innerText.length }; });
const shot = async (p, n) => { if (!OUT) return; fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: path.join(OUT, `signin-${n}.png`) }); };
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(BILL, host('out'), w); await page.waitForTimeout(1200);
  for (const load of ['first load', 'refresh']) {
    if (load === 'refresh') { await page.reload(); await page.waitForTimeout(2600); }
    const v = await look(page), L = `signed out, ${w} wide, ${load}: `;
    ok(v.notes === 1 && /^Please sign in to see this event Use your Birdie Board Solutions account\. Sign in$/.test(v.text), L + 'the note shows once: ' + v.text);
    ok(!v.red && !v.loading, L + 'no red error, no "Loading…" ' + v.red); ok(v.btn >= 44 && !v.wide, L + 'button big enough to tap, no sideways scroll');
    if (load === 'first load') await shot(page, 'out-' + w);
  }
  const tabs = await page.evaluate(() => [...document.querySelectorAll('.rc [role=tab]')].map(t => t.textContent.trim())); const wrong = [];
  for (const t of tabs) { await page.evaluate(t => [...document.querySelectorAll('.rc [role=tab]')].find(x => x.textContent.trim() === t).click(), t); await page.waitForTimeout(150); const v = await look(page); if (v.notes !== 1 || v.red || v.loading) wrong.push(t); }
  ok(tabs.length === 7 && !wrong.length, `signed out, ${w} wide: the same on all ${tabs.length} tabs ${wrong}`);
  await page.evaluate(() => { window.__cancel = 1; document.querySelector('.sin-in button').click(); }); await page.waitForTimeout(400);
  let v = await look(page); ok(v.notes === 1 && await page.evaluate(() => window.__go) === 1, `${w} wide: Sign in opens the log-in form; closing it leaves the note`);
  await page.evaluate(() => { window.__cancel = 0; document.querySelector('.sin-in button').click(); }); await page.waitForTimeout(3500);
  v = await look(page); ok(!v.notes && !v.red && !v.loading && v.body > 300, `${w} wide: after signing in the event opens by itself`); await shot(page, 'after-' + w);
  ok(!errs.length, `${w} wide: no script errors ${errs.slice(0, 2)}`); await browser.close();
}
for (const w of [390, 1280]) {
  for (const [mode, red] of [['in', false], ['broken', true], ['silent', true]]) {
    const { browser, page } = await open(BILL, host(mode), w); await page.waitForTimeout(1200); const v = await look(page);
    ok(!v.notes && !!v.red === red && (!red || /^Couldn't load the event/.test(v.red)), `${{ in: 'signed in', broken: 'signed in, a real loading failure', silent: 'page gives no answer' }[mode]}, ${w} wide: ${red ? 'the error still shows' : 'the event, no note'}`); await browser.close();
  }
  const { browser, page } = await open(MGA, host('out'), w); await page.waitForTimeout(1200); const v = await look(page), asked = await page.evaluate(() => window.__msgs.includes('bbs-signq'));
  ok(!v.notes && !asked, `Sterling MGA Ryder Cup, ${w} wide: this note never shows there`); await browser.close();
}
for (const [l, want] of [['es', /Inicia sesión para ver este evento.*Iniciar sesión/], ['fr', /Connectez-vous pour voir cet événement.*Se connecter/]]) {
  const { browser, page } = await open(BILL, host('out'), 390); await page.evaluate(l => localStorage.setItem('bbsLang', l), l); await page.reload(); await page.waitForTimeout(3000); const v = await look(page);
  ok(v.notes === 1 && !v.red && want.test(v.text), `${l}: ${v.text}`); await browser.close();
}
console.log(bad ? `${bad} FAIL` : 'all PASS'); process.exit(bad ? 1 : 0);
