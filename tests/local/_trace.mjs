// A Member-Guest starts on full handicap; off the low player can still be picked and stays picked (Kevin, Dec 21 2026).
// Needs Playwright (harness.mjs), under a minute.   node tests/local/mg-starts-full.mjs [folder for screenshots]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const { open } = await import(process.env.HARNESS || './harness.mjs');
const here = path.dirname(fileURLToPath(import.meta.url)), OUT = process.argv[2] || '', tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mgfull-'));
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const file = path.join(tmp, 'mg.html'); fs.writeFileSync(file, JSON.parse(fs.readFileSync(path.join(here, '../../src/public/mgApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*")(;\s*)$/)[1]).replace('"__BBS_Q__"', '{}'));
const KEEP = `;var DOC=Math.random().toString(36).slice(2,6);function TR(m){try{var a=JSON.parse(sessionStorage.getItem('__tr')||'[]');a.push(Date.now()%1000000+' doc'+DOC+' '+(window.top===window?'top':'FRAME')+' '+m);sessionStorage.setItem('__tr',JSON.stringify(a))}catch(e){}}TR('init kept='+((((JSON.parse(sessionStorage.getItem('__store')||'{}'))['bbsEvents/sterling-member-guest-2027']||{}).settings||{}).strokes));var G0=MOCK.storeGet;MOCK.storeGet=function(p){var r=G0(p);if(p==='bbsEvents/sterling-member-guest-2027')TR('get strokes='+((r||{}).settings||{}).strokes);return r};try{var kept=sessionStorage.getItem('__store');if(kept)Object.assign(STORE,JSON.parse(kept));['storeSet','storeMerge','storeDelete'].forEach(function(k){var f=MOCK[k];if(f)MOCK[k]=function(){if(String(arguments[0]).indexOf('bbsEvents/sterling-member-guest')===0)TR(k+' '+arguments[0]+' strokes='+((arguments[1]||{}).settings||{}).strokes+' keys='+Object.keys(arguments[1]||{}).join(',').slice(0,120));var r=f.apply(null,arguments);sessionStorage.setItem('__store',JSON.stringify(STORE));return r}})}catch(e){}window.STORE=STORE;`;
const EV = 'bbsEvents/sterling-member-guest-2027', P = (first, last, hcp) => ({ first, last, hcp });
const teams = [{ id: 't1', member: P('Al', 'Plustwo', -2), guest: P('Bo', 'Three', 3) }, { id: 't2', member: P('Cy', 'Scratch', 0), guest: P('Di', 'Ten', 10) }].map((t, i) => ({ ...t, signedUpAt: '2027-09-0' + (i + 1) + 'T15:00:00Z' }));
const mocks = settings => { const f = path.join(tmp, Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8') + `\nSTORE['${EV}']=` + JSON.stringify({ id: 'sterling-member-guest-2027', settings, teams, skinsIn: {}, moves: {}, practice: {}, scores: {}, flightWin: {}, horse: { nets: {}, chips: {} }, pay: {}, posted: null, status: 'signup' }) + KEEP); return f; };
const tab = async (page, t) => { const r = await page.evaluate(t => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.includes(t)); if (b) b.click(); return !!b; }, t); await page.waitForTimeout(500); return r; };
const FULL = 'Plustwo +1 · Three 2 · Scratch 0 · Ten 5', LOW = 'Plustwo 0 · Three 3 · Scratch 1 · Ten 6';
async function look(page, L, want) {
  await tab(page, 'Home'); const h = await page.evaluate(() => (document.querySelector('.mg-main').textContent.match(/Handicaps(\d+% · (each player his own|off the low player))/) || [])[1] || '');
  ok(h === '100% · ' + (want === 'full' ? 'each player his own' : 'off the low player'), L + ': Home says ' + h);
  await tab(page, 'Setup'); const v = await page.evaluate(() => { const s = document.getElementById('mg-set-strokes'); return s && [s.value, [...s.options].map(o => o.textContent).join(' | ')]; });
  ok(v && v[0] === want, L + ': Setup shows ' + (v && v.join(' of '))); ok(v && v[1] === 'Off the low player in the match | Each player his own strokes', L + ': both choices are there');
  await tab(page, 'Scorecard'); const st = await page.evaluate(() => (([...document.querySelectorAll('.mg-card p.mut')].map(p => p.textContent).find(t => /strokes:/.test(t)) || '').split('strokes: ')[1] || ''));
  ok(st === (want === 'full' ? FULL : LOW), L + ': strokes on the card: ' + st);
}
for (const [name, settings, want] of [['a new event', {}, 'full'], ['an event saved off the low', { strokes: 'low' }, 'low'], ['an event saved full', { strokes: 'full' }, 'full']]) {
  const { browser, page, errs } = await open(file, mocks(settings), 390); await page.waitForTimeout(1500);
  await look(page, name + ' (first load)', want); await page.reload(); await page.waitForTimeout(3500); await look(page, name + ' (refresh)', want);
  if (name === 'a new event') {
    if (OUT && page.screenshot) { fs.mkdirSync(OUT, { recursive: true }); await tab(page, 'Setup'); await page.evaluate(() => document.getElementById('mg-set-strokes').scrollIntoView({ block: 'center' })); await page.screenshot({ path: path.join(OUT, 'member-guest-setup.png') }); }
    for (const [pick, label] of [['low', 'switched to off the low'], ['full', 'switched back to full']]) {
      await tab(page, 'Setup'); await page.evaluate(p => { const s = document.getElementById('mg-set-strokes'); s.value = p; s.dispatchEvent(new Event('change')); }, pick);
      await page.evaluate(() => [...document.querySelectorAll('.mg-main button')].find(b => /Save setup/.test(b.textContent)).click()); await page.waitForTimeout(900);
      const saved = () => page.evaluate(ev => (STORE[ev].settings || {}).strokes, EV); ok(await saved() === pick, name + ', ' + label + ': saved as ' + pick);
      await look(page, name + ', ' + label, pick); await page.evaluate(() => { const a = JSON.parse(sessionStorage.getItem('__tr')); a.push(Date.now() % 1000000 + ' --- test reloads'); sessionStorage.setItem('__tr', JSON.stringify(a)); }); await page.reload(); await page.waitForTimeout(3500); ok(await saved() === pick, name + ', ' + label + ' (refresh): the saved choice is still ' + pick); await look(page, name + ', ' + label + ' (refresh)', pick);
    }
  }
  ok(!errs.length, name + ': no script errors ' + errs.slice(0, 2).join('; ')); if (bad) { console.log('TRACE ' + name); (await page.evaluate(() => JSON.parse(sessionStorage.getItem('__tr') || '[]'))).forEach(l => console.log('  T ' + l)); } await browser.close(); if (bad) break;
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
