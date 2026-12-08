// Dec 1 list B112: the public demo page (src/backend/demoPage.js, served at /_functions/demo). node tests/local/demo-page.mjs  (about 40 s)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = path.join(os.tmpdir(), 'demoPage.mjs'); fs.copyFileSync(path.join(here, '../../src/backend/demoPage.js'), tmp); // the repo is not an ES module package
const { demoHtml, demoCss, demoJs, demoStrings, DEMO_TR, DEMO_WORDS } = await import(tmp + '?' + Date.now());
let bad = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
const T0 = Date.UTC(2026, 11, 7, 3, 0); // start of a loop
// the simulation: nobody has played at the start, everyone part way at 12 min, all 18 at 24+, final shown, new round after 30
const sim = new Function(demoJs('tv').split('\nvar mode')[0] + ';return demoSim')();
const th = m => sim(T0 + m * 60000).flights.flatMap(f => f.teams.map(t => t.thru));
ok(th(0).every(x => x === 0), 'start of a loop: nobody has a score');
ok(th(12).some(x => x > 0 && x < 18), 'mid-round: teams part way ' + th(12).join(','));
ok(th(25).every(x => x === 18) && sim(T0 + 25 * 60000).final, 'after 24 min: all 18 holes, final');
ok(JSON.stringify(sim(T0 + 31 * 60000).flights[0].teams[0].scores) !== JSON.stringify(sim(T0 + 1 * 60000).flights[0].teams[0].scores), 'the next loop is a new round');
const h = demoHtml({ now: T0 + 12 * 60000 });
ok(/<meta name="robots" content="index,follow">/.test(h) && /rel="canonical" href="https:\/\/www.birdieboardsolutions.com\/_functions\/demo"/.test(h), 'indexable, canonical');
ok(/\/contact"/.test(h) && /Demo · made-up/.test(h) && !/\$\s?\d/.test(h.replace(/<script>[\s\S]*<\/script>/, '')), 'links to /contact, says made-up, no prices');
ok(!/Sterling|Willett|Cox Classic|Le Triomphe|Barnett|Bill Henry|HFD|Signature Brand/.test(h), 'no client names');
ok((h.match(/<tr>/g) || []).length >= 21 && /Pelican Point/.test(h), 'server HTML carries the board (paints at once)');
// Run 2236 Dec 6: Wix's Content-Security-Policy blocks inline <style>/<script> on http-function pages, so the served
// page links /_functions/demoCss and /_functions/demoJs and carries no inline style or script.
const hx = demoHtml({ now: T0 + 12 * 60000, ext: 1 }), hxt = demoHtml({ now: T0, view: 'tv', ext: 1 });
ok(/<link rel="stylesheet" href="\/_functions\/demoCss">/.test(hx) && /<script src="\/_functions\/demoJs" defer><\/script>/.test(hx) && !/<style>|<script>/.test(hx), 'served page: style and script are their own files, nothing inline');
ok(/<script src="\/_functions\/demoJs\?view=tv" defer>/.test(hxt) && !/<style>|<script>/.test(hxt), 'served TV page: same');
ok(demoCss().includes('.seg') && /^document\.documentElement\.classList\.add\("js"\)/.test(demoJs('')) && !/<\/?script/.test(demoJs('') + demoJs('tv')), 'demoCss / demoJs give the bare style and script');
ok(/href="https:\/\/www.birdieboardsolutions.com\/_functions\/demo\?mode=net&fp=1"/.test(demoHtml({ now: T0, fp: 1, ext: 1 })) && /data-fp="2"/.test(demoHtml({ now: T0, fp: '2', ext: 1 })), 'Net and Flight are links the server answers (?mode=net&fp=1)');
const b = await chromium.launch();
{ // no script (what a blocked script looks like): the style alone still gives one flight on a phone, the asked-for mode, no dead buttons
  const ctx = await b.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  await p.setContent(demoHtml({ now: T0 + 12 * 60000, mode: 'net', fp: '1' }).replace(/<script>[\s\S]*<\/script>/, ''));
  const r = await p.evaluate(() => ({ fl: [...document.querySelectorAll('.fl')].filter(f => f.offsetHeight > 0).map(f => f.querySelector('h3').textContent), ts: document.getElementById('tsBtn').offsetHeight, cp: document.getElementById('cp').offsetHeight,
    nojs: document.querySelector('.nojs').offsetHeight, pressed: [...document.querySelectorAll('[aria-pressed=true]')].map(x => x.textContent), h: document.documentElement.scrollHeight / innerHeight }));
  ok(r.fl.length === 1 && /Flight B Net/.test(r.fl[0]), 'no script: Flight B, Net shown ' + JSON.stringify(r.fl));
  ok(!r.ts && !r.cp && r.nojs > 0, 'no script: Try scoring and Copy hidden, "Show the latest scores" link shown');
  ok(JSON.stringify(r.pressed) === '["Net","Flight B"]', 'no script: Net and Flight B marked ' + JSON.stringify(r.pressed));
  ok(r.h <= 1.5, 'no script: page height ' + r.h.toFixed(2) + ' screens');
  await ctx.close();
}
for (const [w, hgt, view] of [[390, 844, ''], [1280, 800, ''], [1920, 1080, 'tv'], [390, 844, 'tv']]) {
  const p = await b.newPage({ viewport: { width: w, height: hgt } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.setContent(demoHtml({ now: Date.now(), view })); await p.waitForTimeout(500);
  const r = await p.evaluate(() => ({ side: document.documentElement.scrollWidth - innerWidth, fl: document.querySelectorAll('.fl').length, rows: document.querySelectorAll('.fl tbody tr').length,
    small: [...document.querySelectorAll('body *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().width > 0 && parseFloat(getComputedStyle(e).fontSize) < 15.5).map(e => e.tagName + ':' + e.textContent.trim().slice(0, 20)),
    taps: [...document.querySelectorAll('button,a.btn')].filter(e => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim().slice(0, 20)) }));
  const tag = w + (view ? ' tv' : '');
  ok(r.side <= 1, tag + ' no sideways scroll (' + r.side + ')');
  ok(r.fl === 3 && r.rows === 18, tag + ' three flights, 18 teams');
  ok(!r.taps.length, tag + ' tap targets 44 px+ ' + r.taps.join(','));
  ok(!r.small.length || view, tag + ' no text under 16 px (B121) ' + r.small.slice(0, 3).join(','));
  if (!view) {
    const vis = () => p.evaluate(() => [...document.querySelectorAll('.fl')].filter(f => f.offsetHeight > 0).map(f => f.querySelector('h3').textContent.slice(0, 8)));
    ok(JSON.stringify(await vis()) === (w < 800 ? '["Flight A"]' : '["Flight A","Flight B","Flight C"]'), tag + ' flights shown ' + JSON.stringify(await vis()));
    if (w < 800) { await p.click('#fp [data-fp="1"]'); await p.waitForTimeout(150); ok(JSON.stringify(await vis()) === '["Flight B"]', tag + ' Flight B button shows Flight B'); await p.click('#fp [data-fp="0"]'); }
    ok(await p.evaluate((w) => document.getElementById('fw').open === (w >= 800), w), tag + ' follow card ' + (w < 800 ? 'a shut bar' : 'open'));
    const scr = await p.evaluate(() => document.documentElement.scrollHeight / innerHeight); ok(scr <= 1.5, tag + ' page height ' + scr.toFixed(2) + ' screens');
    await p.click('#mN'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => /Net/.test(document.querySelector('.fl h3').textContent) && document.getElementById('mN').getAttribute('aria-pressed') === 'true'), tag + ' Net switch');
    await p.click('#tsBtn'); await p.waitForTimeout(400);
    await p.click('#pls button[data-i="0"][data-d="-1"]'); await p.click('#pls button[data-i="0"][data-d="-1"]'); await p.click('#pls button[data-i="1"][data-d="1"]');
    const ts = await p.evaluate(() => [...document.querySelectorAll('#pls .pl')].map(x => x.innerText.replace(/\s+/g, ' ')));
    ok(/Avery Lane -1 thru 1/.test(ts[0]) && /Brook Tate E thru 1/.test(ts[1]) && /No holes yet/.test(ts[2]), tag + ' Try scoring: first tap is par, then one less is a birdie ' + ts.slice(0, 2).join(' / '));
    await p.click('#pls button[data-i="1"][data-d="1"]');
    ok(await p.evaluate(() => !!(document.querySelector('#pls .sv.b') && document.querySelector('#pls .sv.bo'))), tag + ' score colours (birdie circle, bogey square)');
    await p.click('#hx'); ok(/Hole 2 · Par 4/.test(await p.textContent('#hn')), tag + ' next hole');
    ok(await p.evaluate(() => !!document.querySelector('.qr svg path')), tag + ' QR code drawn');
  }
  ok(!errs.length, tag + ' no page errors ' + errs.join(' | '));
  await p.close();
}
// B125 piece 3: Spanish (?lang=es) and French (?lang=fr)
for (const lg of ['es', 'fr']) {
  ok(demoStrings().every(k => DEMO_TR[lg][k]) && Object.keys(DEMO_TR[lg]).every(k => demoStrings().includes(k)) && Object.keys(DEMO_WORDS.es).every(k => DEMO_WORDS[lg][k]), lg + ': every line translated, none stale');
  const hl = demoHtml({ now: T0 + 12 * 60000, ext: 1, lang: lg, keep: 'a=1', fp: '1' });
  ok(new RegExp('<html lang="' + lg + '">').test(hl) && new RegExp('rel="canonical" href="https://www.birdieboardsolutions.com/_functions/demo\\?lang=' + lg + '"').test(hl) && /hreflang="x-default"/.test(hl), lg + ': lang, canonical, hreflang');
  ok(new RegExp('<script src="/_functions/demoJs\\?lang=' + lg + '&amp;a=1" defer>').test(hl) && !/<style>|<script>/.test(hl), lg + ': script address carries the language, nothing inline');
  ok(new RegExp('demo\\?mode=net&fp=1&lang=' + lg + '"').test(hl) && new RegExp('demo\\?view=tv&amp;lang=' + lg + '"').test(hl), lg + ': Net, Flight and TV links keep the language');
  ok(/href="\/_functions\/demo\?a=1"><span class="ln">English/.test(hl) && new RegExp('class="on" lang="' + lg + '"').test(hl), lg + ': language bar');
  ok(/Pelican Point/.test(hl) && /Bluebonnet Bakery|Demo Charity Scramble/.test(hl) && !/Three ways to follow|Planning an event|Try scoring</.test(hl), lg + ': made-up names kept, no English page lines left');
  const tvl = demoHtml({ now: T0 + 12 * 60000, view: 'tv', lang: lg });
  ok(new RegExp('<html lang="' + lg + '">').test(tvl) && !/Back to the demo|Today\'s sponsor/.test(tvl), lg + ' tv: translated');
  for (const [w, hgt] of [[390, 844], [1280, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: hgt } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.setContent(demoHtml({ now: T0 + 12 * 60000, lang: lg })); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ side: document.documentElement.scrollWidth - innerWidth, h: document.documentElement.scrollHeight / innerHeight, fl: document.querySelector('.fl h3').textContent,
      taps: [...document.querySelectorAll('button,a.btn,.lang a,.lang .on')].filter(e => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim().slice(0, 20)) }));
    const tag = w + ' ' + lg;
    ok(r.side <= 1 && !r.taps.length, tag + ' no sideways scroll, taps 44 px ' + r.taps.join(','));
    ok(r.h <= 1.5, tag + ' page height ' + r.h.toFixed(2) + ' screens');
    ok(r.fl.startsWith(DEMO_WORDS[lg].flight + ' A'), tag + ' board in ' + lg + ': ' + r.fl);
    await p.click('#tsBtn'); await p.waitForTimeout(300); await p.click('#pls button[data-i="0"][data-d="-1"]');
    const ts = await p.evaluate(() => document.getElementById('hn').textContent + ' / ' + document.querySelector('#pls .pl').innerText.replace(/\s+/g, ' '));
    ok(ts.startsWith(DEMO_WORDS[lg].hole + ' 1') && ts.includes(DEMO_WORDS[lg].thruN + ' 1'), tag + ' Try scoring words: ' + ts);
    ok(!errs.length, tag + ' no page errors ' + errs.join(' | '));
    await p.close();
  }
}
await b.close();
console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
